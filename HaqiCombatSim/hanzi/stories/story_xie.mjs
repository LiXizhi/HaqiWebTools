// 些 · Top 86 · see docs/top086_xie.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'xie', glyph: '些', pinyin: 'xiē', rank: 86, board: 'xuan',
  groups: '11111122',
  compare: '此二些',
  colors: ['#20223d', '#fbcf86', '#fff3b9', '#ca5240'],
  title: '元宵添些桂花',
  subtitle: '你要些汤圆吗？再撒些金桂吧。',
  note: '添汤圆是用法举例，“些”没有规定几个。',
  open: '元宵夜，灯亮了，青花碗还空着呢。',
  acts: [
    ['添圆', '舀些汤圆', '把勺子移到碗边，盛上一些汤圆。', [-200,-31,-44,6], 2],
    ['撒花', '撒些金桂', '撒些小金花，碗里多了一点甜香。', [91,-133,91,8], 2],
  ],
  history: '古书《楚辞》里，“些”还用在句尾，读作“索”的去声。',
  structure: '上面是“此”，下面是“二”。说“一些”时，不一定是两个。',
  write: '先写上面的此，下面两横，上短下长。',
  words: [
    '一些：请给我一些汤圆。',
    '这些：这些是芝麻馅的。',
    '那些：桌子那头的那些是豆沙馅的。',
  ],
  end: '留些给家人，一起吃才香。',
  again: '轻点碗边，再落些桂花',
});

export default function createStory(RT, data) {
  let sharedAt=null;
  const story = makeStory(RT, data, meta, {
    lines: [
      [[-142,-103,-80,28],[32,13,32,51]],
      [[-91,-23,-25,-44],[32,32,49,32]],
      [[-179,-18,-147,43],[20,33,20,56]],
      [[-189,40,-22,13],[11,60,50,49]],
      [[156,-86,62,-35],[80,20,60,36]],
      [[56,-117,42,-26,125,-4,175,-26],[57,10,57,41,59,47,88,47,88,36]],
      [[-98,119,98,119],[31,67,68,67],'#8adde2'],
      [[-106,145,106,145],[14,85,85,85],'#8adde2'],
    ],
    paint({still,g,a,b,t,tall,pulse,word,opacity,finale,reduced,box,line,path,oval,glow}) {
      const {smooth}=RT;
      if((word>=0 || finale!=null) && sharedAt==null) sharedAt=t;
      const pair=sharedAt==null?0:reduced?1:smooth((t-sharedAt)/.69);
      const some=word===0?opacity:0,near=word===1?opacity:0,far=word===2?opacity:0;
      const ly=tall?-272:-135;
      still('xie',pen=>{
        const {g,box,line,path,oval,glow}=pen;
        box(-1200,-1100,2400,1200,shade(g,0,-552,0,52,'#171739','#464078','#d67558'));
        for(let k=0;k<2;k++)for(let i=-9;i<=9;i++){
          const v=104*i+44*k,y=-143+64*k-76*speck(i);
          local(g,v,y,()=>{
            box(-43,0,86,250,k?'#332039':'#484060');
            for(let j=-2;j<=2;j++)box(j*15-5,15,10,22,i%2?'#ffa95d':'#9e6657');
            path('M-64 -14Q-39 -9 -12 -38H12Q44 -9 64 -14L43 6H-43Z',k?'#231f39':'#373050','#b28271',3);
            if(i%2===0){
              line([-41,7,-41,102],'#dc833f',2);glow(-41,63,45,'#ef731f',.89);
              oval(-41,63,13,20,'#e34c2c',0,'#fca953');
            }
          });
        }
        for(const d of [-1,1]){
          const x=d*(tall?295:498);
          box(x-16,-1040,32,1110,'#53263a',5,'#f6ad62',3);
          for(let j=-4;j<1;j++)line([x,j*131,x+95*d,j*131-101,x,j*131-198],'#753644',9);
        }
      },{distance:0.29,defocus:1.45});
      for (const s of [-1,1]){
        const x=s*(tall?195:373);
        line([x,-880,x,ly+151],'#bc6b46',5);
        glow(x,ly,247,'#ef5c45',.6);
        for(let i=4;i>=0;i--) oval(x,ly,28+15*i,84,'#b03e32',0,'#e88d4b',3);
        glow(x,ly,84,'#ffbf5d',.88);
        for(const d of [-1,1]) box(x-28,ly+77*d-7,56,14,'#ffa656',3);
      }
      const table=39-pair*(tall?119:44);
      box(-1400,table,2800,1200,shade(g,0,table,0,343,'#654056','#303759','#1e1c3a'));
      for(let j=-16;j<=16;j++){
        const x=j*51;
        line([x,193,x+26,220,x+51,193,x+26,167,x,193],'#d8935866',3);
        oval(x+26,193,9,9,'#f7be6433');
      }

      // Rebuild this path explicitly after drawing the porcelain pattern.
      function soup(){
        g.beginPath();g.ellipse(0,7,196,49,0,0,Math.PI*2);g.clip();
      }
      function bowl(far,light){
        shadow(g,17,151,303,61);
        box(-100,106,200,41,'#97c6ba',9,'#e7fff0',5);
        path('M-216 0 Q-162 160 0 128 Q162 160 216 0Z',shade(g,-210,0,210,0,'#426180','#aad6cf','#f7f6dc','#95bdbe','#517398'),'#fff6d6',4);
        oval(0,0,215,60,'#789e9b',0,'#fff5d2',9);
        oval(0,7,196,49,shade(g,0,-39,0,58,'#b46f40','#f4c97d','#ffe8b0'));
        for(let i=-4;i<=4;i++){
          const x=i*36,y=94-i*i*2;
          for(let j=0;j<5;j++) oval(x+8*Math.sin(1.257*j),y+8*Math.cos(1.257*j),4,7,far?'#b6382e':'#2f5584',-1.257*j);
        }
        if(light){
          glow(0,33,249,'#ffcc4a',light*.53);
          oval(0,0,216,61,null,0,'#ffdb6f',8*light);
        }
      }
      function ball(x,y,wet,filling=0,scale=1){
        local(g,x,y,()=>{
          oval(0,0,26,22,shade(g,-9,-21,8,21,'#fffef3','#fff6d6','#deb278'),0,'#d4af75',1.5);
          oval(-10,-11,7,3,'#fffef0',-.51);
          if(filling){
            oval(3,-3,17,14,filling===1?'#302332':'#9f322a',-.18,'#fff9e6',4);
            for(let j=0;j<10;j++)oval(3+12*Math.sin(j*2.4),-3+8*Math.cos(j*3),2,1,
              filling===1?'#cebb92':'#ed8656',j);
          }
          if(wet){
            path('M-24 9Q0 19 24 9Q17 25 0 24Q-19 24 -24 9Z','#f6c472a6');
            path('M-25 10Q0 19 25 10',null,'#fff4cc',2.5);
          }
        },0,scale);
      }
      function steam(x,y,phase){
        local(g,x+8*Math.sin(t+phase),y,()=>{
          path('M0 0C32 -39 -32 -57 1 -100Q22 -123 13 -148',null,
            shade(g,0,0,0,-148,'#fffeda00','#fffae85c','#fffffc00'),7);
        },.09*Math.sin(t*1.3+phase),.91+.12*Math.cos(t+phase));
      }

      if(pair) local(g,tall?94:211,tall?-137:-46,()=>{
        g.globalAlpha*=pair;
        bowl(true,far);
        ball(-88,4,true);ball(93,-3,true);
        ball(2,14,true,2,1.42+.18*far);
        steam(94,-20,1);
      },0,tall?.75:.69);
      g.save();g.translate(-(tall?47:93)*pair,(tall?74:24)*pair);
      bowl(false,near);

      // Hold all three dumplings on the moving spoon until the second tap.
      const move=smooth(a*2),tilt=smooth((a-.5)/.22),back=smooth((a-.83)/.17);
      const x=-200+156*move-108*back,y=-35-18*move+21*back-(reduced?0:49*Math.sin(move*Math.PI));
      const angle=.49*tilt-.15*back,cos=Math.cos(angle),sin=Math.sin(angle);
      local(g,x,y,()=>{
        line([-155,-100,0,0],'#b16c34',19);
        line([-153,-104,-21,-19],'#f9d799',5);
        oval(0,1,75,23,shade(g,0,-23,0,21,'#754124','#ba7133','#f4c681'),0,'#f3cf87',5);
        oval(-16,-3,36,5,'#f8b15d');
      },angle,1);
      for(let i=0;i<3;i++){
        const step=a-.52-i*.083,drop=RT.clamp(step/.12),wave=RT.clamp((step-.12)/.18);
        const u=42-i*42,v=i===1?-23:-11;
        const sx=x+u*cos-v*sin,sy=y+u*sin+v*cos;
        const ix=39-43*i,iy=2+6*(i%2),slide=smooth(wave);
        const bx=sx+(ix-sx)*drop+slide*(64-i*40);
        const by=sy+(iy-sy)*drop*drop+slide*(i===1?10:-8);
        if(drop===1){
          g.save();soup();
          oval(bx+4,by+15,31,10,'#ac61296b');
          if(wave<1 && !reduced){
            g.globalAlpha*=1-wave;
            for(const r of [26,44])oval(ix,iy,r+99*wave,8+28*wave,null,0,'#fff8db',2.6);
          }
          g.restore();
        }
        if(some)glow(bx,by,62,'#ffdc63',some);
        ball(bx,by,drop===1,i===1 && pair>.45?1:0,1+(i===1 ? .38*pair+.18*near : 0));
      }

      function blossom(u,v,q){
        if(q<=0)return;
        const landed=q>=1;
        // Leave the cut face of the sesame dumpling clear when it comes forward.
        if(Math.hypot(u-24,v-14)<36)u+=pair*(u<24?-40:40);
        const x=u+(landed?2*Math.sin(t+u):(1-q)*(91-u));
        const y=v-(landed?0:171*(1-q*q));
        g.save();
        if(landed){
          soup();
          oval(x+1,y+2,7,3,'#93561c69');
        }
        for(let j=0;j<4;j++)oval(x+3*Math.sin(j*1.57),y+3*Math.cos(j*1.57),3,3,'#e48b20');
        oval(x-1,y-1,2,2,'#ffe68d');
        g.restore();
      }
      for(let i=0;i<29;i++){
        const z=i*2.4,r=Math.sqrt((i+3)/32);
        blossom(164*r*Math.cos(z),8+38*r*Math.sin(z),(b-i*.021)*2.8);
      }
      steam(-56,-21,0);steam(91,-15,3);
      if(pulse)for(let j=0;j<10;j++)blossom(112*Math.sin(j*1.7),8+29*Math.cos(j),reduced?1:(1-pulse)*2-j*.067);
      g.restore();
    },
  });
  const reset = story.reset;
  story.reset = ctx => { sharedAt = null; reset(ctx); };
  return story;
}
