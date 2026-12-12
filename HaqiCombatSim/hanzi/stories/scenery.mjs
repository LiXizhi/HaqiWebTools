// Construction tools for individually composed sets. All randomness is local
// to a drawing operation, so replaying or resizing cannot change the scenery.
export function dice(seed) {
  let n = seed;
  return () => ((n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 4294967296);
}

export function grain({g}, x, y, w, h, count, seed, vertical = false) {
  const rand = dice(seed);
  g.save();
  g.translate(x, y);
  if (vertical) {
    g.transform(0, 1, 1, 0, 0, 0);
    [w, h] = [h, w];
  }
  g.beginPath(); g.rect(0, 0, w, h); g.clip();
  for (const color of ['#19091630', '#ffde9e26', '#230c153a']) {
    g.beginPath();
    for (let i = 0; i < count; i++) {
      const u = w * (rand() - .22), v = h * rand(), end = u + w * (.06 + .6 * rand());
      g.moveTo(u, v);
      g.bezierCurveTo(u + w * .06, v + rand()*4, end - w * .04, v - rand()*6, end, v + 3*rand());
    }
    g.lineWidth = .55 + rand() * .7;
    g.strokeStyle = color;
    g.stroke();
  }
  g.restore();
}

export function ridge({g, wash}, seed, y, height, crest, base, bottom, trees = 0) {
  const rand = dice(seed);
  const k = rand()*7+seed;
  const hill = x => y - height * (.51 + .24*Math.sin(x*.009 + k) + .23*Math.sin(x*.0057-k*.13)
    + .068*Math.sin(x*.031-k) + .04*Math.sin(x*.075+k) + .018*Math.cos(x*.17-4*k));
  g.beginPath();
  g.moveTo(-1280, bottom);
  for(let x=-1280; x<=1280; x+=2) g.lineTo(x, hill(x)-rand()*3);
  g.lineTo(1280,bottom); g.closePath();
  g.fillStyle = wash(0, y-height, 0, bottom, crest, base);
  g.fill();
  if (trees) {
    g.beginPath();
    for(let x=-1200;x<1200;x+=2+rand()*5){
      const h = trees*(.1 + .9*rand())*(1+.55*Math.sin(x*.082)), top = hill(x)-h;
      g.moveTo(x-h*.24,top+h*1.35);g.lineTo(x,top);g.lineTo(x+h*.24,top+h*1.35);
    }
    g.fillStyle=crest;g.fill();
  }
}

export function haze({g,glow}, seed, y, opacity, color) {
  const rand = dice(seed);
  g.save();
  g.translate(0, y);
  g.scale(1, .125);
  for(let i=0;i<36;i++) glow(rand()*2400-1200, rand()*330-170, 50+rand()*420, color, opacity*rand());
  g.restore();
}

// Individual panes receive different amounts of light. The roofline uses
// upturned eaves, a ridge cap, exposed beams, tiles and a recessed gallery.
export function hall(pen, x, y, scale, colors, seed, light) {
  const {g, box, line, path, wash} = pen;
  const [roof,wall,rim] = colors;
  const rand = dice(seed);
  g.save();
  g.translate(x,y);
  g.scale(scale,scale);
  box(-106,-94,212,93,wall);
  for(let k=-5;k<=5;k++) {
    box(k*18-7,-77,14,51,rand()<light?'#ffb358':roof);
    line([k*18,-77,k*18,-26],wall,1.6);
  }
  for(let k=-3;k<=3;k++)box(k*33-3,-96,6,99,wall,0,rim,1);
  for(let k=0;k<3;k++)box(-115-4*k,-17+6*k,230+8*k,5,roof);
  box(-123,-100,246,15,roof,1,rim,2);
  path('M-159-121 Q-107-105-86-159 H86 Q107-105 159-121 L130-99 H-130Z',wash(0,-159,0,-99,rim,roof,roof),roof,3);
  for(let k=-13;k<=13;k++)line([k*6.5,-153,k*9.7,-106],rim,1.15);
  line([-99,-166,-89,-157,89,-157,99,-166],roof,6);
  line([-149,-112,-126,-106,126,-106,149,-112],rim,3);
  for(const s of [-1,1])path('M'+s*159+' -121l'+s*6+' -15 -2 14 -12 6Z',roof);
  g.restore();
}

export function shimmer({g}, seed, x, y, width, length, color, count, t) {
  const rand = dice(seed);
  for (let band = 1; band <= 3; band++) {
    g.beginPath();
    for (let j = 0; j < count; j++) {
      const depth = rand(), p = t*(.65 + rand()) + j*8.3;
      const a = x + width*(rand()+rand()-1)*(.32+depth) + Math.cos(p)*6;
      const b = y + length*depth + Math.sin(p)*depth*2;
      const l = (.3 + depth) * (1 + 18*rand()) * (1+.36*Math.sin(p+.64));
      g.moveTo(a-l, b);g.lineTo(a+l,b+.28*Math.sin(p));
    }
    g.strokeStyle=color;
    g.lineWidth=band*.76;
    g.stroke();
  }
}

export function shafts({g, path, wash}, x, y, h, slope, widths) {
  const paint = wash(0,y,0,y+h,'#ffdf9825','#ffe9a410','#ffdab400');
  for(const [offset,w] of widths) {
    g.save();
    g.translate(x+offset,0);
    path('M0 '+y+'h'+w+'l'+(slope+w*.38)+' '+h+'h-'+w*1.38+'Z',paint);
    g.restore();
  }
}
