import { ramp, shade, grain, tea } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top103_zhe_person.md
export const meta = makeMeta({
  id: 'zhe_person', glyph: '者', pinyin: 'zhě', rank: 103, board: 'xuan',
  groups: '11112222',
  compare: '者',
  colors: ['#2f2432', '#eebe7b', '#fff4cd', '#c94832'],
  title: '谁写，谁读', subtitle: '从作者到读者。',
  note: '书案讲用法，不推测造字故事。',
  open: '一支笔，一本书。谁来写，谁来读？',
  acts: [
    ['落笔', '添上一行字', '你写完这个故事，就是它的作者。', [124, -120, 124, 62]],
    ['翻书', '翻过一页', '换你翻开书读一读，你又成了读者。', [154, 34, -149, 34]],
  ],
  history: '金文的“者”有像树木的部分，最早的意思还说不准。',
  structure: '今天下边写日。“读者”的者指人。',
  write: '第四笔长撇穿过横画，再写下面的日。',
  words: [
    '作者：写出故事的人。',
    '读者：读这本书的人。',
    '听者：听你讲故事的人。',
  ],
  end: '把书念给家人听，再多一位听者。', again: '点在纸上落一方印',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-125,-113,139,-113],[29,22,65,22]],
      [[0,-134,0,93],[47,7,47,41]],
      [[-194,-90,192,-90],[12,40,90,40]],
      [[235,-141,124,62],[77,14,53,47,9,83],'#e9ad65'],
      [[-167,-92,-167,121],[39,55,39,92]],
      [[-167,-92,172,-92,172,121],[39,55,69,55,69,92]],
      [[-166,32,171,32],[39,73,68,73]],
      [[-167,120,172,120],[38,92,70,92]],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      still('study',pen=>{
        const {g,box,glow,oval,line,path}=pen;
        box(-1400,-1200,2800,2400,'#482622');
        for(let j=-12;j<=12;j++) {
          box(-1400,j*96,2800,91,'#63341e');
          for(let i=0;i<6;i++) oval(651*Math.cos(i*137+j),j*96+16+i*12,185,4,'#764328');
        }
        glow(-85,-110,517,'#eebe7b',.54);
        grain(g,-1075,-1000,2150,2000,765);
        tea(pen,tall?190:388,tall?-259:-114,.88);
        g.save();g.translate(tall?-77:-337,tall?277:180);g.rotate(-.32);
        for(let i=0;i<9;i++){
          box(-100+i*23,-81,22,162,ramp(g,-100+i*23,0,-78+i*23,0,'#8f5025','#eecc7d','#c18b43'),7,'#4b281a');
          for(let j=-4;j<=4;j++)line([-93+i*23,13*j,-85+i*23,13*j-1,-89+i*23,13*j+5],'#69371e',2);
        }
        for(let d of [-1,1])line([-109,d*62,107,d*62],'#462720',4);
        g.restore();
        shade(g,12,34,327,192,.72);
        const y=tall?-257:-38,x=tall?-52:-284;
        box(x-65,y-138,130,205,'#241827',23,'#402336',9);
        oval(x,y-70,49,49,'#0e0a10');oval(x-14,y-89,24,6,'#ffffff2e',-.61);
        box(-184,-125,368,262,'#233446',6,'#201924',6);
        for(let i=0;i<5;i++)line([-176,125+2*i,176,125+2*i],i%2?'#a47b41':'#ffefb4',2);
      });
      // The open leaves share a recessed stitched spine.
      for(const d of [-1,1]){
        box(Math.min(0,175*d),-111,175,234,ramp(g,0,0,d*171,11,'#c89453','#f8d893','#fff1c6'),5,'#b5824a',3);
        for(let j=0;j<5;j++) {
          const cx=d*(29+j*24);
          line([cx-12,-89,cx-12,92],'#ca784c',1);
          for(let i=0;i<8;i++){
            if(d===1&&j===4&&i>=a*8)continue;
            const v=-81+i*21;
            line([cx-5,v,cx+3,v,cx-4,v+9,cx+5,v+12],'#392a28',2.8);
            if((i+j)%2)line([cx,v-2,cx,v+14],'#392a28',2);
          }
        }
      }
      line([0,-111,0,119],'#b58e5e',6);
      for(let i=0;i<6;i++)line([-6,-96+i*39,6,-91+i*39],'#fff6da',4);
      if(b>0) {
        const edge=172*Math.cos(Math.PI*b),curl=-63*Math.sin(Math.PI*b);
        path(`M0 -111 L${edge} ${-111+curl} v234 L0 123Z`,ramp(g,0,0,edge||1,1,'#8f6327','#f4d49b','#fff3d5'),'#bc9565',3);
        for(let i=1;i<=5;i++) line([edge*i/6,-85+curl*i/6,edge*i/6,95+curl*i/6],'#b0835e',2);
      }
      g.save();g.translate(124+97*b,-101+163*a);g.rotate(.54);
      line([4,2,44,-226],'#4c26094a',17);
      box(-8,-227,16,176,ramp(g,-8,0,8,0,'#77411a','#fcc171','#573118'),5,'#35202c',3);
      box(-10,-80,20,22,'#201924',2);
      path('M-9 -58 Q-18 -23 0 5 Q18 -23 9 -58Z','#f8d897','#322137',2);
      path('M-10 -23 Q0 -32 10 -23 L0 5Z','#201924');g.restore();
      if(pulse){
        g.save();g.translate(point[0],point[1]);g.rotate(-.12);g.globalAlpha*=pulse;
        box(-30,-30,60,60,'#bf301e',5,'#f8deb4',3);
        for(const d of [-1,1])line([d*22,22,d*22,-23,d*6,-23,d*6,7,d*14,7,d*14,-11],'#f8deb4',4);
        g.restore();
      }
    },
  });
}
