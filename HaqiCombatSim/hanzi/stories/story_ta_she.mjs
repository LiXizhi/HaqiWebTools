// 她 · Top 91 · see docs/top091_ta_she.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'ta_she', glyph: '她', pinyin: 'tā', rank: 91, board: 'silk',
  groups: '111222',
  compare: '他她',
  colors: ['#15253d', '#ffd585', '#fdf2bf', '#e26245'],
  title: '她在看哪颗星',
  subtitle: '帮阿遥转动铜环，在夜空找北斗。',
  note: '“她”作女性代词是近现代的用法，观星是故事。',
  open: '阿遥登上观星台。你看，她正仰头望天。',
  acts: [
    ['转环', '转动铜环', '拨动浑仪上的铜环，陪她一起观星。', [212,57,113,-91]],
    ['连星', '连起七星', '把七颗星连起来。她找到了像勺子的北斗！', [-142,-143,189,-157], 3],
  ],
  history: '一百多年前，人们开始提倡用“她”来指说到的女性。',
  structure: '“她”和“他”读音相同。写阿遥时，我们用女字旁的“她”。',
  write: '先写女字旁，再写也，最后一笔向右弯。',
  words: [
    '她的：这是她的星图。',
    '她们：阿遥和姐姐，她们都爱观星。',
    '她自己：这是她自己画的。',
  ],
  end: '明晚，她还想去看银河。',
  again: '轻点夜空，划过一颗流星',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-135,-4,-160,56,-84,119],[24,12,13,64,39,81],'#ffa787'],
      [[-73,26,-119,102,-178,148],[36,39,29,71,10,86],'#ffa787'],
      [[-194,71,-78,36],[6,51,38,44],'#ffa787'],
      [[28,45,199,-48,188,70,164,61],[40,52,81,36,79,62,70,57]],
      [[108,-89,108,141],[62,9,62,68]],
      [[8,-19,21,88,108,124,198,87,201,36],[46,34,46,79,54,86,87,86,93,69]],
    ],
    paint({still,g,tall,t,a,b,pulse,point,glow,path,line,oval,box}) {
      still('ta_she',pen=>{
        const {g,box,line,path,oval,glow}=pen;
        box(-1200,-1200,2400,1400,shade(g,0,-484,0,113,'#101329','#1a3059','#956b7d'));
        for(let i=0;i<59;i++){
          const x=i*28-844,y=-304-.31*x+95*speck(i+4);
          glow(x,y,79+95*speck(i),i%2?'#86baf6':'#c880ba',.12);
        }
        for(let i=0;i<1220;i++){
          const x=speck(i)*1720-860,y=-318-.31*x+185*(speck(i+8)+speck(i+29)-.81);
          oval(x,y,.4+speck(i),.4+speck(i),'#e2e4ff8d');
        }
        ridge(g,19,55,2,114,.1,'#363659');
        for(let i=-14;i<=14;i++){
          const x=56*i,v=31+41*speck(i+7);
          box(x-30,v,60,99,'#252442');
          for(let j=-1;j<=1;j++)box(x+13*j-4,v+5,7,12,(i+j)%3===0?'#f69e4b':'#604357');
          path('M'+(x-39)+' '+v+'q30 -6 31 -22h14q11 20 36 22l-9 5h-64Z','#1d213c');
        }
        for(const d of [-1,1]){
          const x=d*(tall?264:407);
          for(let i=0;i<5;i++){
            local(g,x,39-i*37,()=>{
              box(-36,-24,72,53,'#252039');
              for(let j=-2;j<=2;j++)box(j*12,-21,7,18,'#d79d59');
              path('M-69 -36Q-26 -37 -6 -64H6Q28 -32 69 -36L29 -21H-35Z','#161930','#967667',2);
            },0,1.1-i*.13);
          }
          line([x,-141,x,-191],'#474265',3);
        }
      },{distance:0.39,defocus:1.1});
      glow(-130,-180,565,'#3c5583',.88);
      for(let i=0;i<280;i++) {
        const x=i*151%1511-755, y=-20-i*103%838;
        oval(x,y,1.3+.8*Math.sin(t+i),1.8,'#bce0ee');
      }
      const stars=[[-142,-143],[-87,-171],[-40,-163],[15,-149],[64,-202],[169,-187],[155,-125]];
      const sy=tall?102:0;
      for(let i=0;i<7;i++){
        const [x,y]=stars[i];
        if(i===6 && b===1) line([x,y-sy,stars[3][0],stars[3][1]-sy],'#ffdfa6',3);
        if(i&&b>=i/6) line([stars[i-1][0],stars[i-1][1]-sy,x,y-sy],'#ffdfa6',3);
        glow(x,y-sy,32,'#ffe4a1',.6);
        oval(x,y-sy,6,6,'#ffefb3');
      }
      box(-1300,123,2600,1300,'#182137');
      for(let i=-8;i<=8;i++) box(i*120-50,68,13,70,'#312334');
      box(-1300,67,2600,14,'#74433e');
      for(let j=-10;j<=10;j++)line([j*97,124,j*225,513],'#69556677',3);
      for(let j=0;j<6;j++)line([-1125,147+j*j*18,1125,147+j*j*18],'#7166776b',2);
      shadow(g,96,148,126,21);shadow(g,-128,136,102,16);
      line([107,-93,107,136],'#d49455',9);
      oval(107,137,84,14,'#8b5a3d',0,'#ddb367',5);
      for(const [rx,ry,q] of [[106,106,0],[28,100,.15],[117,32,1.1-1.67*a],[83,82,0]])
        oval(107,14,rx,ry,'transparent',q,'#e8b969',6);
      for(let i=0;i<40;i++){
        const q=i*Math.PI/20;
        line([107+96*Math.cos(q),14+96*Math.sin(q),107+102*Math.cos(q),14+102*Math.sin(q)],'#ffefb8',3);
      }
      local(g,107,14,()=>{
        oval(111,0,11,11,'#87512a',0,'#ffe790',4);
        oval(112,-3,5,5,'#ffe9aa');
        glow(111,0,34,'#fcba52',.6);
      },1.1-1.67*a);
      path('M-124 -9 Q-164 -10 -181 137 H-68 Q-68 18 -103 -6 Z','#669da7','#d2e9de',4);
      path('M-167 129Q-127 49 -95 49L-78 128ZM-115 28L-108 117L-92 121Z','#29355666');
      path('M-164 110Q-112 130 -73 105',null,'#f6c47a',4);
      path('M-161 23 Q-98 69 -47 -12 L-28 18 Q-85 109 -139 95 Z','#f38956','#ffe0a9',4);
      oval(-36,-7,12,17,'#ffd5ac',.45);
      g.save();g.translate(-119,-46);g.rotate(-.32);
      oval(-9,-2,58,60,'#14192d');oval(-41,-49,31,31,'#111526');
      oval(-45,-36,11,18,'#ec7848',-.52);
      oval(11,4,46,48,'#ffd6ad');oval(-15,-31,44,20,'#14192d',-.58);
      line([-50,-62,-39,-91],'#ffda86',3);oval(-41,-97,8,9,'#b9e9e6');
      oval(36,-3,6,9,'#252038');oval(39,-7,2+b,3+b,'#fff8db');
      oval(19,15,11,6,'#e79679');path('M34 24Q41 31 47 21',null,'#923e3e',3);g.restore();
      if(pulse){
        const x=point[0]+(pulse-.5)*305,y=point[1]-(pulse-.5)*180;
        line([x,y,x+124,y-73],'#f9dfbdab',pulse*5);glow(x,y,52,'#ffe4a1',pulse);
      }
    },
  });
}
