// C1 & C2: Universal Hanzi acceptance runner + visual contact-sheet generator (zero Playwright dependency; uses native Chromium/Edge CDP via ws).
// Usage:
//   node scripts/verify_hanzi_all.mjs [--page sun,chuan,shou | --all] [--viewports desktop,portrait,landscape] [--out tmp/hanzi-qa] [--executable <path>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';
import { PERF_BUDGET, evaluateBudget } from '../hanzi/runtime/perf.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED_EXTERNAL_PREFIXES = [
  'https://cdn.keepwork.com/keepwork/cdn/vendor/three/',
];

const VIEWPORT_MAP = {
  desktop: { tag: 'desktop', width: 1440, height: 900, mobile: false, dpr: 1 },
  portrait: { tag: 'portrait', width: 390, height: 844, mobile: true, dpr: 2 },
  landscape: { tag: 'landscape', width: 844, height: 390, mobile: true, dpr: 2 },
};

function findBrowserExecutable(explicit) {
  if (explicit && fs.existsSync(explicit)) return explicit;
  const candidates = [
    process.env.HAQI_BROWSER_EXECUTABLE,
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ].filter(Boolean);
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error('No Chromium/Edge executable found. Pass --executable <path>.');
}

class CDPConnection {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.seq = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }
  async connect() {
    this.ws = new WebSocket(this.wsUrl, { maxPayload: 64 * 1024 * 1024 });
    await new Promise((resolve, reject) => {
      this.ws.once('open', resolve);
      this.ws.once('error', reject);
    });
    this.ws.on('message', raw => {
      const msg = JSON.parse(String(raw));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message} (${msg.error.code})`));
        else resolve(msg.result);
      } else if (msg.method) {
        const key = msg.sessionId ? `${msg.sessionId}:${msg.method}` : msg.method;
        const set = this.listeners.get(key);
        if (set) for (const fn of set) fn(msg.params || {});
        const globalSet = this.listeners.get(`*:${msg.method}`);
        if (globalSet) for (const fn of globalSet) fn(msg.params || {}, msg.sessionId);
      }
    });
  }
  send(method, params = {}, sessionId = undefined) {
    const id = ++this.seq;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }
  on(method, fn, sessionId = null) {
    const key = sessionId ? `${sessionId}:${method}` : method;
    if (!this.listeners.has(key)) this.listeners.set(key, new Set());
    this.listeners.get(key).add(fn);
    return () => this.listeners.get(key)?.delete(fn);
  }
  close() {
    try { this.ws?.close(); } catch {}
  }
}

async function launchBrowser(executablePath) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hanzi-qa-'));
  const proc = spawn(executablePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--mute-audio',
    '--autoplay-policy=no-user-gesture-required',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Browser launch timed out')), 15000);
    let stderr = '';
    proc.stderr.on('data', chunk => {
      stderr += String(chunk);
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.once('exit', code => {
      clearTimeout(timer);
      reject(new Error(`Browser exited early (${code}): ${stderr.slice(0, 400)}`));
    });
  });

  const cdp = new CDPConnection(wsUrl);
  await cdp.connect();
  return {
    cdp,
    async close() {
      cdp.close();
      try { proc.kill(); } catch {}
      await new Promise(r => setTimeout(r, 250));
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}

async function createPageSession(cdp, vp) {
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params = {}) => cdp.send(method, params, sessionId);
  await call('Page.enable');
  await call('Runtime.enable');
  await call('Network.enable');
  await call('Emulation.setDeviceMetricsOverride', {
    width: vp.width,
    height: vp.height,
    deviceScaleFactor: vp.dpr,
    mobile: vp.mobile,
  });

  const errors = [];
  const externalRequests = [];
  const offErr = cdp.on('Runtime.exceptionThrown', p => {
    const text = p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || 'Unhandled exception';
    errors.push(`pageerror: ${text}`);
  }, sessionId);
  const offConsole = cdp.on('Runtime.consoleAPICalled', p => {
    if (p.type === 'error') {
      const msg = (p.args || []).map(a => a.value ?? a.description ?? '').join(' ');
      errors.push(`console.error: ${msg}`);
    }
  }, sessionId);
  const offReq = cdp.on('Network.requestWillBeSent', p => {
    const u = p.request?.url || '';
    if (!u || u.startsWith('http://127.0.0.1:') || u.startsWith('data:') || u.startsWith('blob:') || u === 'about:blank') return;
    if (ALLOWED_EXTERNAL_PREFIXES.some(pref => u.startsWith(pref))) return;
    externalRequests.push(u);
  }, sessionId);

  const evalJs = async expr => {
    const res = await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Eval failed');
    }
    return res.result?.value;
  };

  const goto = async url => {
    const loaded = new Promise(resolve => {
      const off = cdp.on('Page.loadEventFired', () => { off(); resolve(); }, sessionId);
    });
    await call('Page.navigate', { url });
    await Promise.race([loaded, new Promise(r => setTimeout(r, 10000))]);
    await new Promise(r => setTimeout(r, 180));
  };

  const screenshot = async () => {
    const { data } = await call('Page.captureScreenshot', { format: 'png' });
    return data;
  };

  const mouseMove = (x, y, buttons = 0) => call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, buttons });
  const mouseDown = (x, y) => call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1, buttons: 1 });
  const mouseUp = (x, y) => call('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1, buttons: 0 });
  const mouseClick = async (x, y) => {
    await mouseMove(x, y, 0);
    await mouseDown(x, y);
    await new Promise(r => setTimeout(r, 35));
    await mouseUp(x, y);
  };

  const close = async () => {
    offErr(); offConsole(); offReq();
    try { await cdp.send('Target.closeTarget', { targetId }); } catch {}
  };

  return { sessionId, call, evalJs, goto, screenshot, mouseMove, mouseDown, mouseUp, mouseClick, errors, externalRequests, close };
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

const WRITE_SCENE_RE = /write|trace|scene_6|写字/i;
const MORPH_SCENE_RE = /glyph|morph|scene_5|成字|kai|seal|oracle/i;

async function traceRealStrokes(page) {
  const count = await page.evalJs(`(window.__hanzi?.medians?.length || window.__hanzi?.strokes?.length || 0)`);
  if (!count) return { mode: 'none', traced: 0 };
  let traced = 0;
  for (let s = 0; s < count; s++) {
    const stillWriting = await page.evalJs(`!window.__hanzi.written && !window.__hanzi.finished`);
    if (!stillWriting) break;
    const pts = await page.evalJs(`window.__hanzi.strokeScreenPoints(${s})`);
    if (!Array.isArray(pts) || pts.length < 2 || !pts.every(p => p && Number.isFinite(p.x) && Number.isFinite(p.y))) {
      break;
    }
    const start = pts[0];
    await page.mouseMove(start.x, start.y, 0);
    await page.mouseDown(start.x, start.y);
    const stepCount = Math.min(20, Math.max(8, pts.length));
    for (let k = 1; k <= stepCount; k++) {
      const idx = Math.min(pts.length - 1, Math.round((k / stepCount) * (pts.length - 1)));
      const p = pts[idx];
      await page.mouseMove(p.x, p.y, 1);
      await sleep(16);
    }
    const end = pts[pts.length - 1];
    await page.mouseUp(end.x, end.y);
    await sleep(90);
    traced++;
  }
  const doneNow = await page.evalJs(`!!(window.__hanzi.written || window.__hanzi.finished)`);
  if (doneNow) return { mode: 'pointer', traced };
  // If real tracing didn't finish every stroke (e.g. page uses custom coordinate scale or auto demo), complete cleanly.
  for (let i = 0; i < count + 2; i++) {
    if (await page.evalJs(`!!(window.__hanzi.written || window.__hanzi.finished)`)) break;
    const used = await page.evalJs(`(() => {
      if (window.__hanzi.completeCurrentStroke?.() === true) return 'api';
      const d = document.getElementById('demo');
      if (d && !d.hidden && !d.disabled) { d.click(); return 'demo'; }
      return '';
    })()`);
    if (used === 'demo') await sleep(350);
    else await sleep(80);
  }
  return { mode: traced > 0 ? 'pointer+assist' : 'auto', traced };
}

async function runSingleViewport(cdp, base, relUrl, vp, { captureShots = false, doRealTrace = false } = {}) {
  const page = await createPageSession(cdp, vp);
  const shots = {};
  const scenesSeen = [];
  let traceResult = { mode: 'auto', traced: 0 };
  let replayVerified = false;
  try {
    // Load with ?fast; for non-real-trace viewports also pass ?auto so stories finish briskly
    const query = doRealTrace ? '?fast' : '?auto&fast';
    await page.goto(`${base}/${relUrl}${query}`);
    await sleep(250);

    // 1. Verify window.__hanzi contract & intro state
    const introCheck = await page.evalJs(`(() => {
      const h = window.__hanzi;
      return {
        hasApi: !!h,
        v2: !!window.HanziRuntime,
        version: h?.version || '',
        id: h?.id || '',
        glyph: h?.glyph || '',
        scene: h?.scene || '',
        written: !!h?.written,
        finished: !!h?.finished,
        strokeCount: (h?.medians?.length || h?.strokes?.length || 0),
        strokeNamesCount: (h?.strokeNames?.length || 0),
        hasToScreen: typeof h?.toScreen === 'function',
        hasComplete: typeof h?.completeCurrentStroke === 'function',
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        perf: h?.perf || null,
      };
    })()`);

    if (!introCheck.hasApi) throw new Error('window.__hanzi missing');
    if (doRealTrace && (introCheck.written || introCheck.finished)) {
      throw new Error('Intro must not fire written/completed before start');
    }
    if (captureShots) shots.intro = await page.screenshot();
    scenesSeen.push(introCheck.scene);

    // Don't restart an already running ?auto page by clicking its hidden intro.
    if (doRealTrace || introCheck.scene === 'intro' || !introCheck.v2) await page.evalJs(`(() => {
      const btn = document.getElementById('start') || document.getElementById('btn-start') || document.querySelector('.start-btn') || (!document.getElementById('start') ? document.getElementById('action') : null);
      if (btn && !btn.hidden) btn.click();
    })()`);

    // 3. Drive story to completion, capturing key shots and tracing strokes on desktop
    const deadline = Date.now() + (doRealTrace ? 35000 : 25000);
    let didTrace = false;
    let lastScene = introCheck.scene;
    let stuckCount = 0;

    while (Date.now() < deadline) {
      const snap = await page.evalJs(`(() => {
        const h = window.__hanzi;
        const actionBtn = document.getElementById('action') || document.getElementById('act-btn');
        const demoBtn = document.getElementById('demo');
        const startBtn = document.getElementById('start');
        return {
          scene: String(h?.scene || ''),
          written: !!h?.written,
          finished: !!h?.finished,
          events: Array.isArray(h?.events) ? h.events.slice() : [],
          overflow: document.documentElement.scrollWidth > window.innerWidth,
          actionVisible: !!(actionBtn && !actionBtn.hidden && getComputedStyle(actionBtn).opacity !== '0' && getComputedStyle(actionBtn).pointerEvents !== 'none'),
          demoVisible: !!(demoBtn && !demoBtn.hidden && !demoBtn.disabled),
          startVisible: !!(startBtn && !startBtn.hidden && !document.getElementById('intro')?.classList?.contains('off')),
          perf: h?.perf || null,
        };
      })()`);

      if (snap.scene && snap.scene !== lastScene) {
        scenesSeen.push(snap.scene);
        lastScene = snap.scene;
        stuckCount = 0;
        if (captureShots && !shots.story && snap.scene !== 'intro' && !MORPH_SCENE_RE.test(snap.scene) && !WRITE_SCENE_RE.test(snap.scene)) {
          // The V2 intro fades in CSS time even under ?fast. Wait for the
          // first interaction so the title and the new subtitles don't overlap.
          await sleep(introCheck.v2 && doRealTrace ? 850 : 140);
          shots.story = await page.screenshot();
        }
        if (captureShots && !shots.morph && MORPH_SCENE_RE.test(snap.scene)) {
          if (introCheck.v2) {
            await page.evalJs(`new Promise(resolve => {
              const end = performance.now() + 1600;
              function sample() {
                const h = window.__hanzi;
                if (h.scene !== 'sGlyph' || h.state?.kaiAlpha >= 0.3 || performance.now() >= end) resolve();
                else requestAnimationFrame(sample);
              }
              sample();
            })`);
          } else await sleep(160);
          shots.morph = await page.screenshot();
        }
      } else {
        stuckCount++;
      }

      if (snap.finished) {
        if (captureShots && !shots.finale) {
          await sleep(140);
          shots.finale = await page.screenshot();
        }
        break;
      }

      if (WRITE_SCENE_RE.test(snap.scene) && !snap.written && !didTrace && (!introCheck.v2 || snap.demoVisible)) {
        didTrace = true;
        await sleep(220);
        if (captureShots && !shots.writing) shots.writing = await page.screenshot();
        if (doRealTrace) {
          traceResult = await traceRealStrokes(page);
        } else if (snap.demoVisible) {
          await page.evalJs(`document.getElementById('demo')?.click()`);
        }
      } else if (snap.demoVisible && !snap.written && stuckCount > 3) {
        await page.evalJs(`document.getElementById('demo')?.click()`);
        stuckCount = 0;
      } else if (snap.actionVisible && stuckCount > 2) {
        await page.evalJs(`(() => {
          const b = document.getElementById('action') || document.getElementById('act-btn');
          if (!b) return;
          const isHold = document.body.classList.contains('hold') || /按住/.test(b.textContent || '');
          b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, isPrimary: true }));
          if (!isHold) b.click();
          setTimeout(() => b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1, isPrimary: true })), isHold ? 360 : 80);
        })()`);
        // A short V2 glyph transition can finish inside the old click delay.
        if (!introCheck.v2) await sleep(380);
        stuckCount = 0;
      } else if (stuckCount > 5) {
        // Gentle hold / drag / tap / Spacebar nudge for interactive scenes (e.g. mu sprout/grow, huo/shui hold/drag, chuan hold)
        await page.evalJs(`(() => {
          const c = document.querySelector('canvas, svg#stage');
          if (c) {
            const r = c.getBoundingClientRect();
            const x = r.left + r.width * 0.5, y0 = r.top + r.height * 0.65, y1 = r.top + r.height * 0.25;
            c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y0, pointerId: 1, isPrimary: true, button: 0 }));
            setTimeout(() => {
              c.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: (y0 + y1) / 2, pointerId: 1, isPrimary: true, buttons: 1 }));
            }, 90);
            setTimeout(() => {
              c.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: y1, pointerId: 1, isPrimary: true, buttons: 1 }));
              c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: x, clientY: y1, pointerId: 1, isPrimary: true, button: 0 }));
            }, 280);
          }
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
          setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true })), 260);
        })()`);
        await sleep(300);
        stuckCount = 0;
      }
      await sleep(introCheck.v2 && captureShots && doRealTrace && !shots.morph ? 60 : 180);
    }

    const finalSnap = await page.evalJs(`(() => {
      const h = window.__hanzi;
      return {
        scene: String(h?.scene || ''),
        written: !!h?.written,
        finished: !!h?.finished,
        events: Array.isArray(h?.events) ? h.events.slice() : [],
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        perf: h?.perf || null,
      };
    })()`);

    // 4. Verify replay resets state on desktop
    if (doRealTrace && finalSnap.finished) {
      const clicked = await page.evalJs(`(() => {
        const b = document.getElementById('replay') || document.getElementById('btn-restart');
        if (b && !b.hidden) { b.click(); return true; }
        return false;
      })()`);
      if (clicked) {
        await sleep(250);
        replayVerified = await page.evalJs(`!window.__hanzi.finished || window.__hanzi.scene !== 'sFinale'`);
      }
    }

    const eventOrderOk = !finalSnap.finished || (
      finalSnap.events.includes('written') &&
      finalSnap.events.includes('completed') &&
      finalSnap.events.indexOf('written') < finalSnap.events.indexOf('completed')
    );

    const tracedByHand = !doRealTrace || !introCheck.v2 || (
      traceResult.mode === 'pointer' && traceResult.traced === introCheck.strokeCount &&
      finalSnap.events.filter(e => e.type === 'progress' && e.mode === 'manual').length === introCheck.strokeCount
    );
    return {
      viewport: vp.tag,
      size: `${vp.width}x${vp.height}`,
      passed: page.errors.length === 0 && page.externalRequests.length === 0 && !finalSnap.overflow && introCheck.hasApi && eventOrderOk && tracedByHand && (!introCheck.v2 || (finalSnap.finished && (!doRealTrace || replayVerified))),
      introCheck,
      finalScene: finalSnap.scene,
      scenesSeen,
      written: finalSnap.written,
      finished: finalSnap.finished,
      events: finalSnap.events,
      eventOrderOk,
      overflow: finalSnap.overflow,
      traceResult,
      replayVerified,
      perf: finalSnap.perf,
      errors: page.errors.slice(),
      externalRequests: page.externalRequests.slice(),
      shots,
    };
  } finally {
    await page.close();
  }
}

async function runEmbeddedProtocolCheck(cdp, base, relUrl) {
  const page = await createPageSession(cdp, VIEWPORT_MAP.desktop);
  try {
    await page.goto(`${base}/__qa_host?page=${encodeURIComponent(relUrl)}`);
    await sleep(600);
    const result = await page.evalJs(`window.__hostQaResult`);
    return {
      passed: !!(result?.gotReady && result?.gotTranslate && result?.originChecked && page.errors.length === 0),
      ...result,
      errors: page.errors.slice(),
    };
  } finally {
    await page.close();
  }
}

async function renderContactSheet(cdp, meta, shotsMap, outPngPath) {
  const entries = [
    ['01 开场 Intro', shotsMap.intro],
    ['02 故事 Story', shotsMap.story],
    ['03 成字 Morph', shotsMap.morph],
    ['04 描红 Write', shotsMap.writing],
    ['05 余韵 Finale', shotsMap.finale],
    ['06 竖屏 Portrait', shotsMap.portrait],
  ].filter(([, b64]) => !!b64);
  if (!entries.length) return false;

  const helper = await createPageSession(cdp, { width: 1560, height: 820, mobile: false, dpr: 1 });
  try {
    const b64Out = await helper.evalJs(`(async () => {
      const items = ${JSON.stringify(entries)};
      const meta = ${JSON.stringify(meta)};
      const cols = 3, rows = Math.ceil(items.length / cols);
      const cellW = 480, cellH = 300, pad = 16, headH = 68, capH = 28;
      const W = pad + cols * (cellW + pad);
      const H = headH + pad + rows * (cellH + capH + pad);
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0f1622'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#182234'; ctx.fillRect(0, 0, W, headH);
      ctx.fillStyle = '#f6efdd'; ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
      ctx.fillText(meta.title, 20, 32);
      ctx.fillStyle = meta.passed ? '#6fe09c' : '#ff8a7a';
      ctx.font = '15px Consolas, "Microsoft YaHei", monospace';
      ctx.fillText(meta.summary, 20, 56);
      for (let i = 0; i < items.length; i++) {
        const [label, b64] = items[i];
        const col = i % cols, row = Math.floor(i / cols);
        const x = pad + col * (cellW + pad);
        const y = headH + pad + row * (cellH + capH + pad);
        ctx.fillStyle = '#141d2c'; ctx.fillRect(x, y, cellW, cellH + capH);
        ctx.strokeStyle = 'rgba(233,198,132,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, cellW - 1, cellH + capH - 1);
        const img = new Image();
        await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = 'data:image/png;base64,' + b64; });
        const scale = Math.min(cellW / img.width, cellH / img.height);
        const dw = img.width * scale, dh = img.height * scale;
        ctx.drawImage(img, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
        ctx.fillStyle = '#e9c684'; ctx.font = '14px "Microsoft YaHei", sans-serif';
        ctx.fillText(label, x + 10, y + cellH + 19);
      }
      return c.toDataURL('image/png').split(',')[1];
    })()`);
    fs.mkdirSync(path.dirname(outPngPath), { recursive: true });
    fs.writeFileSync(outPngPath, Buffer.from(b64Out, 'base64'));
    return true;
  } finally {
    await helper.close();
  }
}

function startStaticServer() {
  const hostHtml = relUrl => `<!doctype html><html><body>
<iframe id="f" src="/${relUrl}" style="width:900px;height:600px;border:0"></iframe>
<script>
const res = window.__hostQaResult = { gotReady: false, gotTranslate: false, originChecked: true, messages: [] };
const frame = document.getElementById('f');
window.addEventListener('message', e => {
  const m = e.data;
  if (!m || m.channel !== 'haqi-hanzi' || m.version !== 1) return;
  res.messages.push(m.type);
  if (m.type === 'ready') {
    res.gotReady = true;
    frame.contentWindow.postMessage({
      channel: 'haqi-hanzi', version: 1, type: 'init',
      entryId: 'qa-entry', sessionId: 'qa-session', locale: 'en', subtitleLocale: 'en', difficulty: 'normal'
    }, location.origin);
  } else if (m.type === 'translate') {
    res.gotTranslate = true;
    const translations = {}, uiTranslations = {};
    for (const t of (m.texts || [])) { translations[t] = '[EN] ' + t; uiTranslations[t] = '[UI] ' + t; }
    frame.contentWindow.postMessage({
      channel: 'haqi-hanzi', version: 1, type: 'translations',
      entryId: 'qa-entry', sessionId: 'qa-session', requestId: m.requestId,
      locale: 'en', subtitleLocale: 'en', translations, uiTranslations
    }, location.origin);
  }
});
</script></body></html>`;

  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname === '/__qa_host') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(hostHtml(url.searchParams.get('page') || ''));
      return;
    }
    const target = path.resolve(root, '.' + url.pathname);
    if (!target.startsWith(root) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' }[path.extname(target)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    res.end(fs.readFileSync(target));
  });
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

async function main() {
  const args = process.argv.slice(2);
  const opt = flag => (args.includes(flag) ? args[args.indexOf(flag) + 1] : '');
  const outDir = path.resolve(root, opt('--out') || 'tmp/hanzi-qa');
  const sheetsDir = path.join(outDir, 'sheets');
  fs.mkdirSync(sheetsDir, { recursive: true });

  const vpNames = (opt('--viewports') || 'desktop,portrait,landscape').split(',').map(s => s.trim()).filter(Boolean);
  const viewports = vpNames.map(n => {
    if (!VIEWPORT_MAP[n]) throw new Error(`Unknown viewport: ${n}`);
    return VIEWPORT_MAP[n];
  });
  const makeSheets = !args.includes('--no-sheets');
  const allowRealTrace = !args.includes('--no-trace');

  const hanziDir = path.join(root, 'hanzi');
  const allFiles = fs.readdirSync(hanziDir)
    .filter(f => /^hanzi_.*\.html$/.test(f) && f !== 'hanzi_index.html')
    .sort()
    .map(f => `hanzi/${f}`);
  const fileFilter = opt('--file');
  const pageFilter = opt('--page');
  const targets = fileFilter
    ? fileFilter.split(',').map(p => p.trim().replace(/\\/g, '/').replace(/^\//, ''))
    : pageFilter
      ? pageFilter.split(',').map(p => {
          const clean = p.trim();
          return clean.includes('/') ? clean : `hanzi/${clean.endsWith('.html') ? clean : `hanzi_${clean}.html`}`;
        })
      : allFiles;

  const exe = findBrowserExecutable(opt('--executable'));
  const { server, base } = await startStaticServer();
  const browser = await launchBrowser(exe);
  const report = [];

  try {
    for (const relUrl of targets) {
      const fullPath = path.resolve(root, relUrl);
      const fileName = path.basename(relUrl);
      if (!fs.existsSync(fullPath)) throw new Error(`Page not found: ${relUrl}`);
      const htmlBytes = fs.statSync(fullPath).size;
      const vpResults = [];
      let allShots = {};

      for (const vp of viewports) {
        const isDesktop = vp.tag === 'desktop';
        const res = await runSingleViewport(browser.cdp, base, relUrl, vp, {
          captureShots: makeSheets && (isDesktop || vp.tag === 'portrait'),
          doRealTrace: allowRealTrace && isDesktop,
        });
        if (isDesktop) allShots = { ...allShots, ...res.shots };
        if (vp.tag === 'portrait' && res.shots.intro) allShots.portrait = res.shots.finale || res.shots.intro;
        delete res.shots;
        vpResults.push(res);
      }

      const protocolCheck = await runEmbeddedProtocolCheck(browser.cdp, base, relUrl);
      const desktopRes = vpResults.find(r => r.viewport === 'desktop') || vpResults[0];
      const budget = evaluateBudget({
        htmlBytes,
        firstInteractiveMs: desktopRes?.perf?.firstInteractiveMs ?? null,
      });

      const pagePassed = vpResults.every(r => r.passed) && protocolCheck.passed && htmlBytes <= PERF_BUDGET.maxHtmlBytes;
      const id = fileName.replace(/^hanzi_|\.html$/g, '');
      const glyph = desktopRes?.introCheck?.glyph || '?';
      let sheetRel = null;

      if (makeSheets) {
        const sheetFile = path.join(sheetsDir, `hanzi_${id}_sheet.png`);
        const okSheet = await renderContactSheet(browser.cdp, {
          title: `${glyph} · ${fileName} (${(htmlBytes / 1024).toFixed(1)}KB)`,
          summary: `${pagePassed ? 'PASS' : 'WARN'} | strokes:${desktopRes?.introCheck?.strokeCount} | trace:${desktopRes?.traceResult?.mode} | proto:${protocolCheck.passed ? 'OK' : 'FAIL'} | viewports:${vpResults.map(v => `${v.viewport}:${v.passed ? 'OK' : 'FAIL'}`).join(' ')}`,
          passed: pagePassed,
        }, allShots, sheetFile);
        if (okSheet) sheetRel = `sheets/hanzi_${id}_sheet.png`;
      }

      const entry = {
        file: fileName,
        id,
        glyph,
        htmlBytes,
        sizeKb: +(htmlBytes / 1024).toFixed(1),
        passed: pagePassed,
        budget,
        protocol: protocolCheck,
        viewports: vpResults,
        sheet: sheetRel,
      };
      report.push(entry);
      console.log(`${pagePassed ? 'PASS' : 'FAIL'} ${fileName.padEnd(23)} ${glyph} ${(entry.sizeKb + 'KB').padStart(7)} proto:${protocolCheck.passed ? 'OK' : 'FAIL'} trace:${desktopRes?.traceResult?.mode || '-'} finished:${vpResults.map(v => Number(v.finished)).join('/')}`);
    }

    const summary = {
      generatedAt: new Date().toISOString(),
      total: report.length,
      passed: report.filter(r => r.passed).length,
      failed: report.filter(r => !r.passed).length,
      pages: report,
    };
    fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');

    if (makeSheets) {
      const indexHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>汉字动画视觉评审看板 (${summary.passed}/${summary.total})</title><style>body{margin:0;padding:24px;background:#0d1420;color:#f4ead6;font-family:"Microsoft YaHei",sans-serif}h1{margin:0 0 8px}p{color:#9eb0c8}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(520px,1fr));gap:18px;margin-top:20px}.card{background:#152033;border:1px solid #2b3c58;border-radius:10px;overflow:hidden}.card img{width:100%;display:block}.meta{padding:10px 14px;font-size:13px;display:flex;justify-content:space-between}.ok{color:#6fe09c}.bad{color:#ff8a7a}</style></head><body><h1>汉字动画视觉评审拼图看板</h1><p>通过 ${summary.passed} / ${summary.total} · 生成时间 ${summary.generatedAt}</p><div class="grid">${report.map(r => `<div class="card">${r.sheet ? `<img src="${r.sheet}" alt="${r.file}">` : ''}<div class="meta"><span>${r.glyph} · ${r.file} (${r.sizeKb}KB)</span><span class="${r.passed ? 'ok' : 'bad'}">${r.passed ? 'PASS' : 'FAIL'}</span></div></div>`).join('')}</div></body></html>`;
      fs.writeFileSync(path.join(outDir, 'index.html'), indexHtml, 'utf8');
    }

    console.log(`\nQA Summary: ${summary.passed}/${summary.total} passed. Report: ${path.relative(root, path.join(outDir, 'report.json'))}`);
    if (summary.failed > 0) process.exitCode = 1;
  } finally {
    await browser.close();
    await new Promise(r => server.close(r));
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
