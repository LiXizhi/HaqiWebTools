import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, fleck } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'liang', glyph: '两', pinyin: 'liǎng', rank: 133, board: 'silk',
  groups: '1112233',
  compare: '兩两',
  colors: ['#123b4b', '#f2c25c', '#fff3c5', '#ca4424'],
  title: '双鲤戏莲', subtitle: '一红一白，几条鱼？',
  note: '双鲤是数数的例子，不是古字形。',
  open: '莲叶底下，露出两条小尾巴。',
  acts: [
    ['红鲤', '引来红鲤', '先游出一条红鲤鱼。', [-212,-61,-79,7]],
    ['白鲤', '引来白鲤', '再来一条白的，合起来是两条。', [213,62,79,7]],
  ],
  history: '“兩”和“两”都能表示数目二。仔细看里面的笔画。',
  structure: '繁体“兩”中间多一竖，简体“两”里面有两组撇和点。',
  write: '外面写三笔，里面先左后右。',
  words: ['两条：两条鲤鱼。', '两边：水池两边都有花。', '两双：两双筷子有四根。'],
  end: '两条尾巴，拍出两圈水纹。', again: '轻点，双鲤一起摆尾',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-158,-173,158,-173],[26,19,76,19]], [[-199,-131,-199,144],[21,39,21,84]],
      [[-199,-131,199,-131,199,144,166,144],[21,39,80,39,80,84,69,78]],
      [[-108,4,-187,49],[39,21,37,47,28,65]], [[-122,3,-184,-39],[36,53,46,63]],
      [[125,-4,185,-42],[58,21,56,48,45,71]], [[124,3,187,45],[56,52,70,67]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,box,path,line,oval,glow,pulse}=pen;
      pen.still('shallows',p=>{
        const {box,oval,path,line}=p;
        box(-1250,-1250,2500,2500,ramp(p,-600,-530,602,572,'#13243a','#196166','#247571','#10354b'));
        for(let i=0;i<327;i++){
          const x=1460*fleck(i)-730,y=1480*fleck(i+431)-740,r=7+fleck(i+30)*39;
          oval(x+3,y+7,r+3,r*.68,'#0d2b3c86',.35);
          oval(x,y,r,r*.64,ramp(p,x,y-r,x,y+r,'#b5cd9d9b','#245e5b74','#0c414f66'),.35,'#89c48a47',1);
        }
        for(const s of [-1,1])for(let i=0;i<18;i++){
          const x=s*(128+fleck(i)*237),y=s*364;
          const v=-s*(95+222*fleck(i-11));
          path('M'+x+' '+y+' q-57 '+(v*.5)+' 9 '+v+' q-52 '+(-v*.4)+' -9 '+(-v)+'Z','#30906b96');
        }
        for(let i=0;i<86;i++){
          const x=950*fleck(i)-475,y=960*fleck(i+46)-480;
          line([x,y,x+17,y-5,x+52,y+2,x+77,y-3],'#adffff29',2);
        }
      },{distance:0.17,defocus:1.6});
      glow(2,5,439,'#207e79',.45);
      box(-199,-131,398,275,'#207e794f',12,'#93b2ad',13);
      line([-158,-173,158,-173],'#93b2ad',9);
      for(const k of [1,-1]){
        const f=k>0?a:b;
        const x=-k*(212-133*f),y=-k*61*(1-f);
        g.save();
        shade(pen,x+17,y+33,89,41,.69);
        g.translate(x,y);
        g.scale(k,k);
        g.rotate(Math.PI*(1-f));
        const skin=k>0?'#e67035':'#ffe4af';
        g.save();
        g.translate(-36,0);
        g.rotate((.19+pulse*.45)*Math.sin(t*7));
        path('M0 0 Q-37 -52 -78 -44 L-50 0 L-78 44 Q-31 50 0 0Z',skin);
        g.restore();
        oval(0,0,62,34,skin);
        for(let j=-1;j<=1;j++){
          oval(j*21,8*Math.sin(51*j),13,18,k<0?'#e67035':'#ffe4af',.5*j);
        }
        for(let m=-2;m<=2;m++)for(let j=-2;j<=2;j++){
          const u=16*m+4*(j%2),v=10*j;
          line([u-3,v-5,u+2,v-1,u-3,v+4],'#75382050',1.4);
        }
        oval(6,-10+6*Math.sin(3*f),48,9,'#fff7e46e',.13);
        for(const side of [-1,1]){
          oval(12,32*side,19,8,skin,.47*side);
          oval(45,16*side,6,6,'#16283e');
        }
        g.restore();
        if(pulse)oval(x-k*80,y,79*(1-pulse),53*(1-pulse),null,0,'#fff3c5',5*pulse);
        for(let j=0;j<=3;j++){
          g.save();
          g.translate(-k*(270+j*67),-k*(74+85*j+(tall?21*j:0)));
          shade(pen,6,17,119,109);
          g.rotate(k*.4+j);
          path('M0 0 L78 -20 A81 81 0 1 0 78 20 Z',ramp(pen,-68,-53,64,72,'#8ca958','#428260','#225953'),'#89c796',4);
          for(let m=0;m<8;m++)line([0,0,72*Math.cos(.65+m*.71),72*Math.sin(.65+m*.71)],'#89c796',2);
          for(let v=0;v<3;v++){
            oval(-34+13*v,26-19*v,7-v,6-v,'#bdede2bb',0,'#255354',1);
            oval(-36+13*v,23-19*v,2,2,'#fffde6');
          }
          if(j===1)for(let m=-2;m<=2;m++)oval(38+12*m,-39+8*Math.abs(m),13,32,'#ffd4bc',m*.5,'#e8938d');
          g.restore();
        }
      }
    },
  });
}
