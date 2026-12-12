// Top #4 Hanzi v2 Story: 不 (bù) — 花萼托苞，轻轻摇头
// Bespoke moonlit magnolia courtyard world on hanzi-runtime@2.0.0. Design card: hanzi/docs/top004_bu.md.

import { shade, local, speck, shadow, ridge } from './atelier_c.mjs';

export const meta = {
  id: 'bu',
  glyph: '不',
  pinyin: 'bù',
  title: '花萼托苞，轻轻摇头',
  subtitle: '还没准备好时，可以像花萼托着花苞一样，稳稳摇摇头说“不”。',
  tag: '汉字互动故事 · 常用第 4 字',
  meta: '四笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古字象花萼之形，后假借为否定词；护苞摇头是教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_bu.html',
  theme: {
    bg: '#111525',
    paper: '#f7eff5',
    accent: '#f0b8c9',
    accentHi: '#ffe5ee',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sHold', label: '守护' },
    { id: 'sCalm', label: '静待' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['横', '撇', '竖', '点'],
    introCaption: '不一共有四笔：一横、一撇、一竖、一点。',
    doneCaption: '写好了！不，不怕的不，不急的不。',
  },
  texts: [
    '花萼托苞，轻轻摇头',
    '还没准备好时，可以像花萼托着花苞一样，稳稳摇摇头说“不”。',
    '汉字互动故事 · 常用第 4 字',
    '四笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古字象花萼之形，后假借为否定词；护苞摇头是教学联想，书写依规范楷书。',
    '初见', '守护', '静待', '成字', '写字', '词意', '余韵',
    '稳稳挡风',
    '晚风催着花苞快点开，可它还需要多蓄一点暖意。',
    '碧绿的花萼稳稳托住花苞，迎着风轻轻摇头说：不急。',
    '懂得在没准备好时说“不”，才能守住最美的花期。',
    '横枝托住花蒂，三笔向外舒展，收成一个“不”字。',
    '不一共有四笔：一横、一撇、一竖、一点。',
    '写好了！不，不怕的不，不急的不。',
    '不怕：风声再大也不退缩，稳稳站在原地。',
    '不急：一步一步慢慢来，好花总要等春暖。',
    '不错：认真用心做完，结果真不错。',
    '不急也不怕，等春风正好，花儿自然会开。',
    '轻点花枝，看月下玉兰瓣轻轻飘落',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  const { smooth } = RT;
  const { sin, cos, PI } = Math;
  const outlines = new Map();
  function pen(g) {
    function path(d, ink, edge, width = 2) {
      if (!outlines.has(d)) outlines.set(d, new Path2D(d));
      const p = outlines.get(d);
      if (ink) { g.fillStyle = ink; g.fill(p); }
      if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(p); }
    }
    function oval(x,y,w,h,ink,angle = 0,edge,width = 2) {
      g.beginPath();
      g.ellipse(x,y,w,h,angle,0,TAU);
      if (ink) { g.fillStyle = ink; g.fill(); }
      if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(); }
    }
    function rect(x,y,w,h,color) {
      g.fillStyle = color;
      g.fillRect(x,y,w,h);
    }
    function line(x,y,u,v,color,width = 2) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath(); g.moveTo(x,y); g.lineTo(u,v); g.stroke();
    }
    return { g,path,oval,rect,line, wash:(a,b,...c) => shade(g,0,a,0,b,...c) };
  }


  // Moonlit Jiangnan garden. Keep the far bank, tiled gallery and stone arch
  // fixed relative to one another; the moving branch has its own camera plane.
  function garden(b,layout,tall) {
    const {g,oval,rect,path,line,wash}=b;
    const {moon:m}=layout;
    const water=tall?867:673;
    const bridge=tall?1096:882;
    const tower=tall?1422:1610;
    const wall=water-132;
    rect(-600,-670,3600,2540,wash(-390,water,'#0b1025','#19254b','#374d80','#9579a1','#efaa91'));
    shadow(g,m.x,m.y,m.r*4,m.r*4,'#ddd8ffba');
    shadow(g,m.x,m.y,m.r*1.45,m.r*1.45,'#fff1cdc5');
    for(let i=0;i<108;i++){
      const x=2240*speck(8*i+2),y=675*speck(i+18)-250;
      oval(x,y,1+i%3*.5,1+i%3*.5,'#ffefda87');
    }
    oval(m.x,m.y,m.r,m.r,wash(m.y-m.r,m.y+m.r,'#fffef0','#fff0d8','#ffd8bd'));
    local(g,m.x,m.y,()=>{
      path('M-46-69Q-63-53-53-42Q-73-43-67-23Q-58-1-34-19Q-16-36-31-42Q-12-56-46-69Z','#f8d1bd69');
      path('M23 14Q2 28 9 48Q25 67 47 42Q65 16 23 14Z','#f0b5b64a');
    },0,m.r/88);
    // A few very long, thin drifting banks of cloud.
    for(const [x,y,s] of [[m.x-127,m.y+38,.73],[m.x+249,m.y-35,.52],[1686,315,.95],[492,331,.8],[1214,393,.51]]){
      local(g,x,y,()=>{
        path('M-256 26Q-196 23-176 12Q-167-10-126-1C-104-8-83-65-2-28Q55-30 78 4Q126-9 154 17L271 28Z',wash(-43,27,'#f9ced364','#c3c6ec12'));
        path('M-176 12Q-167-10-126-1C-104-8-83-65-2-28Q55-30 78 4',null,'#f7dddc65',2);
        line(-129,34,188,34,'#c9bad538',2);
      },0,s);
    }
    local(g,1200,water-175,()=>{
      ridge(g,-44,86,2.6,130,.08,'#6e6495');
      ridge(g,11,68,1.45,115,.12,'#47567e');
      ridge(g,67,55,3.14,98,.12,'#304362');
    });
    rect(-500,wall,3500,141,wash(wall,water,'#454465','#9e8faf','#464968'));
    for(let x=-86;x<2610;x+=220){
      rect(x,wall+5,10,126,'#45405e');
      rect(x+3,wall+5,2,126,'#bfa6ae');
      for(let i=0;i<5;i++) {
        const u=x+40+i*31;
        rect(u,wall+42,27,42,'#50445c');
        rect(u+1,wall+43,23,37,'#d59079');
        for(const v of [8,16]) line(u+v,wall+43,u+v,wall+81,'#593956',2);
        line(u,wall+57,u+24,wall+57,'#693f58',3);
      }
    }
    rect(-400,wall-19,3300,28,wash(wall-19,wall+8,'#67749a','#343555','#191e34'));
    for(let x=-40;x<2520;x+=15)line(x,wall-18,x-3,wall+1,'#8992b565',4);

    function pavilion(x,y,s){
      local(g,x,y,()=>{
        rect(-110,-164,220,175,wash(-164,0,'#422741','#a06360','#432f48'));
        for(const u of [-110,-66,-22,22,66,110]) {
          rect(u-5,-165,10,169,'#40213b');
          line(u-2,-165,u-2,1,'#cc8e71',2);
        }
        for(const u of [-88,-44,0,44,88]){
          rect(u-17,-136,34,103,wash(-135,-31,'#dc8562','#ffd494','#ffc979','#b56851'));
          for(const v of [-12,0,12])line(u+v,-135,u+v,-32,'#63314d',3);
          for(const v of [-111,-57])line(u-17,v,u+17,v,'#63314d',4);
        }
        path('M-193-213Q-119-193-76-230Q-35-259 0-310Q32-260 76-230Q119-193 193-213Q119-115 0-145Q-119-115-193-213Z',wash(-310,-144,'#303456','#202742','#3f4265'),'#131e37',5);
        for(let k=-10;k<=10;k++){
          const q=k/10;
          const u=157*q;
          line(u*.46,-291+44*Math.abs(q),u,-167-24*q*q,'#9395b840',3);
        }
        path('M-194-212Q-123-177 0-178Q123-177 194-212L167-183Q96-149 0-149Q-96-149-167-183Z','#212039','#697096',4);
        path('M-186-206Q-121-96 0-309Q121-96 186-206',null,'#9795b1',3);
        line(0,-308,0,-341,'#26233e',6);
        oval(0,-344,6,9,'#e7b47c');
        for(const d of [-1,1]){
          const u=d*143;
          line(u,-171,u,-89,'#49293f',4);
          shadow(g,u,-114,69,74,'#ff9562b1');
          oval(u,-114,16,24,wash(-138,-90,'#e44e33','#ffca6a','#e34b33'));
          line(u,-90,u,-67,'#bc3b31',4);
        }
        rect(-125,-14,250,20,'#332842');
        rect(-131,-27,262,6,'#63384b');
      },0,s);
    }
    pavilion(tower,water,tall?.63:.84);
    pavilion(tall?792:308,water,.91);
    rect(-520,water-7,3480,1040,wash(water,water+415,'#927ea0','#484e78','#243452','#152136'));
    for(const [x,color,w] of [[m.x,'#f7ccdf66',155],[tower,'#ffb2666b',114]]) {
      shadow(g,x,water+57,w,118,color);
      for(let i=0;i<50;i++){
        const u=x+(speck(i+85)-.5)*w,v=water+Math.pow(speck(17+i),1.6)*214;
        line(u-6,v,u+38*speck(i+1),v,color,1.5+speck(i+10)*3);
      }
    }
    local(g,bridge,water,()=>{
      path('M-298 0Q-62-253 290 0H122C90-120-90-120-122 0Z',wash(-144,6,'#b39aae','#605a7e','#34425f'),'#252d4a',4);
      path('M-303 0Q-62-253 292 0M-285-31Q-62-259 272-35M-132 0C-102-133 102-133 132 0',null,'#e3b7b1',5);
      for(let j=-5;j<=5;j++){
        const q=j/5, u=240*q-20, v=-126+77*q*q;
        rect(u-5,v-31,10,41,'#91849f');
        oval(u,v-32,7,7,'#ecd1c2');
      }
      path('M-298 4Q-90 114 288 4H122Q0 138-122 4Z','#161c354e');
    },0,tall?.62:.85);

    // Layered prunus trees on the two banks frame the magnolia.
    for(const [x,v,s] of [[bridge-261,water,.89],[tower+175,water,.94],[bridge+279,water,.63],[tower-173,water,.52]]){
      local(g,x,v,()=>{
        path('M-21 6Q-4-58-80-153L-7-94L8-181L15-83L86-129Q19-61 31 3Z','#24213b');
        for(let k=0;k<99;k++){
          const u=speck(k+2)*266-134;
          const h=-160+speck(k+105)*90+u*u*.002;
          const r=11+speck(k+37)*27;
          oval(u,h,r,r*.79,['#4c345c','#714769','#a96583','#815375'][k%4]);
        }
        for(let k=0;k<213;k++){
          const u=speck(k+113)*300-150;
          const h=-184+speck(k+176)*96+u*u*.002;
          const r=2+speck(k)*6;
          oval(u,h,r,r*.78,k%3?'#e999af93':'#ffc7bdbe',k);
        }
      },0,s);
    }
    for(const side of [-1,1]){
      local(g,1200,water,()=>{
        g.scale(side,1);
        path('M436 84Q470-23 665-19T1507-80V945H-200V347Q672 134 436 84Z',wash(-80,240,'#24505a','#1c3043','#131930'));
        for(let k=0;k<125;k++){
          const x=602+speck(k)*601,y=88-92*speck(432+k)-x*.105;
          oval(x,y,25+speck(k+124)*48,20+speck(k+323)*38,k%2?'#1c414e':'#162d46');
        }
      });
    }
  }

  let backdrop;
  function view(b,layout,camera,tall){
    const k=Math.min(1.5,Math.ceil(camera.dpr*camera.cv.k/camera.cam.z*2)/2);
    const w=tall?1420:2520;
    if (!globalThis.OffscreenCanvas) return garden(b,layout,tall);
    if(!backdrop||backdrop.layout!==layout||backdrop.k!==k){
      const canvas=new OffscreenCanvas(w*k,2016*k);
      const l=canvas.getContext('2d');
      l.scale(k,k);
      l.translate(w/2-1200,452);
      garden(pen(l),layout,tall);
      backdrop={layout,k,canvas};
    }
    b.g.drawImage(backdrop.canvas,1200-w/2,-452,w,2016);
  }

  function leaf(b,x,y,r,size,tone=0) {
    const {g,path,wash}=b;
    local(g,x,y,()=>{
      const ink=tone===2?['#264152','#11273c','#0a172d']
        :tone===1?['#80a87e','#28716a','#113a46']:['#9ac994','#35837a','#123947'];
      path('M0 0Q59-98 182-29C135 3 85 63 0 0Z',wash(-59,30,...ink),'#102c39',2);
      path('M0 0Q75-25 182-29Q75 65 0 0Z','#0c344552');
      path('M0 0Q75-25 175-29M32-9Q36-29 52-43M60-15L88-48M87-21L115-46M48-13L77 16M79-18L104 4M117-24L140-14',
        null,tone===2?'#698e953d':'#c6e5a784',2);
      path('M7-8Q72-95 179-29Q95-69 7-8Z',tone===2?'#6889a0a6':'#c7efbccc');
    },r,size);
  }

  function branch(b,t,wind,tall) {
    const {g,path,line,oval,wash}=b;
    const sway=wind*sin(t*2.1);
    path('M1428 340L841 172Q620 92 499 70L353 54Q231-7 68-18Q-39-26-181-9Q-78 3 42 6Q227 8 335 84L491 108Q746 187 818 243L1325 476Z',
      wash(-19,216,'#956269','#58394a','#362538','#221d33'),'#17172b',5);
    path('M895 259Q565 128 498 90Q323 67 230 20Q332 95 497 112L685 174L864 264Z','#1e192ebe');
    path('M603 100Q491-47 565-230L469-82Q441-117 392-128Q447-87 462-42L449-11L402 65Z',
      wash(-172,64,'#57404c','#2c2033'));
    path('M580 79Q451-64 566-227M838 174L488 76L353 56Q172-22 0-18M-21-17L-149-10',
      null,'#d9a9a3',5);
    path('M781 173L633 138L710 149M563 102L463 80L537 83M363 68L220 13M442 49L488 12L446 35M720 216L566 134M489 5L518 60',null,'#8f61657a',5);
    for(let j=0;j<51;j++){
      const x=198+801*speck(j+87),y=(x-205)*.274+speck(j)*16+12;
      oval(x,y,2+speck(j+39)*7,1+j%3,j%4?'#8b5669':'#ffc1b4a6',.34);
    }
    for(const [x,y,a,r] of [[433,61,-1.91,.92],[461,30,-.77,.85],[499,79,.24,1.25],
      [516,-108,-.23,.79],[453,-40,-2.62,.99],[331,55,2.12,.84],[310,42,1.28,.94],
      [175,5,-.74,.86],[153,-1,.69,.95],[-116,-8,2.91,.83],[-109,-8,3.98,.62]]){
      leaf(b,x,y,a+sway*.063,r,x>333?1:0);
    }
    // Smaller buds remain closed, even after the large flower opens.
    for (const [x,y,r,size] of [[528,-146,.33,.52],[-143,-6,-.48,.44],[318,45,.48,.58]]){
      local(g,x,y,()=>{
        path('M-14 0Q-85-65-8-183Q86-83 10 0Z',wash(-180,0,'#ffece5','#ce82a0','#673355'),'#5b3c55',3);
        path('M0-12Q13-81-46-111Q4-59 0-12Z','#fff1dc');
        path('M0 8Q-41-6-55-69Q-8-42 0-14Q27-47 54-55Q34-9 0 8Z',wash(-53,8,'#8dbe87','#295756'));
      },r+sway*.048,size);
    }
  }

  // Every tepal turns around the receptacle. The reverse side darkens as the
  // outer petals fold down, leaving the centre and its stamens exposed.
  function tepal(b,angle,sx,sy,face,side) {
    const {g,path,wash}=b;
    local(g,0,0,()=>{
      g.scale(sx*side,sy);
      const fill=face===0?['#edd1e7','#d89abc','#b14c7b','#612e54']
        :face===1?['#fff6eb','#ffdfef','#e786aa','#8d385c']:['#fffef7','#fff4ef','#ffbace','#ba597c'];
      path('M0 0C-51-26-97-135-27-195Q-17-204-7-231C36-203 72-159 59-98Q51-40 0 0Z',
        wash(-222,0,...fill),'#82335e',2.2);
      path('M-7-230Q63-132 0 0Q78-80 53-151Q39-190-7-230Z',
        shade(g,-4,-64,70,-173,'#b641755c','#e792b675','#fff8fa'));
      path('M-7-229C-34-188-102-154-27-36C-75-145-11-172-7-229Z','#fff0ebc9');
      path('M-7-227Q37-195 50-158Q28-185-7-190Q-27-193-44-169Q-21-198-7-227Z','#ffffff91');
      path('M0-8Q-22-61-24-147M-3-17Q-36-87-39-104M4-15Q13-69 4-162M6-10Q23-45 38-110',
        null,'#b8547e3d',1.4);
      path('M-31-189Q-12-214-7-230Q25-208 39-181',null,'#fff8e9',3.4);
    },angle);
  }

  function flower(b,angle,open,calyx,t) {
    const {g,path,oval,line,wash}=b;
    const rear=smooth(open/.73), middle=smooth((open-.14)/.74), front=smooth((open-.32)/.68);
    g.save();
    g.rotate(angle);
    shadow(g,0,-90,197+open*132,213,'#f9a4d64a');
    for(const d of [-1,1]){
      tepal(b,d*(.11+rear*.49),.92,.82,0,d);
      tepal(b,d*(.18+rear*1.08),.88+rear*.16,1.04,0,d);
    }
    tepal(b,.05-.22*middle,1,.96-.15*middle,1,1);
    for (const d of [-1,1]){
      tepal(b,d*(.12+middle*.78),.85+.22*middle,.93-.12*middle,2,d);
    }
    if (middle>0) {
      g.save();
      g.globalAlpha*=middle;
      local(g,0,-28,()=>{
        oval(0,-37,16,41,wash(-72,4,'#f8d66c','#cd7145','#7c3446'));
        for(let j=0;j<32;j++) {
          const u=(speck(j+19)-.5)*94,v=-42+speck(j+87)*51;
          line(u*.32,20,u,v,'#bc643d',2.3);
          oval(u,v,3.9,7,j%3?'#ffe08b':'#ffbf4f',u*.013,'#aa5543',1.4);
        }
      },0,middle);
      g.restore();
    }
    for (const d of [-1,1]) {
      const curve=front*1.41+.035*sin(t*2.2)*open;
      tepal(b,d*(.25+curve),.73,.69+.31*front,1,d);
    }
    tepal(b,-.14+.12*front,.9+.23*front,.77-.62*front,2,-1);
    g.restore();
    // Sepal edges and veins are also the four origin paths in morphSource.
    const rib=mixCol('#93b793','#c4ffda',calyx);
    if(calyx>0) {
      g.save();
      g.globalAlpha*=.69*calyx;
      shadow(g,0,57,174,137,'#6dffcf99');
      g.restore();
    }
    path('M-135-8Q-59-28 0-21Q76-21 138-6Q59 7 0 4Q-78 4-135-8Z',wash(-15,2,'#78aa6d','#28443e'));
    path('M-135-8Q0-16 138-6',null,rib,3.5);
    for(const d of [-1,1]) {
      g.save();g.scale(d,1);
      path('M-6-6Q69 4 114 117Q34 103-6-6Z',wash(-6,114,'#17504d','#57a779','#a4c985'),'#153849',3);
      path('M4-3Q65 81 114 117Q43 109 4-3Z','#17594a87');
      path('M4-3Q62 77 111 114M56 61L70 42M60 69L42 66M82 87L88 73',null,rib,2.9);
      g.restore();
    }
    path('M0-7Q42 52 0 156Q-41 53 0-7Z',shade(g,-22,0,21,0,'#133845','#5da377','#20584b'),'#14383c',3);
    path('M0-5V154M0 74L14 55M0 95L-14 75',null,rib,3.5);
  }

  function falling(b,x,y,r,size,alpha) {
    const {g,path}=b;
    g.save();
    g.globalAlpha*=alpha;
    local(g,x,y,()=>{
      g.scale(1,.21+.79*Math.abs(cos(r*1.75)));
      path('M-15 6Q-6-15 19-8Q16 8-15 6',shade(g,-12,6,11,-6,'#df729a','#fff0ee'));
    },r,size);
    g.restore();
  }

  function drawGarden(ctx,clock) {
    const {ctx:g,camera,layout,portrait,state:w}=ctx;
    const b=pen(g);
    const {line,oval,path,rect}=b;
    const {bud,moon}=layout;
    const calm=ctx.flags.reduceMotion;
    const t=calm?0:clock*.001;
    const water=portrait?867:673;
    const wind=calm?0:w.windStrength;
    const nod=calm?0:w.nodPhase;
    const bounce=sin(nod*PI*3)*nod;
    camera.setCam(g,.79);
    view(b,layout,camera,portrait);
    const pulse=.5+.5*sin(t*1.15);
    for (let i=0; i<17; i++) {
      const u=moon.x+37*cos(i*19+t*.4)+23*sin(i+t);
      const v=water+12+i*4;
      line(u,v,u+29*speck(i+3)+10*pulse,v,'#ffe0c376',2.8);
    }
    for(let i=0;i<56;i++){
      const x=919+speck(i+43)*618;
      const y=water+16+speck(i+59)*166;
      line(x,y,x+58*speck(i)*(.69+.31*sin(i+t)),y,'#e6cfea63',1.8);
    }
    camera.setCam(g,1);
    g.lineJoin=g.lineCap='round';
    // The wind is seen first at the distant bank, then in the near foliage.
    if(wind>.035){
      for(const p of w.gusts){
        local(g,p.x,p.y+22*sin(t*3+p.ph),()=>{
          const alpha=wind*clamp((p.x-285)/214)*clamp((2110-p.x)/247);
          g.globalAlpha*=alpha;
          g.scale(p.len/243,1);
          path('M-250 3Q-201-6-127 3C-42 14-19 5 0-8Q-24 18-129 6Q-216-2-250 3Z','#cff7fe94');
          falling(b,-16,-4,t*2+p.ph,.45,.91);
        });
      }
    }
    local(g,bud.x,bud.y-76,()=>{
      const wobble=wind*(.079*sin(t*3.12)+.051*sin(t*5.23))+.11*bounce;
      branch(b,t,wind,portrait);
      flower(b,wobble,w.bloom,w.calyxGlow,t);
      if(w.shield>0 && w.calyxGlow<1){
        g.save();
        g.globalAlpha*=1-w.calyxGlow;
        const shelter=shade(g,-202,0,-110,0,'#80e8db05','#b7ffe4af','#64d8ba0a');
        for(const k of [0,1]) {
          g.beginPath();
          g.arc(31,52,206+k*10,.77*PI,(.77+w.shield*.53)*PI);
          g.strokeStyle=k?shelter:'#b6ffdf';
          g.lineWidth=k?17:3;
          g.stroke();
        }
        g.restore();
      }
    });
    // Close leaves enter from the two edges, never crossing the drag guide.
    camera.setCam(g,1.08);
    for(const side of [-1,1]){
      local(g,1200+side*(portrait?470:875),portrait?1083:817,()=>{
        g.scale(-side,1);
        for(let i=0;i<10;i++){
          const q=i*.72;
          leaf(b,-218+i*39,31*sin(q),-.57-.98*cos(q)+wind*.14*sin(t*2+i),1.38-.23*sin(q),2);
        }
      });
    }
    camera.setCam(g,1);
    for(const p of w.petals) falling(b,p.x,p.y,p.rot,p.r/14,smooth(p.life*3));
    const dim=Math.max(w.veil*.61,w.morphFade*.91);
    if (dim>0) {
      g.save();
      camera.resetTransform(g);
      g.globalAlpha=dim;
      rect(0,0,camera.sw,camera.sh,'#111324');
      g.restore();
    }
  }

  function makeGusts(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 14 }, () => ({
      x: 400 + r() * 1600,
      y: 120 + r() * 680,
      len: 120 + r() * 190,
      spd: 0.24 + r() * 0.24,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261204,
    layout: {
      wide: {
        moon: { x: 810, y: 245, r: 86 },
        bud: { x: 1220, y: 539 },
        gl: { cx: 1200, cy: 465, s: 4.32 },
        wordPos: { x: 1200, y: 669 },
      },
      tall: {
        moon: { x: 1020, y: 235, r: 74 },
        bud: { x: 1200, y: 622 },
        gl: { cx: 1200, cy: 525, s: 4.9 },
        wordPos: { x: 1200, y: 934 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        hold: { x: 1215, y: 465, z: 1.15 },
        calm: { x: 1220, y: 444, z: 1.28 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 441, z: 1.13 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        hold: { x: 1200, y: 540, z: 1.06 },
        calm: { x: 1200, y: 515, z: 1.15 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 510, z: 1.06 },
      },
    },
    morphSource({ layout: { bud } }) {
      // Keep the rhythm of the horizontal twig, left sepal, stem and right sepal.
      return { origin: [bud.x, bud.y - 76], rows: [
        [[-135,-8, 0,-11, 138,-6], [18,24, 82,24], '#96e0c6', '#ffdce8'],
        [[4,-6, -50,57, -112,118], [50,24, 34,51, 18,74], '#a7f0d2', '#ffdce8'],
        [[0,-4, 0,154], [50,24, 50,86], '#a7f0d2', '#fff3f6'],
        [[14,34, 65,73, 108,112], [50,24, 66,51, 82,74], '#a7f0d2', '#ffdce8'],
      ] };
    },
    createState() {
      return {
        windStrength: 0.72,
        shield: 0,
        bloom: 0,
        nodPhase: 0,
        calyxGlow: 0,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        gusts: makeGusts(401),
        petals: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        windStrength: 0.72,
        shield: 0,
        bloom: 0,
        nodPhase: 0,
        calyxGlow: 0,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        gusts: makeGusts(401),
        petals: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const spd = ctx.flags.reduceMotion ? 0 : 1;
      for (const gs of W.gusts) {
        gs.x += gs.spd * (0.35 + W.windStrength * 1.4) * dt * spd;
        if (gs.x > 2150) gs.x = 260;
      }
      if (W.nodPhase > 0) W.nodPhase = Math.max(0, W.nodPhase - dt * 0.0022);
      for (let i = W.petals.length - 1; i >= 0; i--) {
        const p = W.petals[i];
        p.x += (p.vx + .074 * sin(p.rot * 3)) * dt * spd;
        p.y += p.vy * dt * spd;
        p.rot += p.vr * dt * spd;
        p.life -= dt / p.maxLife;
        if (p.life <= 0) W.petals.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      g.save();
      drawGarden(ctx,clock);

      // sGlyph: Oracle calyx glyph -> Kaishu "不"
      if (W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        g.globalAlpha = W.kaiAlpha;
        drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
          ghostAlpha: 0.16,
          inkColor: '#fff4f8',
          ghostColor: 'rgba(240,184,201,0.24)',
        });
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '不怕', sub: '风声再大也稳稳站住', badge: '勇敢' },
          { word: '不急', sub: '好花总要等春暖', badge: '从容' },
          { word: '不错', sub: '认真做完结果真好', badge: '夸赞' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = 476;
          const ch = 176;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(20,24,42,0.9)';
          g.strokeStyle = 'rgba(240,184,201,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#49705f';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff5f8';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff3f7';
          g.font = '600 68px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -18);
          g.fillStyle = '#f0b8c9';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 49);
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
          ctx.sound.wind(1.3, 0.03, 680);
          await ctx.caption('初见', '晚风催着花苞快点开，可它还需要多蓄一点暖意。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sHold',
        label: '守护',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('hold', 1510, tk));
          await RT.createStoryDrag(ctx, tk, this, {
            label: '稳稳挡风',
            caption: ['守护', '碧绿的花萼稳稳托住花苞，迎着风轻轻摇头说：不急。'],
            key: 'shield', step: 0.5, duration: 420,
            guide({ layout: { bud } }) { return [bud.x - 145, bud.y + 95, bud.x - 145, bud.y - 110]; },
            change(p) { ctx.state.windStrength = lerp(0.72, 0.08, p); },
            cue(p) {
              ctx.state.nodPhase = 1;
              ctx.sound.pluck(RT.PENTA[p < 0.5 ? 3 : 4], 0.1, 1.1);
            },
          });
        },
      },
      {
        id: 'sCalm',
        label: '静待',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('calm', 2010, tk));
          ctx.sound.bell(ctx.sound.NOTE.A4, 0.1);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.windStrength = lerp(0.08, 0.02, t);
            ctx.state.calyxGlow = ease.out(t);
          }, tk);
          await ctx.caption('静待', '懂得在没准备好时说“不”，才能守住最美的花期。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(1950 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = smooth((t-.2)/.66);
            ctx.state.veil = t * 0.65;
            ctx.state.oracleAlpha = t;
          }, tk);
          await ctx.caption('成字', '横枝托住花蒂，三笔向外舒展，收成一个“不”字。', tk);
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
            ctx.state.morphFade = 1 - t;
          }, tk);
          const rows = [
            '不怕：风声再大也不退缩，稳稳站在原地。',
            '不急：一步一步慢慢来，好花总要等春暖。',
            '不错：认真用心做完，结果真不错。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 4) % RT.PENTA.length], 0.09, 1.2);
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
          ctx.bg(ctx.camTo('finale', 2480, tk));
          await ctx.tween(3300 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
            ctx.state.bloom = t;
          }, tk, ease.lin);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点花枝，看月下玉兰瓣轻轻飘落');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            if (c.state.petals.length >= 70) c.state.petals.splice(0, 5);
            for (let k = 0; k < 5; k++) {
              c.state.petals.push({
                x: ev.world.x + (c.rand() - 0.5) * 60,
                y: ev.world.y + (c.rand() - 0.5) * 40,
                vx: -0.05 - c.rand() * 0.07,
                vy: 0.04 + c.rand() * 0.06,
                rot: c.rand() * TAU,
                vr: (c.rand() - 0.5) * 0.004,
                r: 9 + c.rand() * 7,
                life: 1,
                maxLife: 1800 + c.rand() * 1200,
              });
            }
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '不急也不怕，等春风正好，花儿自然会开。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
