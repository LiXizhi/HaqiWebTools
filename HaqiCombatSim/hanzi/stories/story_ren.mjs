import { ancientMeta, ancientStory, ancientForm, drawAncient } from './ancient.mjs';
import { 人, 從, 北 } from '../data/ancient_forms.mjs';

export const meta = ancientMeta({
  id: 'ren', glyph: '人', pinyin: 'rén', rank: 7, board: 'xuan',
  groups: '12',
  colors: ['#1a100c', '#e8a552', '#ffe6b4', '#b8392a'],
  title: '灯下的影子', subtitle: '一个侧身的影子，站了三千年。',
  note: '古文字为出土字形摹本，灯影是艺术想象。',
  open: '夜里点起灯，纸屏上有一个人影。',
  acts: [
    ['转身', '拖动画面，让他侧过身', '正面张开双臂，像“大”。侧过身来，才是“人”。', [150, -40, -110, -40]],
    ['躬身', '向下拖，请他行个礼', '手垂下来，腰弯下去。三千年前的“人”就是这个样子。', [-40, -150, -70, 60]],
  ],
  evolution: [
    ['oracle', '刻在兽骨上：短的一笔是手臂，长的一笔是身子和腿。'],
    ['bronze', '铸在青铜上：笔画粗了，还是那个侧身的人。'],
    ['seal', '到了小篆，手臂垂得更长，腰弯得更低。'],
  ],
  lore: [
    ['《说文解字》说，人是“天地之性最贵者也”。天地之间，人最可贵。'],
    ['两个人一前一后是“从”，两个人背靠背是“北”。“北”本来就是后背的“背”。', ['從', 'bronze', '从'], ['北', 'oracle', '北']],
  ],
  history: '写成隶书和楷书以后，弯着腰的人变成了一撇一捺。',
  structure: '撇从上往左下走，捺从撇上起笔，往右下走。',
  write: '先写撇，再写捺，捺脚慢慢收。',
  words: ['个人：灯下只有一个影子。', '客人：客人来了，两个影子互相行礼。', '众人：三个人在一起，就是“众”。'],
  end: '灯会灭，影子会散。这个字替他们留了下来。', again: '轻点画面，灯火晃一晃',
});

const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

// Joints of the shadow: facing us (0), in profile (1), bowing in profile (2).
const POSE = {
  head: [[0, -176], [-4, -176], [-52, -146]], neck: [[0, -140], [4, -140], [-22, -122]],
  hip: [[0, 0], [10, 2], [30, 4]],
  handA: [[-150, -92], [-36, -4], [-104, 14]], handB: [[150, -92], [-22, 0], [-92, 24]],
  elbowA: [[-78, -108], [-18, -62], [-60, -44]], elbowB: [[78, -108], [-4, -60], [-48, -38]],
  footA: [[-66, 168], [-12, 168], [6, 168]], footB: [[66, 168], [26, 168], [44, 168]],
};
function pose(turn, bow) {
  const p = {};
  for (const k in POSE) p[k] = [0, 1].map(i => mix(mix(POSE[k][0][i], POSE[k][1][i], turn), POSE[k][2][i], bow));
  return p;
}

function person(g, turn, bow, sway = 0) {
  const p = pose(ease(turn), ease(bow));
  const limb = (a, b, c, u, v) => {
    // Tapered sleeve or robe leg along a bent spine.
    const n = 12, left = [], right = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = 1 - t;
      const x = s * s * a[0] + 2 * s * t * b[0] + t * t * c[0], y = s * s * a[1] + 2 * s * t * b[1] + t * t * c[1];
      const dx = 2 * s * (b[0] - a[0]) + 2 * t * (c[0] - b[0]), dy = 2 * s * (b[1] - a[1]) + 2 * t * (c[1] - b[1]);
      const d = Math.hypot(dx, dy) || 1, r = mix(u, v, t);
      left.push([x - dy / d * r, y + dx / d * r]); right.unshift([x + dy / d * r, y - dx / d * r]);
    }
    g.beginPath();
    [...left, ...right].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath(); g.fill();
  };
  g.save();
  g.transform(1, 0, sway * .02, 1, 0, 0);
  const mid = [(p.neck[0] + p.hip[0]) / 2 + 12 * bow, (p.neck[1] + p.hip[1]) / 2];
  limb(p.neck, mid, p.hip, mix(27, 20, turn), mix(31, 27, turn));
  limb([p.hip[0], p.hip[1] - 14], [mix(p.hip[0], p.footA[0], .4), 86], p.footA, 25, 21);
  limb([p.hip[0], p.hip[1] - 14], [mix(p.hip[0], p.footB[0], .4), 86], p.footB, 25, 21);
  g.beginPath();
  g.moveTo(p.hip[0] - 24, 0); g.lineTo(p.footA[0] - 20, 150);
  g.quadraticCurveTo((p.footA[0] + p.footB[0]) / 2, mix(116, 158, turn), p.footB[0] + 20, 150);
  g.lineTo(p.hip[0] + 24, 0); g.fill();
  const shoulder = [p.neck[0], p.neck[1] + 18];
  limb(shoulder, p.elbowA, p.handA, 17, 23); limb(shoulder, p.elbowB, p.handB, 17, 23);
  for (const h of [p.handA, p.handB]) { g.beginPath(); g.arc(h[0], h[1], 8, 0, 7); g.fill(); }
  limb(p.neck, [(p.neck[0] + p.head[0]) / 2, (p.neck[1] + p.head[1]) / 2], p.head, 11, 10);
  const lean = -.62 * ease(bow);
  g.translate(p.head[0], p.head[1]); g.rotate(lean);
  g.beginPath(); g.ellipse(0, 0, 21, 25, 0, 0, 7); g.fill();
  if (turn > .4) { g.beginPath(); g.moveTo(-18, -6); g.lineTo(-18 - 9 * ease(turn), 4); g.lineTo(-17, 10); g.fill(); }
  g.beginPath(); g.ellipse(4 * turn, -30, 10, 12, 0, 0, 7); g.fill();
  g.fillRect(-15 + 4 * turn, -31, 30, 3.4);
  g.restore();
}

export default function createStory(RT, data) {
  const oracle = data.strokes.length ? ancientForm(人.oracle) : null;
  return ancientStory(RT, data, meta, { 人, 從, 北 }, {
    lines: [
      [[-30, -116, -60, -40, -98, 18], [49, 14, 45, 48, 9, 86]],
      [[-22, -116, 20, -40, 30, 40, 36, 160], [48, 43, 62, 66, 92, 85]],
    ],
    paint(pen) {
      const { g, a, b, t, tall, word, opacity, pulse, finale, box, line, glow, still } = pen;
      const H = tall ? 430 : 236, W = tall ? 300 : 620, top = -H - 24, floor = 214;
      const flick = 1 + .035 * Math.sin(t * 7.1) + .03 * Math.sin(t * 11.7) - .3 * pulse * Math.sin(pulse * 26);
      still('room', p => {
        p.box(-1700, -1300, 3400, 1300 + floor, p.wash(0, -900, 0, floor, '#0c0706', '#1d110c', '#2b1810'));
        p.box(-1700, floor, 3400, 1300, p.wash(0, floor, 0, floor + 420, '#4a2a18', '#22120b', '#0d0705'));
        for (let i = -9; i < 10; i++) p.line([i * 90, floor, i * 260, floor + 640], '#0b050466', 3);
        // Paper, lit from behind.
        const g = p.g, sheet = g.createRadialGradient(20, 10, 20, 20, -30, tall ? 520 : 680);
        [[0, '#fff0c4'], [.2, '#fbd48c'], [.5, '#e09a4c'], [.8, '#96531f'], [1, '#4c2510']].forEach(s => sheet.addColorStop(...s));
        p.box(-W, top, W * 2, floor - top, sheet);
        g.save();
        g.beginPath(); g.rect(-W, top, W * 2, floor - top); g.clip();
        const r = RT.mulberry32(41);
        for (let i = 0; i < 620; i++) {
          const x = (r() * 2 - 1) * W, y = top + r() * (floor - top), l = 8 + r() * 34, q = r() * 3;
          p.line([x, y, x + Math.cos(q) * l * .5, y + Math.sin(q) * l * .5, x + Math.cos(q + .5) * l, y + Math.sin(q + .5) * l], i % 3 ? '#fff4d21f' : '#6d35122a', .6 + r());
        }
        g.restore();
      });
      g.save();
      g.beginPath(); g.rect(-W, top, W * 2, floor - top); g.clip();
      glow(24, 40, 430, '#ffe9a8', .34 * flick);
      const ink = '#2a1009', cast = (x, y, s, turn, bow, alpha, flip = 1) => {
        if (alpha <= 0) return;
        g.save();
        g.globalAlpha *= alpha; g.translate(x, y); g.scale(s * flip, s);
        g.shadowColor = '#3a1408'; g.shadowBlur = 16; g.fillStyle = ink;
        person(g, turn, bow, Math.sin(t * .9) * .5 + pulse * 3 * Math.sin(pulse * 14));
        g.restore();
      };
      const on = k => word === k ? opacity : 0, S = tall ? 1 : mix(1.04, .84, word < 0 ? 0 : 1), y0 = floor - 172 * S;
      const solo = 1 - on(1) - on(2);
      const reach = tall ? 128 : 170;
      if (word < 0) cast(0, y0, S, a, b, .95);
      else {
        cast(0, y0, S, 1, 0, .95 * Math.max(0, solo));
        const bow = .5 + .5 * Math.sin(t * 1.4 - 1);
        cast(reach, y0, S * .92, 1, on(1) * bow, on(1) * .95); cast(-reach, y0, S * .92, 1, on(1) * bow, on(1) * .95, -1);
        cast(-reach * .95, y0 + 30, S * .82, 1, .12, on(2) * .6); cast(reach * .95, y0 + 30, S * .82, 1, .12, on(2) * .6); cast(0, y0, S, 1, .12, on(2) * .95);
      }
      // The inscription surfaces inside the shadow once each pose lands.
      if (oracle && word < 0 && finale === null) {
        const k = ease(Math.max(0, (b - .8) * 5));
        if (k) { g.globalAlpha = k; drawAncient(g, oracle, -30, y0 + 4, 318, '#ffcf70', { blur: 26, glow: '#ff9d3c' }); g.globalAlpha = 1; }
      }
      g.restore();
      // Lattice in front of the paper: dark timber with one lit edge.
      const bars = tall ? 3 : 5, step = W * 2 / bars;
      for (let i = 0; i <= bars; i++) {
        const x = -W + i * step, w = i % bars ? 9 : 17;
        box(x - w / 2, top - 12, w, floor - top + 18, '#2b150c');
        line([x + (x < 0 ? w / 2 : -w / 2), top, x + (x < 0 ? w / 2 : -w / 2), floor], '#e99a4f77', 1.6);
      }
      for (const y of [top, top + 74, floor - 2]) { box(-W - 14, y - 9, W * 2 + 28, 17, '#30180d'); line([-W, y + 9, W, y + 9], '#efab6266', 1.4); }
      for (let i = 0; i < bars * 3; i++) line([-W + (i + .5) * step / 3, top + 8, -W + (i + .5) * step / 3, top + 66], '#2b150c', 5);
      // Light spilled across the floorboards.
      const spill = g.createLinearGradient(0, floor, 0, floor + 260);
      spill.addColorStop(0, '#f0a65066'); spill.addColorStop(1, '#f0a65000');
      g.globalAlpha = flick;
      g.fillStyle = spill;
      g.beginPath(); g.moveTo(-W, floor + 7); g.lineTo(W, floor + 7); g.lineTo(W * 1.4, floor + 260); g.lineTo(-W * 1.4, floor + 260); g.fill();
      g.globalAlpha = 1;
    },
  });
}
