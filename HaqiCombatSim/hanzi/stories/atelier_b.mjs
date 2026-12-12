// Small material and landscape brushes. All positions are in story space.
export function ramp(g,x,y,u,v,...colors) {
  const gradient=g.createLinearGradient(x,y,u,v);
  colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c));
  return gradient;
}
export function disk(g,x,y,r,...colors) {
  const gradient=g.createRadialGradient(x,y,0,x,y,r);
  colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c));
  return gradient;
}
export function shade(g,x,y,w,h,alpha=.5,color='#160e13') {
  g.save();
  g.globalAlpha*=alpha;
  g.translate(x,y);
  g.scale(w,h);
  g.fillStyle=disk(g,0,0,1,color,color+'96',color+'00');
  g.fillRect(-1,-1,2,2);
  g.restore();
}
export function bronze(g,x,y,w) {
  return ramp(g,x-w,y-w,x+w,y+w,'#532b16','#d79a50','#fff4af','#ae6b28','#633b1f','#f0bb62');
}
function noise(i) {
  const n=Math.sin(i*174.12+52.4)*2443.74;
  return n-Math.floor(n);
}
// Make closed, slightly wandering growth rings without a bitmap texture.
export function grain(g,x,y,w,h,count=120) {
  g.save();
  g.beginPath();g.rect(x,y,w,h);g.clip();
  for(let i=0;i<count;i++){
    const u=x+w*noise(i),v=y+h*noise(i*9+5),r=9+w*.26*noise(i+63);
    g.beginPath();
    g.ellipse(u,v,r,Math.min(8,h/23)*noise(i*11+7)+.4,.025*noise(i)-.012,0,Math.PI*2);
    g.strokeStyle=i%3?'#200c0d38':'#ffd89232';
    g.lineWidth=.6+1.9*noise(i+3);g.stroke();
  }
  g.restore();
}
export function ridge({g,line},x,y,w,h,color,seed=0) {
  const points=[x,1200];
  for(let i=0;i<=144;i++){
    const k=i*.082+seed;
    points.push(x+i*w/144, y-h*(.55+.21*Math.sin(k*2)+.18*Math.cos(k*3.4)+.12*Math.sin(k*7)+.09*noise(i+seed)));
  }
  points.push(x+w,1200);
  g.beginPath();g.moveTo(x,1200);
  for(let j=2;j<points.length;j+=2)g.lineTo(points[j],points[j+1]);
  g.fillStyle=color;g.fill();
}
export function cottage({g,box,path,line},x,y,s,roof,wall,light) {
  g.save();g.translate(x,y);g.scale(s,s);
  box(-45,-36,90,36,wall);
  box(-45,-36,90,14,'#130f214f');
  path('M-60 -28Q-38 -36 -26 -55H26Q38 -36 60 -28L51 -23H-51Z',roof);
  line([-57,-28,-13,-29,13,-29,57,-28],'#f9e3c875',2);
  for(const u of [-39,0,39])box(u-2,-23,4,23,roof);
  for(const d of [-1,1])for(let i=0;i<3;i++)box(d*(9+i*9)-3,-19,6,13,light);
  g.restore();
}
export function grove({g,line,oval},x,y,h,leaf,edge,seed=0) {
  g.save();g.translate(x,y);g.scale(h/100,h/100);
  line([0,0,-4,-39,2,-84],'#302c2b',5);
  for(let i=0;i<10;i++){
    const u=72*(noise(seed+i)-.5),v=-48-40*noise(seed+i*9);
    line([-3,-29,u,v],'#302c2b',2);
    for(let k=0;k<8;k++) {
      const cx=u+31*(noise(i*12+k)-.5),cy=v+23*(noise(k*17+i)-.5);
      oval(cx,cy,12,9,leaf);
      oval(cx-2,cy-5,8,4,edge);
    }
  }
  g.restore();
}
// Paired leaf blades with a bright vein. Use only on a cached layer.
export function spray({g,line,oval},x,y,r,angle,shadeColor,tip) {
  g.save();g.translate(x,y);g.rotate(angle);
  line([0,0,.16*r,-.56*r,.11*r,-r],shadeColor,Math.max(1.8,r*.025));
  for(let j=1;j<8;j++)for(const d of [-1,1]){
    const u=.12*r,v=-j*r*.117,w=r*(.34-j*.022);
    oval(u+d*w*.69,v-w*.59,w,w*.19,shadeColor,-d*.7);
    line([u,v,u+d*w*1.4,v-w*1.2],tip,1.7);
  }
  g.restore();
}
export function tea({g,oval,path,line},x,y,s) {
  g.save();g.translate(x,y);g.scale(s,s);
  shade(g,9,28,97,45,.78);
  oval(0,19,77,44,'#c9b797',0,'#503523',3);
  oval(0,16,71,38,'#ebdfc3',0,'#527488',3);
  path('M-57 -21Q-49 39 0 36Q49 39 57 -21Z',ramp(g,-50,0,54,0,'#8a8979','#fff5db','#ded4b3','#777a6d'));
  path('M-51 0Q0 34 51 0',null,'#47687a',4);
  oval(0,-20,56,27,'#af9d7b',0,'#fff2ce',6);
  oval(0,-15,50,21,ramp(g,0,-31,0,3,'#63351e','#cc8b2d'));
  oval(-16,-23,23,4,'#fff9db8f',-.15);
  g.restore();
}
