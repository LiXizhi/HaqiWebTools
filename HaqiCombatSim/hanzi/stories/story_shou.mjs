import { ancientMeta, ancientStory, ancientForm, drawAncient } from './ancient.mjs';
import { 手, 又 } from '../data/ancient_forms.mjs';

export const meta = ancientMeta({
  id: 'shou', glyph: '手', pinyin: 'shǒu', rank: 59, board: 'stone',
  groups: '1123',
  colors: ['#1c1210', '#cf6a35', '#ffd9a0', '#a8321f'],
  title: '岩壁上的手印', subtitle: '火光里，有人把手留在了石头上。',
  note: '古文字为公版摹本，岩洞与手印是艺术想象。',
  open: '洞里很黑，火把照见一只握紧的拳头。',
  acts: [
    ['舒展', '向上拖，把五根手指打开', '握起来是拳，张开来是手。五根手指，像树枝一样伸出去。', [0, 80, 0, -110]],
    ['留印', '向旁边拖，把红土吹到手的四周', '红土落满石壁，手一拿开，手印就留了下来。', [-150, 60, 160, 60]],
  ],
  evolution: [
    ['bronze', '金文的“手”：上面分开的是手指，下面一长笔是手腕和手臂。'],
    ['seal', '小篆的“手”更整齐，五根手指左右伸开。'],
  ],
  lore: [
    ['《说文解字》说：“手，拳也。”清代的段玉裁解释：“舒之为手，卷之为拳。”'],
    ['甲骨文里还有一只手，是“又”。它只画了三根手指，本来的意思是右手。', ['又', 'oracle', '又']],
  ],
  history: '写成楷书以后，手指变成了一撇两横，手臂变成了弯钩。',
  structure: '一撇两横是手指，弯钩从上到下，是立起来的手臂。',
  write: '先写撇，再写两横，下面一横更长，最后写弯钩。',
  words: ['双手：左手和右手，一起按在石壁上。', '手心：手心里捧着一点火光，暖暖的。', '手印：大家的手印，都留在了这里。'],
  end: '火把走远了，手还在石壁上，向后来的人打招呼。', again: '轻点画面，让火光再照一照',
});

const mix = (a, b, t) => a + (b - a) * t;
const ease = t => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
// Each finger: knuckle, tip, width, and the length left showing when the hand is a fist.
const FINGERS = [
  [-46, 116, -134, 30, 42, .3], [-43, 34, -70, -112, 37, .2], [-13, 22, -18, -144, 39, .2], [20, 27, 35, -124, 37, .2], [49, 48, 86, -72, 31, .22],
];
const PALM = 'M-62 40 C-50 6 44 4 66 44 C76 92 66 142 46 178 C40 206 42 300 60 900 L-56 900 C-42 300 -38 212 -48 184 C-72 150 -74 84 -62 40Z';

function hand(g, open, color, dx = 0, dy = 0) {
  g.save(); g.translate(dx, dy); g.fillStyle = g.strokeStyle = color; g.lineCap = 'round'; g.fill(new Path2D(PALM));
  for (const [x, y, tx, ty, w, rest] of FINGERS) {
    const k = mix(rest, 1, open);
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(mix(x, tx, k), mix(y, ty, k)); g.stroke();
  }
  g.restore();
}

function gap(x, y) {
  let d = Math.hypot(Math.max(0, Math.abs(x + 1) - 58), Math.max(0, 40 - y, y - 178));
  if (y > 170) d = Math.min(d, Math.max(0, Math.abs(x) - 44));
  for (const [ax, ay, bx, by, w] of FINGERS) {
    const u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    d = Math.min(d, Math.max(0, Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u) - w / 2));
  }
  return d;
}

export default function createStory(RT, data) {
  const live = data.strokes.length > 0, bronze = live ? ancientForm(手.bronze) : null, r = RT.mulberry32(41);
  const spray = [], grit = [], drift = Array.from({ length: 90 }, () => [r(), r(), r(), r()]);
  while (live && spray.length < 5200) {
    const q = r() * 6.283, m = Math.sqrt(r()) * 330, x = Math.cos(q) * m * .86, y = 40 + Math.sin(q) * m, d = gap(x, y);
    if (d <= 0 || y > 330 || r() > Math.exp(-d / 62) + .025) continue;
    spray.push([x, y, .7 + r() * r() * 4.6, .22 + r() * .5, r()]);
  }
  for (let i = 0; i < 70; i++) grit.push([r(), r(), r(), r()]);
  const tones = ['#a83a20', '#c4532b', '#7f2718', '#d8733d'], prints = [];
  // One stencil per pigment: a soft cloud of ochre with the hand cut out of it.
  const stencil = tone => {
    if (prints[tone]) return prints[tone];
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    canvas.width = 1040; canvas.height = 1200; g.scale(1.5, 1.5); g.translate(347, 360); g.lineJoin = 'round';
    const color = tones[tone];
    for (const [blur, width, alpha] of [[34, 150, .5], [20, 88, .62], [9, 40, .7]]) {
      g.save(); g.filter = `blur(${blur}px)`; g.globalAlpha = alpha; g.fillStyle = g.strokeStyle = color; g.lineCap = 'round';
      g.lineWidth = width; g.stroke(new Path2D('M-50 60 Q0 20 54 60 L44 170 L44 250 M-50 60 L-44 190 L-44 250'));
      for (const [x, y, tx, ty, w] of FINGERS) { g.lineWidth = w + width * .62; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke(); }
      g.restore();
    }
    for (const [x, y, s, alpha, c] of spray) {
      g.globalAlpha = Math.min(1, alpha * 1.3); g.fillStyle = tones[(Math.floor(c * 4) + tone) % 4];
      g.beginPath(); g.ellipse(x, y, s, s * .9, c * 3, 0, 7); g.fill();
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.filter = 'blur(1.6px)'; hand(g, 1, '#000');
    // The spray thins out down the forearm instead of ending on a line.
    g.filter = 'none'; const fade = g.createLinearGradient(0, 190, 0, 380); fade.addColorStop(0, '#0000'); fade.addColorStop(1, '#000');
    g.fillStyle = fade; g.fillRect(-400, 190, 800, 300);
    return prints[tone] = canvas;
  };
  return ancientStory(RT, data, meta, { 手, 又 }, {
    lines: [
      [[-18, -144, -44, -140, -70, -112], [68, 12, 49, 15.5, 31, 20.5]],
      [[-70, -20, 0, -30, 60, -20], [31, 33.5, 50, 31.5, 68, 28.5]],
      [[-134, 30, 0, 60, 86, 40], [11, 52.5, 39, 50, 90, 47.5]],
      [[-18, -100, 0, 60, 4, 200, 0, 280, -44, 250], [47, 19, 52.5, 38, 54.5, 70, 51, 84, 36, 80]],
    ],
    shots: [[0, 30, 1.22], [0, 40, 1.1]],
    paint(pen) {
      const { g, a, b, t, tall, word, opacity, pulse, finale, glow, still, oval } = pen;
      const flick = .88 + .07 * Math.sin(t * 7.3) + .05 * Math.sin(t * 12.7 + 1), warm = flick + pulse * .25;
      still('cave', p => {
        const g = p.g, k = RT.mulberry32(17);
        p.box(-1700, -1300, 3400, 2700, '#5c4030');
        for (let i = 0; i < 520; i++) {
          const x = (k() * 2 - 1) * 1000, y = k() * 1600 - 800, s = 20 + k() * 120;
          p.oval(x, y, s * 1.7, s * .5, ['#7d583f1c', '#3a251c26', '#b07a4c12', '#2416121f'][i % 4], k() * .7 - .5);
        }
        // Fractured ledges: a dark seam with the light catching its lower lip.
        for (let i = 0; i < 26; i++) {
          let x = (k() * 2 - 1) * 900, y = k() * 1300 - 640, d = `M${x} ${y}`, e = `M${x} ${y + 3}`;
          for (let j = 0; j < 9; j++) { x += 14 + k() * 42; y += (k() - .42) * 30; d += ` L${x} ${y}`; e += ` L${x} ${y + 3}`; }
          g.lineWidth = 2 + k() * 2; g.strokeStyle = '#1d110d8c'; g.stroke(new Path2D(d));
          g.lineWidth = 1.4; g.strokeStyle = '#e0a56a3d'; g.stroke(new Path2D(e));
        }
        for (let i = 0; i < 2600; i++) {
          p.oval((k() * 2 - 1) * 900, k() * 1500 - 750, .6 + k() * 2.2, .5 + k() * 1.5, i % 2 ? '#1a0f0b4d' : '#eebc8424');
        }
      });
      g.save(); g.globalCompositeOperation = 'multiply';
      const cx = tall ? -60 : -150, dark = g.createRadialGradient(cx, -20, 60, 0, 40, tall ? 560 : 680);
      dark.addColorStop(0, '#fff'); dark.addColorStop(.34, '#d39a6e'); dark.addColorStop(.68, '#553024'); dark.addColorStop(1, '#0d0706');
      g.fillStyle = dark; g.fillRect(-1700, -1300, 3400, 2700); g.restore();
      glow(cx, -40, 420, '#ff9a48', .3 * warm);

      const wordy = word >= 0, print1 = wordy || finale !== null ? 1 : ease(b * 1.35), lift = wordy || finale !== null ? 1 : ease((b - .72) * 3.8);
      const place = (x, y, s, flip = 1, tone = 0, alpha = 1) => {
        g.save(); g.globalAlpha = alpha; g.translate(x, y); g.scale(s * flip, s); g.drawImage(stencil(tone), -347, -360, 693.3, 800); g.restore();
      };
      if (!wordy && print1 > 0) {
        g.save(); g.beginPath(); g.rect(-340, -330, 680 * print1, 760); g.clip(); place(0, 0, 1); g.restore();
        if (print1 < 1) for (const [u, v, w, q] of drift) {
          const f = (u + t * .9) % 1; g.globalAlpha = .7 * (1 - f);
          oval(-330 + 680 * print1 * f + w * 40, 40 + (v - .5) * 420 * (.3 + f) + 20 * q, 1.5 + w * 3, 1.2 + w * 2, tones[Math.floor(q * 4)]);
        }
        g.globalAlpha = 1;
      }
      if (word === 0) {
        g.save(); g.globalAlpha = opacity; const x = tall ? 88 : 150, s = tall ? .5 : .74;
        place(-x, 108, s, -1, 0, opacity); place(x, 108, s, 1, 1, opacity); g.restore();
      }
      if (word === 1) {
        place(0, 116, .82, 1, 0, opacity);
        g.save(); g.globalAlpha = opacity; const y = 116 + 94 * .82;
        glow(0, y, 150, '#ffb052', .75 * flick * opacity); glow(0, y, 46, '#fff0c0', .9 * opacity);
        g.globalAlpha = opacity;
        const f = 3 * Math.sin(t * 6); g.fillStyle = '#ffd37a';
        g.fill(new Path2D(`M${f} ${y - 42} C${22 + f} ${y - 14} 20 ${y + 20} 0 ${y + 22} C-20 ${y + 20} -20 ${y - 8} ${f} ${y - 42}Z`));
        g.fillStyle = '#fff6d8'; g.fill(new Path2D(`M${f * .6} ${y - 16} C10 ${y} 9 ${y + 16} 0 ${y + 17} C-9 ${y + 16} -9 ${y} ${f * .6} ${y - 16}Z`)); g.restore();
      }
      if (word === 2) {
        const spots = tall ? [[-104, -4, .3], [4, 24, .36, -1], [112, 0, .28], [-92, 190, .34, -1], [22, 214, .27], [114, 176, .34, -1]]
          : [[-410, 60, .46], [-236, 6, .4, -1], [-86, 96, .5], [92, 60, .42, -1], [250, 104, .48], [410, 26, .4, -1], [-316, 236, .34], [4, 270, .3, -1], [352, 246, .32]];
        spots.forEach(([x, y, s, f = 1], i) => place(x, y, s, f, i % 4, opacity * ease(opacity * 2 - i * .08)));
      }
      if (!wordy && lift < 1) {
        const open = ease(a);
        g.save(); g.globalAlpha = 1 - lift; g.translate(lift * 60, lift * 210);
        g.save(); g.filter = 'blur(12px)'; hand(g, open, '#0a0504b0', 24 + 20 * lift, 20 + 20 * lift); g.restore();
        hand(g, open, '#ffbd78', -3.5, -3);
        const skin = g.createLinearGradient(-110, -120, 110, 200);
        [[0, '#d98f5c'], [.42, '#a15c3a'], [.8, '#5b2f21'], [1, '#331a14']].forEach(s => skin.addColorStop(...s));
        hand(g, open, skin);
        // Creases: folded knuckles when closed, palm lines once open.
        g.lineCap = 'round'; g.strokeStyle = '#3b1b1299'; g.lineWidth = 3;
        for (const [x, y, tx, ty, w, rest] of FINGERS.slice(1)) for (const u of [.34, .66]) {
          const k = mix(rest, 1, open) * u, nx = mix(x, tx, k), ny = mix(y, ty, k);
          g.globalAlpha = (1 - lift) * mix(.15, .6, open); g.beginPath(); g.moveTo(nx - w * .3, ny + 1); g.quadraticCurveTo(nx, ny + 5, nx + w * .3, ny); g.stroke();
        }
        g.globalAlpha = (1 - lift) * open;
        for (const c of ['M-56 78 Q-16 108 50 66', 'M-54 88 Q-2 122 40 150', 'M-46 100 Q-14 130 -16 180']) g.stroke(new Path2D(c));
        g.globalAlpha = (1 - lift) * (1 - open); g.lineWidth = 4;
        for (const x of [-28, 4, 35]) g.stroke(new Path2D(`M${x} 12 Q${x + 3} 48 ${x + 1} 86`));
        g.stroke(new Path2D('M-70 92 Q-20 78 26 104 Q30 122 8 130 Q-22 132 -50 126'));
        g.restore();
      }
      if (bronze && !wordy && finale === null) {
        const k = ease((a - .8) * 5) * (1 - ease(b * 3));
        if (k > 0) { g.globalAlpha = k; drawAncient(g, bronze, 2, 56, 350, '#ffd98f', { blur: 24, glow: '#ff9a3c' }); g.globalAlpha = 1; }
      }
      // Sparks from a torch held out of frame.
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const [u, v, w, q] of grit) {
        const f = (v + t * (.05 + w * .06)) % 1, half = tall ? 200 : 460;
        g.globalAlpha = Math.sin(f * 3.14) * .75; oval((u * 2 - 1) * half + Math.sin(t + q * 9) * 24, 420 - f * 900, .8 + w * 1.6, .8 + w * 1.6, '#ffb45c');
      }
      g.restore();
    },
  });
}
