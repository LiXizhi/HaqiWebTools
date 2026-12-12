import { brushes } from './scroll.mjs';
import { photography } from './photography.mjs';
import { dice, grain, hall, haze, ridge, shimmer } from './scenery.mjs';

// The first stories paint their subjects directly in world coordinates. Keep
// the horizon independent of the gesture and retain the author's own sky.
const palettes = {
  sun:     ['#fae1ae', '#c99769', '#486575', '#19394b'],
  bay:     ['#f4c49a', '#7f9eca', '#486782', '#163047'],
  ridge:   ['#ffdeb4', '#759697', '#426068', '#142939'],
  harvest: ['#ffde8e', '#bc984a', '#78743c', '#313f34'],
  snow:    ['#dbedff', '#8e9fca', '#485575', '#1f2544'],
  garden:  ['#a6e3cf', '#437a83', '#284258', '#131f31'],
  night:   ['#acbbee', '#485985', '#283454', '#131b34'],
  studio:  ['#e6bcbc', '#73546a', '#3c3047', '#180f20'],
};

function studio(p, seed, edge) {
  const {g, box, line, glow, wash} = p;
  const gild = '#d39657';
  for (const sign of [-1,1]) {
    g.save();
    g.scale(sign, 1);
    box(edge - 150, -650, 870, 930, wash(0,-620,0,230,'#18142c','#415168','#a55d39'));
    glow(edge + 56, 44, 300, '#ffa546', .45);
    for (let i = -1; i < 6; i++) {
      const x = edge + 116*i;
      box(x-7, -680, 15, 935, '#422124', 0, '#200f1b', 3);
      for(let y=-600; y<218; y+=116) {
        line([x,y,x+58,y-58,x+116,y,x+58,y+58,x,y], '#301c26', 7);
        line([x+32,y,x+58,y-26,x+84,y,x+58,y+26,x+32,y], '#533035', 4);
        box(x+52,y-6,12,12,gild);
      }
    }
    box(edge-167,-680,55,935,'#632f26',0,'#261319',7);
    grain(p,edge-165,-680,48,930,120,seed,true);
    for(const y of [-340,120,150])box(edge-173,y,68,12,gild,2);
    g.restore();
  }
  box(-1200,210,2400,930,wash(0,210,0,590,'#be7852','#542626','#251325'));
  grain(p,-1200,210,2400,480,800,seed);
  for (const y of [210,218,295,420])line([-1200,y,1200,y], '#321724', 5);
}

function landscape(p, seed, kind, edge) {
  const {g, line, oval, glow, wash} = p;
  const [light, far, mid, dark] = palettes[kind];
  const rand = dice(seed);
  const sun = kind === 'sun', water = kind === 'bay', fields = kind === 'harvest';
  const night = kind === 'night' || kind === 'garden';
  const y = sun ? -58 : water ? 44 : -14;
  g.fillStyle = wash(0, y-520, 0, y+180, light+'00', far+'4d', light+'ce', mid);
  g.fillRect(-1200, y-520, 2400, 820);
  if(night) for(let i=0; i<188; i++) {
    const r = .35 + rand()*1.4;
    oval(rand()*2300-1150, y-rand()*680, r,r, '#fff3cfa0');
  }
  const side = seed % 2 ? 1 : -1;
  glow(sun ? 0 : side * edge*.83, y-140, sun ? 550 : 310, light, sun ? .7 : .32);
  const bottom = 1040;
  ridge(p, seed+1, y, water ? 105 : 209, far, light, y+50);
  haze(p,seed,y-80,.27,light);
  ridge(p,seed+2,y+10,water ? 74 : 146,mid,far,bottom,water ? 0 : 9);
  if (!water) {
    const sites = sun ? [[-edge*.84,-22,.69],[edge*.9,13,.49],[edge+181,10,.34]]
      : [[edge*side,y+30,.37],[(edge+173)*side,y+23,.27]];
    for(const [x,b,s] of sites) {
      // Extend the bluff below the next ridge, even when its valley lies
      // directly under the pavilion. The far bank must never float.
      g.save();
      g.translate(x,b);
      g.scale(s,s);
      p.path('M-400 134Q-210 83-167 14L-126-1H125Q197 49 211 62L418 185V672H-400Z',
        wash(0,-4,0,322,dark,mid));
      for(let j=0;j<24;j++){
        const sign=j%2?1:-1, u=rand()*76, v=rand()*40+22;
        const a=(134+u)*sign, h=u*.86+16;
        line([a-10,h,a,h-v,a+10,h],dark,9);
      }
      g.restore();
      hall(p,x,b,s,[dark,mid,light],seed,night ? .72 : .16);
    }
    ridge(p,seed+3,y+108,116, dark,mid,bottom,22);
    if (fields) {
      for(let i=0;i<6;i++) {
        const base = 75+i*52;
        ridge(p,seed+4+i,base,54,i%2 ? far : '#e6b54b',dark,base+105,7);
        for(let j=0;j<150;j++) {
          const x=rand()*2070-1035;
          line([x,base,x-4,base-rand()*19], '#ffe28969', 2);
        }
      }
    }
  }
  haze(p,seed+4,y+13,.26,light);
  if(sun) haze(p,seed+5,68,.32,'#fff5e1');
}

export function createSetting(RT, meta, kind) {
  const seed = meta.glyph.codePointAt(0);
  const paths = new Map();
  const optics = photography(RT, {rank:seed}, g => brushes(g, paths));
  const [light] = palettes[kind];
  function surroundings(ctx, clock) {
    const {ctx:g, camera, state:w, flags} = ctx;
    const edge = camera.portrait ? 318 : 504;
    const fade = RT.clamp(w.morphFade ?? w.sealAlpha ?? 0);
    const t = flags.reduceMotion ? 0 : clock/1000;
    const pen = brushes(g,paths);
    g.save();
    camera.setCam(g,1);
    g.translate(1200,500);
    g.globalAlpha *= (1 - .78*fade) * (kind==='sun' ? 1 : kind==='studio' ? .76 : .56);
    optics.still(g,camera,kind,p=>{
      if(kind==='studio') studio(p,seed,edge);
      else landscape(p,seed,kind,edge);
    },{distance:.53});
    if (kind==='snow') {
      for(let i=0;i<44;i++) {
        const x = (i*331+seed)%1811-905, y = (i*259+t*(19+i%9))%1070-620;
        const r = 1+i%3;
        pen.oval(x+Math.sin(t+i)*15,y,r,r,'#fffdfa');
      }
    } else if (kind!=='studio') {
      g.scale(1,.085);
      for(let i=0;i<7;i++) {
        const x = -1050+330*i+Math.sin(.14*t+i)*148;
        pen.glow(x,-640+438*Math.sin(i*seed),260+69*(i%3),light,.25);
      }
    }
    g.restore();
    return pen;
  }
  surroundings.finish = ({ctx:g,camera}) => optics.expose(g,camera);
  surroundings.water = ({ctx:g, flags},clock,level,x) => {
    const t = flags.reduceMotion ? 0 : clock/1000;
    const p = {g,...brushes(g,paths)};
    g.save();
    g.translate(x, level);
    g.fillStyle = p.wash(0,0,0,350,light+'57',light+'0c','#06142a4a','#05152691');
    g.fillRect(-1800,0,3600,1100);
    p.line([-1800,1,1800,1],light+'8f',2);
    g.save();
    g.scale(1,.32);
    p.glow(0,92,331,light,.2);
    g.restore();
    shimmer(p,seed,0,2,1320,327,light+'39',76,t);
    shimmer(p,seed+1,0,3,288,180,light+'8b',27,t);
    g.restore();
  };
  return surroundings;
}
