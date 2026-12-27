// 里 (lǐ) — one gesture: go further in. Valley, village, house, hands, walnut, and home again.
import { 里 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { createWalnut, drawNest } from './li_walnut_world.mjs';

// 裏: makemeahanzi@bddc96d. Strokes 3-9 are 里, wrapped by the two halves of 衣.
const LINING = ["M 464 810 Q 488 791 514 768 Q 527 756 543 758 Q 553 759 557 772 Q 561 787 550 815 Q 544 831 516 843 Q 446 861 436 855 Q 432 851 433 839 Q 437 829 464 810 Z", "M 208 689 Q 189 688 203 671 Q 216 658 234 652 Q 253 648 269 651 Q 447 702 766 702 Q 784 702 803 701 Q 822 701 827 710 Q 831 720 816 734 Q 767 773 730 764 Q 618 742 208 689 Z", "M 319 619 Q 309 623 293 623 Q 281 624 279 620 Q 273 613 283 599 Q 310 554 332 479 Q 336 455 352 442 Q 371 423 374 438 Q 375 442 375 447 L 374 470 Q 362 527 349 584 C 343 612 343 612 319 619 Z", "M 634 472 L 635 471 Q 639 456 652 457 Q 670 460 698 514 Q 714 565 751 593 Q 770 609 755 625 Q 737 641 688 668 Q 675 677 608 663 Q 502 651 427 636 Q 364 626 319 619 C 289 614 320 577 349 584 Q 352 584 356 585 Q 398 598 471 608 L 511 614 Q 637 635 658 623 Q 665 619 660 598 Q 645 520 635 501 C 627 481 627 481 634 472 Z", "M 531 537 Q 565 543 597 546 Q 615 547 608 558 Q 601 570 581 574 Q 563 577 532 569 L 484 558 Q 441 549 402 541 Q 389 540 404 527 Q 414 520 433 522 Q 458 526 484 529 L 531 537 Z", "M 528 462 Q 585 469 634 472 C 664 474 663 491 635 501 Q 625 511 529 493 L 485 486 Q 427 479 374 470 C 344 465 345 445 375 447 Q 384 447 485 457 L 528 462 Z", "M 524 348 L 524 386 L 526 423 Q 526 444 528 462 L 529 493 L 531 537 L 532 569 Q 533 570 533 572 Q 540 588 531 597 Q 521 607 511 614 C 487 632 457 635 471 608 Q 474 602 478 595 Q 481 583 484 558 L 484 529 Q 484 513 485 486 L 485 457 Q 485 438 485 415 L 485 382 Q 485 364 485 342 C 485 312 524 318 524 348 Z", "M 524 386 Q 587 395 642 399 Q 663 400 656 413 Q 649 426 626 433 Q 599 439 526 423 L 485 415 Q 410 405 343 395 Q 328 392 345 378 Q 360 366 390 370 Q 439 377 485 382 L 524 386 Z", "M 472 308 Q 556 321 776 321 Q 794 321 798 329 Q 804 339 789 352 Q 740 386 709 379 Q 639 366 524 348 L 485 342 Q 367 329 227 312 Q 208 311 222 295 Q 235 282 251 277 Q 270 273 284 276 Q 348 294 421 303 L 472 308 Z", "M 479 271 Q 479 272 480 272 Q 490 279 490 288 Q 489 298 472 308 C 448 326 435 329 421 303 Q 373 204 110 66 Q 91 56 113 55 Q 194 52 360 173 L 391 198 Q 400 205 409 213 Q 437 238 457 254 L 479 271 Z", "M 360 173 Q 378 124 368 69 Q 361 41 348 27 Q 335 8 342 -14 Q 349 -45 366 -57 Q 376 -64 388 -48 Q 422 -14 533 67 Q 552 79 554 86 Q 557 99 536 90 Q 496 74 452 57 Q 427 44 417 50 Q 410 57 411 80 Q 415 137 420 151 Q 424 170 412 181 Q 402 191 391 198 C 367 215 351 201 360 173 Z", "M 597 193 Q 708 245 725 249 Q 744 253 738 270 Q 729 286 710 302 Q 692 317 682 316 Q 672 316 673 305 Q 673 280 621 239 Q 600 223 580 205 C 558 185 570 180 597 193 Z", "M 580 205 Q 511 269 479 271 C 450 278 432 271 457 254 Q 532 203 611 124 Q 728 12 785 10 Q 860 14 921 30 Q 955 37 952 46 Q 951 50 916 59 Q 889 66 858 72 Q 714 108 635 165 Q 616 178 597 193 L 580 205 Z"];
const T = {
  open: '离家一千里的地方，有一片山。', valley: '山里，有一个村子。', house: '村里，有一间屋子。', room: '屋里，坐着一位老人。', hands: '手里，捧着一颗核桃。', nut: '核桃里，是他的家乡。',
  craft: '他是刻核桃的人。离家六十年，他把家乡一点一点，刻进了核桃里。',
  blank: '只有自己家的窗，他一直没有刻。他怕里面没有人。',
  boat: '《核舟记》里写过，明代有人在桃核上刻了一条船，八扇小窗，都能打开。',
  cut: '今天，他拿起了刻刀。', lit: '窗开了。灯，还亮着。',
  child: '家里，坐着一个孩子。那是小时候的他。', again: '孩子手里，也捧着一颗核桃。', out: '他走了一千里。可是家，一直在他手里。',
  bronze: '金文的“里”，上面是“田”，下面是“土”。', seal: '《说文解字》说：“里，居也。从田从土。”有田，有土，就有人住下来。', coat: '里面的“里”，从前写成“裏”：一件“衣”，中间包着一个“里”。它本来说的是衣服的里子。', now: '后来，两个字合成了一个。家乡是“里”，里面也是“里”。',
  write: '他在窗边刻下这个字。先刻上面，再一竖到底，最后两横，稳稳托住。', done: '里。家乡的里，里面的里。',
  wIn: '里面：核桃里面，藏着一个家。', wHome: '家里：家里的灯，给他留着。', wFar: '千里：千里之外，也有人想着你。',
  end1: '那盏灯里，还有没有更小的家？', end2: '你再往里走走看。',
  goHint: '按住向上拖，往里走；向下拖，往外走', cutHint: '在窗上来回刮，把木头刻开', playHint: '上下拖动，一直往里走，或者一直往外走', goOne: '往里走', cutOne: '刻开它',
};
const TITLE = '核桃里的家', SUB = '山里有村，村里有屋，屋里有人，手里有一个家。', NOTE = '刻核桃的老人是虚构的。《核舟记》刻的是桃核。“里”“裏”的说法见《说文解字》。古文字为公版摹本，没有找到可靠的甲骨文。';
const SCENES = [['sOpen', '千里'], ['sIn', '往里走'], ['sCarve', '刻窗'], ['sHome', '家里'], ['sGlyph', '古字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '还在里面']];

export const meta = {
  id: 'li_inside', glyph: '里', pinyin: 'lǐ', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_li_inside.html',
  theme: { bg: '#1c0d07', paper: '#f6e3c4', accent: '#ffc062', accentHi: '#fff0d2', cinnabar: '#b8452f', ink: '#ffd890' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'silk', strokeNames: ['竖', '横折', '横', '横', '竖', '横', '横'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', '里面', '家里', '千里', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#ffc062}#intro .pinyin{color:#f6e3c4;font-style:normal;letter-spacing:.2em}#intro .mean{color:#f6e3c4;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#f6e3c4}.introBottom .meta,body #note{color:#f6e3c4}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#f6e3c4;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #1c0d07,0 0 5px #1c0d07,0 0 16px #1c0d07,0 0 34px #1c0d07}
.haqi-sub-trans{color:#f6e3c4;text-shadow:0 0 6px #1c0d07}
body.writing #caption{background:#1c0d07b0;border:0;border-radius:0}
.startRow #start,#caption #action{color:#f6e3c4;background:#1c0d07b0;border:1px solid #f6e3c466;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#ffc06222}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#f6e3c4;border-radius:0}
.startRow #playMode{border-color:#f6e3c466}#playMode option{color:#1c0d07;background:#fff}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#f6e3c466}
#progress li,#progress li.on,#progress li:hover,#brand{color:#f6e3c4;text-shadow:0 0 3px #1c0d07,0 0 8px #1c0d07}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#f6e3c4;opacity:.2}#progress li::before,#progress li.done::before{background:#f6e3c4;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#ffc062;box-shadow:none;transform:scale(1.5)}
#hint{background:#1c0d07d9;border:0;border-radius:99px;color:#f6e3c4;text-shadow:0 0 10px #1c0d07,0 0 3px #1c0d07}#hint span{letter-spacing:.2em}`,
};

const KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif', BASE = { z: 0, open: 0, chips: null, board: 0, shape: null, lit: 0, lamp: 1, word: null, wordA: 0, words: false };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const STEP = [130.81, 164.81, 196, 220, 261.63, 329.63, 392, 440];

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0, shapes = {};
  const wood = (h, e = 0) => `rgb(${Math.round(h * 255)},${Math.round(e * 255)},0)`;
  if (live) {
    for (const k of ['bronze', 'seal']) { const f = ancientForm(里[k]); shapes[k] = g => drawAncient(g, f, 50, 50, 100, wood(.95, .55)); }
    const glyph = (paths, colour) => g => { g.save(); g.translate(0, 88); g.scale(.0977, -.0977); paths.forEach((p, i) => { g.fillStyle = colour(i); g.fill(p); }); g.restore(); };
    shapes.now = glyph(strokes.map(d => new Path2D(d)), () => wood(.95, .55)); shapes.coat = glyph(LINING.map(d => new Path2D(d)), i => i > 1 && i < 9 ? wood(.95, .85) : wood(.92, 0));
  }
  let B = null;
  const initial = () => ({ ...BASE, begun: false, hand: null, sun: [-.5, -.6], t: 0 });
  const view = ctx => { const { sw, sh } = ctx.camera, tall = ctx.portrait, mid = tall ? .42 : .46, u = Math.min(sh / 2.45, sw / (tall ? 1.75 : 3)); return { sw, sh, tall, mid, u, hx: sw / 2 / u, hy: sh * (1 - mid) / u }; };
  const enter = (ctx, look = {}) => Object.assign(ctx.state, BASE, { begun: true, hand: null }, look);
  const go = (ctx, tk, ms, aim, ez = smooth) => { const o = ctx.state, was = {}; for (const k in aim) was[k] = o[k]; return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 700) : ms, t => { for (const k in aim) o[k] = lerp(was[k], aim[k], t); }, tk, ez); };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const ask = (ctx, hint, label, fn) => { if (ctx.flags.AUTO) return; ctx.mode('interact'); ctx.hint(hint); if (label) ctx.action(label, fn); };
  const rest = ctx => { ctx.action(null); ctx.hint(null); ctx.mode(null); };
  const wait = async (ctx, tk) => ((await ctx.frame(tk)) ?? 50) * (ctx.flags.FAST < 1 ? 6 : 1);
  const chord = (ctx, notes, vol = .045) => { for (const n of notes) ctx.sound.bell(n, vol); };
  const hand = (ctx, ev) => { const w = ctx.state, p = ev.screen; if (ev.type === 'down' && p) w.hand = { x: p.x, y: p.y, lx: p.x, ly: p.y }; else if (ev.type === 'move' && p && w.hand) Object.assign(w.hand, { x: p.x, y: p.y }); else if (ev.type === 'up' || ev.type === 'cancel') w.hand = null; };
  const pull = (ctx) => { const w = ctx.state, h = w.hand; if (!h) return 0; const d = (h.ly - h.y) / (ctx.camera.sh * .42); h.ly = h.y; h.lx = h.x; return d; };

  // Pull yourself one place further in; let go early and it settles back.
  const inward = async (ctx, tk, goal) => {
    const w = ctx.state, from = goal - 1; let help = ctx.flags.AUTO, held = null; ask(ctx, T.goHint, T.goOne, () => { help = true; });
    while (w.z < goal) { const dt = await wait(ctx, tk); if (help) { await go(ctx, tk, 2300 * (goal - w.z) + 300, { z: goal }); break; } if (w.hand) { held = w.hand; w.z = clamp(w.z + pull(ctx), from - .25, goal); if (w.z > goal - .04) w.z = goal; } else if (held || w.z !== from) { held = null; const near = w.z > from + .55 ? goal : from; w.z += (near - w.z) * Math.min(1, dt / 260); if (Math.abs(near - w.z) < .006) w.z = near; } }
    rest(ctx); ctx.sound.pluck(STEP[(goal - 1) % 8], .09, 1.4);
  };
  const fresh = () => Array.from({ length: 63 }, () => ({ t: 0, off: false }));
  const carve = async (ctx, tk) => {
    const w = ctx.state; let help = ctx.flags.AUTO, tick = 0, n = 0; ask(ctx, T.cutHint, T.cutOne, () => { help = true; });
    const chip = i => { if (w.chips[i] && !w.chips[i].off) { w.chips[i].off = true; n++; if (n % 3 === 0) ctx.sound.pluck(500 + 40 * (n % 7), .025, .08); } };
    for (;;) {
      const dt = await wait(ctx, tk), v = view(ctx), W = v.hx * 1.06 * .17 + .06, H = v.hy * 1.06 * .17 + .05; if (help) { tick += dt; while (tick > 45 && n < 63) { tick -= 45; const i = (n * 23) % 63; chip(i); if (n < 63 && w.chips[i].off) { const j = w.chips.findIndex(c => !c.off); if (j >= 0) chip(j); } } }
      else if (w.hand) { const h = w.hand, steps = 8; for (let s = 0; s <= steps; s++) { const x = (lerp(h.lx, h.x, s / steps) - v.sw / 2) / v.u - .02, y = (lerp(h.ly, h.y, s / steps) - v.sh * v.mid) / v.u - .16; for (let i = 0; i < 63; i++) { const cx = -W + (i % 9 + .5) * W * 2 / 9, cy = -H + (Math.floor(i / 9) + .5) * H * 2 / 7; if (Math.hypot(cx - x, cy - y) < .065) chip(i); } } h.lx = h.x; h.ly = h.y; }
      for (const c of w.chips) if (c.off && c.t < 1) c.t = Math.min(1, c.t + dt / 520); if (n >= 54) for (let i = 0; i < 63; i++) chip(i); if (w.chips.every(c => c.t >= 1)) break;
    }
    rest(ctx);
  };

  function paintWord(ctx, g) { const w = ctx.state; if (!w.word || w.wordA < .01) return; const { sw, sh } = ctx.camera, tall = ctx.portrait, z = tall ? sw * .12 : Math.min(sw * .055, sh * .1), n = w.word.length; g.save(); g.font = `${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = w.wordA; g.shadowColor = '#1c0d07'; g.shadowBlur = 16; [...w.word].forEach((c, i) => { g.fillStyle = c === '里' ? '#ffc062' : '#fff0d2'; g.fillText(c, sw / 2 + (i - (n - 1) / 2) * z * 1.25, sh * (tall ? .73 : .70)); g.fillText(c, sw / 2 + (i - (n - 1) / 2) * z * 1.25, sh * (tall ? .73 : .70)); }); g.restore(); }
  function paint(ctx, g) {
    const w = ctx.state, v = view(ctx); g.save(); const intro = !w.begun; g.translate(v.sw / 2, v.sh * (intro ? v.tall ? .33 : .32 : v.mid)); g.scale(v.u * (intro ? .72 : 1), v.u * (intro ? .72 : 1));
    if (w.board < 1) drawNest(g, w.z, v, w);
    if (w.board > .001) { g.globalAlpha = w.board; g.fillStyle = wood(.44); g.fillRect(-v.hx * 1.3, -v.hy * 1.3, v.hx * 2.6, v.hy * 2.6); g.strokeStyle = wood(.62); g.lineWidth = .05; g.strokeRect(-v.hx * .93, -v.hy * .80, v.hx * 1.86, v.hy * 1.62); g.strokeStyle = wood(.30); g.lineWidth = .012; g.strokeRect(-v.hx * .88, -v.hy * .75, v.hx * 1.76, v.hy * 1.52); if (w.shape && w.lit > .01) { const s = v.tall ? .0115 : .0122; g.globalAlpha = w.board * w.lit; g.scale(s, s); g.translate(-50, -52); shapes[w.shape](g); } }
    g.restore();
  }

  return {
    ...meta, seed: 919,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { if (live) B ||= createWalnut(); return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    draw(ctx, clock) {
      if (!live) return; const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, stage = ctx.writeStage, still = ctx.flags.reduceMotion; w.t = still ? 0 : clock / 1000;
      if (!w.begun && !stage.entered) Object.assign(w, { z: still ? 3 : 3 + .12 * Math.sin(clock / 2600), board: 0, open: 1 });
      if (stage.gl) { stage.boardAlpha = 0; const c = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: c.x, cy: c.y, s: stage.gl.s / ctx.camera.cv.k }); if (stage.entered && !w.words) { if (!w.begun) enter(ctx); Object.assign(w, { board: 1, shape: null }); } }
      const aim = w.hand ? [clamp(w.hand.x / sw, 0, 1) - .5, clamp(w.hand.y / sh, 0, 1) - .75] : [-.5 + .08 * Math.sin(w.t * .3), -.6], m = Math.hypot(...aim) || 1; w.sun = [lerp(w.sun[0], aim[0] / m * .78, .05), lerp(w.sun[1], aim[1] / m * .78, .05)];
      paint(ctx, B.begin(sw, sh, dpr)); if (B.live) { B.render({ sun: w.sun, depth: w.board > .5 ? 0 : w.z, x: 0, y: 0, lamp: w.lamp }, w.t); g.drawImage(B.canvas, 0, 0, sw, sh); } else B.flat(g, sw, sh);
      const y0 = w.begun ? .74 : .52, q = g.createLinearGradient(0, sh * y0, 0, sh); q.addColorStop(0, '#1c0d0700'); q.addColorStop(.36, '#1c0d07cc'); q.addColorStop(1, '#1c0d07f4'); g.fillStyle = q; g.fillRect(0, sh * y0, sw, sh * (1 - y0)); const u = g.createLinearGradient(0, 0, 0, sh * .13); u.addColorStop(0, '#1c0d07e8'); u.addColorStop(1, '#1c0d0700'); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .13); paintWord(ctx, g);
    },
    scenes: [
      { id: 'sOpen', label: '千里', async enter(ctx, tk) { const w = enter(ctx, { z: -.55 }); w.chips = fresh(); ctx.sound.wind(4, .05, 400); ctx.bg(go(ctx, tk, 5200, { z: 0 })); await say(ctx, tk, '千里', T.open, 1900); }, async done(ctx) { enter(ctx, { chips: fresh() }); } },
      { id: 'sIn', label: '往里走', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, { chips: fresh() }); await say(ctx, tk, '往里走', T.valley, 300); for (const [z, text] of [[1, T.house], [2, T.room], [3, T.hands], [4, T.nut]]) { await inward(ctx, tk, z); await say(ctx, tk, '往里走', text, z === 4 ? 1500 : 300); }
      }, async done(ctx) { enter(ctx, { z: 4, chips: fresh() }); } },
      { id: 'sCarve', label: '刻窗', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { z: 4, chips: fresh() }); ctx.bg(go(ctx, tk, 3600, { z: 2 })); await say(ctx, tk, '刻窗', T.craft, 900); ctx.bg(go(ctx, tk, 5200, { z: 5 })); await say(ctx, tk, '刻窗', T.blank, 1400); await say(ctx, tk, '刻窗', T.boat, 1200); await ctx.caption('刻窗', T.cut, tk, 200); await ctx.captionDone(tk);
        await carve(ctx, tk); ctx.sound.pluck(98, .1, 1.6); ctx.bg((async () => { await go(ctx, tk, 2600, { open: 1 }); chord(ctx, [196, 261.63, 329.63, 392]); })()); await say(ctx, tk, '刻窗', T.lit, 2200); w.chips = null;
      }, async done(ctx) { enter(ctx, { z: 5, open: 1 }); } },
      { id: 'sHome', label: '家里', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, { z: 5, open: 1 }); await inward(ctx, tk, 6); await say(ctx, tk, '家里', T.child, 1500); await inward(ctx, tk, 7); await say(ctx, tk, '家里', T.again, 1300); ctx.sound.wind(5, .06, 500); ctx.bg(go(ctx, tk, 8200, { z: 3 })); await say(ctx, tk, '家里', T.out, 3600);
      }, async done(ctx) { enter(ctx, { z: 3, open: 1 }); } },
      { id: 'sGlyph', label: '古字', async enter(ctx, tk) {
        const w = enter(ctx, { z: 3, open: 1 }); await go(ctx, tk, 1100, { board: 1 }); for (const [shape, text] of [['bronze', T.bronze], ['seal', T.seal], ['coat', T.coat], ['now', T.now]]) { if (w.lit > .01) await go(ctx, tk, 600, { lit: 0 }); w.shape = shape; ctx.sound.pluck(shape === 'now' ? 196 : 130.81, .09, 1.4); ctx.bg(go(ctx, tk, 1300, { lit: 1 })); await say(ctx, tk, '古字', text, 1700); } await go(ctx, tk, 700, { lit: 0 });
      }, async done(ctx) { enter(ctx, { z: 3, open: 1, board: 1 }); } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, w = enter(ctx, { words: true, z: 3, open: 1, board: 1 }); await ctx.tween(900, t => { stage.glyphAlpha = ink * (1 - t); w.board = 1 - t; }, tk);
        const show = async (word, text, z, ms) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); const move = go(ctx, tk, ms, { z }); ctx.bg(move); await say(ctx, tk, '词意', text, 1500); await move; await ctx.wait(900, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        await show('里面', T.wIn, 4, 4200); await show('家里', T.wHome, 6, 5200); await show('千里', T.wFar, 0, 7600);
      }, async done(ctx) { enter(ctx, { words: true, open: 1 }); } },
      { id: 'sFinale', label: '还在里面', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { words: true, open: 1 }); ctx.writeStage.glyphAlpha = 0; chord(ctx, [130.81, 196, 261.63, 329.63]); ctx.bg(go(ctx, tk, 6400, { z: 2 })); await say(ctx, tk, '还在里面', T.end1, 1800); await say(ctx, tk, '还在里面', T.end2, 1200); ctx.mode('play'); if (ctx.flags.AUTO) return; ctx.hint(T.playHint);
        ctx.bg((async () => { let speed = 0, at = Math.round(w.z); for (;;) { const dt = await wait(ctx, tk); if (w.hand) { const d = pull(ctx); speed = lerp(speed, d / Math.max(dt, 8), .35); w.z += d; } else { w.z += speed * dt; speed *= Math.exp(-dt / 520); } const k = Math.round(w.z); if (k !== at) { at = k; ctx.sound.pluck(STEP[((k % 8) + 8) % 8], .06, 1.2); } if (w.z > 1000) w.z -= 800; else if (w.z < -1000) w.z += 800; } })());
      } },
    ],
  };
}
