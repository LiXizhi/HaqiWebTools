import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'zhi_count', glyph: '只', pinyin: 'zhī', rank: 97, board: 'xuan',
  groups: '11122',
  compare: '隻只',
  colors: ['#402129', '#ffca68', '#fff0c9', '#c33428'],
  title: '一只纸燕', subtitle: '剪纸窗花里，藏着几只燕子？',
  note: '窗格和燕尾是记形线索。量词“只”读第一声。',
  open: '红纸叠着，先找找分叉的小尾巴。',
  acts: [
    ['展翅', '展开纸燕', '一只燕子，伸开两只翅膀。', [-96,50,-96,-83]],
    ['迎燕', '引来小伙伴', '又来一只！现在一共有两只。', [230,95,101,-16]],
  ],
  history: '数鸟的“只”，繁体写“隻”。古字里能看出手和鸟。',
  structure: '今天数一只、两只，写上面是口、下面是八的“只”。',
  write: '先写口，再向左撇，向右点。',
  words: ['一只：窗上贴着一只纸燕。', '两只：两只燕子面对面。', '只有：刚才只有一只。前一个“只”读第三声。'],
  end: '一左一右，正好作伴。', again: '点一点，纸燕拍拍翅膀',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-118,-123,-118,-36],[31,20,34,47]],
      [[-118,-123,118,-123,118,-36],[31,20,70,20,67,47]],
      [[-118,-36,118,-36],[34,47,67,47]],
      [[-109,16,-173,98],[41,59,16,82]], [[109,16,173,98],[61,59,82,80]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,oval,line,box,path,glow,pulse}=pen;
      const red='#b72229';
      pen.still('cut paper',p=>{
        p.box(-1200,-1250,2400,2500,ramp(p,-610,0,610,0,'#250e16','#a34329','#f7b572','#a34329','#250e16'));
        for(const k of [-1,1]){
          for(let i=0;i<4;i++){
            const x=k*(292+i*109);
            p.line([x,-991,x-70*k,914],'#24101d47',19);
            for(let j=0;j<20;j++)p.oval(x+20*Math.cos(j),-415+39*j,56,8,'#231a1a55',j*.77);
          }
        }
      },{distance:0.12,defocus:2.1});
      for(let k=-13;k<14;k++){
        const x=k*82;
        line([x,-1200,x,1200],'#75332a',9);
        for(let y=-650;y<711;y+=164) {
          line([x,y,x+41,y-40,x+82,y,x+41,y+40,x,y],'#75332a',6);
        }
      }
      if(tall)for(let k=-1;k<=1;k++){
        line([k*76,200,k*76,324],'#ffca68',4);
        box(k*76-9,312,18,78,red,8);
        oval(k*76,312,13,13,'#ffca68');
      }
      const r=tall?245:219;
      shade(pen,13,24,r*1.47,r*1.47,.92);
      oval(0,0,r,r,'#fde4aa',0,'#75332a',22);
      oval(0,0,r-10,r-10,'transparent',0,red,5);
      glow(0,0,188,'#fff0c9',.93);
      for(let i=0;i<32;i++){
        const d=.19635*i;
        oval((r-26)*Math.cos(d),(r-26)*Math.sin(d),11,4,'#ab281a',d+1.2);
      }
      line([-118,-36,-118,-123,118,-123,118,-36,-118,-36],'#cb9348',7);
      for(const s of [1,-1]){
        const v=s===1?a:b;
        if(s<0 && !b)continue;
        g.save();
        g.translate(-s*(90+(s<0?(1-b)*135:0)),s<0?(1-b)*95:0);
        g.scale(s,.97);
        g.shadowColor='#6e15168f'; g.shadowOffsetY=3+v*4;
        g.shadowBlur=4;
        path('M-10 -26 Q18 -51 38 -24 L65 -16 L37 -10 Q26 23 -15 21 L-83 98 L-47 19 L-95 32 L-21 -11Z',red);
        g.save();
        g.rotate(.86*(1-v));
        g.scale(1,.08+.92*v-.48*pulse*Math.abs(Math.sin(t*9)));
        path('M-15 -15 Q-76 -45 -71 -132 L4 -60 L18 -13 Z M-9 9 Q-5 88 60 124 L37 54 L34 -7 Z',red);
        for(let j=0;j<3;j++){
          oval(-28-12*j,-42-17*j,4,13,'#fff0c9',-.55);
          oval(12+10*j,31+12*j,3,9,'#fff0c9',-.3);
        }
        g.restore();
        oval(22,-23,6,6,'#fff0c9');
        oval(24,-23,3,3,'#263541');
        g.restore();
      }
    },
  });
}
