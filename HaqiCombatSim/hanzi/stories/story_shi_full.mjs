import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, fleck, grain, ridge, eaves } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'shi_full', glyph: '实', pinyin: 'shí', rank: 100, board: 'bamboo',
  groups: '11122222',
  compare: '實实',
  colors: ['#34271b', '#ffd267', '#fff0ba', '#c24e28'],
  title: '谷满仓，心里踏实', subtitle: '把秋收的稻谷送回家。',
  note: '稻谷用来讲充实。古字“實”里有屋盖和贝。',
  open: '秋风吹弯稻穗，木仓里还是空的。',
  acts: [
    ['收谷', '抖落谷粒', '谷粒落下来，先铺满了仓底。', [-195,-49,-22,16],2],
    ['装满', '再送两捧', '一捧又一捧，空仓装得满满当当。', [185,-50,22,13],2],
  ],
  history: '金文的“實”有屋盖和贝。小篆里，屋盖下写的是“貫”。',
  structure: '古人用“實”说富足。简化后，宝盖下面写成了“头”。',
  write: '宝盖头三笔，下面五笔，收尾是点。',
  words: ['果实：秋天，树上挂满果实。', '充实：忙了一天，过得很充实。', '实在：这碗新米饭实在香。'],
  end: '一碗饭里，藏着多少人的辛劳呀。', again: '点一点，稻穗弯下腰',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-13,-185,9,-161],[45,8,55,16]],
      [[-132,-89,-132,-47],[25,24,21,40]],
      [[-140,-93,143,-93,113,-61],[25,25,78,25,72,36]],
      [[-58,-34,-38,-20],[34,37,43,44]], [[-79,-15,-59,-1],[28,49,38,58]],
      [[-128,62,128,62],[16,65,87,65]],
      [[5,-50,2,38,-89,131],[55,34,54,61,48,75,22,91]],
      [[29,64,93,130],[61,75,77,89]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,oval,box,line,glow,path,pulse}=pen;
      const h=tall?60:0;
      pen.still('grain fields',p=>{
        p.box(-1200,-1250,2400,1400,ramp(p,0,-520,0,104,'#322b3f','#d58545','#efd270'));
        ridge(p,71,330,7,'#8c6337');
        ridge(p,53,228,13,'#6c583b');
        for(let i=-4;i<=4;i++)eaves(p,111*i,-25, .53+.45*fleck(i),'#593427','#c6985e');
        const {glow,oval,line,box}=p;
        glow(36,-127,549,'#e5a736',.58);
        for(let i=-4;i<5;i++)oval(i*193,217,340,220+82*Math.sin(i*32),'#3e5234');
        box(-1300,121,2600,1300,'#744327');
        for(let i=0;i<149;i++){
          const x=1511*fleck(i)-775, y=143+379*fleck(2*i);
          line([x,y,x+32*fleck(i+11),y+8*Math.cos(i)],i%3?'#d89e5659':'#271a1776',2);
        }
        for(const s of [-1,1]){
          const x=s*454;
          oval(x,76,96,117,'#a66f24');
          for(let j=-9;j<=9;j++)line([x+j*2,-37,x+j*9,125+10*Math.cos(j)],'#e5b445',4);
          line([x-61,-5,x+61,-5],'#874922',10);
        }
        shade(p,53,157,298,65);
      },{distance:0.08,defocus:1.1});
      box(-124,-97,248,237,'#34271b',5,'#bd6e35',12);
      const fill=a*.29+b*.71;
      for(let j=0;j<16*fill;j++)for(let lit=0;lit<2;lit++){
        g.beginPath();
        for(let i=-7;i<=7;i++){
          if(((j+i)%3===0)!==Boolean(lit))continue;
          const x=i*15+4*Math.sin(72*j+i);
          const y=129-11.3*j-(1-Math.abs(x)/112)*fill*26;
          const angle=Math.cos(j+i)*.7;
          g.moveTo(x+11*Math.cos(angle),y+11*Math.sin(angle));
          g.ellipse(x,y,11,7,angle,0,Math.PI*2);
        }
        g.fillStyle=lit?'#ffd267':'#e5a736';
        g.fill();
      }
      glow(0,105-118*fill,154,'#ffe8a1',fill*.39);
      for(const x of [-132,118])grain(pen,x,-97,14,234,true,14);
      for(let k=-1;k<=1;k++)line([-121,k*68+62,121,k*68+62],'#744327',11);
      line([0,-64,0,64,-89,131],'#9e3f22',10);
      line([25,64,93,130],'#9e3f22',10);
      box(-14,-186-h,28,54,'#9e3f22',4);
      path('M-160 -77 L0 '+(-172-h)+' L160 -77Z','#cc7130','#ffd267',6);
      for(let i=-9;i<=9;i++)line([i*9,-116-h*.42+Math.abs(i)*3,i*16,-72],'#ffbd44',4);
      for(const sign of [-1,1]) {
        const f=sign===-1?a:b;
        const wave=.61*Math.abs(Math.sin(f*2*Math.PI));
        g.save();
        g.scale(sign,1);
        for(let i=0;i<10;i++){
          const x=183+47*i;
          const y=105+(i%4)*42+h;
          const bend=11*Math.sin(t+i)+32*pulse;
          g.save();
          g.translate(x,y);
          g.rotate(-wave-.07);
          line([0,0,16,-119,0,-170,-45,-150+bend],'#ffd267',4);
          for(let j=0;j<7;j++) {
            oval(-7*j,-170+j*(20+bend)/6,6,12,'#e5a736',-.63,'#ffd267');
            oval(-7*j-2,-160+j*(20+bend)/6,5,10,'#fff0ba',.16);
          }
          oval(29,-58,9,55,'#b19840',.44);
          g.restore();
        }
        if(wave>.03)for(let j=0;j<17;j++){
          const u=(f*3+j*.071)%1;
          oval(136-u*131,-68+195*u*u-117*u*fill,6,3,'#fff0ba',j+t);
        }
        g.restore();
      }
    },
  });
}
