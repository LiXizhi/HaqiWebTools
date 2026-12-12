// 机 · Top 111 · see docs/top111_ji_machine.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'ji_machine', glyph: '机', pinyin: 'jī', rank: 111, board: 'bamboo',
  groups: '111122',
  compare: '機机',
  colors: ['#183434', '#f6c069', '#fff4ce', '#b24c36'],
  title: '会提水的木轮',
  subtitle: '让筒车转起来，送清水进稻田。',
  note: '筒车是一种机械，用它来认识“机”的用法。',
  open: '水在低处，田在高处，怎样把水送上去？',
  acts: [
    ['引水', '引水转轮', '让水流推着木轮转，竹筒把水带上来。', [-219,128,21,128], 3],
    ['灌田', '接好水槽', '向右接上木槽，水就顺着它流进田里。', [48,-64,211,14]],
  ],
  history: '繁体“機”从木，右边的“幾”提示读音。',
  structure: '今天写机器的“机”，左边是木，右边是几。',
  write: '木字旁先写，右边的几只有两笔。',
  words: [
    '水力机械：筒车靠水流转动。',
    '织布机：把线织成布的机器。',
    '收割机：稻子熟了，用它来收割。',
  ],
  end: '低处的水，滋润了高处的秧苗。',
  again: '点点河面，溅起串串水花',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-247,-10,34,-10],[7,35,41,35]],
      [[-105,-152,-105,135],[25,8,25,91]],
      [[-105,-10,-202,85],[25,35,15,57,5,73]],
      [[-105,-10,-13,81],[31,45,42,58]],
      [[130,-21,108,82],[52,27,50,68,39,85],'#8de5ed'],
      [[128,-21,198,8,198,83,244,83,244,61],[54,28,77,28,77,76,83,82,92,82,94,66],'#8de5ed'],
    ],
    paint({still,g,a,b,t,tall,pulse,point,word,opacity,glow,box,oval,line,path}) {
      still('ji_machine',pen=>{
        const {g,box,path,oval,glow}=pen;
        box(-1200,-920,2400,1100,shade(g,0,-544,0,73,'#487b83','#f4c986','#ffe6ac'));
        const y=tall?-257:-177;
        glow(143,y,271,'#fff1ab',.87);oval(143,y,57,57,'#ffed9f');
        for(let i=0;i<3;i++)ridge(g,y+81+57*i,77,4+i,117-i*12,.1,['#ae9f7b','#708373','#547668'][i]);
        for(let j=0;j<9;j++){
          ridge(g,-59+j*20,22,j*.13,154,.17,j%2?'#e2bd50':'#9fac48');
          ridge(g,-48+j*20,21,j*.13,154,.07,j%2?'#77763c':'#4c6939');
        }
        for(let i=0;i<5;i++)local(g,307+i*75,-93-21*Math.sin(i),()=>{
          box(-39,-4,78,58,'#eee0ac');
          path('M-56 -3L-13 -35H16L56 -3L41 5H-38Z','#405759');
          box(-27,8,16,24,'#98583b');box(4,3,17,51,'#554033');
        });
        box(-1200,95,2400,1200,shade(g,0,95,0,413,'#419c9c','#34747b','#153f58'));
        for(let i=0;i<160;i++){
          const v=96+471*speck(i);
          oval(130+(speck(i+1)-.5)*(.7*v+32),v,4+20*speck(i+8),2,'#ffcf875f');
        }
      },{distance:0.11,defocus:1.35});
      for(let i=0;i<130;i++) oval((i*167+t*36)%1500-750,113+i*134%592,30,2,'#7ac6cf');
      for(let j=0;j<29;j++){
        const u=Math.sin(t*3+j)*7,v=146+j*6;
        oval(-105+u,v,33+82*Math.abs(Math.cos(.4*j+a*6+b*3)),2.1,'#e3a15760');
      }
      shadow(g,-119,156,191,35);
      // Complete the joint before letting the leading edge of water cross it.
      const part=(start,length)=>Math.min(1,Math.max(0,(b-start)/length));
      const join=part(0,.53),flow=part(.53,.17),drop=part(.7,.08),pool=part(.78,.22);
      const x=47+175*join,y=-56+78*join;
      box(72,56,1110,101,shade(g,0,60,0,157,'#885536','#be9051','#523928'),14);
      box(62,39,1100,44,shade(g,0,39,0,83,'#c5b95c','#998742','#6b692e'),15);
      for(let i=0;i<98;i++)oval(83+speck(i)*826,89+60*speck(i+13),11*speck(i+34),2,'#53312070');
      if(pool){
        const left=227-145*pool, width=778*pool;
        box(left,45,width,26,shade(g,0,45,0,71,'#c4e9a6','#77cbbe','#498982'),10);
        for(let i=0;i<17;i++)oval(left+width*speck(i+11),49+18*speck(i),12*pool,1.3,'#fffaccac');
      }
      for(let i=0;i<16;i++){
        const u=103+50*i,wet=Math.min(1,Math.max(0,(pool-Math.abs(u-227)/(u<227?145:633))*7));
        for(let j=-2;j<=2;j++){
          const h=29+18*speck(i*5+j), tip=u+j*(14-4*wet)+8*(1-wet)+wet*2*Math.sin(t*3+i);
          path('M'+u+' 55 Q'+(u+j*3)+' 24 '+tip+' '+(55-h)+' Q'+(u+j*9)+' 32 '+(u+4)+' 55Z',
            shade(g,u,53,tip,55-h,'#365632','#7b9d38','#c5da62'));
        }
        if(wet)oval(u,56,12*wet,2,null,0,'#ecffbfaa',1.4);
      }
      for(const u of [120,199]) line([u,-19+(u-120)*.45,u-13,82],'#7c4324',13);
      line([-54,-103,x,y],'#b57536',22);
      line([-53,-97,x,y+7],'#6d3a20',5);
      line([-50,-106,x,y-3],'#ffd689',3);
      if(a) line([-54,-111,47,-64,47+175*flow,-64+78*flow],'#81e5ef',8*a);
      if(drop){
        line([222,14,227,14+40*drop],'#cefffb',7);
        for(let i=0;i<6;i++){
          const p=(speck(i)+t*1.6)%1;
          oval(227+pool*(i-2.5)*13*p,54-pool*(19+9*speck(i))*Math.sin(p*Math.PI),2*pool,4*pool,'#ecfff9',p);
        }
        oval(227,56,27*pool,5*pool,null,0,'#e4fff4',2);
      }
      g.save();g.translate(-105,-10);g.rotate(a*2*Math.PI+(a?b*Math.PI:0));
      for(const r of [122,143]) oval(0,0,r,r,'transparent',0,'#dda860',10);
      for(let i=0;i<12;i++){
        g.rotate(Math.PI/6);
        line([0,0,0,-143],'#b57536',9);
        box(-23,-147,50,23,'#f1bd69',5,'#693d1f',3);
        line([-19,-143,19,-143],'#ffe8a7',3);
        oval(22,-135,7,11,'#5e442e');
        oval(0,-120,4,4,'#5c4532');
        const angle=a*2*Math.PI+b*Math.PI+(i+1)*Math.PI/6;
        if(Math.sin(angle)<0 && a)oval(22,-135,4,8,'#abe5e3');
      }
      oval(0,0,22,22,'#ffc778',0,'#815032',9);g.restore();
      line([-159,143,-106,-8,-53,143],'#a5502f',14);
      if(a)for(let i=0;i<14;i++){
        const p=(speck(i)+1.3*t)%1,x=-116+31*Math.sin(i);
        oval(x-43*p,116-55*Math.sin(p*3.14),2,6,'#cffffcb3',-.4);
      }
      if(word>0 && opacity) local(g,tall?127:243,-8,()=>{
        g.globalAlpha*=opacity;
        oval(0,0,113,113,shade(g,0,-110,0,110,'#fff3c8','#e5b16b'),0,'#67432e',6);
        oval(0,0,104,104,null,0,'#ad7038',2);
        if(word===1){
          for(let i=-6;i<=6;i++)line([i*9,-57,i*9,55],'#944537',3);
          for(const s of [-1,1]){
            box(s*65-7,-71,14,145,'#814221',3);
            box(-81,s*53-7,162,14,'#a05a2a',4);
          }
          box(-58,7,116,39,'#387a79');
          for(let i=0;i<4;i++)line([-58,12+i*9,58,12+i*9],'#f1d095',2);
          const shuttle=39*Math.sin(4*t);
          line([-57,6,shuttle,-8],'#39737a',3);
          oval(shuttle,-8,32,8,'#ae5d23',0,'#58301d',2);
        }else{
          for(let i=0;i<7;i++){
            const u=-84+6*i;
            line([u,45,u,-18],'#846736',2);
            oval(u,-21+6*Math.sin(i),5,15,'#c38a28',-.35);
          }
          box(-10,-62,56,51,'#345963',5,'#873b24',6);
          box(-20,-68,79,10,'#b5492a',3);
          box(-27,-20,106,59,'#bd4625',7);
          line([-29,19,-64,46,-28,42,-8,30],'#604130',14);
          for(const [u,r] of [[-5,27],[54,19]]){
            oval(u,42,r,r,'#392c29');
            oval(u,42,r*.55,r*.55,'#e3933d');
          }
          oval(-52,17,25,25,null,0,'#673720',5);
          for(let i=0;i<3;i++){
            const k=t*3+i*Math.PI,dx=24*Math.cos(k/3),dy=24*Math.sin(k/3);
            line([-52-dx,17-dy,-52+dx,17+dy],'#733b23',4);
          }
        }
      },0,tall?.83:1);
      if(pulse) for(let i=-10;i<=10;i++) oval(point[0]+i*11*(1-pulse),point[1]-(160-i*i)*Math.sin(pulse*Math.PI),4*pulse,10*pulse,'#cafffd',i*.12);
    },
  });
}
