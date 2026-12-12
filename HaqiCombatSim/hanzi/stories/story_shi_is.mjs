// Top #3 Hanzi v2 Story: 是 (shì) — 日正中天，校准光影
// Bespoke Han-dynasty bronze sundial terrace world on hanzi-runtime@2.0.0. Design card: hanzi/docs/top003_shi_is.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'shi_is',
  glyph: '是',
  pinyin: 'shì',
  title: '日正中天，校准光影',
  subtitle: '正午阳光笔直落下，把斜影拨正，心里就清清楚楚。',
  tag: '汉字互动故事 · 常用第 3 字',
  meta: '九笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '小篆从日从正，本义为直、正；日晷校准为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_shi_is.html',
  theme: {
    bg: '#0c1b24',
    paper: '#eef6f4',
    accent: '#f7c957',
    accentHi: '#fff2c2',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sAlign', label: '校准' },
    { id: 'sNoon', label: '朗照' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['竖', '横折', '横', '横', '横', '竖', '横', '撇', '捺'],
    introCaption: '是一共九笔：先写上面的日，再写一长横和底下的步子。',
    doneCaption: '写好了！是，是非的是，是的的是。',
  },
  texts: [
    '日正中天，校准光影',
    '正午阳光笔直落下，把斜影拨正，心里就清清楚楚。',
    '汉字互动故事 · 常用第 3 字',
    '九笔规范描红 · 青砖拓片 · 建议开启声音',
    '小篆从日从正，本义为直、正；日晷校准为教学联想，书写依规范楷书。',
    '初见', '校准', '朗照', '成字', '写字', '词意', '余韵',
    '拨正日晷',
    '日晷歪了一点，阳光落下的影子也偏了方向。',
    '轻轻把指针拨回正中，让阳光笔直照下来。',
    '日在正中，影子笔直，对与错一眼就看得清。',
    '上面是明亮的日，下面走得端正，合起来就是“是”。',
    '是一共九笔：先写上面的日，再写一长横和底下的步子。',
    '写好了！是，是非的是，是的的是。',
    '是非：像阳光照出直影，分清什么是对、什么是错。',
    '是的：看清了、想明白了，就大方点头说“是的”。',
    '实事求是：不凭空猜想，照着真实的样子找答案。',
    '像正午的阳光一样坦荡，心里永远亮堂堂。',
    '轻点石盘，转动阳光看影子归正',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'sun');
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function terrace(p,g,d,edge,t,light) {
    const {path,line,box,wash,oval} = p;
    g.save();
    g.translate(d.cx,d.cy);
    box(-1220,50,2440,1050,wash(0,50,0,358,'#bfa877','#516572','#172e42','#081725'));
    for(let i=-6;i<=6;i++) line([135*i,50,400*i,450],'#11233780',3);
    for(const y of [66,104,172,307]) {
      box(-1220,y,2440,5,'#15243284');
      box(-1220,y+5,2440,2,'#ffe8b935');
    }
    for(const sign of [-1,1]) {
      g.save();
      g.scale(sign,1);
      // Stone balusters in perspective, with the warm face towards the dial.
      const marble = wash(0,-46,0,60,'#f6daa2','#778b89','#324654');
      box(96,-36,1130,12,marble,2,'#e0c995',2);
      box(96,-24,1130,6,'#334755');
      for(let x=180;x<1200;x+=48) {
        box(x,-18,12,67,marble,2);
        box(x-4,-14,20,5,'#a5a58c');
      }
      box(136,28,1100,24,marble,3);
      line([136,27,1200,27],'#f9d193',2);
      for(let i=0;i<4;i++) {
        g.save();
        g.translate(edge+203*i,0);
        const stone = wash(-28,0,28,0,'#eed1a0','#929987','#425c6a','#1e3749');
        box(-25,-95,50,149,stone,3,'#354c56',2);
        box(-12,-50,24,76,'#2e4955',4,'#cfb17a',1.5);
        line([0,-38,8,-17,0,7,-8,-17,0,-38],'#bf9964',2);
        for(const y of [-89,-75,34,49])box(-34,y,68,11,stone,2,'#6c695d',2);
        oval(0,-109,18,21,'#b2b49b',0,'#ffda8c',2);
        path('M-25-115Q-19-88 0-89Q20-88 25-115L12-100L0-114L-11-100Z',stone);
        g.restore();
      }
      // Silhouettes of swallows bank across the saddle.
      for(let i=0;i<3;i++) {
        const phase = .11*t+i*.09 + sign*.77;
        g.save();
        g.translate(420+Math.sin(phase)*200+i*24,-349+45*Math.cos(phase*2)+i*19);
        g.rotate(.21*Math.sin(phase*2));
        g.scale(.8-.12*i, .8-.12*i);
        const lift = -13*Math.sin(4.2*t+i);
        g.beginPath();
        g.moveTo(-23,lift);g.quadraticCurveTo(-6,-8,0,0);g.quadraticCurveTo(6,-9,24,lift);
        g.quadraticCurveTo(10,lift+4,2,4);g.lineTo(3,9);g.lineTo(-2,4);
        g.quadraticCurveTo(-10,lift+4,-23,lift);
        g.fillStyle='#203747';g.fill();g.restore();
      }
      g.restore();
    }
    if(light>0) p.glow(0,-165,650,'#ffc870',light*.3);
    g.restore();
  }

  function bronze(p,g,d,w,t) {
    const {wash,line,oval,glow,path} = p;
    const {rx:a,ry:b} = d;
    g.save();
    g.translate(d.cx,d.cy);
    const brass = wash(-a,0,a,0,'#62402a','#f5bf64','#986238','#ffe7a3','#b57e47','#57301e','#dcac61');
    const base = wash(-a,0,a,0,'#1b2d38','#244c53','#588080','#203944','#0d222e');
    const jade = wash(0,-b,0,b,'#eac489','#537d75','#133c49','#0d2032','#2c6769');
    oval(0,114,a*1.45,b*.86,'#000b173e');
    for(const [y,r,fill] of [[84,.94,base],[76,.95,brass],[72,.95,base],[64,.84,base],[54,.86,brass],[49,.86,base],[30,.98,brass],[24,1,base],[7,1,brass]]) {
      oval(0,y,a*r,b*r,fill,0,'#171e24',2);
    }
    for(let i=0;i<40;i++) {
      const u=Math.PI*(i+.5)/40, x=Math.cos(u)*a*.99, y=Math.sin(u)*b+13;
      const r=Math.sin(u)*6;
      line([x-r,y,x,y-6,x+r,y,x,y+6,x-r,y],'#dea863',1.6);
    }
    oval(0,0,a,b,jade,0,brass,6);
    for(const r of [.97,.91,.73,.695,.47,.29])oval(0,0,a*r,b*r,null,0,brass,r===.73?3:1.5);
    for(let k=0;k<96;k++) {
      const u=k/96*TAU-Math.PI/2, x=a*Math.cos(u), y=b*Math.sin(u);
      const major=k%8===0, r=major?.72:k%4===0?.81:.87;
      line([x*r,y*r,x*.945,y*.945],major?'#fff2bd':'#dcb173',major?3:1.3);
      if(major) {
        line([x*.29,y*.29,x*.69,y*.69],'#fdd19b59',1.5);
        oval(x*.815,y*.815,8,5,'#1d544e',0,'#f2c372',2);
        oval(x*.815-1,y*.815-1,3,2,'#b8efcc');
      }
      const flash=1-Math.abs(Math.min(k,96-k)/48-w.noonGlow*1.16)/.17;
      if(w.noonGlow && flash>0) {
        glow(x*.89,y*.89,major?35:15,'#ffcf5b',flash*.73);
        oval(x*.89,y*.89,major?5:2,major?3:1.6,'#fff8c5');
      }
    }
    for(const sign of [-1,1]) {
      g.save();g.scale(sign,1);
      path('M81 0 Q118-13 186 0 Q118 13 81 0L116-3Q130 1 116 3Z',brass);
      g.restore();
    }
    glow(-Math.sin(w.tilt)*a,-.55*b,119,'#fff8ad',.20+.045*Math.cos(t*2));
    g.restore();
  }

  return {
    ...meta,
    seed: 20261203,
    layout: {
      wide: {
        sun: { x: 1200, y: 215, r: 54 },
        dial: { cx: 1200, cy: 590, rx: 280, ry: 112 },
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        sun: { x: 1200, y: 245, r: 50 },
        dial: { cx: 1200, cy: 675, rx: 230, ry: 100 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        align: { x: 1200, y: 506, z: 1.17 },
        noon: { x: 1200, y: 478, z: 1.11 },
        glyph: { x: 1200, y: 465, z: 1.29 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        align: { x: 1200, y: 527, z: 1.22 },
        noon: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.19 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        tilt: 0.62, // radians off meridian; 0 = perfectly upright noon
        noonGlow: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        chimes: [],
        returning: false,
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        tilt: 0.62,
        noonGlow: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        chimes: [],
        returning: false,
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      if (W.returning) {
        W.tilt *= ctx.flags.reduceMotion ? 0 : Math.exp(-dt * .0046);
        if (Math.abs(W.tilt) < .007) {
          W.tilt = 0;
          W.returning = false;
          W.chimes.push({t:0});
        }
      }
      for (let i = W.chimes.length - 1; i >= 0; i--) {
        W.chimes[i].t += dt * 0.0014;
        if (W.chimes[i].t >= 1) W.chimes.splice(i, 1);
      }
    },
    morphSource({layout:{dial:d,sun}}) {
      const h = sun.y-d.cy, r = sun.r, x = d.rx, y = d.ry;
      return { origin:[d.cx,d.cy], rows:[
        [[0,h-r,-r*.74,h-.72*r,-r,h,-r*.72,h+r*.74,0,h+r],[34,12,34,38]],
        [[0,h-r,r*.7,h-.72*r,r,h,r*.72,h+r*.74,0,h+r],[34,12,66,12,66,38]],
        [[-r,h,r,h],[34,25,66,25]],
        [[-r*.7,h+r*.74,0,h+r,r*.7,h+r*.74],[34,38,66,38]],
        [[-x,0,-x*.7,-y*.7,0,-y,x*.7,-y*.7,x,0],[19,48,81,48]],
        [[0,-128,0,0,0,y*.72],[50,48,50,80]],
        [[0,0,x*.69,0],[50,63,71,63]],
        [[0,y*.72,-x*.45,y*.85,-x,y*.24],[35,59,32,74,19,86]],
        [[0,y*.72,x*.45,y*.85,x,y*.24],[35,67,51,80,63,85,85,85]],
      ].map(([a,b],i)=>[a,b,i<4?'#fff9db':'#e1a75b',i<4?'#ffdf83':'#b4eadb'])};
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const sun = layout.sun;
      const dial = layout.dial;
      const aligned = clamp(1 - Math.abs(W.tilt) / 0.62);

      // 1. Celadon-indigo observatory sky warming to noon radiance
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#0a1822', '#173e54', W.noonGlow));
      sky.addColorStop(0.6, mixCol('#162f3e', '#2a5f6d', W.noonGlow));
      sky.addColorStop(1, mixCol('#10232e', '#1c404b', W.noonGlow));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      const pen = surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        const t = ctx.flags.reduceMotion ? 0 : clock/1000;
        terrace(pen,g,dial,portrait?285:460,t,W.noonGlow);

        // Noon sun position shifts slightly with tilt
        const sx = sun.x - Math.sin(W.tilt) * 260;
        const sy = sun.y + (1 - Math.cos(W.tilt)) * 120;

        // Sunbeam cone down to dial center
        const beam = g.createLinearGradient(sx, sy, dial.cx, dial.cy);
        beam.addColorStop(0, `rgba(255,236,168,${(0.32 + W.noonGlow * 0.34).toFixed(3)})`);
        beam.addColorStop(1, `rgba(247,201,87,${(0.05 + W.noonGlow * 0.16).toFixed(3)})`);
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(sx - sun.r * 0.7, sy);
        g.lineTo(sx + sun.r * 0.7, sy);
        g.lineTo(dial.cx + dial.rx * 0.75, dial.cy);
        g.lineTo(dial.cx - dial.rx * 0.75, dial.cy);
        g.closePath();
        g.fill();

        // Vertical golden meridian beam when aligned
        if (aligned > 0.5) {
          const mA = clamp((aligned - 0.5) * 2);
          g.strokeStyle = `rgba(255,244,200,${(mA * 0.85).toFixed(3)})`;
          g.lineWidth = 4 + mA * 4;
          g.beginPath();
          g.moveTo(sun.x, sun.y + sun.r);
          g.lineTo(dial.cx, dial.cy);
          g.stroke();
        }

        // Golden sun disc ("日")
        const sg = g.createRadialGradient(sx, sy, 10, sx, sy, sun.r * 3.1);
        sg.addColorStop(0, '#fff9df');
        sg.addColorStop(0.35, 'rgba(247,201,87,0.75)');
        sg.addColorStop(1, 'rgba(247,201,87,0)');
        g.fillStyle = sg;
        g.beginPath(); g.arc(sx, sy, sun.r * 3.1, 0, TAU); g.fill();
        g.fillStyle = '#fff5cf';
        g.beginPath(); g.arc(sx, sy, sun.r, 0, TAU); g.fill();

        pen.oval(sx,sy,sun.r+10,sun.r+10,null,0,'#ffeaaaab',1.7);
        pen.oval(sx,sy,sun.r+16,sun.r+16,null,0,'#fff9d453',1.3);
        bronze(pen,g,dial,W,t);

        // Meridian target groove (straight north-south line)
        g.strokeStyle = `rgba(255,232,162,${(0.45 + aligned * 0.55).toFixed(3)})`;
        g.lineWidth = 3.2;
        g.setLineDash([7, 6]);
        g.beginPath();
        g.moveTo(dial.cx, dial.cy - dial.ry * 0.9);
        g.lineTo(dial.cx, dial.cy + dial.ry * 0.9);
        g.stroke();
        g.setLineDash([]);

        // Cast shadow & bronze gnomon needle
        const shAng = Math.PI / 2 - W.tilt * 1.45;
        const shX = dial.cx + Math.cos(shAng) * dial.rx * 0.72;
        const shY = dial.cy + Math.sin(shAng) * dial.ry * 0.72;
        g.strokeStyle = aligned > 0.85 ? 'rgba(255,235,168,0.92)' : 'rgba(9,19,26,0.68)';
        g.lineWidth = 9;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(dial.cx, dial.cy);
        g.lineTo(shX, shY);
        g.stroke();

        // Bronze gnomon pin tilting toward upright
        const tipX = dial.cx + Math.sin(W.tilt) * 110;
        const tipY = dial.cy - Math.cos(W.tilt) * 128;
        g.save();
        g.translate(dial.cx,dial.cy);
        const brass = pen.wash(-19,0,19,0,'#69401b','#ffdc89','#fff7cb','#b07030','#602912');
        pen.oval(0,0,38,16,'#222d30',0,brass,4);
        pen.oval(0,-6,31,14,brass);
        g.rotate(Math.atan2(tipX-dial.cx,dial.cy-tipY));
        const height=Math.hypot(tipX-dial.cx,tipY-dial.cy);
        g.scale(1,height/128);
        pen.path('M-20-8L-7-109L0-128L7-109L20-8Q0 0-20-8Z',brass,'#49301d',2);
        pen.line([0,-117,0,-9],'#fffddf',2);
        pen.oval(0,-113,12,6,brass);
        pen.oval(0,-128,8,10,'#94d9ca',0,'#fff5b0',3);
        pen.glow(0,-128,32,'#ffec8c',.5+aligned*.3);
        g.restore();

        // Chime light rings
        for (const ch of W.chimes) {
          g.strokeStyle = `rgba(255,238,180,${((1 - ch.t) * 0.8).toFixed(3)})`;
          g.lineWidth = 3 * (1 - ch.t) + 1;
          g.beginPath();
          g.ellipse(dial.cx, dial.cy, dial.rx * (0.2 + ch.t * 1.1), dial.ry * (0.2 + ch.t * 1.1), 0, 0, TAU);
          g.stroke();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Small-seal "日 + 正" -> Kaishu "是"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#eef6f4',
            ghostColor: 'rgba(156,224,210,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords plaque
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '是非', sub: '分清什么是对与错', badge: '明辨' },
          { word: '是的', sub: '想明白了就大方点头', badge: '肯定' },
          { word: '实事求是', sub: '照着真实样子找答案', badge: '求真' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(14,30,39,0.9)';
          g.strokeStyle = 'rgba(247,201,87,0.65)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#3a6870';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff5d4';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff5d4';
          g.font = '600 80px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#9ce0d2';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,22,30,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.022, 660);
          await ctx.caption('初见', '日晷歪了一点，阳光落下的影子也偏了方向。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sAlign',
        label: '校准',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('align', 800, tk));
          ctx.mode('interact');
          ctx.hint('拨正日晷');
          let done = false;
          const alignNow = () => { done = true; };
          ctx.action('拨正日晷', alignNow);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down' || ev.type === 'move') {
              const dx = (ev.world.x - c.layout.dial.cx) / 280;
              c.state.tilt = clamp(dx, -0.65, 0.65);
              if (ev.type === 'down') c.sound.pluck(c.sound.NOTE.E4, 0.08, 0.9);
              if (Math.abs(c.state.tilt) < 0.14) alignNow();
            } else if (ev.type === 'up') {
              alignNow();
            }
          };
          await ctx.caption('校准', '轻轻把指针拨回正中，让阳光笔直照下来。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
          const fromTilt = ctx.state.tilt;
          await ctx.tween(680 * ctx.flags.motionScale, t => {
            ctx.state.tilt = lerp(fromTilt, 0, ease.out(t));
          }, tk);
        },
      },
      {
        id: 'sNoon',
        label: '朗照',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('noon', 800, tk));
          ctx.state.chimes.push({ t: 0 });
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.11);
          ctx.sound.pluck(ctx.sound.NOTE.G5, 0.09, 1.5);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.noonGlow = ease.out(t);
          }, tk);
          await ctx.caption('朗照', '日在正中，影子笔直，对与错一眼就看得清。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 1860, tk));
          await ctx.tween(1860 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = RT.smooth((t-.23)/.77);
            ctx.state.veil = t * 0.65;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '上面是明亮的日，下面走得端正，合起来就是“是”。', tk);
          await RT.formGlyph(ctx, tk);
          if (ctx.flags.GLYPH_ONLY) return;
          await ctx.tween(320 * ctx.flags.motionScale, t => { ctx.state.kaiAlpha = 1 - t; }, tk);
        },
      },
      {
        id: 'sWrite',
        label: '写字',
      },
      {
        id: 'sWords',
        label: '词意',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('words', 700, tk));
          await ctx.tween(480 * ctx.flags.motionScale, t => {
            ctx.writeStage.boardAlpha = 1 - t;
            ctx.writeStage.glyphAlpha = 1 - t;
            ctx.writeStage.stampProgress = 1 - t;
            ctx.state.veil = lerp(0.65, 0.3, t);
            ctx.state.morphFade = lerp(1,.35,t);
          }, tk);
          const rows = [
            '是非：像阳光照出直影，分清什么是对、什么是错。',
            '是的：看清了、想明白了，就大方点头说“是的”。',
            '实事求是：不凭空猜想，照着真实的样子找答案。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 3) % RT.PENTA.length], 0.09, 1.2);
            await ctx.tween(340 * ctx.flags.motionScale, t => { ctx.state.wordFade = t; }, tk);
            await ctx.caption('词意', rows[i], tk, 220);
            await ctx.captionDone(tk);
            await ctx.tween(240 * ctx.flags.motionScale, t => { ctx.state.wordFade = 1 - t; }, tk);
          }
          ctx.state.wordIdx = -1;
        },
      },
      {
        id: 'sFinale',
        label: '余韵',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('finale', 850, tk));
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
            ctx.state.morphFade = .35 * (1 - t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点石盘，转动阳光看影子归正');
          this.onPointer = (c, ev) => {
            if (ev.type === 'up' || ev.type === 'cancel') c.state.returning = true;
            if (ev.type !== 'down' && ev.type !== 'move') return;
            c.state.returning = false;
            const dx = (ev.world.x - c.layout.dial.cx) / 300;
            c.state.tilt = clamp(dx, -0.6, 0.6);
            if (ev.type === 'down') {
              c.state.chimes.push({ t: 0 });
              c.sound.bell(Math.abs(c.state.tilt) < 0.14 ? c.sound.NOTE.C5 : c.sound.NOTE.G4, 0.08);
            }
          };
          await ctx.caption('余韵', '像正午的阳光一样坦荡，心里永远亮堂堂。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
