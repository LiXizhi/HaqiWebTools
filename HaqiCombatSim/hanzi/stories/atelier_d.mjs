// Small drawing primitives for hand-composed scenes. Coordinates are in world units.
export function ramp({g}, x, y, u, v, ...stops) {
  const color=g.createLinearGradient(x,y,u,v);
  stops.forEach((shade,i)=>color.addColorStop(i/(stops.length-1),shade));
  return color;
}

export function shade({g,oval},x,y,w,h,strength=.58) {
  g.save();
  g.translate(x,y);
  g.scale(w,h);
  const r=g.createRadialGradient(0,0,0,0,0,1);
  r.addColorStop(0,'#100812');
  r.addColorStop(.56,'#160d1b9d');
  r.addColorStop(1,'#150a1600');
  g.globalAlpha*=strength;
  oval(0,0,1,1,r);
  g.restore();
}

export function fleck(i) {
  const f=Math.sin(i*1.7193+32.9)*83576;
  return f-Math.floor(f);
}

export function grain(p,x,y,w,h,vertical=false,lines=32) {
  const {g,line}=p;
  g.save();
  g.translate(x,y);
  if(vertical){
    g.translate(w,0);
    g.rotate(Math.PI/2);
    [w,h]=[h,w];
  }
  g.beginPath();
  g.rect(0,0,w,h);
  g.clip();
  const knot=w*.32;
  for(let i=0;i<lines;i++){
    const cy=h*fleck(i+23);
    const start=w*fleck(i+58)*.76;
    const pts=[];
    for(let j=0;j<13;j++){
      const px=start+w*.042*j;
      const d=(px-knot)/w;
      const py=cy+Math.sin(12*d+i*.18)*2+(cy-h*.45)*Math.exp(-96*d*d)*.37;
      pts.push(px,py);
    }
    line(pts,i%3?'#2c100e33':'#ffe4a52e',.5+fleck(4*i)*2.1);
  }
  g.restore();
}

export function ridge(p,base,amplitude,seed,color) {
  const {g}=p;
  g.beginPath();
  g.moveTo(-1250,base+amplitude);
  for(let i=0;i<=250;i++){
    const x=i*10-1250;
    const y=base-amplitude*(.52+.25*Math.cos(x*.011+seed)+.15*Math.sin(x*.026-seed)+.05*Math.cos(x*.037+seed)+.07*fleck(i+seed));
    g.lineTo(x,y);
  }
  g.lineTo(1250,base+amplitude);
  g.closePath();
  g.fillStyle=color;
  g.fill();
}

export function pine({g,line,oval},x,y,s,c='#163937',lit='#79946c'){
  g.save();
  g.translate(x,y);
  g.scale(s,s);
  line([0,0,6,-42,-6,-83,4,-145],c,10);
  for(let j=0;j<8;j++){
    const v=-37-j*14;
    const u=(60-j*7)*(j%2?1:-1);
    line([0,v+9,u*.55,v+4,u,v-22],c,5);
    for(let i=-5;i<=5;i++){
      const py=v-31+Math.abs(i)*1.5-fleck(j*29+i)*6;
      oval(u+i*5,py,13,8,c);
      oval(u+i*5,py-5,7,2,lit,.09*i);
    }
  }
  g.restore();
}

export function eaves(p,x,y,s,tile='#263039',wall='#c4b196',light='#ebb46b') {
  const {g,box,path,line}=p;
  g.save();
  g.translate(x,y);
  g.scale(s,s);
  box(-85,-54,170,54,wall);
  box(-84,-54,168,17,'#0b111c40');
  for(let j=-3;j<=3;j++){
    box(j*23-9,-39,18,39,tile);
    box(j*23-7,-36,14,18,light);
    line([j*23,-36,j*23,-16],tile,2);
  }
  path('M-112 -64 Q-72 -48 -28 -104 H28 Q70 -48 112 -64 L91 -47 H-91Z',tile);
  for(let i=-9;i<=9;i++){
    line([i*3,-97,i*10,-53],'#eee1b432',2);
  }
  line([-38,-105,38,-105],tile,7);
  line([-104,-58,-85,-51,85,-51,104,-58],light,2);
  g.restore();
}

export function gleam(p,x,y,t,r,color) {
  const {g,line}=p;
  g.save();
  for(let i=0;i<23;i++){
    const u=i/23, width=r*(.3+u)*(.16+fleck(i)*.6);
    const dx=(.5-fleck(i+23))*r*.55+10*Math.sin(t*2+i*4.43);
    g.globalAlpha=.54*(1-u);
    line([x+dx-width,y+i*7,x+dx+width,y+i*7],color,1+u*3);
  }
  g.restore();
}

export function bricks(p,x,y,w,h,unit) {
  const {g,box}=p;
  g.save();
  g.beginPath();
  g.rect(x,y,w,h);
  g.clip();
  for(let j=0;j*unit<h;j++)for(let i=-1;i*unit*2<w;i++){
    const u=x+unit*(2*i+j%2),v=y+unit*j;
    box(u,v,unit*2-2,unit-2,fleck(i+j*89)>.5?'#161c284a':'#c7bac217',2);
    box(u,v,unit*2-2,1.5,'#b9b4a826');
  }
  g.restore();
}

export function flagstones(p,y,distance) {
  const {line}=p;
  for(let i=-21;i<=21;i++)line([i*72,y,i*(72+distance),1280],'#130f1b39',3);
  for(let i=0;i<14;i++) {
    const dy=y+22*i+5*i*i;
    line([-1230,dy,1230,dy],'#130f1b40',3);
    line([-1230,dy+3,1230,dy+3],'#ffe1a426',2);
  }
}
