// Top #34 Hanzi v2 Story: 生 (shēng) — 破土抽芽，生机勃勃
// Bespoke sunlit spring hillside with underground seed & root cross-section, flying soil crumbs,
// two tiers of unfurling emerald leaves echoing "生", and fluttering spring butterflies. Design card: hanzi/docs/top034_sheng.md.

export const meta = {
  id: 'sheng',
  glyph: '生',
  pinyin: 'shēng',
  title: '破土抽芽，生机勃勃',
  subtitle: '春雨润暖大地，小绿芽顶开泥土节节长高，迎着阳光生机勃勃！',
  tag: '汉字互动故事 · 常用第 34 字',
  meta: '五笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '象形兼指事字，甲骨文象草木破土向上生长之形；春雨唤新苗舒叶为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_sheng.html',
  theme: {
    bg: '#18241e',
    paper: '#faf5e4',
    accent: '#7bd96c',
    accentHi: '#dcface',
    cinnabar: '#c84a34',
    ink: '#1e1d18',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sSprout', label: '破土' },
    { id: 'sThrive', label: '生机' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '横', '横', '竖', '横'],
    introCaption: '生一共五笔：先写短撇和上面两横，第四笔写中间一竖，最后写长横稳稳托底。',
    doneCaption: '写好了！生，生长的生，生命的生。',
  },
  texts: [
    '破土抽芽，生机勃勃',
    '春雨润暖大地，小绿芽顶开泥土节节长高，迎着阳光生机勃勃！',
    '汉字互动故事 · 常用第 34 字',
    '五笔规范描红 · 宣纸米字格 · 建议开启声音',
    '象形兼指事字，甲骨文象草木破土向上生长之形；春雨唤新苗舒叶为教学意境，书写依规范楷书。',
    '初见', '破土', '生机', '成字', '写字', '词意', '余韵',
    '唤醒新芽破土长高',
    '轻点新苗舒展双层嫩叶',
    '舒展翠绿嫩叶',
    '春雨刚停的暖褐田垄里，一颗饱满的小种子正睡在松软泥土下蓄力。',
    '轻轻一点，洒下暖暖春光唤醒小芽，看它顶开泥土向上生长。',
    '翠绿新茎节节拔高，两层嫩叶迎着晨曦舒展开来，满坡都是勃勃生机！',
    '甲骨文下面是大地厚土，上面是破土舒叶的新苗，正是一天天长高的“生”。',
    '生一共五笔：先写短撇和上面两横，第四笔写中间一竖，最后写长横稳稳托底。',
    '写好了！生，生长的生，生命的生。',
    '生长：吸收阳光雨露一天天长高。',
    '生命：世间万物鲜活跳动的力量。',
    '生日：来到这个世界值得庆祝的那一天。',
    '带着阳光般的好奇心天天向上，每一天都会长出崭新的本领。',
    '轻点春原泥土，绽开更多嫩绿小苗',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeSoilPebbles(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 34 }, () => ({
      dx: (r() - 0.5) * 920,
      dy: 28 + r() * 210,
      rx: 5 + r() * 9,
      ry: 3 + r() * 5,
      tone: r(),
    }));
  }

  function makeDew(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 28 }, () => ({
      x: 360 + r() * 1680,
      y: 90 + r() * 430,
      rad: 1.8 + r() * 2.5,
      ph: r() * TAU,
    }));
  }

  // Local coordinates start at the intersection of the stem and the soil.
  // Only fixed contours are cached. Moving shapes use the canvas transform.
  const shapes = new Map();
  function path(g, d, fill, stroke, width = 2) {
    if (!shapes.has(d)) shapes.set(d, new Path2D(d));
    const p = shapes.get(d);
    if (fill) { g.fillStyle = fill; g.fill(p); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(p); }
  }
  function oval(g, x, y, rx, ry, color, angle = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle, 0, TAU);
    g.fillStyle = color;
    g.fill();
  }
  function wash(g, y0, y1, ...colors) {
    const grad = g.createLinearGradient(0, y0, 0, y1);
    colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
    return grad;
  }
  function halo(g, x, y, r, color) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, color + '00');
    g.fillStyle = grad;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  const { smooth } = RT;
  function drop(g, x, y, size, stretch = 1) {
    g.save();
    g.translate(x,y);
    g.scale(size, size * stretch);
    oval(g,0,0,10,10, wash(g,-10,10,'#e4ffff','#8fe6ef','#258ea3','#f5ffa6'));
    path(g,'M-9 0Q-6 11 6 5Q-5 9-9 0Z','#e8fffe');
    oval(g,-3,-4,3.4,2.7,'#ffffff',-.57);
    oval(g,4,4,1.7,1.2,'#fffed7');
    g.restore();
  }

  function splash(g, x, age) {
    if (age < 0 || age > .75) return;
    g.save();
    g.translate(x,-9);
    const p = age / .75;
    g.globalAlpha *= 1 - smooth(p);
    oval(g,0,0,8+92*p,11*p,'#96e1e452');
    g.strokeStyle = '#edffff';
    g.lineWidth = 3;
    g.stroke();
    for (let i=0; i<9; i++) {
      const lift = 120 + 197 * Math.abs(Math.cos(i * 4.7 + i*i));
      const dy = p * (432 * p - lift);
      if (dy < 0) drop(g, (i - 4) * p * 42, dy, .3 + i%3 * .12);
    }
    g.restore();
  }

  function firstRain(g, age, tall) {
    if (age < 0 || age > 3.5) return;
    const start = tall ? -465 : -338;
    const pull = smooth((age-1.68)/1.45);
    const weight = smooth(age/1.42);
    g.save();
    g.globalAlpha *= 1 - pull;
    g.translate(-394*pull, start - 192*pull - 31*(1-weight)
      - 18 * Math.sin(11*Math.max(0,age-1.42)) * (1-pull));
    path(g,'M-1480-590Q-569-360-219-49',null,'#354b34',19);
    path(g,'M-1480-597Q-569-366-219-56',null,'#839342',6);
    path(g,'M-608-286Q-491-346-260-187Q-362-154-501-248Q-434-115-453-24Q-583-114-608-286Z',
      wash(g,-300,-20,'#0c453c','#307948','#98c83f'));
    path(g,'M-424-191Q-420-72-368-26Q-298-95-424-191Z','#285d41');
    path(g,'M-263-71Q-165-208 0 0Q-182 28-263-71Z',wash(g,-127,10,'#d7ec63','#79b845','#22543c'),'#366e30',4);
    path(g,'M-263-71Q-119-95 0 0Q-182 28-263-71Z','#2156326b');
    path(g,'M-262-72Q-119-95 0 0M-222-76Q-177-92-164-115M-151-63Q-109-71-94-88M-190-72Q-171-26-154-17M-119-59Q-96-25-61-8',null,'#b3d859',3);
    path(g,'M-254-80Q-158-197 0 0',null,'#fdfc9e',4);
    for (const [x,y,r] of [[-185,-90,.85],[-112,-62,.46],[-84,-49,.32],[-69,-27,.6],[-420,-110,.9]]) drop(g,x,y,r);
    if (age < 1.42) {
      path(g,'M-13 0Q-4-1-14 21L14 21Q5 11 0 0Z','#c2f8f5');
      drop(g,0,13+8*weight,1+weight,1.2);
    }
    g.restore();
    if (age >= 1.42 && age < 2.2) {
      const p = (age-1.42)/.78;
      drop(g,0,lerp(start+21,-10,p*p),2,1.2+.45*p);
    }
    splash(g,0,age-2.2);
    if (age>2.2) {
      g.save();
      const seep = smooth((age-2.2)/.8);
      g.globalAlpha *= .59 * (1-smooth((age-3)/.5));
      oval(g,0,-7+seep*22,62*seep,4+42*seep,'#51311fde');
      g.restore();
    }
  }

  function bloom(g, x, y, size, time, color) {
    if (time < 0) return;
    g.save();
    g.translate(x,y);
    const open = smooth((time-.2)/.65);
    const scale = size * smooth(time/.54);
    g.scale(scale,scale);
    g.rotate(.09*Math.sin(time*4)*Math.exp(-time));
    path(g,'M0 0Q13-43 0-84',null,'#406335',7);
    path(g,'M0 0Q13-43 0-84',null,'#9ecc49',3.5);
    path(g,'M4-27Q-36-29-43-54Q-8-56 4-27M6-50Q12-73 43-71Q39-48 6-50','#7ba639','#bad353',2);
    g.translate(0,-85);
    g.scale(.23+.77*open,.6+.4*open);
    for(let i=0;i<8;i++) {
      g.rotate(TAU/8);
      oval(g,0,-13,8,15,color);
      oval(g,0,-9,2.5,10,'#fff7ac8c');
    }
    oval(g,0,0,10,10,'#da662f');
    oval(g,0,-2,8,7,'#ffc738');
    oval(g,2,-4,4,3,'#fff499');
    g.restore();
  }

  // One landing, compression and release. The drop leaves the same point at
  // which the upper leaf had been carrying it, then seeds the first flower.
  function visitors(g, age, closing, t, reduced) {
    const arrived = smooth(age/2.35);
    const away = smooth((age-2.78)/1.37);
    const returning = smooth(closing/2.85);
    const hover = (1-arrived) + away*(1-returning);
    const arc = Math.sin(Math.PI*arrived);
    const x = lerp(lerp(-352,-74,arrived)-254*away,-160,returning);
    const y = lerp(lerp(-133,-248,arrived)-118*arc-40*away,-108,returning);
    const phase = reduced ? 0 : (age < 2.35 ? 17*age :
      17*2.35 + 2.9*Math.sin((age-2.35)*2) + 15*Math.max(0,age-2.8)
      - 13*Math.max(0,closing-2.72));
    g.save();
    g.globalAlpha *= smooth(age/.72);
    drawButterfly(g,x + hover*33*Math.sin(2.6*t), y + hover*32*Math.sin(3.7*t)
      + 19*smooth((age-2.35)/.34)*(1-away) - 110*Math.sin(Math.PI*away),
      phase, .72+.53*arrived-.21*away, '#ffd557');
    const drift = Math.sin(Math.PI*returning);
    drawButterfly(g,lerp(254,144,arrived)+146*away-89*returning+27*Math.sin(t*1.8),
      -168-58*Math.sin(t*1.7)-87*drift, t*18+.6, .65+.29*arrived,'#ff9a90');
    if (!reduced && age >= 2.95 && age < 4.1) {
      const p = (age-2.95)/1.15;
      const dx = lerp(-56,-170,p);
      const dy = lerp(-245,-8,p*p) - 266*p*(1-p);
      halo(g,dx,dy,36,'#fff395');
      drop(g,dx,dy,1.18,1+.36*p);
    }
    if (!reduced) splash(g,-170,age-4.1);
    g.restore();
  }

  function drawHillside(g, tall, vigor, t, bottom, rain) {
    const sunX = tall ? 104 : 185, sunY = (tall ? -566 : -410) - 32 * vigor;
    g.fillStyle = wash(g, tall ? -900 : -670, -105,
      mixCol('#122c3a', '#24545e', vigor),
      mixCol('#507c81', '#73bebe', vigor),
      mixCol('#f5cb87', '#ffefac', vigor));
    g.fillRect(-1300, -1250, 2600, 1380);
    g.save();
    g.translate(sunX, sunY);
    g.globalAlpha *= .64 + .36 * vigor;
    halo(g, 0, 0, 380, '#ffdd77');
    halo(g, 0, 0, 116, '#fff0ac');
    oval(g, 0, 0, 62, 62, '#fff9d7');
    g.translate(24 * Math.sin(t * .25), 0);
    path(g, 'M-850 59Q-768 38-643 48Q-586-25-507 14Q-428-65-330 21Q-224 11-172 42H-44Q12 42 24 58Z M-100-91H98Q164-142 232-113Q314-178 416-108Q536-129 605-91Z', '#ffefd25e');
    path(g, 'M-176 14Q-89-3-24 16Q34 9 113 20H-176Z M28 46Q124 10 225 31Q286-9 345 26Q456 13 524 46Z', '#fff5cc90');
    g.restore();
    if (rain >= 0) {
      g.save();
      g.globalAlpha *= .76 * (1-smooth((rain-2.5)/.9));
      g.translate((tall ? 300 : 480) - rain * (tall ? 65 : 103), sunY - 14 - rain * 23);
      for (let i=0; i<3; i++) {
        g.save();
        g.translate(i*45,14*Math.sin(i*4+rain*2)+12*i);
        const s = 1-i*.17;
        g.scale(s,s);
        path(g,'M5 0Q12-6 15-1Q10-3 3 3L-3 9L0 3L-11 4Z','#375455');
        g.scale(1, .35 + .59*Math.cos(8*rain + i));
        path(g,'M0 3Q-6-12-24-10Q-7-6 0 3Q5-9 15-14Q0-13 0 3Z','#375455');
        g.restore();
      }
      g.restore();
    }

    // The far ridge has a sunlit saddle behind the bright green bud.
    path(g, 'M-1300-350Q-900-589-690-405T-364-349Q-277-372-204-296Q-40-164 135-267T379-379Q462-433 530-409Q671-557 844-429T1300-475V30H-1300Z',
      wash(g,-490,-98,'#395e6c','#7c9e90','#dae1a1'));
    path(g,'M-698-411Q-540-275-369-348Q-462-301-533-288L-638-322L-573-316Z M378-378Q451-429 529-409Q443-400 376-344L402-369L332-338Z',
      '#fff3be36');
    g.save();
    g.translate(56*Math.sin(t*.17),0);
    path(g,'M-870-324Q-749-319-612-298T-304-289Q-177-279-114-268Q-354-280-446-254Q-600-244-870-324Z M50-215Q173-245 314-257T681-326Q562-276 376-248T50-215',
      wash(g,-345,-210,'#fffee400','#fffee44f','#fffee408'));
    g.restore();
    path(g, 'M-1300-293Q-1070-411-835-294T-556-249Q-433-313-309-227Q-56-73 172-206T503-276Q808-422 1014-270T1300-332V48H-1300Z',
      wash(g, -340, -80, '#275158','#4e8471','#a3ba79'));
    path(g, 'M-1300-190Q-886-247-612-183T-141-95Q110-46 510-192T1300-160V45H-1300Z',
      wash(g,-230,-20,'#16434d','#327257','#6ba053'));
    for (const side of [-1,1]) {
      g.save();
      g.scale(side, 1);
      for (let i = 0; i < 12; i++) {
        const x = 193 + i * 69, y = -45 - 106 * Math.sin(i * .25);
        const h = 27 + (i * 43 + side * 17) % 62;
        oval(g, x, y, 56, h, i % 2 ? '#245a47' : '#275948', -.2);
        oval(g, x + 28, y - 6, 35, h * .66, '#28634a');
      }
      g.restore();
    }
    path(g, 'M-1300-144Q-730-226-304-102T397-123Q816-243 1300-102V46H-1300Z',
      wash(g,-175,0,'#60903e','#3d763d','#133e35'));
    path(g,'M-989-169Q-737-189-359-117Q-651-140-761-116Z M386-114Q666-222 973-146Q794-179 671-124Z','#c9df6236');

    g.save();
    g.translate(sunX, sunY);
    g.rotate(.025 * Math.sin(.4*t));
    g.globalAlpha *= .5 + .5 * vigor;
    path(g,'M-37 23L-456 710H-245L15 35ZM-61 0L-733 665H-598L-49 0ZM24 12L-132 663H-78L46 24Z',
      wash(g,0,565,'#fff4ae00','#fff78848','#fff8a000'));
    for (let i=0; i<9; i++) {
      g.rotate(.108 + .018*Math.cos(i+t*.3));
      path(g,'M-15 36L-88 626L-12 610L5 38Z',
        wash(g,0,578,'#fffcce00','#fffcce16','#fffcce00'));
    }
    g.restore();

    for (const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      // Side branches frame the wide shot. Their tips stay well clear of the glyph.
      g.save();
      g.translate(tall ? 547 : 1048, tall ? -422 : -316);
      g.rotate(.028*Math.sin(.91*t+side));
      if (tall) g.scale(.64,.64);
      path(g,'M80-302Q-46-99-390-23Q-93-65 75-228Z','#163d37');
      for (let i=0; i<6; i++) {
        g.save();
        g.translate(-340+i*54,-30-i*12-i*i*2.7);
        g.rotate(.08*Math.cos(t+i)+.28*Math.sin(i+side));
        path(g,'M0 0Q-85-29-127 36Q-46 30 0 0Q-25 74 22 106Q61 37 0 0Z',
          wash(g,-10,102,'#113e37','#286142','#88ae40'));
        path(g,'M-116 31Q-60 3 0 0Q18 42 22 97',null,'#e6f79257',2.5);
        if (i%3===0) drop(g,21,105,.69);
        g.restore();
      }
      g.restore();
      for (let i = 0; i < 22; i++) {
        const x = 149 + i * 43;
        g.save();
        g.translate(x, 18 - 22 * Math.sin(.3*i));
        g.scale(.57 + (i*7 % 5)*.13, .69 + (i*13 % 9)*.083);
        g.rotate(.32 * Math.sin(i*137 + side) + .06 * Math.sin(1.3*t+i));
        path(g,'M0 0Q-3-56-36-81Q-17-76-4-53Q-9-110 9-121Q2-77 12-48Q21-73 52-70Q27-57 15 0Z',
          i % 3 ? '#174c36' : '#29643d');
        path(g,'M0-7Q-27-13-42-61Q-8-49 0-19Q5-37 37-47Q22-12 0-7Z',
          i % 2 ? '#76ac3c' : '#589b44');
        if (i % 3 === 0) {
          path(g,'M0-15Q28-89-7-127', null, '#b4cf48', 2.5);
          for (let p=0; p<5; p++) {
            const v = p*TAU/5;
            oval(g,-7+Math.sin(v)*7,-127-Math.cos(v)*7,4,7, (i+side)%4 ? '#ffecb8' : '#ffa686',v);
          }
          oval(g,-7,-127,5,5,'#ffad2e');
        }
        g.restore();
      }
      g.restore();
    }

    // Seal the entire lower viewport, even on very tall phones.
    g.fillStyle = wash(g, -14, 391, '#ac6635', '#603321', '#3b2222', '#211722');
    g.fillRect(-1300, 15, 2600, bottom);
    path(g,'M-1300-32Q-947-66-636-32T-180-4Q0-16 180-4Q428-68 722-26T1300-25V75Q1087 93 654 66T90 63Q0 86-266 61T-790 67T-1300 74Z',
      wash(g,-56,70,'#d29545','#9a5629','#71371c'));
    path(g, 'M-1300-32Q-947-66-636-32T-180-4Q0-16 180-4Q428-68 722-26T1300-25',
      null, '#eeb05b', 6);
    path(g, 'M-180-4Q0-16 180-4', null, '#ffe599', 4);
    path(g,'M-1200 159Q-876 79-588 144T-170 138Q-77 113 128 133T631 101T1200 143V171Q853 101 607 137T117 154T-250 179Q-381 221-724 159T-1200 189Z', '#3a1c1f40');
  }

  function drawSeed(g, grow, t) {
    g.save();
    g.translate(0, 44);
    g.globalAlpha *= .76 + .1 * Math.sin(t*3);
    halo(g,0,0,134,'#ffa425');
    g.restore();
    g.save();
    g.translate(0,44);
    g.scale(.38 + .62 * grow, .32 + .68 * grow);
    path(g,'M0 0Q-12 21 4 44T1 100Q13 66-6 41T0 0Z','#fce4a4');
    for (const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      g.translate(0, side === 1 ? 0 : 9);
      path(g,'M1 12Q26 17 38 38T88 64Q49 65 35 44T1 17Z M5 50Q12 65 32 70T67 100Q56 81 30 73T5 50Z','#ffdfa7');
      path(g,'M27 28Q48 31 68 18 M33 35Q27 43 30 52 M49 53Q67 64 74 80 M48 78Q73 77 88 87',null,'#ffe3ac',1.8);
      g.restore();
    }
    g.restore();
  }

  function drawLeaf(g, x, y, side, angle, scale, dew, t) {
    if (scale < .02) return;
    g.save();
    g.translate(x,y);
    g.scale(side * scale,scale);
    g.rotate(-angle);
    path(g,'M0 0Q33-47 96 0Q36 43 0 0Z', wash(g,-23,21,'#effb70','#9ee245','#338630'), '#346725', 2.8);
    path(g,'M0 0Q49 8 96 0Q36 43 0 0Z', '#2885438c');
    path(g,'M1 0Q41 5 91 0M24 2Q31-10 42-15M44 2Q53-9 62-11M21 2Q26 10 38 15M45 3Q50 9 61 11',
      null,'#e1fa7b',2);
    path(g,'M4-2Q33-44 95 0',null,'#f6ff9e',2.3);
    if (dew > .1) {
      g.save();
      g.translate(70,-18);
      g.scale(dew,dew);
      oval(g,0,2,10,8,'#33784e8a');
      oval(g,0,0,9,9,wash(g,-10,10,'#fff','#88ddc8','#288493','#c8fff5'));
      oval(g,-3,-4,3.1,2.8,'#fff');
      oval(g,3,4,2,1,'#d7fff6');
      if (Math.sin(t*2) > .75) {
        g.globalAlpha *= (Math.sin(t*2)-.75) * 4;
        path(g,'M-3-16Q-2-5 7-5Q-2-5-3 6Q-4-5-13-5Q-4-5-3-16','#fff');
      }
      g.restore();
    }
    g.restore();
  }

  function drawButterfly(g, x, y, flap, scale, col) {
    g.save();
    g.translate(x,y);
    g.scale(scale,scale);
    g.rotate(.32 * Math.sin(flap * .17));
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side * (.70 + .30 * Math.cos(flap)),1);
      path(g,'M0 1C0-18 38-35 27-10Q24-2 15 1C32 7 12 28 0 6Z',col,'#693633',2.3);
      path(g,'M2 2Q15-9 24-15M2 3L15 8M2 2L15 1',null,'#aa5439a0',1.7);
      oval(g,20,-11,3.5,4,'#fffad5');
      oval(g,12,10,2.6,2.6,'#ab463b');
      g.restore();
    }
    oval(g,0,1,3,12,'#432231');
    path(g,'M-7-15Q-2-15 0-8Q2-15 7-15',null,'#512834',1.8);
    g.restore();
  }

  return {
    ...meta,
    seed: 20261234,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 650 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 220 },
      },
      tall: {
        stage: { cx: 1200, cy: 695 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 260 },
      },
      viewsWide: {
        intro: { x: 1200, y: 515, z: 1.0 },
        seed: { x: 1200, y: 531, z: 1.32 },
        sprout: { x: 1200, y: 568, z: 1.37 },
        thrive: { x: 1200, y: 533, z: 1.47 },
        butterfly: { x: 1166, y: 508, z: 1.79 },
        glyph: { x: 1200, y: 508, z: 1.29 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 500, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 560, z: 1.0 },
        seed: { x: 1200, y: 560, z: 1.14 },
        sprout: { x: 1200, y: 565, z: 1.41 },
        thrive: { x: 1200, y: 544, z: 1.47 },
        butterfly: { x: 1166, y: 518, z: 1.55 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    morphSource({ layout: { stage } }) {
      return { origin: [stage.cx, stage.cy], rows: [
        [[0,-281, -34,-315], [45,17, 38,26, 28,32], '#d8fca8', '#355c32'],
        [[-75,-234, 0,-212, 75,-234], [31,25, 50,34, 69,25], '#cbf7a6', '#355c32'],
        [[-94,-137, 0,-118, 94,-137], [26,42, 50,51, 74,42], '#a8f089', '#355c32'],
        [[0,-285, 0,40], [50,15, 50,82], '#6fd662', '#355c32'],
        [[-180,-4, 0,-10, 180,-4], [15,83, 85,83], '#efbe76', '#9c432c'],
      ] };
    },
    createState() {
      return {
        openAt: null, visitAt: null, celebrateAt: null, bloomAt: [],
        grow: 0, // 0..1 stem breaking out of soil
        leavesOpen: 0, // 0..1 unfurling twin tiers of leaves + butterflies
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pebbles: makeSoilPebbles(3401),
        dew: makeDew(3405),
        crumbs: [],
        sprouts: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        openAt: null, visitAt: null, celebrateAt: null, bloomAt: [],
        grow: 0,
        leavesOpen: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pebbles: makeSoilPebbles(3401),
        dew: makeDew(3405),
        crumbs: [],
        sprouts: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.crumbs.length - 1; i >= 0; i--) {
        const c = W.crumbs[i];
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 0.00028 * dt;
        c.life -= dt / 900;
        if (c.life <= 0) W.crumbs.splice(i, 1);
      }
      for (let i = W.sprouts.length - 1; i >= 0; i--) {
        const sp = W.sprouts[i];
        sp.g = Math.min(1, sp.g + dt * 0.0026);
        sp.life -= dt / 3600;
        if (sp.life <= 0) W.sprouts.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const reduced = ctx.flags.reduceMotion;
      const t = reduced ? 0 : clock / 1000;
      const elapsed = mark => mark === null ? -1 : (clock-mark)/1000;
      const rain = reduced ? -1 : elapsed(W.openAt);
      const visit = reduced ? 8 : elapsed(W.visitAt);
      const finale = elapsed(W.celebrateAt);
      const gr = W.grow;
      // The scene already eases the reveal. Avoid accelerating a second time.
      const lf = W.leavesOpen;
      const vitality = (gr + lf) * .5;
      g.fillStyle = '#152d2d';
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);
      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > .02) {
        g.save();
        g.globalAlpha = sceneVis;
        g.lineJoin = g.lineCap = 'round';
        g.translate(st.cx, st.cy);
        drawHillside(g, portrait, vitality, t, camera.bottomEdge(1080) - st.cy, rain);
        for (const p of W.pebbles) {
          for (const dx of [-920, 0, 920]) {
            const x = p.dx + dx, y = p.dy;
            oval(g, x, y, p.rx*1.22, p.ry, '#2e151666', p.tone);
            oval(g, x, y-3, p.rx, p.ry, p.tone > .5 ? '#ad674565' : '#682e266b', p.tone);
            oval(g, x+2, y-6, p.rx*.48, p.ry*.3, '#efb96945', p.tone);
          }
        }
        if (gr === 0) firstRain(g, rain, portrait);
        drawSeed(g, gr, t);

        const split = RT.smooth(gr / .22);
        if (!reduced && split > 0 && gr < .64) {
          // Anchor soil particles to the drag as the shoot breaks the surface.
          for (let i=0; i<19; i++) {
            const p = clamp((gr-.05-.009*(i%5)) / (.31 + .014*(i%9)));
            if (p === 0 || p === 1) continue;
            const x = (i%2 ? -1 : 1) * (12 + (46+111*Math.abs(Math.sin(i*4)))*p);
            const y = -7 - (132 + 284*Math.abs(Math.cos(i*7)))*p*(1-p);
            const size = 3+i%6;
            oval(g,x,y,size,size*.75,'#804426',i+7*p);
            oval(g,x+1,y-2,size*.63,size*.48,'#d99443',i+7*p);
          }
        }
        const wind = reduced ? 0 : (1 - smooth(W.morphFade*3)) * (1-smooth((visit-4.4)/.6) + smooth(finale));
        const sway = (6 * Math.sin(t*2.5) * gr + 13*Math.sin(gr*TAU)) * wind;
        const bend = reduced ? 0 : 38*Math.sin(gr*Math.PI);
        const tip = lerp(30, -285, gr);
        const shoot = RT.smooth(gr / .24);
        if (gr > 0) {
          const stem = g.createLinearGradient(-10,0,11,0);
          stem.addColorStop(0,'#28603a');
          stem.addColorStop(.45,'#70ce43');
          stem.addColorStop(1,'#e1f657');
          g.beginPath();
          g.moveTo(0,44);
          g.quadraticCurveTo(sway*.5-bend,(tip+44)*.5,sway,tip);
          g.strokeStyle = '#225229';
          g.lineWidth = 14 + 6 * gr;
          g.stroke();
          g.strokeStyle = stem;
          g.lineWidth -= 5;
          g.stroke();
          drawLeaf(g,sway,tip+4,-1,lerp(2.1,.79,smooth(gr)),shoot*(.37+.13*gr),0,t);
        }
        for (const side of [-1,1]) {
          g.save();
          g.translate(side * split * 9, 46);
          g.scale(side,1);
          g.rotate(.42 * split);
          path(g,'M0-23Q27-16 28 3Q28 20 0 22Q-5 0 0-23Z',wash(g,-23,22,'#ffeb88','#faac39','#ab4c1e'),'#632d18',3);
          path(g,'M5-16Q25-9 22 7',null,'#ffe797',3.4);
          path(g,'M1-20Q4-1 1 17',null,'#8b471a',2.8);
          g.restore();
          g.save();
          g.translate(side * (10 + split*15),-8 - 4 * Math.sin(split*Math.PI));
          g.scale(side,1);
          path(g,'M0 4Q4-10 11-6Q23-20 34-7L44 0Z','#975027','#753619',1.5);
          path(g,'M11-6Q23-20 34-7',null,'#f8ce7e',2.5);
          g.restore();
        }

        if (gr > .45) {
          const base = RT.smooth((gr-.45)/.55);
          const low = RT.smooth(lf/.88);
          const high = RT.smooth((lf-.33)/.67);
          const ripple = .065 * Math.sin(t*2.4) * wind;
          const press = smooth((visit-2.35)/.34) - smooth((visit-2.76)/.19);
          const kick = Math.max(0,visit-2.95);
          const kickback = .24*Math.sin(19*kick)*Math.exp(-5*kick);
          for (const side of [-1,1]) {
            drawLeaf(g,sway*.48-.49*bend,lerp(-20,-118,gr),side,
              lerp(1.17,.2,low) + side*ripple, .31 * base + .69 * low, side > 0 ? high : 0, t);
            drawLeaf(g,sway*.78,lerp(-36,-212,gr),side,
              lerp(1.36,.28,high) - side*ripple + (side < 0 ? kickback - .24*press : 0),
              .81 * high, side < 0 && (visit < 2.95 || reduced) ? high : 0, t);
          }
        }
        if (finale >= 0 || W.bloomAt.length) {
          for (let i=0; i<16; i++) {
            const x = (i%2 ? 1 : -1) * (170 + 84*Math.floor(i/2));
            const mark = W.bloomAt[i%3];
            const age = mark !== undefined ? (clock-mark)/1000 - i*.046 :
              finale >= 0 ? finale - i*.15 : -1;
            const ax = Math.abs(x);
            const ground = ax<181 ? -6 : -4-.096*(ax-180) + .000095*(ax-180)**2;
            bloom(g,x,ground+5, .85+.36*Math.abs(Math.sin(i*37)), reduced && age>=0 ? 2 : age,
              ['#ffca57','#ff8c96','#fff2b2'][i%3]);
          }
        }
        if (lf > 0 && visit >= 0) visitors(g,visit,finale,t,reduced);
        g.restore();
        g.save();
        g.globalAlpha = sceneVis;
        g.lineCap = 'round';

        // Flying soil crumbs during sprout breakthrough
        if (!reduced) for (const c of W.crumbs) {
          g.fillStyle = `rgba(122,84,48,${clamp(c.life).toFixed(3)})`;
          g.beginPath();
          g.arc(c.x, c.y, c.r, 0, TAU);
          g.fill();
        }

        // Ambient golden pollen / dew motes
        for (const d of W.dew) {
          const tw = reduced ? .65 : .52 + .48 * Math.sin(t * 3 + d.ph);
          g.fillStyle = `rgba(247,216,118,${(0.62 * tw).toFixed(3)})`;
          g.beginPath();
          g.arc(d.x, d.y, d.rad, 0, TAU);
          g.fill();
        }

        // Finale interactive little sprouts with tiny blossoms!
        for (const sp of W.sprouts) {
          const sh = 56 * sp.g;
          g.save();
          g.globalAlpha = clamp(sp.life) * sceneVis;
          g.strokeStyle = '#8be878';
          g.lineWidth = 5;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(sp.x, sp.y);
          g.lineTo(sp.x, sp.y - sh);
          g.stroke();
          for (const side of [-1,1]) drawLeaf(g,sp.x,sp.y-sh*.65,side,.3,.25*sp.g,0,t);
          if (sp.g > 0.6) {
            g.fillStyle = '#ffe588';
            g.beginPath();
            g.arc(sp.x, sp.y - sh - 4, 5.5 * sp.g, 0, TAU);
            g.fill();
          }
          g.restore();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(18,24,18,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Xuan paper board + Oracle-bone sprout-from-earth -> Small Seal -> Kaishu "生"
      if (W.plateAlpha > 0.01 || W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);

        if (W.plateAlpha > 0.01) {
          drawWritingBoard(g, 'xuan', W.plateAlpha);
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.18,
            inkColor: '#1e1d18',
            ghostColor: 'rgba(138,74,28,0.2)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords upper scroll banner
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '生长', sub: '吸收阳光雨露一天天长高。', badge: '拔节' },
          { word: '生命', sub: '世间万物鲜活跳动的力量。', badge: '活力' },
          { word: '生日', sub: '来到这个世界值得庆祝的那一天。', badge: '欢庆' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 540 : 680;
          const ch = 178;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(250,245,228,0.95)';
          g.strokeStyle = '#75b858';
          g.lineWidth = 3;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#c84a34';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#faf5e4';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#1e1d18';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#3a6e2d';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#dcface' : 'rgba(250,245,228,0.48)';
            g.font = `${on ? 600 : 400} 22px "Kaiti SC","STKaiti","KaiTi",serif`;
            g.fillText(it.word, (idx - 1) * 125, ch / 2 + 28);
          });
          g.restore();
        }
      }

      g.restore();
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.state.openAt = ctx.clock;
          if (!ctx.flags.reduceMotion) ctx.bg(ctx.camTo('seed', 3300, tk));
          ctx.sound.water(0.45, 0.035);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '春雨刚停的暖褐田垄里，一颗饱满的小种子正睡在松软泥土下蓄力。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sSprout',
        label: '破土',
        async enter(ctx, tk) {
          ctx.state.openAt = null;
          ctx.bg(ctx.camTo('sprout', 800, tk));
          await RT.createStoryDrag(ctx, tk, this, {
            label: '唤醒新芽破土长高',
            caption: ['破土', '轻轻一点，洒下暖暖春光唤醒小芽，看它顶开泥土向上生长。'],
            key: 'grow', step: 0.5, duration: 1120,
            guide({ layout: { stage: { cx, cy } } }) { return [cx, cy + 30, cx, cy - 285]; },
            cue(p) {
              const { cx, cy } = ctx.layout.stage;
              for (let k = 0; k < 8; k++) {
                ctx.state.crumbs.push({
                  x: cx + (ctx.rand() - 0.5) * 42,
                  y: cy - 8,
                  vx: (ctx.rand() - 0.5) * 0.14,
                  vy: -0.08 - ctx.rand() * 0.1,
                  r: 3 + ctx.rand() * 3.5,
                  life: 1,
                });
              }
              ctx.sound.pluck(RT.PENTA[p < 0.5 ? 5 : 8], 0.11, 1.3);
            },
          });
        },
      },
      {
        id: 'sThrive',
        label: '生机',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('thrive', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点新苗舒展双层嫩叶');
          let opened = false;
          const unfurl = async () => {
            if (opened) return;
            opened = true;
            ctx.state.visitAt = ctx.clock;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
            ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
            if (!ctx.flags.reduceMotion) ctx.bg(ctx.camTo('butterfly', 2440, tk));
            await ctx.tween(1850 * ctx.flags.motionScale, t => {
              ctx.state.leavesOpen = t;
            }, tk, ease.sine);
          };

          ctx.action('舒展翠绿嫩叶', () => ctx.bg(unfurl()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(unfurl());
          };

          await ctx.caption('生机', '翠绿新茎节节拔高，两层嫩叶迎着晨曦舒展开来，满坡都是勃勃生机！', tk, 120);
          while (!opened) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) ctx.bg(unfurl());
          }
          this.onPointer = null;
          // A late tap must still have time for the butterfly to land and
          // release the dewdrop before the stem becomes a stroke.
          if (!ctx.flags.reduceMotion) {
            const elapsed = (ctx.clock - ctx.state.visitAt) / (ctx.flags.FAST || 1);
            await ctx.wait(Math.max(0, 4760 - elapsed), tk);
          }
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(2090 * ctx.flags.motionScale, t => {
            const reveal = smooth((t-.26)/.74);
            ctx.state.morphFade = reveal * 0.70;
            ctx.state.veil = reveal * 0.45;
            ctx.state.plateAlpha = smooth((t-.55)/.45);
            ctx.state.sealAlpha = t;
          }, tk, ease.lin);
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.09, 1.3);
          await ctx.caption('成字', '甲骨文下面是大地厚土，上面是破土舒叶的新苗，正是一天天长高的“生”。', tk);
          await ctx.wait(340 * ctx.flags.motionScale, tk);
          await RT.formGlyph(ctx, tk);
          if (ctx.flags.GLYPH_ONLY) return;
          await ctx.tween(260 * ctx.flags.motionScale, t => { ctx.state.kaiAlpha = 1 - t; }, tk);
        },
      },
      { id: 'sWrite', label: '写字' },
      {
        id: 'sWords',
        label: '词意',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('words', 720, tk));
          await ctx.tween(480 * ctx.flags.motionScale, t => {
            ctx.writeStage.boardAlpha = 1 - t;
            ctx.writeStage.glyphAlpha = 1 - t;
            ctx.writeStage.stampProgress = 1 - t;
            ctx.state.plateAlpha = 1 - t;
            ctx.state.morphFade = lerp(0.70, 0.12, t);
            ctx.state.veil = lerp(0.45, 0.14, t);
          }, tk);
          const rows = [
            '生长：吸收阳光雨露一天天长高。',
            '生命：世间万物鲜活跳动的力量。',
            '生日：来到这个世界值得庆祝的那一天。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.state.bloomAt[i] = ctx.clock;
            ctx.sound.pluck(RT.PENTA[(i * 2 + 3) % RT.PENTA.length], 0.09, 1.3);
            await ctx.tween(320 * ctx.flags.motionScale, t => { ctx.state.wordFade = t; }, tk);
            await ctx.caption('词意', rows[i], tk, 200);
            await ctx.captionDone(tk);
            await ctx.tween(220 * ctx.flags.motionScale, t => { ctx.state.wordFade = 1 - t; }, tk);
          }
          ctx.state.wordIdx = -1;
        },
      },
      {
        id: 'sFinale',
        label: '余韵',
        async enter(ctx, tk) {
          ctx.state.celebrateAt = ctx.clock;
          ctx.bg(ctx.camTo('finale', 820, tk));
          await ctx.tween(680 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.14, 0, t);
            ctx.state.morphFade = lerp(0.12, 0, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点春原泥土，绽开更多嫩绿小苗');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.sprouts.push({
              x: ev.world.x,
              y: Math.max(ev.world.y, c.layout.stage.cy - 10),
              g: 0.15,
              life: 1,
            });
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '带着阳光般的好奇心天天向上，每一天都会长出崭新的本领。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
