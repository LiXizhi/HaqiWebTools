// 被 · Top 154 · docs/top154_bei.md
import { makeMeta, makeStory } from './scroll.mjs';
import { local, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'bei', glyph: '被', pinyin: 'bèi', rank: 154, board: 'silk',
  groups: '1111122222', compare: '衣皮被',
  colors: ['#181831','#ffbc62','#fff2ca','#b83a33'],
  title: '给小猫掖被角',
  subtitle: '把棉被拉到小猫肩头，再掖好松开的被角。',
  note: '“被子”的“被”读 bèi，左边是衣字旁。',
  open: '夜深了，小猫的被子滑到了脚边。',
  acts: [
    ['盖被','把棉被拉上来','拉起松软的棉被，轻轻盖到肩头。',[0,132,0,-26],3],
    ['掖角','往里掖好被角','把右边的被角往里掖，小猫暖和了。',[243,54,138,57],2],
  ],
  history: '金文里的“被”有衣和皮两部分。衣表示跟衣物有关，皮提示古时的读音。',
  structure: '被面上的缝线帮我们记住左边的衣字旁和右边的皮。',
  write: '衣字旁有五笔，先写点和横撇，最后别漏了小点。',
  words: [
    '被子：小猫盖上了花被子。',
    '棉被：松软的棉被鼓鼓的。',
    '被窝：小猫在暖暖的被窝里睡着了。',
  ],
  end: '轻一点，小猫已经睡着了。',
  again: '轻点床边，亮起一颗小星星',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    durations: [1240,1470],
    shots: [[0,42,1.16],[46,42,1.17]],
    lines: [
      [[-113,14,-90,32],[26,12,37,22]],
      [[-143,52,-72,52,-134,111],[9,38,37,36,7,73]],
      [[-103,80,-103,144],[27,54,27,90]],
      [[-55,65,-73,84],[40,47,35,53]],
      [[-77,90,-53,111],[33,56,41,62]],
      [[18,36,134,36,124,54],[49,33,83,31,77,40],'#6ce6d5'],
      [[18,36,12,94,-14,142],[49,33,46,64,32,87],'#6ce6d5'],
      [[72,9,72,73],[63,9,63,50],'#6ce6d5'],
      [[39,73,121,73,84,118,37,145],[54,52,78,50,69,70,46,86],'#6ce6d5'],
      [[47,90,87,123,137,146],[56,58,74,76,95,86],'#6ce6d5'],
    ],
    paint({g,still,a,b,t,tall,word,finale,opacity,pulse,point,path,line,box,oval,glow,wash,reduced}) {
      g.save();
      if(word>=0&&!tall){g.translate(0,94);g.scale(.76,.76);}
      still('bed',({g,box,oval,line,glow,wash})=>{
        box(-1230,-1310,2460,2620,wash(-420,-420,420,290,'#723b55','#373654','#181831'));
        for(let j=-13;j<=13;j++){
          box(j*76,-710,72,1620,'#21183352',12);
          for(let k=-6;k<=6;k++)oval(j*76+36,115*k,6,19,'#e6cabe26',.52);
        }
        const ly=tall?-308:-81,lx=tall?-135:-344;
        glow(lx,ly,285,'#ff9b37',.86);
        line([lx,ly,lx,ly+111],'#a15833',14);
        oval(lx,ly+111,51,12,'#814533',0,'#ffd675');
        box(lx-53,ly-65,106,131,'#ffbd51',43,'#ffde89',4);
        for(let j=-4;j<=4;j++)line([lx-52,ly+12*j,lx+52,ly+12*j],'#ab493673',2);
        glow(lx,ly,117,'#fff0aa');
        shadow(g,24,48,338,339);
        box(-225,-214,450,464,'#773541',34,'#dc9350',7);
        box(-201,-193,402,412,'#857090',25,'#412338',6);
        box(-172,-169,344,140,wash(-134,-173,99,-40,'#ffe4ac','#fbb67b','#af5561'),61,'#ffdd9c',5);
        for(const d of [-1,1]) for(let i=0;i<7;i++) oval(d*154,i*12-138,4,4,'#984238');
      });
      const asleep=word===2||finale!==null;
      const breath=Math.sin(t*2.3);
      oval(0,57,89,107,'#ed813d');
      oval(0,70,62,97,'#ffe1b4');
      for(const d of [-1,1]){
        oval(d*53,58,27,44,'#f9a04d',d*.38);
        oval(d*43,83,24,23,'#ffefcd');
      }
      local(g,0,-85+2*breath,()=>{
        shadow(g,8,21,147,106);
        for(const d of [-1,1])local(g,0,0,()=>{
          g.scale(d,1);
          path('M35 -39Q74 -93 99 -85L93 7Z','#ed843b','#a54534',3);
          path('M55 -38L89 -71L85 -21Z','#f47972');
        });
        oval(0,0,103,69,wash(-80,-61,72,61,'#ffca65','#f58437','#c74d32'));
        for(let j=-1;j<2;j++)oval(j*23,-47,6,17,'#9f3d24',j*.3);
        for(const d of [-1,1])local(g,0,0,()=>{
          g.scale(d,1);
          oval(22,29,34,23,'#fff0cd');
          if(asleep) path('M22 2Q40 20 60 1',null,'#482832',6);
          else {
            oval(41,3,11,14-5*b,'#301e29');oval(38,1,3,4,'#fff8d7');
          }
          oval(66,20,14,7,'#ec6564');
          for(let i=-1;i<=1;i++)line([61,32+i*8,124,26+i*19],'#fff5de',2);
          path('M0 23Q9 38 20 26',null,'#652230',3);
        });
        oval(0,18,10,7,'#783034');
      });
      const top=132-158*a, edge=244-76*b;
      shadow(g,0,(top+203)/2,239,(203-top)*.72);
      path('M142 '+top+'L'+edge+' '+(top+37)+'L'+(edge-9)+' 142L149 166Z','#d76377','#ecb469',4);
      line([157,top+23,edge-8,top+50,165,136],'#ffbe7c',5);
      const rise=word===1?7*breath*opacity:0;
      local(g,0,top,()=>{
        g.scale(1,(203-top)/229);
        box(-181,0,362,229,wash(-143,0,137,201,'#ef7564','#b33654','#83234f'),24,'#ffbb76',4);
        for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
          const x=i*66,y=j*60+62;
          oval(x,y,36,33+rise,'#ffb87534');
          for(let k=0;k<5;k++)oval(x+12*Math.sin(k*1.257),y+12*Math.cos(k*1.257),6,10,'#ffcda899',-k*1.257);
          oval(x,y,6,6,'#ffd486');
        }
        box(-184,-3,368,34,'#ffca91',14,'#d27142',3);
        for(let i=-11;i<=11;i++)line([15*i-6,9,15*i+6,20,15*i+16,9],'#d56259',3);
        g.setLineDash([6,5]);
        for(const [edge] of this.lines)line(edge.map((v,i)=>i%2?v+26:v),'#fff3bbdc',3.5);
      });
      g.restore();
      if(pulse)local(g,...point,()=>{
        glow(0,0,78,'#ffd58d',pulse);
        path('M0 -30Q2 -1 24 0Q1 2 0 30Q-2 2 -24 0Q-2 -1 0 -30','#fff6b9');
      },0,pulse);
    },
  });
}
