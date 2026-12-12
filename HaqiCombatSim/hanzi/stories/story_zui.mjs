import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, fleck, ridge, eaves } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'zui', glyph: '最', pinyin: 'zuì', rank: 139, board: 'silk',
  groups: '111122222222',
  compare: '冃取最',
  colors: ['#143052', '#ffd578', '#fff7cc', '#be4b35'],
  title: '哪只飞得最高', subtitle: '三只风筝比高低。',
  note: '风筝用来比高低，和古字本义无关。',
  open: '绿的、红的、黄的，现在一样高。',
  acts: [
    ['放线', '升起绿风筝', '绿风筝比黄风筝高了。', [-171,68,-171,-39]],
    ['比高', '再升红风筝', '红的超过了绿的。三只里，红的最高。', [0,64,0,-148]],
  ],
  history: '《说文》把“最”分作“冃”和“取”。',
  structure: '今天写“最”，上面扁扁的，下面还是“取”。',
  write: '上面四笔，下面先写耳再写又。',
  words: ['最高：红风筝最高。', '最低：黄风筝最低。', '最爱：绿风筝是我的最爱。'],
  end: '飞得最高的，是你最喜欢的吗？', again: '轻点，风筝摇尾巴',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-51,-166,-51,-119],[37,12,38,32]],
      [[-51,-166,51,-166,51,-119],[37,12,65,12,64,32]],
      [[-51,-143,51,-143],[38,22,64,22]], [[-51,-119,51,-119],[38,32,64,32]],
      [[-244,-39,-99,-39],[17,41,83,41]],
      [[-208,-69,-208,3],[29,41,29,74]], [[-145,-79,-145,11],[45,41,45,93]],
      [[-208,-55,-145,-55],[29,53,45,53]], [[-208,-29,-145,-29],[29,63,45,63]],
      [[-208,3,-127,-13],[18,77,52,66]], [[113,68,237,68,171,141],[53,51,74,51,62,70,49,80]],
      [[114,68,225,135],[51,57,68,74,94,84]],
    ],
    paint(pen) {
      const {g,t,a,b,tall,line,path,oval,glow,pulse}=pen;
      const horizon=tall?283:166;
      pen.still('spring-village',p=>{
        const {box,line,oval}=p;
        box(-1200,-1250,2400,2500,ramp(p,0,-478,0,horizon,'#234879','#548caa','#a2c8d1','#ffdda3'));
        for(let i=0;i<72;i++){
          const x=1510*fleck(i)-755,cy=-85-377*fleck(i-37);
          oval(x,cy,38+fleck(i+45)*89,3+fleck(i*3)*11,'#fffeec3a',-.04);
        }
        ridge(p,horizon+11,124,191,'#73989b');
        ridge(p,horizon+28,84,118,'#517578');
        for(let i=-12;i<13;i++)eaves(p,i*61+9,horizon+29*Math.sin(i*7),.46,'#3c4857','#e3d2b2','#c5915e');
        for(let j=0;j<18;j++){
          const y=horizon+15+j*39;
          box(-1100,y,2200,44,j%2?'#838a48':'#788442');
          for(let i=0;i<29;i++)oval(fleck(i+j*31)*1280-640,y+j*1.8,16,6,'#f9cf4d88');
          line([-1000,y+9,-214,y+2,152,y+19,1000,y+4],'#4b683a',11);
        }
      },{distance:0.37,defocus:1.4});
      glow(-166,-286,912,'#497ca6',.42);
      for(let j=0;j<11;j++){
        const x=j*163-745+34*Math.sin(t*.26+j);
        const y=221*Math.sin(j*29)-(tall?107:0);
        oval(x,y,126,15,'#b4d6ea27');
        oval(x-22,y-13,75,13,'#b4d6ea20');
      }
      for(const side of [-1,0,1]){
        const x=171*side,y=68-(side<0?a*107:side===0?216*b:0);
        g.save();
        g.translate(x,y);
        g.rotate(.06*Math.sin(t+side));
        const color=side<0?'#47987c':side===0?'#b8393b':'#db9042';
        const bend=34+12*Math.sin(t+side)+31*a;
        path('M0 45 Q'+bend+' 156 '+(-118*side)+' 645',null,'#fff9dfb0',2.2);
        line([0,-58,0,53],'#fff7cc',4);
        path('M0 -58 L73 0 L0 74 L-73 0Z',color,'#ffd578',5);
        path('M0 -58 L73 0 L0 74Z','#32134036');
        path('M0 -58 L-73 0 L0 74Z','#fff4a61f');
        for(let i=-2;i<=2;i++)line([i*16,-8,i*10,34],'#fff2c14d',1);
        path('M0 -44 L52 0 L0 57 L-52 0Z',null,'#fff7cc',3);
        for(const k of [-1,1]){
          oval(k*22,-7,9,12,'#fff7cc');
          oval(k*21,-5,5,7,'#143052');
          const end=tall?9:5;
          for(let j=0;j<end;j++){
            const u=j*(4+19*pulse)*Math.sin(t*3+j*.38);
            oval(k*(32+j*6)+u,47+j*19,6,12,color,-k*.17);
          }
        }
        path('M-16 11 L0 33 L16 11Z','#ffd578');
        g.restore();
      }
      for(const s of [-1,1])for(let i=0;i<6;i++){
        const x=s*(278+i*34),y=-407-(tall?156:0);
        const sway=26*Math.sin(i+t*1.5);
        const tip=y+239+103*Math.sin(i*7);
        path('M'+x+' '+y+' Q'+(x-99*s)+' '+(y+64)+' '+(x+sway)+' '+tip,null,'#354c34',3);
        for(let j=0;j<13;j++){
          const f=j/13;
          const u=x-198*s*f*(1-f)+sway*f*f,v=y+128*f*(1-f)+(tip-y)*f*f;
          oval(u+(j%2?-8:8),v+18,5,26,j%2?'#86a545':'#425928',j%2?.54:-.44);
        }
      }
    },
  });
}
