// 什 · Top 156 · docs/top156_shen_what.md
import { makeMeta, makeStory } from './scroll.mjs';
import { local, grain, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'shen_what', glyph: '什', pinyin: 'shén', rank: 156, board: 'xuan',
  groups: '1122', compare: '十什',
  colors: ['#252039','#ffc661','#fff1cd','#b1352b'],
  title: '盒子里是什么',
  subtitle: '摇一摇木盒，拉出藏在里面的小玩偶。',
  note: '问“什么”读 shén，讲“什锦”时读 shí。',
  open: '木盒里咚咚响，究竟藏着什么？',
  acts: [
    ['摇盒','往右摇一摇','摇一摇，盒盖下露出了什么？两只长耳朵！',[-130,62,120,62],3],
    ['拉环','向上拉铜环','把铜环拉高，看看是什么小动物跳出来了。',[23,-35,23,-182],3],
  ],
  history: '“什”由人和十组成，古时用来表示十个一组，读 shí。',
  structure: '问“什么”时读 shén。左边是单人旁，右边是十。',
  write: '撇的中下部起笔写竖。右边的十先横后竖。',
  words: [
    '什么：里面是什么？是一只木头兔子！',
    '为什么：小兔为什么会动？',
    '有什么：盒子里有什么？有一根弹簧。',
  ],
  end: '按一按小兔，松手看它弹起来！',
  again: '轻点小兔让它弹一弹',
});

export default function createStory(RT, data) {
  let previous, entered;
  return makeStory(RT, data, meta, {
    durations: [1800,1940],
    lines: [
      [[-137,-11,-226,109],[32,9,24,32,7,53]],
      [[-133,5,-133,155],[26,36,26,86]],
      [[-89,83,139,83],[37,45,93,43],'#7df2eb'],
      [[25,6,25,156],[64,9,64,93],'#7df2eb'],
    ],
    paint({g,still,tall,a,b,t,reduced,word,finale,pulse,path,oval,box,line,wash,glow}) {
      if(word!==previous) { previous=word; entered=t; }
      const age=reduced?3:t-entered;
      still('shop',p=>{
        const {g,box,line,oval,wash,path,glow}=p;
        box(-1220,-1290,2440,2590,wash(0,-535,0,170,'#221d3e','#574477','#c87458'));
        for(let j=-8;j<=8;j++)box(j*119,-820,114,1030,'#3c1c4763');
        const y=tall?-329:-210;
        glow(-194,y,410,'#ffcf74',.48);
        for(let i=-11;i<=11;i++){
          const x=i*87,v=y-i*i*3;
          line([x,v,x+87,y-(i+1)**2*3],'#ffdc84',4);
          path('M'+(x+4)+' '+v+' l77 '+(-6*i-3)+' l-37 56Z',['#e85649','#ffbb55','#2d99a0'][Math.abs(i)%3]);
        }
        for(const d of [-1,1])for(let i=0;i<7;i++){
          const x=d*((tall?292:330)+128*i);
          for(let j=0;j<4;j++){
            const y=110-167*j;
            box(x-72,y,144,14,'#6c3630',4);
            oval(x,y-50,48,49,(j+i)%2?'#e7a041':'#248e9e');
            line([x-43,y-50,x+43,y-50],'#ffdf96',7);
          }
        }
        box(-1200,112,2400,1190,wash(0,113,0,624,'#ce804a','#79322c','#241831'));
        grain(p,-1080,114,2160,900,870,'#ffffcc29','#36011945');
      },{defocus:2});
      g.save();
      if(word>=0&&!tall){g.translate(0,94);g.scale(.68,.68);}
      shadow(g,0,177,288,32);
      const shake=reduced?0:Math.sin(a*3*Math.PI)*Math.sin(a*Math.PI);
      g.translate(shake*73,0);g.rotate(.09*shake);
      box(-140,0,300,174,'#522631',12,'#f2b148',6);
      // A hinged lid swings out to the left; the ears clear the opening first.
      local(g,-139,-6,()=>{
        box(-7,-16,316,32,'#b74226',7,'#ffc661',5);
        box(6,-6,288,12,'#188f96',4);
      },-4.07*RT.smooth(a/.79),1-.54*RT.smooth(a/.79));
      const pressure=word===1?27*(1-Math.cos(age*4)):pulse*(reduced?21:54*Math.sin(pulse*10));
      const y=154-84*RT.smooth((a-.5)*2)-147*b+pressure;
      const reveal=finale!==null?1:word===2?RT.smooth(age/1.1):0;
      g.save();
      g.beginPath();g.rect(-116,-390,260,549);g.clip();
      for(let i=0;i<9;i++){
        const h=(162-y-60)/9;
        if(h>0)oval(22,158-h*i,40,h*.67,null,-.09,'#f4be65',5);
      }
      local(g,22,y,()=>{
        oval(0,46,52,39,'#edb77a',0,'#914529',3);
        local(g,0,0,()=>{
          for(const d of [-1,1]){
            oval(d*32,-64,17,49,'#ffdfad',d*.29,'#9d503b',3);
            oval(d*32,-65,8,34,'#f88074',d*.29);
          }
          oval(0,0,68,54,wash(-44,-47,44,52,'#fff4d8','#ffdfae','#db915b'),0,'#bb7042',3);
          for(const d of [-1,1]){
            oval(d*27,-2,6,9,'#352330');oval(d*27-2,-5,2,3,'#fffae9');
            oval(d*43,15,10,6,'#ff9881');
          }
          path('M-14 16Q-7 24 0 13Q7 24 14 16',null,'#793031',3);
          oval(0,10,6,5,'#be4941');
        },word===0?.14*Math.sin(5*t):0);
        line([0,-51,0,-94],'#e89c35',5);
        oval(0,-105,15,15,null,0,'#ffdc79',6);
        for(const d of [-1,1])oval(d*50,54,20,16,'#fbd697',0,'#a25832',3);
        box(-44,65,88,9,'#e6942b',4);
      });
      g.restore();
      // Slide the fascia down inside the bottom rail without hiding the spring again.
      box(-146,-8,27,185,'#dd7741',5,'#eaaf5e',4);
      box(141,-8,27,185,'#dd7741',5,'#eaaf5e',4);
      g.beginPath();g.rect(-121,-7,262,179);g.clip();
      g.translate(0,156*reveal);
      box(-120,-5,261,175,'#c55436',8,'#ffbe70',5);
      for(let i=-2;i<=2;i++)for(const j of [41,121])local(g,10+54*i,j,()=>box(-13,-13,26,26,'#872733',3,'#fac568',3),.78);
      for(const c of ['#178b8a','#86f1ce']){
        const w=c==='#178b8a'?26:4;
        line([-116,83,141,83],c,w);line([25,4,25,157],c,w);
      }
      oval(25,83,17,17,'#ffbf42',0,'#fff7ac',3);
      g.restore();
    },
  });
}
