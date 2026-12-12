import { grain, dice, shafts } from './scenery.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

export const meta = makeMeta({
  id: 'tong',
  glyph: '同',
  pinyin: 'tóng',
  rank: 69,
  board: 'bamboo',
  groups: '112333',
  compare: '口同',
  colors: ['#102d30', '#f1b856', '#ffecc5', '#c84b3f'],
  title: '两面鼓，一个拍子',
  subtitle: '把两面小鼓请到一块儿。',
  note: '同奏是“共同”的例子。古字形的解释并不只有一种。',
  open: '两面小鼓，一面在这头，一面在那头。',
  acts: [['合鼓', '把鼓靠拢', '向中间靠一靠，让两个鼓面一样高。',[-235,-55,-122,18]],['合奏', '一起敲鼓', '咚，咚！两面鼓同时响，同一个拍子传得真远。',[0,-115,0,-5],2]],
  history: '有的甲骨文“同”带着口形，也有不带口形的写法。',
  structure: '看今天的“同”，外边的框里有一横，下面还有一个“口”。',
  write: '外框先写竖，再写横折钩。记得口上还有一横。',
  words: ['相同：两面鼓的花纹相同。', '同时：我们同时敲响小鼓。', '共同：这支曲子是我们共同编的。'],
  end: '换个拍子，听听两面鼓怎样回答你。',
  again: '点哪一边，哪一面鼓就响',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-282,-225,-282,195],[19,16,20,87]], [[-282,-225,282,-225,282,195,258,192],[20,16,81,13,81,87,69,82]],
      [[-129,-77,129,-77],[37,32,64,31]],
      [[-32,99,-32,164],[34,46,37,71],'#f09e84'], [[-32,99,32,99,32,164],[35,46,65,44,62,70],'#f09e84'],
      [[-32,164,32,164],[38,70,63,69],'#f09e84'],
    ],
    paint({g,tall,a,b,t,point,pulse,oval,path,glow,box,line,wash,still}) {
      const high=tall ? -344 : -225;
      still('theatre',pen=>{
      const {g,box,line,oval,glow,wash,path}=pen;
      for(let i=-16;i<=16;i++){
        const x=i*81;
        const fold=g.createLinearGradient(x-42,0,x+42,0);
        fold.addColorStop(0,'#102e31');fold.addColorStop(.34,'#28504c');fold.addColorStop(1,'#0a1f22');
        box(x-42,-1200,84,1350,fold);
      }
      box(-1400,117,2800,1100,'#54332b');
      for(let j=0;j<11;j++)line([-1220,144+j*j*12,1220,144+j*j*12],'#b57846',3);
      grain(pen,-1220,117,2440,900,365,65);
      for(let k=-9;k<=9;k++)line([k*95,119,k*228,773],'#160b1385',3);
      for(const s of [-1,1]){
        g.save();g.scale(s,1);
        const x=tall?390:558;
        path('M'+(x-154)+' -1204q36 705 124 1036L'+(x-78)+' 128H1390V-1204Z',wash(x-65,0,x+518,0,'#3d121f','#ab3830','#561429','#300c18','#ad372b','#49162b'),'#ba7237',5);
        for(let i=0;i<11;i++){
          const u=x+34*i;
          path('M'+(x-71+i*64)+' -1080 Q'+(u-50)+' -323 '+u+' -187 L'+(u-58)+' 110',null,i%2?'#fa9d362f':'#24051759',11);
        }
        for(let j=0;j<4;j++){
          const v=-155+j*8;
          line([x-32,v,x+40,v+21,x+178,v+14],'#ebae47',4);
        }
        for(let k=0;k<44;k++){
          const y=91+k*5;
          line([x+133,y,x+163,y],'#7e3c21',2);
        }
        g.restore();
      }
      glow(-193,-102,631,'#e5a66f',.26);
      shafts(pen,-559,-535,1012,597,[[0,96],[129,21],[217,161],[393,22]]);
      oval(0,177,358,38,'#170f218a');
      for(const s of [-1,1]){
        box(282*s-16,high,32,190-high,'#8a3025',8,'#c87b44',4);
        box(282*s-32,145,64,45,'#d0a375',4);
        line([285*s,high+100,197*s,high+5],'#d7a058',10);
      }
      box(-360,high-18,720,36,'#9e3629',4,'#edbb81',5);
      box(-170,108,340,33,'#9b412c',6,'#edbb81',4);
      box(-32,99,64,65,'#1d4841',4,'#edbb81',4);
      for(let i=1;i<4;i++) {
        const r=i*7;
        line([0,131-r,r,131,0,131+r,-r,131,0,131-r],'#edbb81',2);
      }
      });
      const rnd=dice(690);
      for(let j=0;j<41;j++){
        const u=(rnd()-.5)*930, v=233-Math.abs((rnd()*724+t*6)%724);
        oval(u+12*Math.sin(.51*t+j),v,1.38,1.38,'#ffdb9c6e');
      }
      for(const s of [-1,1]){
        const x=s*(201-86*a), y=(1-a)*s*54;
        const strike=Math.sin(b*2*Math.PI)**8;
        const local=pulse*(point[0]*s>=0?1:0);
        g.save();g.translate(x,y);
        oval(0,167-y,107,14,'#13081391');
        glow(0,0,190,'#f2b957',.18+.5*(strike+local));
        for(const d of [-1,1])line([d*36,36,d*74,166-y],'#b77442',18);
        g.save();
        g.scale(1+strike*.05,1-.09*strike);
        oval(2,13,107,108,wash(0,-87,0,119,'#892a1a','#46151b','#9c3325','#521f17'),0,'#491919',4);
        oval(0,0,104,104,'#912e23',0,'#631e1b',6);
        oval(0,0,85,85,'#ecbd77',0,'#ffd993',6);
        for(let r=11;r<=82;r+=4)oval(0,0,r,r,null,0,'#722d1d19',1.4);
        const shock=Math.min(1,local+strike);
        if(shock>0)oval(0,0,16+66*(1-shock),16+66*(1-shock),null,0,'#ffefba',shock*3);
        for(let j=0;j<24;j++){
          const angle=j*Math.PI/12;
          const u=96*Math.cos(angle),v=96*Math.sin(angle);
          oval(u+1,v+2,5,5,'#481b15');
          oval(u,v,4.5,4.5,'#e5ad5a'); oval(u-2,v-2,1.8,1.8,'#fffbd2');
        }
        for(let j=0;j<8;j++) {
          g.rotate(Math.PI/4);
          path('M0 -63 Q24 -45 0 -25 Q-24 -45 0 -63Z','#b0472c');
        }
        oval(0,0,16,16,'#943325');
        if (local)for(let j=1;j<=3;j++)oval(0,0,94+(1-local)*j*37,94+(1-local)*j*37,null,0,'#ffe790',4*local);
        g.restore();
        g.translate(0,-114+107*(strike+local));
        g.rotate(s*(.72-strike*.44));
        line([0,-99,0,0],'#fab969',13);
        for(let j=0;j<6;j++)line([-5,-62-j*6,5,-62-j*6],'#ba3f29',4);
        oval(0,0,21,21,'#c64430',0,'#ffd083',4);
        g.restore();
      }
    },
  });
}
