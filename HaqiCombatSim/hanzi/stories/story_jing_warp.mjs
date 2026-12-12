import { grain, shafts, dice } from './scenery.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

export const meta = makeMeta({
  id: 'jing_warp',
  glyph: '经',
  pinyin: 'jīng',
  rank: 62,
  board: 'silk',
  groups: '11122333',
  compare: '經经',
  colors: ['#221627', '#f5bb62', '#fff2bd', '#b84636'],
  title: '一梭织出菱花',
  subtitle: '把经线拉齐，送一梭金线穿过去。',
  note: '织机演示经纬交织，木架只帮我们记右边的笔画。',
  open: '织机上垂着一排丝线，哪几根是经线呢？',
  acts: [['理丝', '拉直经线', '往下拉，绷直的这一排纵线就是经线。',[0,-135,0,90]],['穿梭', '送梭过线', '横穿的是纬线。一上一下，织出了一朵菱花。',[-220,24,205,24]]],
  history: '金文“經”有“糸”和“巠”。“糸”指丝线，“巠”也提示读音。',
  structure: '“經”简化成“经”。找找左边的绞丝旁，右下还有个“工”。',
  write: '两笔撇折上下排，第三笔向右上提。',
  words: ['经线：蓝色的经线绷得直直的。', '经过：小梭子经过一排排丝线。', '已经：花布已经织好啦！'],
  end: '这一块锦，送给陪你一起织的人。',
  again: '轻点锦面，再添菱花',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    durations: [2020, 3520],
    shots: [[-20,20,1.26],[0,59,1.47]],
    lines: [
      [[-168,-166,-168,-65,-130,-49],[29,9,10,37,31,34],'#8ed6ef'],
      [[-116,-166,-116,5,-82,26],[36,26,13,62,36,54],'#8ed6ef'],
      [[-178,92,-88,92],[8,81,39,68],'#8ed6ef'],
      [[141,28,205,11,269,28,205,44,141,28],[49,19,80,17,66,36,44,49]],
      [[205,11,269,28],[66,34,88,48]],
      [[-30,80,172,80],[49,57,81,55]],
      [[243,23,243,140],[64,56,64,82]],
      [[-24,167,234,167],[40,84,92,84]],
    ],
    paint({ g, a, b, t, tall, reduced, pulse, point, word, box, path, line, glow, oval, wash: dye, still, finale }) {
      const top = tall ? -320 : -182;
      const {sin,PI} = Math;
      const {clamp,smooth} = RT;
      const passes = reduced ? 1 : 5;
      const pass = Math.min(passes-1, Math.floor(b*passes));
      const phase = b*passes-pass;
      const crossed = reduced ? b : smooth(phase/.91);
      const back = pass%2;
      const sx = -210 + 415*(back ? 1-crossed : crossed);
      const beat = reduced ? 0 : sin(PI*clamp((phase-.78)/.22));
      const sy = 28 - (reduced ? 0 : 10*sin(PI*crossed) + 4*beat);
      const coda = finale==null ? 0 : reduced ? 1 : smooth((t-finale-.18)/2.34);
      const brass = dye(0,top-25,0,top+27,'#b5772d','#fff1aa','#c07430');
      // Distant roofs beyond the high windows of the workshop.
      const sill = tall ? -215 : 12;
      still('silk-window', pen => {
      const {g, box, path, line, glow, oval, wash:dye} = pen;
      box(-1500,-1200,3000,2400,dye(0,-760,0,260,'#241938','#58415c','#2c1a2e'));
      g.save();
      g.translate(0,sill);
      box(-970,-750,1940,790,dye(0,-650,0,10,'#473a65','#b97072','#ffca83'));
      glow(-408,-184,298,'#ffd78a',.68);
      oval(-408,-184,71,71,'#fff0bf');
      for (let i=0;i<11;i++){
        const x = i*173-889 + 36*sin(i), y = -255+63*sin(i*261);
        oval(x,y,96,4,'#fff2d54a');
        oval(x+30,y+11,44,2,'#ffe9b969');
      }
      path('M-980-141Q-820-204-711-96T-440-127T-188-111T113-125T386-118T720-142T985-80V70H-980Z','#a56967');
      path('M-980-170Q-730-88-606-136T-331-85T36-119T392-67T675-142T985-87V70H-980Z','#734c61');
      for (const s of [-1,1]) {
        g.save(); g.scale(s,1);
        path('M348 42V-40H423V-96H529V-40H782V39Z M363-82Q429-75 478-134Q535-78 592-82L554-62H399Z M300-43Q451-41 468-72Q514-40 642-41L602-23H330Z','#503553');
        for (let i=0;i<4;i++) box(440+i*22,-63,10,13,'#efa675');
        for (let x=300;x<970;x+=251) {
          box(x,-750,20,790,'#552c37');
          box(x+14,-750,4,770,'#ef9f61');
          for (let j=0;j<6;j++) {
            const y = -412-137*j;
            line([x+10,y,x+135,y-89,x+261,y,x+135,y+89,x+10,y],'#663736',8);
          }
        }
        g.restore();
      }
      box(-1500,0,3000,35,'#402138');
      line([-1500,0,1500,0],'#e79055',6);
      g.restore();
      }, { distance:.4, defocus:2.35 });
      // The cool recess behind the silk makes the warp readable.
      box(-263,-1100,526,1355,dye(0,top-144,0,194,'#35213a','#182338','#33203a'));
      glow(-160,top,456,'#dc6d54',.26);
      for (const s of [-1,1]){
        g.save(); g.scale(s,1);
        g.translate(tall ? 312 : 636,0);
        g.rotate(.016*sin(t*.75+s));
        path('M-287-1110Q-248-326 8-95Q-74 48-91 239L870 320V-1110Z',
          dye(0,-620,0,209,'#311836','#93415b','#501b32','#9f3f43','#471930'),'#e3a45d',5);
        path('M-122-788Q-136-410 49-97Q-20 74 14 247 M-5-920Q-13-396 81-84T118 276',null,'#35132f88',22);
        path('M-40-741Q-78-370 79-107Q-19 38 54 255',null,'#e2825a66',9);
        line([-1,-105,117,-76],'#5b2f2a',28);
        for (let k=0;k<3;k++) line([-1,-114+9*k,117,-86+9*k],'#ffc568',5);
        line([8,-108,-6,-8],'#ffc568',4);
        oval(-6,-12,10,10,'#45a090',0,'#ffcf70',3);
        path('M-6-3L-20 46H6Z','#ffac48');
        g.restore();
      }
      box(-1460,189,2920,940,dye(0,189,0,511,'#a5503d','#653038','#28182e'));
      for (const y of [194,221,306,433,618]) {
        line([-1400,y,1400,y],'#4b2033',5);
        line([-1400,y+3,1400,y+3],'#f9ab5745',2);
      }
      for(let j=0;j<8;j++)line([j*267-964,191,j*524-1860,922],'#2b121b72',2);
      oval(30,280,365,29,'#2614278c');
      shafts({g,path,wash:dye},-534,sill-261,726,435,[[0,84],[100,11],[119,110],[289,28]]);
      const dust=dice(624);
      for(let j=0;j<41;j++) {
        const u=-458+382*dust(),v=199-((t*10+700*dust())%700);
        oval(u+12*sin(j+t*.61),v,1.85,1.85,'#ffda8d89');
      }
      glow(-241,43,448,'#f69140',.12);
      // Lacquered frame with brass end caps and pegs.
      for (const s of [-1,1]) {
        const x = 243*s;
        box(x-24,top-45,48,317-top,dye(x-24,0,x+24,0,'#6d2c1f','#bb6630','#883b24','#54222a'),9,'#421e23',5);
        grain({g},x-23,top-43,46,301-top,17,27,true);
        line([x-16,top-34,x-16,259],'#f7bd6a',3);
        for (const y of [top-28,top+30,137,201]) box(x-24,y-5,48,10,'#efb75b',2,'#844326');
        for(const y of [top+71,102]) {
          line([x,y-13,x+8,y,x,y+13,x-8,y,x,y-13],'#f4b867',3);
          oval(x,y,4,7,'#6bad95');
        }
        box(x-45,240,90,35,'#8e5033',8,'#ddb779',3);
        box(x-57,268,114,14,'#542337',4,'#e69a58',3);
        if (!tall) {
          const u = 405*s;
          oval(u+17,242,105,20,'#34172e8f');
          box(u-14,30,28,207,'#8c462e',8);
          box(u-60,61,120,168,dye(u-60,0,u+60,0,'#5a1c38','#ec5849','#9d203d','#611739'),19);
          for (let j=0;j<32;j++) {
            const y=73+j*4.5;
            line([u-56,y,u+56,y+9*sin(j/6+b*s*29)],j%5 ? '#f4a04963' : '#f7b852',2);
          }
          for (const y of [55,228]){
            oval(u,y,81,17,'#7d3730',0,'#efac59',4);
            oval(u,y-6,78,14,'#bd6639',0,'#ffd078',3);
          }
          oval(u,34,16,19,'#41958b',0,'#ffd688',4);
          oval(u-5,28,5,5,'#fffad0');
        }
      }
      for (const y of [top,167]) {
        box(-286,y-21,572,42,dye(0,y-21,0,y+21,'#ec9750','#9f4424','#5b2027'),8,'#ffc471',3);
        grain({g},-276,y-19,552,38,21,38);
        line([-278,y-12,278,y-12],'#ffd98b',3);
        for (const s of [-1,1]){
          oval(243*s,y,15,15,brass,0,'#723221',3);
          oval(243*s,y,9,9,'#39766b',0,'#ffdf8a',2);
          oval(243*s-3,y-4,3,3,'#e5f8b1');
          box(277*s-5,y-22,10,44,'#ffc96a',4);
        }
      }
      // Five passes of the shuttle, with the shed changing on every return.
      // The thread feeds out of the eye. The lower layers wind onto the beam.
      const thread = dye(0,top,0,154,'#6e97a9','#a0f1eb','#5691ad','#aef0e7');
      const bend = [];
      for (let i=-16;i<=16;i++) {
        const contact=clamp(((sx-i*11)*(back?-1:1)+24)/84);
        const x=i*11, pluck = reduced ? 0 : 11*sin(a*PI)*sin(a*PI*4+i*.34)+6*sin(contact*PI*3)*sin(contact*PI);
        const sway=(1-a)*(27*sin(i*2+t)+19)+pluck;
        bend.push(sway);
        g.beginPath(); g.moveTo(x,top+2); g.quadraticCurveTo(x+sway,0,x,149);
        g.strokeStyle=i%3 || word===0 ? thread : '#65b8c0'; g.lineWidth=3.7; g.stroke();
        oval(x,top+2,3.4,5,'#ffe3a2');
        if (!reduced && a>0) {
          const pos=a===1 ? (.4*t+0.012*i+2)%1 : smooth((a-.005*Math.abs(i))/.92);
          const dx=2*pos*(1-pos)*sway;
          oval(x+dx,top+8+pos*(141-top),1.75,9,'#faffec9e');
        }
      }
      // Pick up the rows one band at a time. Slide the completed bands down
      // only while the shuttle turns around, prior to starting the next row.
      if (b>0) {
        g.save();
        const row=118/passes;
        const edge=clamp(sx,-179,179);
        const offset=pass ? (1-smooth(phase/.15))*row : 0;
        g.beginPath();
        g.rect(-179,31+row-offset,358,row*pass);
        g.rect(back?edge:-179,31,back?179-edge:edge+179,row-offset);
        g.clip();
        g.translate(0,-row*(passes-1-pass)-offset);
        box(-179,31,358,118,'#81223b');
        for (const [idx,color] of ['#ed5a40','#ba3544','#ffd574'].entries()) {
          g.beginPath();
          for (let j=0;j<19;j++) for (let i=-16;i<16;i++) {
            const n=Math.abs((i+20)%8-4)*2+Math.abs(j-9);
            if ((n===8 || n<4 ? 2 : j%3 ? 1 : 0)!==idx) continue;
            const k=(i+j)%2 ? 1.5 : -1.5;
            g.rect(i*11+k,142-6*j,11-2*k,5.5);
          }
          g.fillStyle=color; g.fill();
        }
        for (const y of [34,146]) line([-179,y,179,y],'#ffcf70',5);
        for(let i=-16;i<=16;i++) line([11*i,33,11*i,145],'#ffdd9a4a',1.5);
        if(!reduced){
          const shine=530*((t*.27)%1)-235;
          g.translate(shine,0);
          path('M0 31l68 0 -53 119h-68Z M85 31h10l-53 119h-10Z','#fff6c239');
        }
        g.restore();
      }
      if (b>0) {
        const start = back ? 176 : -176;
        const gather=29+beat*6;
        line([start,gather,(sx+start)*.5,gather,sx,sy],'#a44925',6);
        line([start,gather-1,(sx+start)*.5,gather-1,sx,sy-1],'#ffdf70',3.6);
        if(beat>0) glow(start,30,50,'#fff198',.75*beat);
      }
      g.save();
      g.translate(sx,sy);
      g.rotate((back?1:-1)*.08*sin(crossed*PI));
      glow(0,0,94,'#ffc745',.41);
      path('M-64 0 Q0 -39 64 0 Q0 39 -64 0Z',dye(0,-19,0,19,'#ffba58','#bf5228','#793020'),'#ffdb90',4);
      box(-29,-8,58,16,'#571f20',7);
      for(let i=-20;i<=20;i+=4) line([i,-6,i+2,6],'#ffd465',3);
      g.restore();
      // Alternate warp threads must actually cover the moving shuttle.
      if (b>0 && b<1 && !reduced) {
        g.save();
        g.beginPath(); g.rect(sx-63,sy-21,126,42); g.clip();
        for (let i=-16+back;i<=16;i+=2) {
          const x=i*11;
          g.beginPath();g.moveTo(x,top+2);g.quadraticCurveTo(x+bend[i+16],0,x,149);
          g.strokeStyle='#06153361';g.lineWidth=6;g.stroke();
          g.strokeStyle=thread;g.lineWidth=3;g.stroke();
        }
        g.restore();
      }
      // The finished brocade spills over the beam, with a loose silk fringe.
      if(coda>0) {
        const bottom = 146 + 135*coda;
        g.save();
        g.beginPath();g.rect(-179,146,358,bottom-146);g.clip();
        box(-179,146,358,140,dye(0,146,0,279,'#ad2940','#f76448','#9b1737','#5e1b3b','#d64c38'));
        for(let j=0;j<3;j++){
          for(let i=-3;i<=3;i++){
            const x=i*54,y=bottom-33-j*48;
            for(const r of [10,22]){
              line([x-r,y,x,y-r,x+r,y,x,y+r,x-r,y],j%2?'#e99649':'#ffd373',3);
            }
            oval(x,y,5,5,'#ffed99');
          }
        }
        for(let i=-58;i<=58;i++)line([3*i,146,3*i,bottom],'#ffc3863b',.9);
        for (const y of [bottom-8,bottom-3]) line([-179,y,179,y],'#ffcd61',3);
        g.restore();
        for(let i=-14;i<=14;i++){
          const x=i*12.5,dy=18+(i%2?0:7);
          const wave=reduced?0:sin(i*.47+t*3)*(2+8*sin(PI*coda));
          line([x,bottom,x+.22*wave,bottom+6*coda,x+wave,bottom+dy*coda],i%2?'#ffbe65':'#ff7450',3.7);
        }
        glow(340*coda-170,162,108,'#ffdc8b',.42*sin(PI*coda));
      }
      if (pulse) {
        const x=Math.max(-136,Math.min(136,point[0]));
        glow(x,92,110,'#ffb63d',pulse);
        for(let r=1;r<4;r++){
          const d=(reduced ? .68 : 1-pulse)*15*r;
          line([x-d,92,x,92-d,x+d,92,x,92+d,x-d,92],'#fff1a9',4*pulse);
        }
      }
    },
  });
}
