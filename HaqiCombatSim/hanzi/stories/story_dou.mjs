import { dice, hall, ridge, haze, shimmer } from './scenery.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

export const meta = makeMeta({
  id: 'dou',
  glyph: '都',
  pinyin: 'dōu',
  rank: 68,
  board: 'stone',
  groups: '1111111122',
  compare: '邑都',
  colors: ['#181d3a', '#f9be56', '#fff4c0', '#c13625'],
  title: '全城的灯都亮了',
  subtitle: '登上城楼，看看还有哪家没亮灯。',
  note: '城楼呼应“都城”的都，点灯讲的是“全都”的都。',
  open: '夜幕落下，城门里只有一户人家亮着灯。',
  acts: [['入城', '向上开城门', '城门开了，抬头看，古都的“都”读 dū。',[0,126,0,-32]],['传灯', '点亮长街', '从左到右，家家户户都亮了！全都的“都”读 dōu。',[-212,50,210,50],3]],
  history: '金文“都”里有“邑”，和城镇有关。“者”在这里提示古时候的读音。',
  structure: '“邑”写在右边，后来成了右耳旁。左边的“者”有一撇伸得长长的。',
  write: '先写八笔“者”，右边先写横撇弯钩，再写竖。',
  words: ['全都：三盏灯全都亮了。', '都是：这些都是我家的灯。', '古都：西安是一座古都。'],
  end: '一盏接一盏，长街亮到你家门口。',
  again: '点亮夜空里的烟花',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-85,-150,85,-150],[20,23,49,21]], [[0,-197,0,-113],[34,9,34,38]],
      [[-159,-70,159,-70],[11,40,58,37]], [[111,-144,52,-80,-72,-17],[60,17,42,42,8,68]],
      [[-63,4,-63,119],[28,51,29,84]], [[-63,4,59,4,59,119],[29,52,49,49,49,85]],
      [[-59,48,59,48],[30,66,48,64]], [[-59,117,59,117],[29,83,48,81]],
      [[177,-142,250,-142,229,-113,241,-64,177,-75],[65,24,86,21,78,43,87,60,83,72,71,65],'#8ee1e4'],
      [[177,-172,177,132],[64,22,64,94],'#8ee1e4'],
    ],
    paint(pen) {
      const {g,a,b,t,tall,pulse,point,oval,box,line,path,glow,wash,still}=pen;
      const horizon=tall?-345:-176;
      const roofs=[];
      for(let j=0;j<5;j++)for(let i=-10;i<=10;i++){
        const size=.32+j*.071;
        const x=(i+(j%2)*.52)*255*size+12*Math.sin(i*19+j*2);
        const y=horizon-22+j*(tall?83:49)+16*Math.sin(i*3+j*13);
        if(Math.abs(x)<1190)roofs.push({x,y,size,j,i});
      }
      still('oldcapital',p=>{
        const {g,box,path,oval,glow,line,wash}=p;
        const random=dice(639);
        box(-1250,-1300,2500,2600,wash(0,horizon-468,0,horizon+160,'#090d25','#1a264c','#703450','#df7741'));
        for(let i=0;i<275;i++)oval(random()*2300-1150,horizon-807*random(),1.2,1.2,'#ffd88ebd');
        glow(-290,horizon-135,417,'#d65244',.58);
        ridge(p,20,horizon-19,165,'#352647','#773a4c',125);
        haze(p,32,horizon-73,.12,'#d97448');
        for(let j=0;j<7;j++) hall(p,277,horizon+10-j*27,.365-.027*j,['#272137','#90342c','#ec9541'],j,0);
        for(const {x,y,size,j,i} of roofs) {
          hall(p,x,y,size,['#131a32','#4e2533','#915047'],i*j+13,0);
          if(i===8)haze(p,j*5,y,.049,'#f4813a');
        }
        box(-1320,48,2640,1240,wash(0,48,0,595,'#290f23','#462337','#15162b'));
        path('M-56 87 H56 L844 1200 H-844Z',wash(0,81,0,601,'#98563c','#57333b','#1d1b2f'));
        for(let i=0;i<16;i++){
          const y=104+i*i*6,h=6+12*i;
          for(let j=-19;j<20;j++){
            const x=(j+.5*(i%2))*(y+50)*.23;
            line([x,y,x+(j+.5*(i%2))*h*.23,y+h],'#140f2173',1.5);
          }
          line([-1200,y,1200,y],'#150a1c',2);
          line([-1200,y+2,1200,y+2],'#f79c643d',1);
        }
        for(let i=-13;i<=13;i++) {
          const u=95*i;
          box(u-48,-8,97,106,'#463247');
          box(u-47,-34,65,28,'#5d3f4b');
          for(let j=0;j<6;j++){
            line([u-48,-8+j*18,u+48,-8+j*18],'#191925',2.3);
            line([u-(j%2)*47,-8+j*18,u-(j%2)*47,10+j*18],'#241525',2.4);
          }
          line([u-48,-7,u+47,-7],'#c68460',3);
        }
        for(const s of [-1,1]) {
          g.save();g.scale(s,1);
          for(let i=0;i<4;i++)hall(p,431+i*237,190+i*71,1.1+i*.29,['#091829','#391f28','#965038'],i,0);
          g.restore();
        }
      });
      for(const {x,y,size,j,i} of roofs){
        if(!((i===-7&&j===0)||b>0&&b>=(i+10+.33*j)/21.32))continue;
        for(let k=-5;k<=5;k++){
          if(Math.sin(k*43+i*5+j*12)>.72)continue;
          box(x+(18*k-6)*size,y-75*size,11*size,37*size,(k+i)%3?'#ffbd6999':'#ffe498d6');
        }
        glow(x,y-49*size,135*size,'#ff7717',.29);
      }
      for(const s of [-1,1])for(let j=0;j<4;j++){
        const u=s*(431+j*237), v=190+j*71;
        const lit=b>((s+1)*.5+(s>0?j:3-j)*.11)*.73;
        if(!lit)continue;
        for(let i=-5;i<=5;i++)box(u+(i*18-6)*(1.1+j*.29),v-75*(1.1+j*.29),10*(1.1+j*.29),43*(1.1+j*.29),i%3?'#ff9239':'#ffc577');
        glow(u,v-44,239,'#ff710e',.32);
        shimmer(pen,j+36,u,v,156,454,'#ff83264a',66,t*.5);
      }
      function roof(x,y,r) {
        g.save();g.translate(x,y);g.scale(r,r);
        path('M-159 0 Q-96 3 -52 -61 H52 Q96 3 159 0 L130 21 H-130Z','#183142','#e5ac58',5);
        for(let k=-6;k<=6;k++) line([k*8,-57,k*19,7],'#42616c',4);
        line([-133,11,133,11],'#996447',6);g.restore();
      }
      glow(4,78,206,'#ff843e',.28*a);
      shimmer(pen,22,8,123,117,396,b>.33?'#fbc2675c':'#af734344',89,t*.52);
      line([177,-172,177,132],'#f5c275',7);
      const flap=8*Math.sin(t*2.3);
      path('M177 -142 Q191 -137 250 '+(-148+flap)+' L229 -113 L241 '+(-69+flap)+' L177 -75Z','#d25d40','#efbe71',3);
      box(-124,-75,248,193,'#9c4830',4,'#c07d46',7);
      box(-63,0,126,119,'#14172b',5);
      box(-49,7,98,107,wash(0,11,0,112,'#0e0d21','#8d402c','#f5ab50','#79402c'));
      for(let s of [-1,1])for(let j=0;j<4;j++){
        box((s>0?1:-1)*(44-9*j)-6,15+13*j,12,96-j*14,'#271120');
        oval(s*(45-9*j),28+10*j,5-j*.72,8-j,'#ffac48');
      }
      for(let i=-2;i<=2;i++)line([0,80,i*27,117],'#693424',2);
      box(-57,3,114,115*(1-a),'#6a322f',4);
      for(let i=0;i<4;i++)line([-56,i*32*(1-a),56,i*32*(1-a)],'#efac57',4);
      box(-79,-160,158,92,'#893626');
      for(let i=-2;i<=2;i++) box(i*27-8,-126,16,37,b>.33?'#ffcb68':'#321f31');
      roof(0,-150,.69); roof(0,-70,1);
      for (let s of [-1,1])for(let j=0;j<3;j++) {
        const x=s*(94+j*70), y=-20+j*71;
        const lit=b>=(s+2)/3 || (s===-1&&j===0);
        line([x,y-28,x,y+50],'#ce793c',4);
        for(let k=-2;k<=2;k++)line([x+2*k,y+27,x+4*k+6*Math.sin(t*2+k*.16),y+56],'#d15524',2);
        if(lit&&j)shimmer(pen,2*j+45,x,138+j*32,62,233,'#fa893e6b',38,t*.5);
        if(lit)glow(x,y,94,'#ff8123',.69);
        oval(x,y,22,30,lit?'#f87131':'#802f2c',0,'#e9943e',3);
        oval(x,y,13,30,null,0,lit?'#ffdf72':'#bf5b38',3);
      }
      if(pulse)for(let i=0;i<34;i++){
        const u=i*Math.PI/17,r=(1-pulse)*(i%2?156:106);
        line([point[0]+r*Math.cos(u),point[1]+r*Math.sin(u),point[0]+.76*r*Math.cos(u),point[1]+.76*r*Math.sin(u)],i%2?'#98eff0':'#ffdc78',5*pulse);
      }
    },
  });
}
