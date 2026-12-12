// Haqi H5 protocol v1 + hanzi-runtime@2.0.0 unified bridge (standalone-safe, zero external deps).
(()=>{
const RUNTIME_VERSION='2.0.0';
const DIFFS={easy:1,normal:1,strict:1};
const normDiff=v=>{const s=typeof v==='string'?v.trim().toLowerCase():'';return DIFFS[s]?s:'';};
const readQueryDiff=()=>{
  try{
    if(typeof location==='undefined'||typeof URLSearchParams!=='function')return '';
    return normDiff(new URLSearchParams(location.search).get('difficulty'));
  }catch{return '';}
};
let context=null,written=false,writtenMode='',finished=false,serial=0,difficulty=readQueryDiff()||'normal';
const callbacks=new Map(),subCache=new Map(),uiCache=new Map(),pending=new Set(),requested=new Set(),uiNodes=new Map();
const initListeners=new Set(),events=[];
const isZh=loc=>!loc||/^zh\b/i.test(loc);
const send=data=>{
  if(context)parent.postMessage({channel:'haqi-hanzi',version:1,entryId:context.entryId,sessionId:context.sessionId,...data},context.origin);
};
const setNodeText=(el,next)=>{
  if(!el)return;
  if(el.dataset?.haqiKind==='seal'){
    const seal=el.querySelector?.('.seal');
    el.textContent=next;
    if(seal)el.prepend(seal);
    return;
  }
  if(el.dataset?.haqiKind==='tag'){
    const i1=document.createElement('i'),i2=document.createElement('i');
    el.replaceChildren(i1,document.createTextNode(next),i2);
    return;
  }
  const zhEl=el.querySelector?.('.zh');
  if(zhEl){zhEl.textContent=next;return;}
  if(el.children&&el.children.length>0&&el.childNodes){
    for(const n of el.childNodes){
      if(n.nodeType===3&&n.nodeValue&&n.nodeValue.trim()){n.nodeValue=next;return;}
    }
  }
  el.textContent=next;
};
const refreshDom=()=>{
  for(const[el,zh]of uiNodes){
    if(!el?.isConnected){uiNodes.delete(el);continue;}
    const tr=!isZh(context?.locale)&&uiCache.get(zh);
    setNodeText(el,(tr&&tr!==zh)?tr:zh);
  }
  document.querySelectorAll?.('[data-haqi-caption]')?.forEach(el=>renderCaption(el,el.dataset.haqiCaption));
};
const flushPending=()=>{
  if(!context||!pending.size)return;
  if(isZh(context.locale)&&isZh(context.subtitleLocale))return;
  const texts=[...pending];
  pending.clear();
  for(let i=0;i<texts.length;i+=100)window.haqiHanziTranslate(texts.slice(i,i+100));
};
const ensureTexts=texts=>{
  for(const t of texts){
    const s=typeof t==='string'?t.trim():'';
    if(s&&!requested.has(s))pending.add(s);
  }
  flushPending();
};
const renderCaption=(el,zh)=>{
  if(!el)return;
  if(el.dataset)el.dataset.haqiCaption=zh||'';
  let sub=el.querySelector?.('.haqi-sub-trans');
  if(!zh||isZh(context?.subtitleLocale||context?.locale)){sub?.remove?.();return;}
  const tr=subCache.get(zh);
  if(!tr||tr===zh){sub?.remove?.();ensureTexts([zh]);return;}
  if(!sub){
    sub=document.createElement('span');
    sub.className='haqi-sub-trans';
    const host=el.querySelector?.('#capText')||el;
    if(host!==el&&host.parentNode===el)host.insertAdjacentElement('afterend',sub);
    else el.appendChild(sub);
  }
  sub.textContent=tr;
};
const trackUi=(el,zh,kind='')=>{
  if(!el||!zh)return;
  if(kind&&el.dataset)el.dataset.haqiKind=kind;
  uiNodes.set(el,zh);
  ensureTexts([zh]);
};
const DEFAULT_SEL='#start,#replay,#mute,#pause,#demo,#action,#playMode option,#voice,#strokeDemo,#retry,#progress li,#seasonBar button,#moodBar button,#note,.introBottom .mean,.introBottom .sub,.introBottom .meta,.heading .eyebrow,.heading h1,.heading .deck,.edition,.colophon,#glyphLabel,#targets .svg-label';
const LEAF_SEL='#prompt,#prompt-text,#act-btn,#hud-label,#stroke-counter,#fact-note,.intro-sub,.start-btn,.mini-btn,.w-desc';
const extractText=el=>{
  const z=el.querySelector?.('.zh');
  if(z)return (z.textContent||'').trim();
  if(el.children&&el.children.length>0&&el.childNodes){
    for(const n of el.childNodes){
      if(n.nodeType===3&&n.nodeValue&&n.nodeValue.trim())return n.nodeValue.trim();
    }
  }
  return (el.textContent||'').trim();
};
const scanStatic=()=>{
  if(!document.body)return;
  const metaSel=document.querySelector?.('meta[name="haqi-hanzi-selectors"]')?.content||'';
  const customSel=typeof window.HAQI_HANZI_SELECTORS==='string'?window.HAQI_HANZI_SELECTORS:metaSel;
  const sel=customSel?`${DEFAULT_SEL},${customSel}`:DEFAULT_SEL;
  document.querySelectorAll(sel).forEach(el=>{
    if(uiNodes.has(el))return;
    const zh=extractText(el);
    if(zh)trackUi(el,zh);
  });
  document.querySelectorAll(LEAF_SEL).forEach(el=>{
    if(uiNodes.has(el)||(el.children&&el.children.length))return;
    const zh=(el.textContent||'').trim();
    if(zh)trackUi(el,zh);
  });
  document.querySelectorAll('#brand,.brand').forEach(el=>{
    if(uiNodes.has(el))return;
    const clone=el.cloneNode(true);
    clone.querySelector?.('.seal')?.remove();
    const zh=(clone.textContent||'').trim();
    if(zh)trackUi(el,zh,'seal');
  });
  document.querySelectorAll('.introTop .tag,.tag').forEach(el=>{
    if(uiNodes.has(el))return;
    const zh=(el.textContent||'').trim();
    if(zh)trackUi(el,zh,'tag');
  });
  refreshDom();
};
if(document.readyState==='loading')addEventListener('DOMContentLoaded',scanStatic,{once:true});else scanStatic();

const getConfig=()=>({
  version:RUNTIME_VERSION,
  locale:context?.locale||'zh-CN',
  subtitleLocale:context?.subtitleLocale||context?.locale||'zh-CN',
  difficulty,
  entryId:context?.entryId||'',
  sessionId:context?.sessionId||'',
  embedded:parent!==window,
  connected:!!context,
});
window.haqiHanziConfig=getConfig;
window.haqiHanziDismiss=()=>send({type:'dismiss'});
window.haqiHanziOnInit=fn=>{
  if(typeof fn==='function'){initListeners.add(fn);if(context)try{fn(getConfig());}catch{}}
  return ()=>initListeners.delete(fn);
};
const sendWritten=()=>send(writtenMode?{type:'written',mode:writtenMode}:{type:'written'});
window.haqiHanziWritten=mode=>{
  written=true;
  // Older stories sometimes pass a glyph id or metadata here.
  writtenMode=['manual','assisted','demo'].includes(mode)?mode:'';
  if(!events.includes('written'))events.push('written');
  sendWritten();
};
window.haqiHanziComplete=()=>{
  if(!written)window.haqiHanziWritten();
  finished=true;
  if(!events.includes('completed'))events.push('completed');
  send({type:'completed'});
};
window.haqiHanziProgress=detail=>{
  if(!detail||typeof detail!=='object')return;
  const payload={type:'progress',difficulty,...detail};
  events.push(payload);
  send(payload);
};
window.haqiHanziResetEvents=()=>{events.length=0;written=false;writtenMode='';finished=false;};
window.haqiHanziPrefetch=texts=>ensureTexts(Array.isArray(texts)?texts:[texts]);
window.haqiHanziUi=(zh,el)=>{
  if(zh&&typeof zh==='object'){
    el=zh;
    const s=(el.textContent||'').trim();
    if(!s)return '';
    trackUi(el,s);
    const tr=!isZh(context?.locale)&&uiCache.get(s);
    const val=(tr&&tr!==s)?tr:s;
    el.textContent=val;
    return val;
  }
  const s=typeof zh==='string'?zh.trim():'';
  if(!s)return zh;
  if(el)trackUi(el,s);else ensureTexts([s]);
  const tr=!isZh(context?.locale)&&uiCache.get(s);
  return(tr&&tr!==s)?tr:zh;
};
window.haqiHanziCaption=(el,zh)=>{
  if(typeof el==='string'){
    const box=document.getElementById?.('caption');
    const zhEl=box?.querySelector?.('.zh');
    const secondary=box?.querySelector?.('.sub');
    if(!box||!zhEl)return;
    zhEl.innerHTML=el;
    box.classList?.toggle('show',!!el);
    if(secondary)secondary.hidden=true;
    const s=(zhEl.textContent||'').trim();
    if(s)ensureTexts([s]);
    renderCaption(zhEl,s);
    return;
  }
  const s=typeof zh==='string'?zh.trim():'';
  if(s)ensureTexts([s]);
  renderCaption(el,s);
};
window.haqiHanziTranslate=texts=>new Promise(resolve=>{
  const list=(Array.isArray(texts)?texts:[]).map(t=>typeof t==='string'?t.trim():'').filter(Boolean);
  if(!context||!list.length){resolve({});return;}
  const requestId=String(++serial);
  // Missing entries also count as answered. Rendering the Chinese fallback
  // must not trigger another lookup on every host response.
  for(const s of list)requested.add(s);
  const timer=setTimeout(()=>{callbacks.delete(requestId);for(const s of list)requested.delete(s);resolve({});},1500);
  callbacks.set(requestId,msg=>{
    clearTimeout(timer);
    if(!msg){resolve({});return;}
    const sub=msg?.translations||{},ui=msg?.uiTranslations||sub;
    for(const[k,v]of Object.entries(sub))if(typeof v==='string'&&v.trim())subCache.set(k,v.trim());
    for(const[k,v]of Object.entries(ui))if(typeof v==='string'&&v.trim())uiCache.set(k,v.trim());
    refreshDom();
    resolve(sub);
  });
  send({type:'translate',requestId,texts:list});
});
addEventListener('message',event=>{
  const m=event.data;
  if(event.source!==parent||parent===window||m?.channel!=='haqi-hanzi'||m.version!==1)return;
  if(m.type==='init'&&typeof m.sessionId==='string'&&typeof m.entryId==='string'){
    if(document.referrer&&event.origin!==new URL(document.referrer).origin)return;
    if(context&&(context.locale!==m.locale||context.subtitleLocale!==m.subtitleLocale||context.sessionId!==m.sessionId||context.entryId!==m.entryId)){
      for(const s of requested)pending.add(s);
      for(const callback of callbacks.values())callback(null);
      callbacks.clear();requested.clear();uiCache.clear();subCache.clear();
    }
    context={...m,origin:event.origin};
    const d=normDiff(m.difficulty);
    if(d)difficulty=d;
    scanStatic();
    flushPending();
    refreshDom();
    for(const fn of initListeners)try{fn(getConfig());}catch{}
    if(written)sendWritten();
    if(finished)send({type:'completed'});
  }else if(context&&event.origin===context.origin&&m.sessionId===context.sessionId&&m.type==='translations'){
    callbacks.get(m.requestId)?.(m);
    callbacks.delete(m.requestId);
  }
});
if(parent!==window)parent.postMessage({channel:'haqi-hanzi',version:1,type:'ready'},'*');

// Unified debug interface (window.__hanzi) + lightweight performance sampler (A3/A9/D3).
const perfSamples=[];
let customProvider=null;
let perfLast=0,perfDropped=0,perfFrames=0,perfRaf=null,firstInteractiveMs=null;
const perfStart=typeof performance!=='undefined'&&performance.now?performance.now():0;
const markInteractive=()=>{
  if(firstInteractiveMs===null&&typeof performance!=='undefined'&&performance.now){
    firstInteractiveMs=Math.round(performance.now()-perfStart);
  }
};
const stopPerfLoop=()=>{
  if(perfRaf!==null&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(perfRaf);
  perfRaf=null;perfLast=0;
};
const startPerfLoop=()=>{
  if(customProvider?.perf||document.hidden||perfRaf!==null||typeof requestAnimationFrame!=='function'||typeof performance==='undefined')return;
  const step=now=>{
    perfRaf=null;
    if(document.hidden||customProvider?.perf){perfLast=0;return;}
    if(perfLast>0){
      const dt=now-perfLast;
      if(dt>0&&dt<500){
        perfFrames++;
        if(dt>25)perfDropped++;
        if(perfSamples.length>=120)perfSamples.shift();
        perfSamples.push(dt);
      }
    }
    perfLast=now;
    perfRaf=requestAnimationFrame(step);
  };
  perfRaf=requestAnimationFrame(step);
};
if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){
  if(document.readyState==='loading')addEventListener('DOMContentLoaded',()=>{markInteractive();startPerfLoop();},{once:true});
  else{markInteractive();startPerfLoop();}
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stopPerfLoop();
    else startPerfLoop();
  });
  addEventListener('pagehide',stopPerfLoop);
  addEventListener('pageshow',startPerfLoop);
}
const getPerf=()=>{
  if(!perfSamples.length)return{fps:0,avgFrameMs:0,p95FrameMs:0,frames:perfFrames,droppedFrames:perfDropped,firstInteractiveMs};
  const sorted=perfSamples.slice().sort((a,b)=>a-b);
  const avg=perfSamples.reduce((a,b)=>a+b,0)/perfSamples.length;
  const p95=sorted[Math.min(sorted.length-1,Math.floor(sorted.length*0.95))];
  return{fps:+(1000/avg).toFixed(1),avgFrameMs:+avg.toFixed(2),p95FrameMs:+p95.toFixed(2),frames:perfFrames,droppedFrames:perfDropped,firstInteractiveMs};
};

const LEGACY_KEYS=['__sun','__chuan','__shou','__quan','__da','__er','__guang','__guo','__huo','__jing','__kou','__li','__men','__ming','__mu','__mueye','__ren','__ri','__sen','__shan','__shang','__shi','__shui','__tian','__tianSky','__tu','__wu','__wuDance','__xi','__xia','__xiao','__xin','__you','__yu','__yue','__yun','__zhi','__zhiPeak','__zhong'];
window.__hanziRegister=provider=>{
  customProvider=provider||null;
  if(customProvider?.perf)stopPerfLoop();
  else startPerfLoop();
};
const findLegacy=()=>{
  for(const k of LEGACY_KEYS)if(window[k]&&typeof window[k]==='object')return window[k];
  return null;
};
const classifyStroke=pts=>{
  if(!Array.isArray(pts)||pts.length<2)return '点';
  const p0=pts[0],p1=pts[pts.length-1];
  const dx=p1[0]-p0[0],dy=p1[1]-p0[1],len=Math.hypot(dx,dy);
  const ys=pts.map(p=>p[1]),xs=pts.map(p=>p[0]);
  const span=Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
  // Detect orientation: MMAH uses y-up (start higher y than end for downstrokes), canvas uses y-down
  let turns=0,lastA=null;
  for(let i=1;i<pts.length;i++){
    const a=Math.atan2(pts[i][1]-pts[i-1][1],pts[i][0]-pts[i-1][0]);
    if(lastA!==null){let d=Math.abs(a-lastA);if(d>Math.PI)d=2*Math.PI-d;if(d>0.95)turns++;}
    lastA=a;
  }
  if(span<18&&len<18)return '点';
  if(turns>=1)return Math.abs(dx)>=Math.abs(dy)*0.55?'折':'钩';
  const r=Math.abs(dy)/(Math.abs(dx)+1e-5);
  if(r<0.38)return '横';
  if(r>2.4)return '竖';
  return dx<0?'撇':'捺';
};
const getMedians=()=>{
  if(customProvider?.medians)return customProvider.medians;
  const leg=findLegacy();
  if(!leg)return [];
  if(Array.isArray(leg.medians)&&leg.medians.length)return leg.medians;
  if(Array.isArray(leg.tracePoints)&&leg.tracePoints.length)return leg.tracePoints;
  if(Array.isArray(window.__wuApi?.medians))return window.__wuApi.medians;
  if(Array.isArray(leg.STROKES)&&leg.STROKES.length&&leg.STROKES[0]?.pts)return leg.STROKES.map(s=>s.pts);
  if(Array.isArray(leg.strokes)&&leg.strokes.length&&Array.isArray(leg.strokes[0]))return leg.strokes;
  return [];
};
const getStrokes=()=>{
  if(customProvider?.strokes)return customProvider.strokes;
  const leg=findLegacy();
  if(!leg)return [];
  return leg.strokes||leg.STROKES||window.__wuApi?.medians||[];
};
const getStrokeNames=()=>{
  if(customProvider?.strokeNames)return customProvider.strokeNames;
  const leg=findLegacy();
  if(Array.isArray(leg?.strokeNames)&&leg.strokeNames.length)return leg.strokeNames;
  if(Array.isArray(leg?.STROKES)&&leg.STROKES[0]?.name)return leg.STROKES.map(s=>s.name);
  const meds=getMedians();
  return meds.map(classifyStroke);
};
const toScreenFn=(wx,wy,px)=>{
  if(typeof customProvider?.toScreen==='function')return customProvider.toScreen(wx,wy,px);
  const leg=findLegacy();
  if(typeof leg?.toScreen==='function')return leg.toScreen(wx,wy,px);
  if(typeof leg?.localToScreen==='function')return leg.localToScreen(wx,wy);
  if(typeof window.__wuApi?.localToScreen==='function')return window.__wuApi.localToScreen(wx,wy);
  return {x:wx,y:wy};
};
const strokeScreenPoints=idx=>{
  if(typeof customProvider?.strokeScreenPoints==='function')return customProvider.strokeScreenPoints(idx);
  const leg=findLegacy();
  if(!leg)return [];
  if(typeof leg.strokePts==='function')return leg.strokePts(idx)||[];
  if(Array.isArray(leg.tracePoints)&&leg.tracePoints[idx]&&typeof leg.localToScreen==='function'){
    return leg.tracePoints[idx].map(([x,y])=>leg.localToScreen(x,y));
  }
  if(Array.isArray(leg.medians)&&leg.medians[idx]){
    const pts=leg.medians[idx];
    if(typeof leg.mmahToWorld==='function'&&typeof leg.toScreen==='function'){
      return pts.map(([x,y])=>{const w=leg.mmahToWorld(x,y);return leg.toScreen(w.x,w.y);});
    }
    if(typeof leg.localToScreen==='function'){
      const isMmah=pts.some(([x,y])=>x>120||y>120);
      return pts.map(([x,y])=>isMmah?leg.localToScreen(x/10.24,(900-y)/10.24):leg.localToScreen(x,y));
    }
  }
  if(Array.isArray(window.__wuApi?.medians)&&window.__wuApi.medians[idx]){
    return window.__wuApi.medians[idx].map(([x,y])=>window.__wuApi.localToScreen(x,y));
  }
  if(Array.isArray(leg.STROKES)&&leg.STROKES[idx]?.pts&&typeof leg.glyphToScreen==='function'){
    return leg.STROKES[idx].pts.map(([x,y])=>leg.glyphToScreen(x,y));
  }
  if(Array.isArray(leg.strokes)&&Array.isArray(leg.strokes[idx])&&typeof leg.localToScreen==='function'){
    return leg.strokes[idx].map(([x,y])=>leg.localToScreen(x,y));
  }
  return [];
};
const pageId=()=>{
  if(customProvider?.id)return customProvider.id;
  try{
    if(typeof location!=='undefined'){
      const m=location.pathname.match(/hanzi_([a-z0-9_]+)\.html/i);
      if(m)return m[1];
    }
  }catch{}
  return '';
};
const pageGlyph=()=>{
  if(customProvider?.glyph)return customProvider.glyph;
  const t=typeof document!=='undefined'?document.title||'':'';
  const m=t.match(/[\u3400-\u9fff]/);
  return m?m[0]:'';
};
window.__hanzi={
  version:RUNTIME_VERSION,
  get id(){return pageId();},
  get glyph(){return pageGlyph();},
  get scene(){
    if(customProvider&&'scene'in customProvider)return customProvider.scene;
    const leg=findLegacy();
    if(leg&&typeof leg.scene==='string')return leg.scene;
    if(typeof leg?.getState==='function')return leg.getState()?.sceneName||'';
    if(typeof leg?.state?.sceneIdx==='number')return `scene_${leg.state.sceneIdx}`;
    if(typeof window.hanziStoryState==='function')return `phase_${window.hanziStoryState().phase}`;
    return document.body?.dataset?.scene||'intro';
  },
  get finished(){
    if(customProvider&&'finished'in customProvider)return !!customProvider.finished;
    const leg=findLegacy();
    return !!(leg?.finished||finished);
  },
  get written(){return written||!!findLegacy()?.state?.writtenDone;},
  get writtenMode(){return writtenMode;},
  get paused(){
    if(customProvider&&'paused'in customProvider)return !!customProvider.paused;
    const leg=findLegacy();
    return !!leg?.paused;
  },
  get muted(){
    if(customProvider&&'muted'in customProvider)return !!customProvider.muted;
    const leg=findLegacy();
    return !!leg?.muted;
  },
  get strokes(){return getStrokes();},
  get medians(){return getMedians();},
  get strokeNames(){return getStrokeNames();},
  get state(){return customProvider?.state??findLegacy()?.state??null;},
  get events(){return events.slice();},
  get config(){return getConfig();},
  get perf(){return customProvider?.perf??getPerf();},
  toScreen:toScreenFn,
  strokeScreenPoints,
  completeCurrentStroke(){
    if(typeof customProvider?.completeCurrentStroke==='function')return customProvider.completeCurrentStroke();
    const leg=findLegacy();
    if(typeof leg?.completeCurrentStroke==='function')return leg.completeCurrentStroke();
    return false;
  },
};
})();
