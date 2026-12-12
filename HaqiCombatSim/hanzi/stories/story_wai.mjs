import { ramp, shade, grain, ridge, cottage, grove } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top131_wai.md
export const meta = makeMeta({
  id: 'wai', glyph: '外', pinyin: 'wài', rank: 131, board: 'silk',
  groups: '11122',
  compare: '夕卜外',
  colors: ['#142735', '#f3ca75', '#fff8d4', '#b64431'],
  title: '窗外流萤', subtitle: '隔着圆窗看夏夜。',
  note: '窗里窗外用来分清位置。',
  open: '窗里一盏灯，窗外也有灯吗？',
  acts: [
    ['卷帘', '卷起竹帘', '竹帘升起，窗外露出一弯月。', [191, 105, 191, -138]],
    ['追光', '跟着流萤', '会飞的小灯，原来是窗外的萤火虫。', [-135, 83, 96, -38]],
  ],
  history: '金文的“外”里，卜旁边有个像月亮的形状。',
  structure: '今天左边写夕，右边写卜。',
  write: '写完夕，右边先写长竖，再添一点。',
  words: [
    '窗外：窗户的外面。',
    '外出：走出家门。',
    '格外：今晚的月亮特别亮。',
  ],
  end: '窗里窗外，各有一盏小灯。', again: '轻点唤来更多流萤',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-65,-133,-112,-119,-118,-75],[31,14,27,34,12,48]],
      [[-71,-124,-49,-66,-118,91],[27,31,49,31,38,63,9,87]],
      [[-104,-55,-78,-30],[23,48,35,58]],
      [[191,-155,191,143],[61,7,61,91],'#b5ffcb'],
      [[96,-38,133,1],[69,39,89,53],'#b5ffcb'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const h=tall?299:205;
      still('moonlit-window',pen=>{
        const {g,path,line,box,oval,glow}=pen;
        box(-1240,-1260,2480,2520,'#261d22');
        for(let i=-15;i<=15;i++){
          const x=i*77;
          box(x-36,-h*4,72,h*8,'#622f27',0,'#945034',6);
          line([x-32,-h*4,x-32,h*4],'#a75e38',3);
        }
        g.save();g.rotate(Math.PI/2);grain(g,-917,-963,1834,1926,750);g.restore();
        for(let d of [-1,1]){
          g.save();g.scale(d,1);
          box(296,-1162,641,2324,'#25181e');
          for(let i=-8;i<9;i++)for(let k=0;k<5;k++){
            const x=370+k*133,y=i*131;
            box(x-63,y-63,126,126,'#382023',3,'#995334',6);
            line([x-61,y,x,y-61,x+61,y,x,y+61,x-61,y],'#84402a',6);
            for(let j=0;j<4;j++)oval(x+18*Math.sin(j*1.571),y+18*Math.cos(j*1.571),12,22,'#562e25',-j*1.571,'#b57443',2);
          }
          box(261,-1120,39,2240,'#743d27',3,'#45221b',4);
          box(46,264,186,15,'#7b3f2a',4);
          box(71,284,161,7,'#3f2420');
          g.restore();
        }
        shade(g,12,17,258,258,.87);
        oval(0,0,201,201,'#1b4857',0,'#3e201e',28);
        g.save();g.beginPath();g.arc(0,0,194,0,Math.PI*2);g.clip();
        box(-205,-206,410,412,ramp(g,0,-180,0,24,'#121c39','#295277','#75a7ad'));
        ridge(pen,-201,16,402,78,'#355270',3);
        ridge(pen,-201,26,402,43,'#253f50',1);
        cottage(pen,109,21,.9,'#182c3c','#354346','#ffcd72');
        grove(pen,49,24,58,'#1f3841','#365453',8);
        box(-211,25,422,228,ramp(g,0,26,0,139,'#4b8995','#244f67','#143341'));
        for(let i=0;i<60;i++){
          const x=173*Math.sin(i*3),y=28+Math.abs(92*Math.cos(i*4));
          line([x,y,x+16+13*Math.cos(i*5),y],'#a9e4ee45',1.7);
        }
        glow(-97,-91,179,'#367682');
        path('M-64 -141A52 52 0 1 0 -33 -59Q-110 -61 -64 -141','#fff8d4');
        g.restore();
      });
      g.save();g.beginPath();g.arc(0,0,194,0,Math.PI*2);g.clip();
      for(let i=0;i<12;i++){
        const x=(i%3? -72:108)+8*Math.cos(i*32+t),y=30+i*5;
        line([x-5-i*.6,y,x+8+i*.69,y],i%3?'#cdf4ff7c':'#fad48191',1.8);
      }
      const fx=-123+219*b,fy=83-121*b-54*Math.sin(Math.PI*b)+6*Math.sin(3*t);
      for(let i=-10;i<=10;i++){
        const x=i*25,y=57+42*Math.cos(i*7);
        path(`M${x} 224q-35 -80 10 ${y-224}`,null,'#20383b',5);
        const tilt=.74+.071*Math.sin(i+2*t);
        oval(x,y+39,35,12,'#386e56',tilt);
        line([x-25*Math.cos(tilt),y+39-25*Math.sin(tilt),x+25*Math.cos(tilt),y+39+25*Math.sin(tilt)],'#85b67f',1.6);
        const light=Math.max(0,1-Math.hypot(fx-x,fy-y-26)/82);
        if(light)glow(x-15,y+24,31,'#affe72',light*.64);
      }
      function bug(x,y,size){
        glow(x,y,49*size,'#ceff72',.8);
        oval(x,y,7*size,6*size,'#fff7a1');
        for(const d of [-1,1])oval(x+d*6*size,y-6*size,7*size,3*size,'#ddffffba',d*-.47);
      }
      bug(fx,fy,1);
      if(pulse)for(let i=0;i<17;i++){
        const x=Math.cos(i*33)*149,y=Math.sin(i*4.34)*113;
        bug(x,y+23*pulse,Math.sin(Math.PI*pulse)*.75);
      }
      const bottom=195-375*a;
      box(-212,bottom,424,48,ramp(g,0,bottom,0,bottom+48,'#142130db','#14213000'));
      for(let i=0;i<26;i++){
        const v=bottom-15*i;
        box(-204,v,408,15,ramp(g,0,v,0,v+15,'#eeb76b','#f3d18b','#b1703f'),0,'#754738',1.5);
        line([-192,v+4,184,v+4],'#fff2ad97',1.4);
        const joint=153*Math.sin(i*14);
        box(joint,v,5,14,'#9c603693');
      }
      for(let i=-2;i<=2;i++)line([i*73,-223,i*73,bottom],'#704533',5);
      box(-210,bottom-11,420,20,'#985530',4);
      g.restore();
      oval(0,0,200,200,'transparent',0,'#ce8350',11);
      const pull=104-242*a;
      line([191,-205,191,pull+5],'#eac875',4);
      oval(191,pull,12,17,'#c74431',0,'#f3ca75',3);
      for(let k=-2;k<=2;k++)line([191,pull+17,191+k*4,pull+48-3*Math.abs(k)],'#f1ba65',2.5);
      const y=tall?242:119;
      box(-282,y+34,107,13,'#4e2920',3,'#bd7345',2);
      path('M-261 '+(y+47)+'h68l-31 32Z','#40201e');
      oval(-226,y,34,45,'#ffad49',0,'#572922',6);
      for(const d of [-1,1])line([-247,y+d*39,-205,y+d*39],'#6c341f',9);
      for(let i=1;i<=3;i++)oval(-226,y,i*8,41,'transparent',0,'#984023',2);
      glow(-226,y,118,'#ffab48',.74+.08*Math.sin(6*t));
    },
  });
}
