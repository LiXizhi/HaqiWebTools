import { ramp, shade, bronze, grain } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top125_san.md
export const meta = makeMeta({
  id: 'san', glyph: '三', pinyin: 'sān', rank: 125, board: 'bamboo',
  groups: '123',
  compare: '三',
  colors: ['#33241e', '#f2c569', '#fff7d7', '#c13831'],
  title: '竹条数到三', subtitle: '一条，两条，三条。',
  note: '竹条是数数的道具。',
  open: '桌上先摆一根，数一。',
  acts: [
    ['添一', '移来第二根', '再来一根，一加一是二。', [-185, 0, 0, 0]],
    ['数三', '摆好第三根', '最后添一根，二加一是三。', [120, 145, 0, 91]],
  ],
  history: '甲骨文里，一横、两横、三横，分别表示一、二、三。',
  structure: '金文里也用三条横线表示三。',
  write: '从上往下写，中间一横短，最下面一横长。',
  words: [
    '三个：一、二、三，一共三个。',
    '三角形：三条边围成一个形。',
    '三人行：三个人一起走。',
  ],
  end: '闭上眼，你能数出三声吗？', again: '点三次，数三声',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M7 50 H27 M39 39 H60 M39 59 H60 M72 28 H93 M72 49 H93 M72 70 H93',
    lines: [
      [[-116,-92,116,-92],[26,21,75,21]],
      [[-89,0,89,0],[32,48,69,48]],
      [[-184,92,184,92],[10,79,90,79]],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const h=tall?367:225;
      still('counters',pen=>{
        const {g,box,line,oval,glow}=pen;
        for(let i=-10;i<10;i++){
          const y=i*97;
          box(-1200,y,2400,95,ramp(g,-441,y,327,y,'#2c2226','#885635','#553326'),0,'#311e17',4);
          grain(g,-829,y,1690,94,62);
          oval(652*Math.sin(i*133),y+37,56,9,'#32160f5e',0,'#2d1d1c70',3);
        }
        for(const d of [-1,1]){
          g.save();g.rotate(d*.42);
          g.translate(tall?32:d*534,tall?d*557:d*89);
          for(let i=-3;i<=3;i++){
            box(-104+i*3,i*22,231,20,ramp(g,0,i*22,0,i*22+20,'#bc7d31','#f6d595','#805126'),6,'#5a331e',2);
            for(let j=0;j<3;j++)line([i*3+59+j*6,i*22,i*3+59+j*6,i*22+20],'#9f311f',3);
          }
          for(let i=0;i<6;i++)line([-30+i*5,-72,-40+i*5,93],i%2?'#91271b':'#df673e',6);
          g.restore();
        }
        glow(-170,-140,690,'#9f6934',.55);
        box(-329,-h,658,h*2,'#754432',25,'#edc776',8);
        box(-304,-h+23,608,h*2-46,'#4f2f25',14,'#cea35f',4);
        for(let x=-252;x<290;x+=42)line([x,-h+28,x,h-28],'#b98a5144',2);
        for(let y=0;y<h-24;y+=46)for(const d of [-1,1])line([-298,y*d,298,y*d],'#b98a5144',2);
        for(const d of [-1,1])for(const k of [-1,1]){
          const u=313*d,v=(h-16)*k;
          oval(u,v,8,8,bronze(g,u,v,6));
        }
      });
      for(let i=0;i<3;i++){
        const y=(i-1)*92,w=[116,89,184][i],p=[1,a,b][i];
        box(-w-8,y-22,2*w+16,44,'#261714',9,'#956734',3);
        g.save();
        g.translate((1-p)*[0,-185,105][i],y+(1-p)*[0,0,tall?129:69][i]);
        g.rotate((1-p)*[0,-.28,.072][i]);
        shade(g,0,16+13*(1-p),w*1.28,29,.77);
        const bamboo=g.createLinearGradient(0,-20,0,20);
        bamboo.addColorStop(0,'#e6af4d');bamboo.addColorStop(.31,'#ffdd8b');bamboo.addColorStop(1,'#ad6031');
        box(-w,-17,w*2,34,bamboo,7,'#362017',2);
        for(let j=0;j<7;j++)line([-w+12,j*4-12,w-12,j*4-12],j%2?'#fff0ab4e':'#8f4a2940',1.2);
        for(const d of [-1,1]) {
          line([d*(w-18),-17,d*(w-18),17],'#a26b2f',5);
          line([d*(w-21),-15,d*(w-21),15],'#fff7d7',2);
        }
        for(let j=0;j<=i;j++)oval((j-i/2)*21,0,6,6,'#c13831');
        if(pulse&&Math.abs(point[1]-y)<=46)glow(0,0,166,'#fbdb78',pulse);
        g.restore();
      }
    },
  });
}
