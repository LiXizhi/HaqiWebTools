import { ancientMeta, ancientStory, ancientForm, drawAncient } from './ancient.mjs';
import { 口 } from '../data/ancient_forms.mjs';

export const meta = ancientMeta({
  id: 'kou', glyph: '口', pinyin: 'kǒu', rank: 212, board: 'stone',
  groups: '123',
  colors: ['#171a1f', '#d98a56', '#ffdcae', '#b23a26'],
  title: '陶俑开口', subtitle: '沉默了两千年的陶俑，想说一句话。',
  note: '古文字为公版摹本，会说话的陶俑是艺术想象。',
  open: '泥土里醒来一张脸，嘴还紧紧闭着。',
  acts: [
    ['张口', '向下拖，帮他张开嘴', '嘴角往上翘，下巴往下落。古人照着这个样子，画出了“口”。', [0, 62, 0, 176]],
    ['出声', '向外拖，把声音放出来', '声音从口里出来，传到了很远的地方。', [40, 110, 250, 20]],
  ],
  evolution: [
    ['oracle', '甲骨文的“口”像一张笑着的嘴，两边嘴角向上伸。'],
    ['bronze', '金文的“口”，嘴角还是高高翘着。'],
    ['seal', '小篆把嘴巴写圆了，还留着两只嘴角。'],
  ],
  lore: [
    ['《说文解字》说：“口，人所以言食也。”说话和吃饭，都靠它。'],
    ['古人数家里有几个人，也用“口”。《孟子》里就写过“八口之家”。'],
  ],
  history: '后来笔画拉直，嘴角收了起来，弯弯的嘴成了方方的“口”。',
  structure: '左边一竖，上面和右边连成一笔，最后一横把口封上。',
  write: '先写竖，再写横折，最后写横。',
  words: ['开口：陶俑开口说话了。', '人口：一家有几口人，数一数。', '门口：声音飘到门口，有人停下来听。'],
  end: '两千年前的那句话，今天终于有人听见。', again: '轻点画面，听陶俑唱一声',
});

const mix = (a, b, t) => a + (b - a) * t;
const ease = t => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };

export default function createStory(RT, data) {
  const live = data.strokes.length > 0, oracle = live ? ancientForm(口.oracle) : null;
  const shard = RT.mulberry32(77), dust = Array.from({ length: 46 }, () => [shard() * 2 - 1, shard(), shard(), shard()]);
  return ancientStory(RT, data, meta, { 口 }, {
    lines: [
      [[-62, 78, -56, 130, -40, 168], [18, 26, 23, 50, 27, 80]],
      [[-62, 78, 0, 92, 62, 78, 54, 130, 38, 168], [22, 29, 52, 25, 78, 23, 74, 48, 71, 70]],
      [[-40, 168, 0, 182, 38, 168], [30, 74, 52, 71, 73, 70]],
    ],
    shots: [[0, 62, 1.3], [90, 50, 1.16]],
    paint(pen) {
      const { g, a, b, t, tall, word, opacity, pulse, finale, line, glow, still, oval, path } = pen;
      const sing = Math.max(b, finale !== null ? .5 + .5 * pulse : 0, pulse);
      still('pit', p => {
        const g = p.g, r = RT.mulberry32(9);
        p.box(-1700, -1300, 3400, 2700, p.wash(0, -700, 0, 700, '#0e1218', '#232428', '#3a2c25', '#1c1310'));
        // Rammed earth: long tamped layers, each with a lit lip.
        for (let k = 0; k < 13; k++) {
          const y = -760 + k * 104; let d = `M-1500 ${y}`;
          for (let x = -1500; x <= 1500; x += 60) d += ` L${x} ${(y + Math.sin(x * .004 + k * 2) * 12 + r() * 7).toFixed(1)}`;
          p.path(d + ` V${y + 104} H-1500Z`, k % 2 ? '#0a08081f' : '#a86f4414', '#d99a6418', 1.6);
        }
        for (let i = 0; i < 900; i++) {
          const x = (r() * 2 - 1) * 900, y = r() * 1500 - 760, s = .6 + r() * 2.4;
          p.oval(x, y, s * 1.4, s, i % 3 ? '#0503033d' : '#e8b07e24');
        }
        const shaft = g.createLinearGradient(-520, -700, 160, 500);
        shaft.addColorStop(0, '#ffd9a555'); shaft.addColorStop(1, '#ffd9a500');
        g.fillStyle = shaft; g.beginPath(); g.moveTo(-600, -900); g.lineTo(-180, -900); g.lineTo(420, 620); g.lineTo(-330, 620); g.fill();
      });
      glow(-40, -40, 470, '#d98a56', .26 + .12 * sing);
      for (const [u, v, w, q] of dust) {
        const y = 420 - ((v * 900 + t * (6 + w * 14)) % 900), x = u * (tall ? 320 : 640) + Math.sin(t * .4 + q * 9) * 14;
        g.globalAlpha = .1 + .34 * w; oval(x, y, .8 + w * 1.8, .8 + w * 1.8, '#ffe3bb');
      }
      g.globalAlpha = 1;
      const aside = word >= 0 ? opacity : 0;
      g.save();
      g.translate(0, mix(0, 74, aside)); g.scale(mix(1, .74, aside), mix(1, .74, aside));
      const open = ease(a), jaw = open * 58, breathe = Math.sin(t * 1.1) * 2 * (.4 + sing);
      const clay = (x0, y0, x1, y1) => { const c = g.createLinearGradient(x0, y0, x1, y1);
        [[0, '#e9b083'], [.34, '#bd7850'], [.7, '#7c4630'], [1, '#3b2119']].forEach(s => c.addColorStop(...s)); return c; };
      // Shoulders, neck and topknot sit behind the face.
      path('M-330 460 C-316 330 -210 296 -112 268 L112 268 C214 296 320 332 336 460Z', clay(-300, 260, 320, 460));
      for (const s of [-1, 1]) path(`M${s * 22} 460 L${s * 118} 268 L${s * 80} 252 L${-s * 34} 410Z`, s < 0 ? '#d39468' : '#6a3b29', '#2f1a1455', 2);
      path('M-76 190 C-70 260 -84 292 -104 300 Q0 346 104 300 C84 290 70 260 76 190Z', clay(-90, 200, 100, 300));
      path('M-30 -258 C-66 -330 -10 -372 26 -352 C74 -336 58 -280 34 -254Z', clay(-40, -350, 60, -260), '#2b171066', 2);
      line([-40, -262, 40, -262], '#8f2f20', 13);
      const chin = 214 + jaw;
      const face = `M0 -262 C-116 -262 -170 -176 -164 -62 C-160 30 -144 ${110 + jaw * .4} -92 ${172 + jaw * .8} C-56 ${chin} 56 ${chin} 92 ${172 + jaw * .8} C144 ${110 + jaw * .4} 160 30 164 -62 C170 -176 116 -262 0 -262Z`;
      g.save(); g.shadowColor = '#000c'; g.shadowBlur = 40; g.shadowOffsetX = 18; g.shadowOffsetY = 14;
      path(face, clay(-150, -210, 170, 190)); g.restore();
      g.save();
      const skin = new Path2D(face); g.clip(skin);
      path('M-175 -80 C-170 -290 170 -290 175 -80 C120 -190 -120 -190 -175 -80Z', '#2c1a16', '#c4835855', 2);
      for (let i = -7; i <= 7; i++) line([i * 12, -262, i * 21, -172 - Math.abs(i) * -5], '#8c5a4238', 2);
      // Light grazes the left cheek, and the far side turns away.
      const turn = g.createLinearGradient(-20, 0, 176, 40); turn.addColorStop(0, '#1b0d0a00'); turn.addColorStop(1, '#1b0d0acc');
      g.fillStyle = turn; g.fillRect(-200, -300, 400, 620);
      glow(-84, 26, 74, '#ffd2a0', .38); glow(74, 40, 60, '#c45f3c', .28);
      g.strokeStyle = '#3a1d154d'; g.lineWidth = 1.7;
      for (const c of ['M-150 -20 l26 14 l-6 22 l24 18 l-4 30', 'M96 -190 l-14 24 l18 20 l-10 26']) g.stroke(new Path2D(c));
      g.restore();
      const sleepy = 1 - ease(a * 1.6);
      for (const s of [-1, 1]) {
        path(`M${s * 28} -92 Q${s * 70} ${-128 - 8 * open} ${s * 120} -88 Q${s * 70} -112 ${s * 28} -92Z`, '#2a1511');
        const lid = mix(13, 1.5, sleepy) - (sing > .5 ? 3 : 0);
        path(`M${s * 38} -46 Q${s * 72} ${-46 - lid * 1.7} ${s * 108} -44 Q${s * 72} ${-46 + lid} ${s * 38} -46Z`, '#23110e', '#5b2f21', 3);
        if (sleepy < .5) oval(s * 70 - 4, -52, 3, 3, '#ffdcae');
      }
      path('M-10 -70 C-18 -20 -36 20 -26 36 Q0 52 26 36 C36 20 18 -20 10 -70 Q0 -84 -10 -70Z', clay(-34, -60, 40, 50));
      path('M-9 -66 C-12 -10 -14 14 -10 26 L2 30 C4 0 4 -40 2 -72Z', '#f3c39655');
      // The mouth: corners stay up while the lower lip travels down.
      const lift = open * 16, mouth = `M-66 ${84 - lift} Q-32 ${96 + open * 5} 0 ${95 + open * 4} Q32 ${96 + open * 5} 66 ${84 - lift} C62 ${96 + jaw * 1.1} 42 ${104 + jaw * 1.5 + breathe * open} 0 ${105 + jaw * 1.52 + breathe * open} C-42 ${104 + jaw * 1.5 + breathe * open} -62 ${96 + jaw * 1.1} -66 ${84 - lift}Z`;
      path(mouth, '#1b0806', '#8b3a26', mix(7, 11, open));
      if (open > .3) { g.save(); g.clip(new Path2D(mouth)); glow(0, 150, 86, '#ff9a4c', .3 + .6 * sing); path(`M-60 86 Q0 108 60 86 V106 Q0 124 -60 106Z`, '#e8c9a2'); g.restore(); }
      if (oracle && word < 0 && finale === null) {
        const k = ease((a - .78) * 4.6) * (1 - ease(b * 3));
        if (k > 0) { g.globalAlpha = k; drawAncient(g, oracle, 0, 124, 154, '#ffd488', { blur: 24, glow: '#ff9a3c' }); g.globalAlpha = 1; }
      }
      g.restore();
      // Sound: ribbons of warm air widening as they leave the mouth.
      const out = word === 2 ? opacity : word >= 0 ? .55 * opacity : sing;
      if (out > 0) {
        const oy = word >= 0 ? 74 + 124 * .74 : 128;
        g.save(); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 7; i++) {
          const n = 46, spread = (i - 3) * 27, len = (tall ? 300 : 620) * out;
          g.beginPath();
          for (let j = 0; j <= n; j++) {
            const u = j / n, x = 34 + u * len, y = oy - u * 130 + spread * u * 1.5 + Math.sin(u * 9 - t * 2.4 + i * .7) * 18 * u;
            j ? g.lineTo(x, y) : g.moveTo(x, y);
          }
          const c = g.createLinearGradient(34, 0, 34 + len, 0);
          c.addColorStop(0, '#ffd08a00'); c.addColorStop(.2, i % 2 ? '#ffd08a99' : '#ff9c5a88'); c.addColorStop(1, '#ffe6c000');
          g.strokeStyle = c; g.lineWidth = i === 3 ? 4 : 2; g.stroke();
        }
        g.restore();
      }
      if (word === 1) {
        // A household: four smaller clay figures answer from either side.
        g.save(); g.globalAlpha = opacity;
        for (const [i, x] of (tall ? [-128, 128] : [-440, -270, 270, 440]).entries()) {
          const y = 250 + (i % 2) * 26, s = .62;
          path(`M${x - 84 * s} ${y + 150} Q${x - 74 * s} ${y + 44} ${x} ${y + 40} Q${x + 74 * s} ${y + 44} ${x + 84 * s} ${y + 150}Z`, '#8a5038');
          oval(x, y, 56 * s, 70 * s, '#bd7850'); path(`M${x - 56 * s} ${y - 8} Q${x} ${y - 100} ${x + 56 * s} ${y - 8} Q${x} ${y - 52} ${x - 56 * s} ${y - 8}Z`, '#2c1a16');
          const m = 5 + 4 * Math.abs(Math.sin(t * 2 + i)); path(`M${x - 13} ${y + 14} Q${x} ${y + 20} ${x + 13} ${y + 14} Q${x + 8} ${y + 20 + m} ${x} ${y + 20 + m} Q${x - 8} ${y + 20 + m} ${x - 13} ${y + 14}Z`, '#1b0806');
          for (const e of [-1, 1]) line([x + e * 9, y - 8, x + e * 21, y - 9], '#23110e', 3);
        }
        g.restore();
      }
      if (word === 2) {
        g.save(); g.globalAlpha = opacity;
        if (tall) { g.translate(-28, 150); g.scale(.42, .42); }
        path('M420 380 V-150 H640 V380Z', '#ffcf8f'); path('M400 390 V-172 H662 V390 H636 V-146 H426 V390Z', '#2a1712');
        path('M500 390 Q492 214 530 196 Q572 212 566 390Z', '#4c2a20'); oval(530, 160, 30, 36, '#4c2a20'); oval(530, 124, 11, 11, '#4c2a20');
        g.restore();
      }
    },
  });
}
