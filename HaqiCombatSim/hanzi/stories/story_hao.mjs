// 好 · Top 82 · see docs/top082_hao.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shadow, grain } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'hao', glyph: '好', pinyin: 'hǎo', rank: 82, board: 'silk',
  groups: '111222',
  compare: '女子好',
  colors: ['#331e39', '#ffca84', '#fff1c9', '#d44355'],
  title: '咚咚，睡个好觉',
  subtitle: '摇一摇拨浪鼓，听一段晚安曲。',
  note: '古字能看到女和子，哄睡是想象的故事。',
  open: '窗前的布娃娃，还想听妈妈唱一会儿。',
  acts: [
    ['摇鼓', '摇拨浪鼓', '左右轻轻摇，两颗鼓珠轮流敲。', [-75,15,60,15], 3],
    ['相依', '靠近妈妈', '往妈妈身边挪一挪，闭上眼睛。', [182,50,68,50]],
  ],
  history: '甲骨文里，能认出“女”和“子”两个部分。',
  structure: '今天写“好”，左边是女，右边是子。',
  write: '女字旁的提朝右上，给子留些地方。',
  words: [
    '好听：妈妈的歌声真好听。',
    '好梦：梦里我也会唱这首歌。',
    '爱好：我爱唱歌，这里的好读第四声。',
  ],
  end: '鼓声歇了，月光给我们盖上小被子。',
  again: '点一点，让星星闪起来',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    shots: [[18,18,1.53],[0,15,1.62]],
    durations: [960, 2430],
    lines: [
      [[-86,-34,-122,67,-23,94],[26,9,13,61,42,78],'#ffac90'],
      [[-45,16,-79,79,-150,119],[38,37,30,65,8,86],'#ffac90'],
      [[-170,47,-44,14],[5,47,42,39],'#ffac90'],
      [[24,-62,103,-43,54,-6],[48,21,83,21,64,38]],
      [[47,-6,73,76,51,118,29,99],[61,36,68,53,68,83,59,86]],
      [[-6,62,132,62],[44,51,93,51]],
    ],
    paint(stage) {
      const {still, g, a, b, t, tall, pulse, point, word, opacity, finale, reduced, line, oval, box, path, glow} = stage;
      const { sin, cos, PI } = Math;
      const tau = 2 * PI;
      const { smooth, clamp, lerp } = RT;
      const cycle = 3 * a * tau;
      const swing = reduced ? 0 : sin(cycle);
      const turn = reduced ? 0 : sin(cycle - .49) * smooth(a * 16) * smooth((1-a) * 16);
      const lower = smooth(b / .68);
      const cuddle = smooth((b - .21) / .78);
      const yawn = reduced ? 0 : sin(PI * smooth((b - .03) / .72));
      const reach = reduced ? 0 : smooth(a * 3) * (1 - smooth((a - .68) * 3.2));
      const breath = reduced ? 0 : sin(2 * t);
      const coda = finale == null ? 0 : reduced ? 4 : Math.max(0, t - finale);
      const quilt = smooth((coda - .45) / 2.45);
      const dreamy = word === 1 ? opacity : smooth(coda / 2.2);
      const wash = (y0, y1, ...colors) => stage.wash(0, y0, 0, y1, ...colors);
      function flower(x, y, r, color, paint = oval) {
        for (let i = 0; i < 5; i++) {
          const v = i * tau / 5;
          paint(x + r * .57 * sin(v), y - r * .57 * cos(v), r * .33, r * .48, color, v);
        }
        paint(x, y, r * .23, r * .23, '#ffe19a');
      }
      function star(x, y, r) {
        g.save();
        g.translate(x, y);
        g.scale(r, r * 1.28);
        path('M0-1 Q.09-.1 1 0 Q.09.1 0 1 Q-.09.1-1 0 Q-.09-.1 0-1', '#ffefae');
        g.restore();
      }
      // The same flower travels from the branch to the drum and the quilt.
      function petal(x, y, r, angle) {
        g.save();
        g.translate(x,y);
        g.rotate(angle);
        g.scale(r, r * (.68 + .25 * cos(angle * 2)));
        path('M-1 0Q-.3-1.3 1-.36L.65 0L1 .36Q-.3 1.3-1 0', '#ffae98');
        path('M-.95 0Q-.25 .25 .9-.29', null, '#ffdfb7', .14);
        g.restore();
      }

      // The round opening clips the landscape. Its sill stays behind the cushion.
      const wy = tall ? -155 : -65;
      function room(pen) {
        const {g, line, oval, box, path, glow} = pen;
        const wash = (y0, y1, ...colors) => pen.wash(0, y0, 0, y1, ...colors);
        box(-1500, -1100, 3000, 1350, wash(-640, 140, '#241935', '#542641', '#ae5f50'));
        glow(0, wy, 610, '#ffae69', .39);
        g.save();
        g.translate(0, wy);
        oval(0, 0, 346, 346, '#442236', 0, '#c17857', 5);
        oval(0, 0, 332, 332, '#7a3838', 0, '#924440', 9);
        oval(0, 0, 318, 318, wash(-318, 140, '#17193f', '#3e4e88', '#c28b97'), 0, '#ffc97c', 5);
        g.clip();
        glow(92, -158, 205, '#ffd896', .66);
        oval(92, -158, 75, 75, wash(-232, -82, '#fffdea', '#ffe298'));
        path('M23-138Q74-71 158-124A75 75 0 0 1 23-138Z', '#ffd38473');
        path('M58-174Q69-165 78-177M106-176Q119-165 127-174',null,'#db8e5c67',3);
        path('M-345-65Q-240-132-201-105T-75-45T46-53T158-27T318-75V320H-345Z', '#645784');
        path('M-334-68Q-277-66-208-4T-40 39T99 60T237-3T340-39V330H-334Z', '#383866');
        // Blossoms frame the moon without crossing either face.
        path('M-308-170Q-238-134-179-199Q-233-119-291-137Z M-238-150Q-193-152-133-133Q-211-145-238-141Z', '#34203e');
        for (const [x, y, r] of [[-244,-158,11],[-210,-170,15],[-182,-196,9],[-170,-139,12],[-135,-134,6]]) {
          flower(x, y, r, '#e6938a', oval);
        }
        g.restore();
        oval(0, wy, 317, 317, null, 0, '#ffc97c', 4);

        // Recessed lattice and silk lamps, raised to the sides of the moon on a phone.
        for (const side of [-1, 1]) {
          g.save();
          g.scale(side, 1);
          box(367, -1100, 592, 1210, '#381f395e');
          for (let x = 370; x < 960; x += 96) {
            box(x, -1100, 13, 1210, '#3a1c31');
            box(x, -1100, 3, 1210, '#be765899');
          }
          for (let y = -635; y < 120; y += 190) {
            box(368, y, 592, 12, '#472136');
            line([368,y+11,960,y+11], '#cb725b95', 2);
            for (let x = 377; x < 930; x += 96) {
              line([x,y+28,x+48,y-20,x+96,y+28,x+48,y+76,x,y+28], '#562738', 7);
            }
          }
          path('M510-870Q763-355 749-136Q731 8 618 221L1400 320V-870Z', wash(-460, 210, '#2a172e', '#60223a', '#27152c'));
          path('M650-720Q899-179 742 85Q928-160 650-720M756-575Q955-95 894 66Q1032-96 756-575', '#9e3b4340');
          g.restore();
        }

        box(-1500, 108, 3000, 1080, wash(108, 407, '#883d41', '#56213a', '#25182e'));
        for (const y of [108, 116, 122, 232, 260]) line([-1500,y,1500,y], '#eda8656b', 3);
        if (tall) {
          path('M-730 265Q-346 261-14 316T730 252V1000H-730Z', wash(270, 655, '#6e3044', '#2a1a36'), '#b06657', 7);
          path('M-602 306Q-346 285-14 340T602 314', null, '#db81645c', 3);
          for (let j = 0; j < 12; j++) flower(65 * j - 360, 395 + (j % 3) * 46, 14, '#a34b50a0', oval);
        }
        grain(pen,-1000,114,2000,146,330,'#ffbf8424','#3d132629');
        for(let i=0;i<83;i++){
          const x=i*24-985;
          line([x,232,x+11,244,x+24,232],'#f19f776e',2);
        }
        oval(0, 183, 386, 47, '#23132d82');
        oval(0, 158, 342, 59, wash(147, 218, '#bc5262', '#612340'), 0, '#4a1e36', 5);
        oval(0, 145, 340, 55, wash(90, 213, '#ffa76e', '#d4514e'), 0, '#ffcb7c', 5);
        g.save();g.clip();
        for(let j=-2;j<=2;j++)for(let i=-9;i<=9;i++){
          const x=41*i+20*(j%2),y=145+18*j;
          line([x-20,y,x,y-9,x+20,y,x,y+9,x-20,y],'#fff3b52e',1.5);
          oval(x,y,5,3,null,0,'#e87950');
        }
        g.restore();
        g.setLineDash([6, 7]);
        oval(0, 145, 322, 46, null, 0, '#ffd196', 2);
        g.setLineDash([]);
      }
      // Cache the set for real-time playback. Offline close-ups need the
      // full vector edges of the window and the pin stitches in the cushion.
      still('hao', room);
      g.save();
      g.translate(0, wy);
      g.beginPath();
      g.arc(0, 0, 315, 0, tau);
      g.clip();
      for (let i = 0; i < 34; i++) {
        const x = i * 131 % 601 - 300, y = i * 83 % 323 - 306;
        if (Math.hypot(x-92,y+158)<80 || y > -93) continue;
        const shine = 1 + .48 * sin(1.7 * t + 3 * i);
        if (i % 4) oval(x, y, shine, shine, '#ffeccc');
        else star(x, y, 4 * shine);
      }
      if (dreamy) {
        g.save();
        g.globalAlpha *= dreamy;
        path('M54-157Q64-143 78-157 M106-157Q119-143 130-157 M84-136Q93-127 102-136',null,'#ae6246',4);
        for (const x of [56,130]) oval(x,-140,10,6,'#f7826370');
        g.restore();
      }
      g.save();
      g.translate(18 * sin(.21 * t), 0);
      path('M-318-178h65q11-22 39-12q38-46 69 1q32-3 41 11h55q12 0 12 6h-281Z M59-112h109q5-14 22-10q29-41 54-5q20-4 29 15h64v7H59Z', '#ffe2c885');
      line([-175,-156,-78,-156], '#ffe8c784', 3);
      line([138,-94,226,-94], '#fff4b280', 3);
      g.restore();
      for (let i = 0; i < 8; i++) {
        const u = (t * .12 + i * .137) % 1;
        g.save();
        g.globalAlpha *= sin(PI * u);
        petal(-202 + 458 * u + 27 * sin(i + u * 9), -174 + 237 * u + 23 * sin(11*u + i), 5+i%4, 9*u+i);
        g.restore();
      }
      g.restore();

      for (const side of [-1, 1]) {
        g.save();
        g.scale(side, 1);
        const drop = tall ? 470 : 620;
        g.translate(tall ? 300 : 520, (tall ? -291 : -127) - drop);
        g.rotate(.018 * sin(1.4 * t + side));
        g.translate(0, drop);
        line([0,-750,0,115], '#f0ac61', 3);
        glow(0, 0, 184, '#ff812c', .63 + .06 * breath);
        oval(0, 0, 52, 67, wash(-67, 67, '#bf4836', '#ffce66', '#bd3a35'), 0, '#ffa75a', 3);
        for (const rx of [16, 37]) oval(0, 0, rx, 65, null, 0, '#af382969', 2);
        for (const y of [-63, 63]) box(-23, y - 5, 46, 10, '#59212a', 4, '#eda955');
        oval(0, 86, 6, 7, '#ffda7b');
        path('M-5 96H5L12 149H-12Z', '#d44138', '#923236');
        line([-5,99,5,99], '#ffc065', 6);
        g.restore();
      }

      // Pivot both dolls at their seats. The head and eyelids settle after the body.
      const handX = 4 - 201 * lower + 8 * swing;
      const handY = 78 + 66 * lower + 19 * sin(lower * PI) - 10 * reach + breath * (1-lower) * 2;
      const childX = 182 - 114 * b;
      const motherX = -145 + 29 * b;

      // The far sleeve goes behind the child's back. The hand comes forward
      // only once the shoulder is within reach.
      const embrace = smooth((b - .47)/.34);
      if (embrace) {
        g.save();
        g.translate(motherX + 52, 43);
        g.scale(embrace, 1);
        path('M-6-23Q71 34 176-6C227-22 233 22 205 34Q42 114-9 48', wash(-18,70,'#ff996a','#bb3245'), '#772338', 4);
        g.restore();
      }
      function doll(x, s, child) {
        const seam = child ? '#224452' : '#722739';
        const light = child ? '#99ecd0' : '#ffb36f';
        const fabric = child ? wash(-18, 138, '#99e6c4', '#4eb6a8', '#236477')
          : wash(-27, 137, '#ff9261', '#df5150', '#931939');
        shadow(g,x+21-14*b,158,s*173,s*34,'#461331c6');
        oval(x, 150, s * 130, s * 26, '#5b1d358c');
        g.save();
        g.translate(x, 153 - s * 134);
        g.scale(child ? -s : s, s);
        path('M-11-41C-93-44-91 38-108 86Q-121 128-69 134Q6 148 76 131C124 109 74-35-11-41Z', fabric, seam, 4);
        path('M-101 104Q-51 136 87 109Q84 118 71 120Q-48 147-101 104Z', light);
        path('M-45-9Q9 46 63 46L73 31Q32 26-18-22 M48-13Q18 27-50 62Q22 46 66 1Z', '#ffe5af', seam, 2);
        path('M-93 65Q-22 79 88 59L92 84Q-15 106-102 86Z', child ? '#ec8a54' : '#7b2e55', seam, 3);
        line([-90,77,-26,82,23,80,85,71], '#ffd67f', 3);
        flower(-79, 101, 11, light);
        flower(-50, 113, 7, light);
        oval(70, 127, 47, 17, seam, -.18);
        path('M29 135Q96 145 115 119', null, '#ffd797', 5);
        const tipX = child ? 56 + 50 * reach + 20 * cuddle - 22 * yawn : handX - x;
        const tipY = child ? 62 - 95 * reach - 108 * yawn - 7 * swing - 8 * cuddle : handY - 19;
        function sleeve() {
          // Bend the embroidered sleeve toward the wrist. The cuff retains
          // its width as the elbow folds and the hand returns to the lap.
          const sx = -49, sy = 23;
          const dx = tipX - sx, dy = tipY - sy;
          const len = Math.hypot(dx,dy);
          const bend = child ? 40 + 35*yawn - 17*reach : 32 + 30 * lower;
          g.save();
          g.translate(sx,sy);
          g.rotate(Math.atan2(dy,dx));
          const elbow = .39 * len;
          g.beginPath();
          g.moveTo(-22,12);
          g.bezierCurveTo(-33,-15,-13,-37,14,-22);
          g.quadraticCurveTo(elbow,bend - 34,len - 6,-23);
          g.lineTo(len-4,21);
          g.quadraticCurveTo(elbow,bend+48,-22,12);
          g.fillStyle = child ? wash(-28,63,'#b7f6d4','#5cc5ad','#2b7d8a')
            : wash(-28,63,'#ffb276','#e95650','#ab2441');
          g.fill();
          g.strokeStyle = seam; g.lineWidth = 3.5; g.stroke();
          g.beginPath();
          g.moveTo(-13,12);
          g.quadraticCurveTo(elbow,bend+33,len-9,15);
          g.strokeStyle = light; g.lineWidth = 3; g.stroke();
          line([len-23,-14,len-17,23], seam, 2.5);
          line([len-14,-17,len-9,21], '#ffedbe', 10);
          flower(elbow - 12, bend * .47, 13, '#ffe09b');
          flower(elbow + 5, bend * .51 - 11, 6, light);
          if (child) {
            g.translate(len,0);
            oval(0, -1, 19, 17, '#ffc590', -.12, '#a1534c', 3);
            oval(-4,-12,9,7,'#ffdfb6',-.44,'#a1534c',2);
            path('M8 -7q-5 1-6 6m10 0q-6 0-8 5',null,'#cf7259',2);
          }
          g.restore();
        }
        if (!child) sleeve();

        const tilt = (child ? .23 : .2) * cuddle + breath * .022
          + (child ? -.16 * yawn - turn * .055 + reach * .081 : .037 * swing + .05 * (1-cuddle));
        g.save();
        g.translate(0, -16 + breath * 2 + cuddle * 6 - (child ? 10 * yawn + 4 * reach : 0));
        g.rotate(tilt);
        g.translate(0, -70);
        const hair = wash(-125, 30, '#67324b', '#311c39', '#20142d');
        oval(-42, -87, 48, 44, hair, -.42, '#ffc28c', 3);
        path('M-78-91Q-50-133-24-114M-68-81Q-45-119-21-107', null, '#a362626b', 5);
        oval(-7, -11, 97, 92, hair, -.08, '#ffbb79', 3);
        oval(16, 5, 77, 72, wash(-58, 78, '#f2a573', '#ffe6bb', '#ffbf91'), .06, '#522339', 3);
        path('M-40 33Q-2 14 30-40Q53-6 91-16L78-50Q21-95-24-54Z', '#c7664940');
        oval(-48, 24, 17, 16, '#ffb282', 0, '#72283b', 3);
        path('M-37 21Q-6 16 31-51Q55-19 91-22Q88-82 18-95Q-68-111-90-26L-72 24L-46 48Z', hair);
        path('M-79-41Q-58-86 4-83M-53-10Q-17-20-6-42M46-61Q58-45 75-42', null, '#99505b75', 5);
        path('M-99-60Q-72-113-17-88Q-64-93-99-60Z', '#ffc587');
        path('M-77-79Q-31-121 35-93M-20-85Q24-97 63-65M-57-67Q-23-84 9-80',null,'#cf7c7594',2);
        if (child) {
          path('M-76-71Q-129-84-119-52Q-110-39-76-71Q-81-113-95-105Q-108-89-76-71Z', '#e9534a', '#862540', 3);
          oval(-78,-70,11,10,'#ffcf72');
        } else {
          line([-98,-83,-53,-55], '#eaa559', 6);
          g.save();
          g.translate(-85,-56);
          g.rotate(-tilt + .067 * sin(t*3.2) - .17 * turn);
          line([0,0,0,39], '#ffcd73', 2);
          for(const y of [8,15,22,29]) oval(0,y,2.8,2.8,'#ffecbb');
          oval(0,43,6,11,'#8de1bf');
          oval(-1,40,1.6,4,'#e3fff8');
          g.restore();
          flower(-78, -65, 23, '#ff746a');
          flower(-53, -77, 13, '#ffd98c');
        }
        const blink = reduced ? 0 : smooth(1 - Math.abs((t + (child ? 0 : 1.14)) % 4.6 - 3.2) / .16);
        const shut = Math.max(blink, child ? smooth((b - .41) / .49) + .66*yawn : smooth((b - .55) / .4));
        const look = reduced ? 1 : smooth((t-2.2)/.85) * (1-cuddle);
        const gaze = child ? -3 + 6 * look : 3 + 2 * look;
        for (const ex of [2, 64]) {
          g.save();
          g.translate(ex, 7 - 2 * reach);
          path('M-11-19 Q-2-25 9-18', null, '#773342', 3.5);
          oval(-1, 21, 16, 9, '#f98b7b9c');
          line([-7,22,-4,18,0,22,3,18], '#ffae87',1.8);
          if (shut < .95) {
            const height = (child ? 13 : 10.8) * (1 - shut);
            g.save();
            g.translate(3 + look - turn * 2.7, gaze * (1-shut));
            oval(0, 0, 11, height*1.03, '#fff3db');
            oval(1, 0, 9, height, '#412034');
            oval(1, .46*height, 6, .34*height, '#a65549');
            oval(4, -.48*height, 3.3, .25*height, '#fffdea');
            oval(-3, .21*height, 1.7, .13*height, '#ffecbf');
            g.restore();
          }
          g.globalAlpha *= clamp(shut);
          path('M-11 0Q0 12 11-1', null, '#4c2434', 4);
          g.restore();
        }
        path('M30 18Q32 22 37 20',null,'#dc896d',2.1);
        const singing = child ? 0 : (1 - lower) * (.5 + .5 * sin(t * 4.2));
        const mouth = child ? 13*yawn + 7*reach : 10*singing;
        if (mouth > .15) {
          oval(36, 35, 8 + 4*reach, mouth, '#942d40');
          oval(36, 35+.58*mouth, 5+3*reach, .31*mouth, '#ff877e');
        }
        g.globalAlpha *= (1 - smooth(mouth/5));
        path('M25 30Q35 42 47 30', null, '#993441', 3.5);
        g.restore();
        if (child) sleeve();
        g.restore();
      }
      doll(motherX, 1, false);
      doll(childX, .79, true);
      if (embrace > .79) {
        g.save();
        const hold = smooth((embrace-.79)/.21);
        g.translate(childX+78-12*hold, 73 + 2*breath);
        g.scale(hold,hold);
        oval(0,0,18,22,'#ffbe8d',-.55,'#9f4c4b',3);
        path('M-11-7Q-1-6 4 2 M-12 1Q-5 2-2 8',null,'#dc7758',3);
        path('M9-23Q24-21 29 17L15 21Q16-3 5-13Z','#ed5750','#87223c',3);
        path('M7-15Q16-9 18 14',null,'#ffdc95',5);
        g.restore();
      }

      // Cords swing in opposition while the drum turns about its handle.
      g.save();
      if (lower) {
        g.globalAlpha *= lower;
        shadow(g,-268,168,74,17,'#43142add');
        g.globalAlpha = 1;
      }
      g.translate(handX, handY);
      g.rotate(.18 * swing - 1.36 * lower);
      line([0,17,0,-78], '#702438', 14);
      line([0,15,0,-78], '#f49b47', 8);
      oval(0, 0, 18, 15, '#ffc695', 0, '#973849', 3);
      path('M-7 3Q0-8 14-6', null, '#eb8868', 3);
      g.translate(0, -82);
      g.scale(1 - .32 * Math.abs(swing), 1);
      oval(-10 * swing, 3, 44, 44, '#a12b35', 0, '#792237', 4);
      oval(-7 * swing, 2, 44, 43, null, 0, '#f89759', 3);
      oval(3 * swing, -2, 42, 42, wash(-44, 44, '#fff1a6', '#f69148'), 0, '#ffcf71', 3);
      oval(0, -2, 36, 36, '#c93436', 0, '#9e2832', 2);
      g.setLineDash([2, 7]);
      oval(0, -2, 30, 30, null, 0, '#ffe6a6', 3);
      g.setLineDash([]);
      for(let i=0;i<15;i++){
        const v=i*tau/15;
        oval(38*sin(v),-2+38*cos(v),2.4,2.4,'#93342f');
        oval(38*sin(v)-.5,-3+38*cos(v),1.7,1.7,'#fff0a7');
      }
      oval(-12+9*swing,-24,16,5,'#fff6bb3b',-.42);
      flower(0, -2, 20, '#ffc960');
      for (const side of [-1, 1]) {
        const tap = Math.max(0, side * turn);
        const angle = .62 + tap * 2.29 + lower * (1.56 + side * .4);
        const x = side * (42 + 26 * cos(angle)), y = 26 * sin(angle);
        line([side * 42,0,x,y], '#852b3a', 5);
        line([side * 42,0,x,y], '#ffe2a3', 2);
        const hit = smooth((tap-.78)/.22);
        if (hit) {
          glow(x, y, 43, '#ffcf54', hit);
          const radius = 23 - 12 * side * cos(cycle-.49);
          g.save();
          g.globalAlpha *= hit;
          oval(x, y, radius, radius, null, 0, '#fff2bb', 2);
          g.restore();
        }
        oval(x, y, 8, 8, '#ffce68', 0, '#84343c', 2);
        oval(x-2, y-3, 3, 3, '#fff7cf');
      }
      g.restore();

      // Each pair of drumbeats sends up one blossom. Their paths unfurl
      // between the silhouettes, leaving the line of sight clear.
      if (!reduced) for (let i=0; i<3; i++) {
        const u = clamp((a*3-i-.24)/.74);
        if (!u || u===1) continue;
        g.save();
        const x = 8 + 26 * sin(u*5+i), y = -38-138*u;
        g.globalAlpha *= sin(u*PI);
        glow(x,y,52,'#ffbe63',.62);
        g.translate(x,y); g.rotate(2*u);
        flower(0,0,9+7*u,'#ffce83');
        star(-13,21,5);
        g.restore();
      }

      // Moonlight reaches the hem first. Unfurl the full-size fabric
      // from the cushion, keeping its embroidery in proportion.
      if (coda) {
        g.save();
        g.globalAlpha *= smooth(coda/.8);
        glow(55,-51,285,'#fff1bd',.14);
        for (let i=0; i<11; i++) {
          const v = clamp((coda - i*.055)/1.62);
          if (v<=0 || v>=1) continue;
          const x = lerp(92, -165 + 31*i,v) + 22*sin(tau*v+i*.3);
          const y = lerp(wy-94,121,v);
          glow(x,y,36,'#ffe278',sin(PI*v)*.8);
          star(x,y,10*sin(PI*v));
        }
        g.restore();
      }
      if (quilt) {
        g.save();
        g.translate(-13,166 - 3 * breath * quilt);
        g.globalAlpha *= smooth(quilt * 4);
        shadow(g,0,-7,240,36,'#45234cba');
        g.beginPath();
        g.moveTo(-212,-155);
        g.lineTo(208,-155);
        g.lineTo(208,-19);
        g.bezierCurveTo(151,23,-139,23,-212,-18);
        g.clip();
        g.translate(0,(1-quilt)*116);
        g.rotate(.06*sin(PI*quilt));
        const cover = 'M-205-18 Q-210-103-156-120 Q-77-106-20-97 Q41-81 116-93 Q183-96 201-21 Q140 15 29 13 Q-139 17-205-18Z';
        path(cover,wash(-125,18,'#5376ab','#334d99','#302964'),'#221c4e',4);
        g.save();
        g.clip(new Path2D(cover));
        for (let i=-4;i<=4;i++) {
          g.save();
          g.translate(i*46,0);
          path('M0 -111q34 47-7 131',null,'#b2d7ff25',15);
          star(10,-54+(i%2)*22,6);
          flower(-12,-23+(i%2)*7,8,'#f38b89');
          g.restore();
        }
        path('M-225-25Q-93 37 215-19',null,'#ffc387',5);
        g.restore();
        path('M-207-55 Q-194-144-129-121 Q-52-111 4-91 Q61-86 113-98 Q176-103 194-44 Q163-83 116-73 Q35-58-12-69 Q-114-94-144-97 Q-188-102-207-55Z',wash(-116,-61,'#fff8ce','#ffcc99','#eb916d'),'#7c3e52',3);
        g.setLineDash([4,6]);
        path('M-192-82Q-179-121-130-112 Q-51-94 0-84 Q49-73 119-91 Q156-96 178-70',null,'#ad5449',2);
        g.setLineDash([]);
        g.restore();
      }
      if (pulse) {
        g.save();
        g.globalAlpha = pulse;
        for (let i = 0; i < 7; i++) {
          const angle = i * tau / 7;
          const spread = reduced ? 62 : 106 * (1 - pulse * pulse);
          const x = point[0] + spread * sin(angle), y = point[1] - spread * cos(angle);
          glow(x, y, 35, '#ffc556', .85);
          star(x, y, 7 + i);
        }
        g.restore();
      }
    },
  });
}
