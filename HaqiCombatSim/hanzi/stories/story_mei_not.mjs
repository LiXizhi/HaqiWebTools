import { ramp, disk, shade, spray } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top072_mei_not.md
export const meta = makeMeta({
  id: 'mei_not', glyph: '没', pinyin: 'méi', rank: 72, board: 'stone',
  groups: '1112222',
  compare: '沒没',
  colors: ['#092d43', '#83e7dc', '#fff3bb', '#c64332'],
  title: '鱼尾不见了', subtitle: '荷叶下有没有鱼？',
  note: '锦鲤捉迷藏只为辨读音。',
  open: '池里有一尾红鲤，跟上它！',
  acts: [
    ['潜水', '引鱼下潜', '鱼没入水中，这里读 mò。', [-157, 50, 46, 0]],
    ['寻鱼', '拨开荷叶', '没看见？移开荷叶。这里读 méi。', [134, -51, 248, -143]],
  ],
  history: '《说文》讲“沒”，说的是沉下去。',
  structure: '看“没”的左边，三点水还在。',
  write: '三点水的最后一笔向右上提。',
  words: [
    '没有：水面上没有鱼。',
    '没见：我没见它游远。',
    '没事：别急，它好好的。',
  ],
  end: '瞧，荷叶下露出一条红尾巴！', again: '点出一串气泡',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-188,-94,-155,-82],[18,13,31,23]], [[-222,-34,-175,-21],[8,34,24,44]],
      [[-202,125,-155,78],[16,87,31,57]], [[202,-222,156,-186,143,-141],[46,14,45,34,36,47],'#a2cf7e'],
      [[202,-222,282,-217,312,-157,329,-119],[50,14,68,14,68,39,86,39],'#a2cf7e'],
      [[-56,-43,24,-7,-60,48],[41,54,74,54,63,72,34,91],'#ffab63'],
      [[-54,-40,24,-7,111,19],[41,58,68,81,92,90],'#ffab63'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      still('pond',pen=>{
        const {g,glow,oval,box,path,line}=pen;
        box(-1200,-1200,2400,2400,ramp(g,-341,-440,104,604,'#1d6663','#14464e','#092439'));
        glow(-115,-105,640,'#196576');
        for(let i=0;i<44;i++){
          const x=500*Math.sin(i*73),y=720*Math.cos(i*9);
          oval(x,y,13+i%5*5,8+i%4*4,'#0d394c',i);
          oval(x-3,y-5,8,3,'#5eac9c36',-.2);
        }
        for(let i=0;i<300;i++){
          const x=791*Math.sin(52*i),y=864*Math.cos(33*i),r=10+9*Math.sin(93*i);
          oval(x,y,r*1.5,r,disk(g,x-r*.4,y-r*.5,r*2,'#84afa950','#00313daa','#0a272c87'),i);
        }
        for(let j=0;j<16;j++)spray(pen,620*Math.cos(36*j),509*Math.sin(19*j),185+83*Math.sin(j),j,'#125758','#73b497');
        for(const [x,y] of [[357,196],[-278,-227],[193,-349],[-89,428]]){
          shade(g,x,y+24,151,98,.79);
          for(let j=0;j<18;j++){
            const u=j*2.4,r=j<9?54:27;
            oval(x+r*Math.cos(u),y+r*Math.sin(u),r,r*.42,ramp(g,x,y-r,x+7,y+r,'#f59ba7','#fff4eb','#edb9be'),u,'#e48b9a',1.4);
          }
          oval(x,y,18,15,'#f9ca56');
        }
      });
      for(let j=0;j<16;j++) {
        const x=421*Math.sin(j*37+t*.07),y=303*Math.cos(27*j+t*.08);
        oval(x,y,29+11*Math.cos(j+t),9,null,.24,'#a9fff032',2);
      }
      shade(g,-132+a*199,71-29*a,116,53,.52-.34*a);
      g.save();
      g.translate(-132+a*199,46-46*a+Math.sin(t*2)*5);
      g.rotate(-.22);
      g.scale(1-a*.23,1-a*.23);
      g.globalAlpha*=1-.4*a+.4*b;
      g.save(); g.translate(-61,0); g.rotate(.29*Math.sin(4*t));
      path('M0 0 Q-25 -42 -94 -55 Q-85 -12 -33 0 Q-75 7 -98 49 Q-20 38 0 0','#ff8151','#ffc575');
      for(const d of [-1,1]) line([-5,0,-44,d*20,-79,d*40],'#ffd98a',2);
      g.restore();
      for(const d of [-1,1]) oval(9,d*36,34,11,'#ffa479',-d*.59);
      path('M-80 0 Q-22 -38 37 -35 C112 -29 94 44 15 34 Q-26 29 -80 0','#fff2be');
      path('M-67 0 Q-30 -23 1 -29 Q-24 2 13 24 Q-21 20 -67 0 M26 -14 Q48 -42 73 -19 Q97 13 63 23 Q40 12 26 -14','#ef5526');
      for(let i=0;i<8;i++)for(let k=-1;k<=1;k++) {
        const x=-42+i*11+5*(k%2);
        path(`M${x} ${k*11-5}q-12 5 0 10`,null,'#b3432961',1.4);
      }
      oval(11,-12,48,7,'#fff9b375',-.12);
      for (const d of [-1,1]) oval(63,d*23,6,6,'#15191b',0,'#ffda88');
      g.restore();
      function leaf(x,y,r,k) {
        shade(g,x+18,y+17,121*r,109*r,.63);
        g.save(); g.translate(x,y+Math.sin(t*1.6+x)*3); g.rotate(k); g.scale(r,r);
        const l = new Path2D('M0 0L-101 -30 A108 99 0 1 1 -104 8Z');
        g.shadowColor='#091d35';g.shadowBlur=18;
        g.fillStyle=ramp(g,-50,-75,74,82,'#95b94b','#41894e','#205844');g.fill(l);g.shadowBlur=0;
        g.strokeStyle='#8eba67';g.lineWidth=3;g.stroke(l);
        for(let i=0;i<13;i++) line([0,0,99*Math.cos(i*.46-2.7),90*Math.sin(i*.46-2.7)],'#87b85b',1.4);
        oval(0,0,11,9,'#b6d273');
        oval(52,19,13,11,'#d3fff87a',0,'#dffff8');
        oval(49,15,5,3,'white');g.restore();
      }
      leaf(-288,tall?-314:-222,1.5,.15);
      leaf(-254,tall?325:241,1.1,-.7);
      leaf(76+b*156,-11-134*b,1.19,1.5+b);
      for(const [x,y,u,v] of [[-188,-94,-155,-82],[-222,-34,-175,-21],[-202,125,-155,78]]) line([x,y,u,v],'#a8e9e2a3',4);
      if(pulse)for(let i=0;i<7;i++) {
        const x=point[0]+28*Math.sin(i+t),y=point[1]-(1-pulse)*(72+i*24);
        oval(x,y,8+i,8+i,'#ddfff933',0,'#bcfaff',2*pulse);
      }
    },
  });
}
