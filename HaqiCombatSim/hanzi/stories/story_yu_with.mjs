// 与 · Top 108 · see docs/top108_yu_with.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow, ridge, grain } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'yu_with', glyph: '与', pinyin: 'yǔ', rank: 108, board: 'silk',
  groups: '121',
  compare: '與与',
  colors: ['#263235', '#f4c677', '#fff1c7', '#c34939'],
  title: '我与你，缝香包',
  subtitle: '端午到了，一起系上五彩线。',
  note: '金文“與”里有手的形状。递香包是端午故事。',
  open: '你缝好了小香包，我拿来了五彩线。',
  acts: [
    ['系线', '收紧丝线', '把松松的丝线往上提，系紧袋口。', [-105,-37,-105,-154]],
    ['相赠', '递出香包', '往右送到朋友手里，这是我与你一起做的。', [-105,26,104,26]],
  ],
  history: '古人在青铜器上写“與”，已经用它表示“和”。',
  structure: '今天这个意思写作“与”，中间一笔连着折两次。',
  write: '第一横短，第二笔折两次再钩，最后一横从左起笔。',
  words: [
    '我与你：就是我和你。',
    '赠与：把香包送给朋友。',
    '参与：大家都来做，这里的与读第四声。',
  ],
  end: '你一针，我一线，香气也分给你。',
  again: '点点香包，放出缕缕清香',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[59,-46,155,-46],[31,27,74,27]],
      [[61,-99,41,13,183,13,169,105,136,113],[32,8,27,49,79,49,73,87,59,82]],
      [[-93,92,121,92],[11,66,65,66],'#a1efe4'],
    ],
    paint({still,g,tall,t,a,b,pulse,point,line,box,oval,path,glow}) {
      still('yu_with',pen=>{
        const {g,box,line,oval}=pen;
        const v=tall?-326:-209;
        box(-1200,-1210,2400,1860,shade(g,0,v,0,171,'#284955','#c6bc75','#60815e'));
        ridge(g,-18,77,1,176,.09,'#557666');
        box(-1200,45,2400,1170,shade(g,0,51,0,277,'#b28b53','#713c2a','#3b2122'));
        box(-1000,v-124,2000,128,'#482124',5);
        for(let i=0;i<5;i++)line([-945,v-i*15,945,v-i*15],i%2?'#824522':'#d79143',8);
        for(const d of [-1,1])local(g,d*(tall?249:371),v,()=>{
          for(let i=0;i<8;i++)box(-85+i*24,-77,20,241-v,i%3?'#6e2625':'#8d4033');
          for(let i=-6;i<=6;i++)local(g,0,-31,()=>{
            line([0,0,0,233],'#42553a',4);
            for(let j=0;j<9;j++){
              oval((j%2?1:-1)*15,49+19*j,39,10,j%2?'#294f41':'#7b984e',j%2?-.68:.68);
            }
          },i*.105,.7+.44*speck(i));
          for(let j=-2;j<3;j++)line([-38,j*7+14,40,j*7+7],j%2?'#fadb72':'#c83628',8);
        });
        grain(pen,-871,79,1742,551,360,'#edaa5335','#200e1c38');
      },{distance:0.18,defocus:1.3});
      glow(0,-79,621,'#957844',.86);
      for(let i=-8;i<9;i++) for(let j=-5;j<=5;j++){
        const x=i*145,y=j*167;
        line([x,y,x+72,y-83,x+145,y,x+72,y+83,x,y],'#eed3811f',4);
        oval(x,y,14,14,'#f8de8814');
      }
      for(const s of [-1,1]){
        g.save();g.scale(s,1);g.translate(134+80*(s<0?b:1-b),62);
        path('M-80 20 Q-109 -10 -82 -15 L-18 -15 Q-28 -54 -2 -52 L48 -2 V46 H-34Z','#ffcfa2');
        box(20,-15,622,103,s<0?'#669e9a':'#962f30',14);
        for(let i=0;i<7;i++)line([93+44*i,-11,115+44*i,35,93+44*i,82],'#ffd48057',5);
        for(let i=0;i<4;i++) box(23+15*i,-14,8,102,'#ffce84');
        g.restore();
      }
      shadow(g,-77+209*b,91,145,79,'#230e20a3',.16);
      g.save();g.translate(-105+209*b,0);g.rotate(.16*Math.sin(b*Math.PI*2));
      const y=tall?-315:-211;
      for(const [i,c] of ['#ed5451','#e9d459','#8abfb1','#eff2dc','#242235'].entries()){
        const x=(i-2)*(43-35*a);
        line([x,y+69*(1-a),x*.48,-82,0,-45,(i-2)*27,-31],c,8);
        line([0,86,(i-2)*8,111,(i-2)*10+5*Math.sin(t)-27*Math.sin(b*Math.PI),166],c,6);
      }
      path('M0 -66 L93 15 L0 99 L-93 15 Z',shade(g,-47,-34,36,79,'#fc9060','#e33029','#961b2a'),'#ffc860',6);
      g.setLineDash([3,4]);line([0,-56,82,15,0,88,-82,15,0,-56],'#ffdf8c',3);g.setLineDash([]);
      for(let i=0;i<8;i++){
        g.save();g.translate(0,16);g.rotate(i*Math.PI/4);oval(0,-29,11,20,i%2?'#fff7c6':'#ee9943');g.restore();
      }
      oval(0,16,13,13,'#f3c857');oval(0,102,12,12,'#ecbb4c');
      g.restore();
      if(pulse) for(let j=-2;j<=2;j++) {
        const x=point[0]+32*j+26*Math.sin(t+j),y=point[1]-174*(1-pulse);
        glow(x,y,65,'#fff5bd',.5*pulse);oval(x,y,5*pulse,18*pulse,'#ffe595',j+t);
      }
    },
  });
}
