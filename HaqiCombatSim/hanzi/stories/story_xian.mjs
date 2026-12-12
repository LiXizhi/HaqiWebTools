import { dice, grain } from './scenery.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

export const meta = makeMeta({
  id: 'xian',
  glyph: '现',
  pinyin: 'xiàn',
  rank: 70,
  board: 'silk',
  groups: '11112222',
  compare: '見現现',
  colors: ['#0c292a', '#82dabe', '#fbe5a6', '#bc5838'],
  title: '藏在玉里的云',
  subtitle: '擦亮一枚玉璧，找出藏起来的云纹。',
  note: '玉璧显纹用来说明“显现”，没有把云纹当成古字。',
  open: '这块圆玉蒙着一层薄雾，边上露出一点绿。',
  acts: [['拂雾', '拂开薄雾', '从左往右拂一拂，玉璧中间的圆孔出现了。',[-173,0,170,0]],['照玉', '移灯照玉', '把灯移近。卷卷的云纹，慢慢显现出来了。',[205,-125,15,-26]]],
  history: '过去“見”也能表示显露。后来有了“現”，右边的“見”也提示读音。',
  structure: '“現”简化成“现”。左边是斜玉旁，右边的“見”变成了“见”。',
  write: '左边最后一笔写提。右边先写竖和横折，再撇，最后写竖弯钩。',
  words: ['出现：云纹在光里出现了。', '发现：你发现第二朵云了吗？', '现在：现在轮到我来找了。'],
  end: '同一块玉，换个角度还能发现什么？',
  again: '轻点玉璧，送一道光过去',
});

// Mineral inclusions follow turbulent veins instead of the engraved motif.
// Bake them once per layout and leave the central hole open.
function mineral(g) {
  if (typeof OffscreenCanvas !== 'function') return;
  const surf=new OffscreenCanvas(486,486), p=surf.getContext('2d');
  const tex=p.createImageData(486,486), rand=dice(701);
  const n=Array.from({length:16384},rand);
  const at=(x,y)=>n[(x&127)+((y&127)<<7)];
  function field(x,y) {
    const u=Math.floor(x),v=Math.floor(y);
    const a=(x-u)**2*(3-2*(x-u)),b=(y-v)**2*(3-2*(y-v));
    return ((1-a)*at(u,v)+a*at(u+1,v))*(1-b)+((1-a)*at(u,v+1)+a*at(u+1,v+1))*b;
  }
  for(let y=0;y<486;y++)for(let x=0;x<486;x++){
    const r=Math.hypot(x-243,y-243);
    if(r>243||r<70)continue;
    const s=field(x*.009,y*.009)*50;
    const u=x+s,v=y+field(y/56,x/35)*23;
    const m=field(u/73,v/62)*.42+field(u/22,v/15)*.28+field(u/6,v/5)*.17+field(u/3,v/2)*.13;
    const vein=(1-Math.abs(Math.sin(.026*x+.041*y+4.2*m+s*.22)))**5;
    const inner=Math.pow(Math.abs((r-155)/88),6);
    const q=(m-.41)*167+vein*30+rand()*11+inner*29;
    const i=(y*486+x)*4;
    tex.data[i]=29+q;tex.data[i+1]=95+q;tex.data[i+2]=68+q*.81;tex.data[i+3]=184;
  }
  p.putImageData(tex,0,0);
  g.drawImage(surf,-183,-183,366,366);
}

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-135,-115,-56,-115],[11,26,39,23],'#8cdec9'],
      [[-170,-22,-64,-22],[12,45,37,43],'#8cdec9'],
      [[-103,-135,-103,129],[25,26,25,66],'#8cdec9'],
      [[-126,113,-64,69],[9,72,40,61],'#8cdec9'],
      [[-19,-159,-19,-63],[46,17,46,56]],
      [[-19,-159,52,-159,52,-66],[46,17,78,14,78,54]],
      [[107,-82,92,46,-24,161],[62,29,58,61,46,78,29,88]],
      [[64,45,64,91,85,113,146,113,149,76],[63,55,63,81,69,85,88,85,91,72]],
    ],
    paint({g,a,b,t,tall,pulse,point,glow,path,oval,box,line,wash,still}) {
      still('jade', pen=>{
      const {g, box, path, line, oval, glow, wash}=pen;
      box(-1260,-1300,2520,2600,wash(-653,-631,480,517,'#0c2528','#1e4744','#294c44','#0b2a2c','#08151f'));
      g.save();g.rotate(-.38);
      for(let i=-12;i<=12;i++){
        const x=136*i;
        path('M'+x+' -1600 q-180 992 11 1541 T'+(x-63)+' 1444h91q148 -935 23 -1444T'+(x+60)+' -1600Z',
          wash(x-100,0,x+144,0,'#05162435','#010c1d7f','#76ad8844','#dbffbc15'));
      }
      for(let i=-146;i<=146;i++){
        const y=i*8;
        line([-1420,y,1410,y],'#8ddacd0e',1);
        line([y,-1410,y,1420],'#00080b10',1);
      }
      for(const s of [-1,1]) {
        const x=492*s;
        box(x-58,-1460,116,2920,'#70412d',2,'#dfaf68',4);
        grain(pen,x-58,-1100,116,2200,86,321,true);
        for(let j=-14;j<=14;j++){
          const y=j*93;
          line([x-38,y,x,y-38,x+38,y,x,y+38,x-38,y],'#ffe493',2);
          oval(x,y,16,16,'#124339',0,'#fdc566',2);
        }
      }
      g.restore();
      glow(0,0,535,'#477868',.55);
      for(let i=1;i<=8;i++)oval(-11,19,310+3*i,268+4*i,'#01070c1e');
      oval(0,0,306,274,'#0c191a',0,'#8b612d',6);
      for(let i=0;i<3;i++)oval(0,0,292-i*9,260-i*9,null,0,'#8f5932',2);
      for(let i=0;i<42;i++){
        const u=i*Math.PI/21;
        oval(284*Math.cos(u),251*Math.sin(u),4,4,'#d9ae73');
      }
      const jade=g.createLinearGradient(-130,-128,138,110);
      for (const [u,color] of [[0,'#256555'],[.32,'#92c5a0'],[.5,'#409b7a'],[.79,'#25564c'],[1,'#699880']]) jade.addColorStop(u,color);
      // A real opening in the disc, leaving the dark tray visible.
      g.beginPath();g.arc(0,0,183,0,Math.PI*2);g.moveTo(52,0);g.arc(0,0,52,0,Math.PI*2,true);
      g.fillStyle=jade;g.fill();g.strokeStyle='#b8dbb0';g.lineWidth=5;g.stroke();
      mineral(g);
      for(const r of [67,74,166,172])oval(0,0,r,r,null,0,'#b7e2b7',2);
      for(let i=0;i<54;i++){
        let r=i*Math.PI/27;
        oval(231*Math.cos(r),208*Math.sin(r),5,3,'#b0804b',r);
      }
      });
      g.save();
      g.beginPath();g.arc(0,0,181,0,Math.PI*2);g.moveTo(52,0);g.arc(0,0,52,0,Math.PI*2,true);g.clip();
      const lightX = 245-242*b;
      g.rotate(.58);
      box(lightX-155,-195,310,390,wash(lightX-155,0,lightX+155,0,'#edfff000','#f8ffcc1a','#fffbc582','#ffe8a820','#ffe29400'));
      g.restore();
      for(const r of [55,178]){
        g.beginPath();g.arc(0,0,r,4.26+b,5.04+b);
        g.strokeStyle='#feffda';g.lineWidth=3.1;g.stroke();
      }
      g.save();g.globalAlpha=.05+.91*b;
      for(let i=0;i<8;i++){
        g.rotate(Math.PI*.25);
        path('M-43 -99 C-69 -147 -13 -162 4 -132 C17 -111 -15 -96 -23 -115 C-29 -129 -10 -132 -11 -119 M-49 -119 Q-53 -67 13 -96 Q43 -108 37 -141',null,'#12473f',8);
        path('M-43 -102 C-69 -150 -13 -165 4 -135 C17 -114 -15 -99 -23 -118 C-29 -132 -10 -135 -11 -122 M-49 -122 Q-53 -70 13 -99 Q43 -111 37 -144',null,'#abe8bd',3);
      }
      g.restore();
      const length=tall?459:260;
      path('M0 45 Q-22 161 32 216 L3 '+length,null,'#972b21',12);
      for(let i=-7;i<=7;i++)line([3,length-15,i*4,length+54-Math.abs(i)],'#ec6542',4);
      oval(4,length-20,18,17,'#e9a244');
      if(a<1)for(let i=0;i<23;i++){
        glow(106*Math.sin(11*i)+390*a,116*Math.cos(37*i)+6*Math.sin(t+i),150,'#dfebde',.27*(1-a));
      }
      g.save();g.translate(200-183*b,-133+72*b);
      box(-36,-98,72,100,'#7e492a',9,'#d69f5a',5);
      box(-27,-88,54,75,wash(0,-88,0,-13,'#cc6d19','#ffbc35','#ffeda7'),4);
      path('M-6 -19 Q-17 -42 0 -59 Q12 -31 7 -19Z','#fffae7');
      box(-46,-102,92,12,'#8b4834',5,'#ddb273',2);
      line([-26,-102,0,-129,26,-102],'#bb884b',5);
      for(const d of [-1,1])line([d*12,-92,d*12,-12],'#9f612c',5);
      glow(0,-42,154,'#ffc755',.55+.11*Math.sin(t*2));
      g.restore();
      if(pulse)glow(-224+460*(1-pulse),Math.min(131,Math.max(-131,point[1])),123,'#ffef98',pulse);
    },
  });
}
