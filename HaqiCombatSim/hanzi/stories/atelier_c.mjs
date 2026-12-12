// Low-level material and geometry helpers. The still layers own their own contexts.
export function shade(g,x,y,u,v,...stops) {
  const p=g.createLinearGradient(x,y,u,v);
  stops.forEach((c,i)=>p.addColorStop(i/(stops.length-1),c));
  return p;
}
export function local(g,x,y,fn,r=0,s=1) {
  g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);fn();g.restore();
}
export function speck(i) {
  const n=Math.sin(i*578.01+986.43)*14394;
  return n-Math.floor(n);
}
export function shadow(g,x,y,w,h,c='#140d16aa',r=0) {
  g.save();g.translate(x,y);g.rotate(r);g.scale(w,h);
  const f=g.createRadialGradient(0,0,0,0,0,1);
  f.addColorStop(0,c);f.addColorStop(.55,c.slice(0,7)+'53');f.addColorStop(1,c.slice(0,7)+'00');
  g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
}
// A jagged ridge with selectable span, silhouette and amount of erosion.
export function ridge(g,y,h,q,span,noise,c) {
  g.beginPath();g.moveTo(-1200,y+h*2);
  for(let x=-1200;x<=1200;x+=8){
    const u=x/span+q;
    g.lineTo(x,y-h*(Math.sin(u)+.4*Math.sin(2.4*u)+.14*Math.cos(5*u)+noise*speck(x+q)));
  }
  g.lineTo(1200,y+h*2);g.closePath();g.fillStyle=c;g.fill();
}
// Smooth wavering lines of timber and paper grain inside a rectangular work area.
export function grain({g,oval},x,y,w,h,n,lit,dark) {
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  for(let i=0;i<n;i++){
    const u=x+w*speck(i),v=y+h*speck(i+17),l=w*(.08+.49*speck(i+7));
    g.strokeStyle=i%3?dark:lit;g.lineWidth=.8+1.5*speck(i+33);
    g.beginPath();g.moveTo(u-l,v);
    g.bezierCurveTo(u,v-8,u+l*.3,v+5,u+l,v+2);g.stroke();
    if(i%37===0) oval(u,v,16,3,null,0,dark,2);
  }
  g.restore();
}
