// 二 · Top 157 · docs/top157_er_two.md
import { makeMeta, makeStory } from './scroll.mjs';
import { local, speck, shadow } from './atelier_c.mjs';
import { ridge, hall } from './scenery.mjs';

export const meta = makeMeta({
  id: 'er_two', glyph: '二', pinyin: 'èr', rank: 157, board: 'stone',
  groups: '12', compare: '二',
  colors: ['#193853','#ffce6c','#fff7d7','#d94a39'],
  title: '雪地里的两行脚印',
  subtitle: '陪两只小鸭走过雪地，一起数数它们留下的脚印。',
  note: '雪地上的两行脚印用来记住两横。',
  open: '下雪了。两只小鸭谁先走到对面？',
  acts: [
    ['第一行','送第一只小鸭过雪地','让戴红围巾的小鸭往右走，留下一行短短的脚印。',[-122,-52,122,-52],4],
    ['第二行','送第二只小鸭过雪地','再让戴蓝围巾的小鸭走远一点。数数，现在有几行？',[-215,91,215,91],5],
  ],
  history: '古人用两道线来表示数目二。有的古字两画一样长。',
  structure: '看看小鸭走过的两行脚印。今天写“二”，上横短，下横长。',
  write: '两笔都从左往右写，先短横，再长横。',
  words: [
    '第二：戴蓝围巾的小鸭第二个到。',
    '二月：二月的雪花又飘下来了。',
    '一清二楚：两行脚印看得一清二楚。',
  ],
  end: '一行短，一行长。你也来雪地里走两步吧。',
  again: '轻点雪地留下两枚脚印',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    durations: [1550,1550],
    diagram: 'M14 31H86M14 69H86',
    lines: [
      [[-122,-52,103,-52],[28,30,73,29]],
      [[-215,91,192,91],[12,68,91,67],'#79e2ff'],
    ],
    paint({g,still,tall,t,a,b,reduced,word,opacity,pulse,point,oval,line,path,box,wash,glow}) {
      still('snow',p=>{
        const {g,box,line,path,oval,glow,wash}=p;
        const y=tall?-342:-216;
        box(-1200,-1300,2400,2600,wash(0,y-310,0,y+150,'#184264','#779fba','#f6ceba','#ffeda8'));
        glow(-89,y,170,'#ffcc6e');oval(-89,y,38,38,'#fff7d7');
        ridge(p,6,y+121,109,'#8195af','#c4d6d6',y+170,10);
        for(let j=0;j<3;j++)hall(p,112+127*j,y+125,.37+j*.08,['#385070','#903e26','#fff1da'],1,.9);
        path('M-1200 -148Q-100 -85 0 '+(y+115)+'T1200 -177V1300H-1200Z',wash(0,y+105,0,505,'#fff7de','#d7e8ed','#84b4d4','#557aa0'));
        for(let i=0;i<425;i++)oval(1280*speck(i)-640,831*speck(i+501)-85,2+8*speck(i+12),1.8,'#ffffff66');
        function pine(x,y,s) {
          local(g,x,y,()=>{
            oval(25,3,84,11,'#4b699651');
            box(-9,-80,18,82,'#594338');
            for(let j=0;j<4;j++)local(g,0,-40-42*j,()=>{
              path('M-82 0L0 -128L82 0Q0 29 -82 0','#214968');
              path('M-68 -22L0 -126L68 -22Q52 -7 37 -22Q14 0 -6 -19Q-34 -3 -68 -22',wash(-33,-56,40,-22,'#f7ffff','#9fc7dd'));
            },0,1-.14*j);
          },0,s);
        }
        for(const d of [-1,1])for(let i=0;i<6;i++){
          pine(d*((tall?211:310)+i*93),y+167+46*i,1+speck(i)*.64);
          pine(d*((tall?236:396)+i*119),(tall?566:417)+i*39,1.29+i*.16);
        }
      });
      function print(x,y,s) {
        local(g,x,y,()=>{
          path('M-10 0L7 -9L4 -3L12 0L4 3L7 9Z','#457493','#f5ffff',2);
          line([-9,0,5,-7],'#30577d',3);
        },0,s);
      }
      g.save();
      if(word>=0&&!tall){g.translate(0,98);g.scale(.80,.80);}
      for(const [upper,n,len,p,y] of [[true,8,122,a,-52],[false,14,215,b,91]]){
        const phase=p*n,x=len*(2*p-1),stride=len*2/n;
        const bob=reduced?0:Math.sin(phase*Math.PI);
        for(let j=0;j<phase;j++){
          const u=-len+stride*j,v=y+(j%2?6:-6);
          if(word===2)glow(u,v,30,'#ffdf81',opacity);
          print(u,v,1);
        }
        local(g,x,y,()=>{
          shadow(g,6,5,72,14,'#304e7f88');
          for(const d of [-1,1]){
            const footX=(reduced?0:Math.cos(phase*Math.PI)*d)*stride/2;
            const lift=8*Math.max(0,bob*d);
            line([d*5,-23,footX,-6-lift],'#de5c18',6);
            oval(footX+5,-3-lift,14,5,'#ed7217');
          }
          g.translate(0,-6*Math.abs(bob));
          path('M-34 -48L-67 -68Q-61 -32 -30 -19Z','#ffcb47','#ae5625',2);
          oval(-6,-43,53,36,'#f5b535',0,'#b65920',2);
          oval(9,-29,31,19,'#ffe797');
          const scarf=upper?'#cf3239':'#1674be';
          path('M23 -63Q-21 -82 -59 -67L-56 -50Q-15 -66 23 -55',scarf);
          local(g,-9,-45,()=>{
            oval(-12,0,32,17,'#ffdd56',0,'#cb7316',2);
            for(let i=-1;i<=1;i++)line([-38,4*i,-25,6*i],'#ed961e',2);
          },!upper&&word===0?.54+.5*Math.sin(t*8):.14*bob);
          oval(22,-86,34,32,'#ffce48',0,'#bc7124',2);
          oval(52,-80,19,8,'#ed6d19',0,'#9f4a17',2);
          oval(35,-92,5,7,'#242538');oval(36,-95,2,2,'#fffde4');
          oval(19,-78,8,5,'#ff9154');
          box(-7,-66,58,14,scarf,7);
        },0,.84);
      }
      g.restore();
      if(word===1)for(let i=0;i<99;i++)oval(1140*speck(i)-570+16*Math.sin(t+i),((t*71+1100*speck(171+i))%1100)-550,3,3,'#fffdf5');
      if(pulse)for(const d of [-1,1])print(point[0]+21*d,point[1]+9*d,1.6*pulse);
    },
  });
}
