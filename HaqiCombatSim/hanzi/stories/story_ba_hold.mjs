// 把 · Top 110 · see docs/top110_ba_hold.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, speck, shadow, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'ba_hold', glyph: '把', pinyin: 'bǎ', rank: 110, board: 'xuan',
  groups: '1112222',
  compare: '手巴把',
  colors: ['#132b41', '#ffdb90', '#fff1cb', '#ca4d32'],
  title: '把伞撑起来',
  subtitle: '握稳竹柄，撑起一把油纸伞。',
  note: '手和握有关，油纸伞是生活里的例子。',
  open: '巷口落下春雨，檐边倚着一把伞。',
  acts: [
    ['握柄', '把稳伞柄', '把手伸到伞柄旁，握紧啦！', [-160,97,37,97]],
    ['开伞', '推开伞骨', '向上推，伞骨像花瓣一样展开。', [37,54,37,-88]],
  ],
  history: '《说文》解释“把”，说的是用手握住。',
  structure: '左边提手旁表示手的动作，右边“巴”提示读音。',
  write: '提手旁写横、竖钩、提，再写右边的巴。',
  words: [
    '一把伞：数伞时可以用把。',
    '把住：风来了，把住伞柄。',
    '把伞收好：雨停了，把伞放回原处。',
  ],
  end: '一把伞下，还有朋友的位置。',
  again: '点一下，听雨滴敲伞',
});

export default function createStory(RT, data) {
  // A word card fades both in and out. Keep the last action moving forward.
  let packAt = null;
  const story = makeStory(RT, data, meta, {
    lines: [
      [[-76,56,52,56],[9,32,39,32]],
      [[26,61,26,125,-12,123],[26,9,26,82,17,76]],
      [[-91,129,33,91],[5,66,40,47]],
      [[-53,-105,189,-73,190,0],[45,29,82,29,78,53],'#ffc678'],
      [[39,-148,39,-59],[62,30,62,54],'#ffc678'],
      [[-67,-12,205,-12],[46,54,80,54],'#ffc678'],
      [[39,-48,39,129,91,147,101,108],[44,27,44,75,51,83,88,83,92,70],'#ffc678'],
    ],
    paint({still,g,a,b,t,tall,pulse,word,opacity,finale,reduced,box,glow,line,path,oval}) {
      const { smooth } = RT;
      if (word===2 && packAt==null) packAt = t;
      const coda = finale==null ? 0 : reduced ? 2 : Math.max(0,t-finale);
      const age = finale!=null ? 2+coda : packAt==null ? 0 : reduced ? 2 : t-packAt;
      const rain = 1-smooth(age/.42);
      const gust = word===1 ? opacity*(reduced ? .72 : .67+.33*Math.sin(t*5)) : 0;
      const count = word===0 ? opacity : 0;
      const open = b*(1-smooth((age-.36)/.69));
      const rest = 1-smooth((a-.89)/.11)*(1-smooth((age-.99)/.39));
      const release = smooth((age-1.37)/.2);
      const grasp = smooth((a-.72)/.23)*(1-release);
      const lean = rest*.23+.16*gust, lift = 19*rest;
      const width = 31+open*202, rim = 32-62*open;
      const wind = 22*gust-3;
      still('ba_hold',pen=>{
        const {g,box,line,path,oval}=pen;
        box(-1200,-1120,2400,1240,shade(g,0,-420,0,93,'#40566e','#8fa5a3','#d6d4ae'));
        ridge(g,-121,77,3,141,.12,'#7c9799');
        for(let i=-8;i<=8;i++){
          const x=i*91,y=-113+62*speck(i);
          box(x-51,y,102,166,'#94a7a6');
          for(let j=-2;j<=2;j++)box(x+15*j-5,y+18,10,32,i%2?'#f1c98d':'#516879');
          path('M'+(x-66)+' '+y+'q52 -12 55 -31h23q26 27 59 31l-19 8h-103Z','#415364');
        }
        box(-1200,38,2400,1200,shade(g,0,38,0,522,'#839b9e','#416579','#152f4a'));
        for(let j=0;j<18;j++){
          const y=37+j*j*5;
          line([-1200,y,1200,y],'#243d5499',2+j*.39);
          for(let i=-10;i<=10;i++){
            const x=(i+(j%2)*.5)*(36+j*19);
            line([x,y,x+7*i,y+10*j+5],'#233e5477',3);
          }
        }
        for(let i=0;i<390;i++){
          const y=42+speck(i+2)*483;
          oval((i%3-1)*(74+y*.65)+106*(speck(i)-.45),y,2+18*speck(i+7),1.4,i%3?'#ffd59965':'#fff0d644');
        }
      },{distance:0.15,defocus:1.75});
      glow(123,-198,648,'#679694',.97);
      for(const d of [-1,1]){
        g.save();g.scale(d,1);g.translate(tall?-61:14,tall?-119:0);
        path('M230 -105 L785 -376 L785 680 L251 340Z',shade(g,221,-120,253,339,'#354654','#174057','#132437'));
        path('M231 52L795 239V315L231 81Z','#081925');
        for(let i=0;i<10;i++){
          const x=264+i*62;
          box(x, -84-i*31,11+i,164+51*i,'#172639',2);
          line([x+11,-75-i*31,x+11,72+20*i],'#60828a70',2);
        }
        for(let i=0;i<6;i++){
          const x=262+i*68,y=-83-i*30;
          box(x,y,51,118+i*43,'#172a3b');
          for(let j=0;j<3;j++)box(x+5+j*15,y+9,9,66+i*13,'#cc9965');
          glow(x+28,y+36,81,'#ffc57c',.44);
        }
        for(let i=0;i<15;i++){
          const x=223+i*41,y=-110-i*21;
          oval(x,y,27,19,'#203748',-.5,'#649296',3);
          if (rain) line([x,y+18,x,y+18+rain*(33+15*Math.sin(3*t+i))],'#abcdda',2);
        }
        g.restore();
      }
      if(rain<1) glow(-92,-214,571,'#ffe5aa',.72*(1-rain));
      path('M-6 173H216L266 223H-34Z','#536877','#81939a',3);
      box(-34,223,300,13,'#2b4251',3);
      shadow(g,46,182,61+164*open,27);
      // The dry area begins at the projected rim and follows the direction of rain.
      g.save();
      g.globalAlpha*=rain;
      g.beginPath();g.rect(-1400,-1000,2800,2200);
      const edge = d => [
        37+d*width*Math.cos(lean)+(97-rim)*Math.sin(lean),
        97+lift+d*width*Math.sin(lean)+(rim-97)*Math.cos(lean),
      ];
      const [lx,ly]=edge(-1),[rx,ry]=edge(1);
      g.moveTo(lx,ly);g.lineTo(rx,ry);
      g.lineTo(rx+wind*43,ry+989);g.lineTo(lx+wind*43,ly+989);g.closePath();
      g.clip('evenodd');
      if(rain)for(let j=0;j<16;j++){
        const p=(j*.319+.62*t)%1;
        oval(621*Math.sin(j*13),88+16*j,2+31*p,2+6*p,null,0,'#bddbe589',1.8-p);
      }
      if(rain)for(let i=0;i<266;i++){
        const y=(speck(i+359)*1580+t*(388+speck(i)*178))%1580-790;
        const x=speck(i+41)*2070-1035+y*wind/23;
        line([x,y,x+wind,y+23],'#bbdde998',2);
      }
      g.restore();
      if(rain)for(const [x,y,d] of [[lx,ly,-1],[rx,ry,1]]){
        const p=(t*1.65+.47+.23*d)%1;
        oval(x+3*d+p*wind*.55,y+4+p*p*96,2,5*rain,'#dbffffba');
      }
      g.save();g.translate(37,97+lift);g.rotate(lean);g.translate(-37,-97);
      if(count) glow(37,-50,300,'#ffd269',.8*count);
      const runner=54-126*open;
      const tip=(j,d)=>[37+j*width/5,rim+d*48*open*(1-j*j/25)];
      // The back and front edges meet at both ends. All struts share one hub.
      for(let j=-5;j<5;j++){
        const [x,y]=tip(j,1),[u,v]=tip(j+1,1);
        path('M37 -149L'+x+' '+y+'Q'+(x+u)/2+' '+((y+v)/2-9)+' '+u+' '+v+'Z',
          j%2?'#923821':'#a94c29','#74311f',2);
      }
      for(let j=-5;j<=5;j++){
        const [x,y]=tip(j,1);
        line([37,runner,x,y],'#d99f56',3);
        oval(x,y,3,3,'#ffe4a8');
      }
      box(30,-177,14,320,'#cb964c',5);
      line([37,136,43,145,82,145,93,128,93,110],'#f6c678',15);
      line([33,-153,33,128],'#ffdf97',3);
      box(25,runner-5,24,17,'#825229',4,'#f5c875',2);
      box(22,runner-6,30,7,'#ffda8c',3);
      for(let j=-5;j<5;j++){
        const [x,y]=tip(j,-1),[u,v]=tip(j+1,-1),mid=(x+u)/2;
        const panel='M37 -149 Q'+x+' -131 '+x+' '+y+' Q'+mid+' '+((y+v)/2-11)+' '+u+' '+v+' Q'+u+' -131 37 -149Z';
        path(panel,shade(g,x,-149,u,y,j%2?'#aa412c':'#ca713d',j%2?'#e55d36':'#ffb652',j%2?'#933620':'#bd5e36'),'#ffce6f',2);
        if(open>.35) oval(mid,(y+v)/2-18,7*open,7*open,'#fff4bb');
        if(count) path(panel,null,'#fff3c1',1+count*3);
      }
      box(23,-173,28,28,'#7f4329',4);
      g.restore();
      const reach=-160+197*a-1040*smooth((age-1.48)/.48);
      g.save();g.translate(reach,97+lift*grasp);
      path('M-1360 158 Q-506 -8 -56 -34 L-57 54 Q-447 91 -1020 540 L-1360 610Z',
        shade(g,-281,-19,-234,216,'#60b1ad','#207a80','#195060','#17344b'));
      for(let j=0;j<5;j++)path('M-67 '+(-21+j*13)+'Q-240 '+(-2+j*23)+' -536 '+(94+j*29),null,'#bad8cb20',5);
      box(-105,-34,49,100,shade(g,-105,0,-56,8,'#cc9e62','#fff5bb','#c79343'),6);
      for(let j=0;j<4;j++)line([-99,-15+j*20,-79,-28+j*20,-60,-13+j*20,-79,-2+j*20,-99,-15+j*20],'#956c396e',3);
      oval(-38,4,39,36,'#ffba83');
      for(let i=0;i<4;i++){
        const w=52-i*3+(1-grasp)*(29-i*4)-4*gust;
        box(-27,-31+i*16,w,17,shade(g,0,-31+i*16,0,-14+i*16,'#ffdda5','#ffc489','#eb986a'),8,'#b76142',1.5);
        line([w-40,-26+i*16,w-40,-20+i*16],'#c16b4b70',2);
      }
      g.translate(-36+18*grasp,-33+13*grasp);
      g.rotate(-.86+.99*grasp);
      oval(0,0,35,13,'#ffca95',0,'#bf6845',2);
      oval(21,-2,8,5,'#ffe5c3');
      g.restore();
      // A memory in the wet stone. Keep the real umbrella folded at its step.
      if(coda || pulse){
        const cy=tall?246:125, cx=tall?-130:-174;
        g.save();g.translate(cx,cy);g.globalAlpha*=smooth(coda/1.26);
        oval(0,0,143,58,'#7dbdbb5c',-.05,'#f7d68b76',2);
        g.clip();
        for(const d of [-1,1]){
          oval(d*19,-12,11,10,'#1d394f');
          path('M'+(d*19)+' -6l-19 -34h38Z','#1d394f');
        }
        line([0,-23,0,39],'#342336',4);
        path('M-77 13Q0 80 77 13Q38 22 0 12Q-42 22 -77 13Z','#f9a055','#ffd47b',3);
        for(let i=0;i<9;i++)oval(79*Math.sin(i*6.73+t),i*11-42,26,1.4,'#ebefbf8a');
        g.restore();
        if(pulse){
          const p=reduced?1:1-pulse;
          const hit=37+270*Math.sin(lean), ripple=smooth((p-.24)/.76);
          if(p<.25) oval(hit,-147-175*(1-smooth(4*p)),3,8,'#d2ffff');
          if(ripple){
            glow(hit,-147,64,'#fff1ad',pulse);
            oval(cx,cy,132*ripple,41*ripple,null,0,'#d3ffff',3*pulse);
          }
        }
      }
    },
  });
  // Chapter jumps may start with both gestures already complete.
  const reset = story.reset;
  story.reset = ctx => { packAt = null; reset(ctx); };
  return story;
}
