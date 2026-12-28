// Drawing primitives. Coordinates, paths, colours and transforms only come
// from the illustrations in this directory. ~ is an instance-local id prefix.
export const ink='#493653', sun='#ffc351', milk='#fff5c3';
export const repeat=(count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('');
export const group=(transform,content,attrs='')=>`<g transform="${transform}" ${attrs}>${content}</g>`;
export const at=(x,y,content,k=1,turn=0)=>group(`translate(${x} ${y}) rotate(${turn}) scale(${k})`,content);
const paint=(c,s,w)=>`fill="${c}"${s?` stroke="${s}" stroke-width="${w}"`:''}`;
export const path=(d,c='none',s,w=1.4)=>`<path d="${d}" ${paint(c,s,w)}/>`;
export const line=(d,c=ink,w=1.4)=>path(d,'none',c,w);
export const oval=(x,y,a,b,c,s,w=1.4)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" ${paint(c,s,w)}/>`;
export const dot=(x,y,r,c,s,w)=>oval(x,y,r,r,c,s,w);
export const rect=(x,y,a,b,r,c,s,w=1.4)=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${r}" ${paint(c,s,w)}/>`;
export const shine=(x,y,k=1,c=milk)=>at(x,y,path('M0 -7Q1 -1 5 0Q1 1 0 7Q-1 1 -5 0Q-1 -1 0 -7',c),k);
export const pulse=(s,delay=0,kind='twinkle')=>`<g class="tide-${kind}" style="animation-delay:-${delay}s">${s}</g>`;
export const glow=(x,y,r)=>dot(x,y,r,'url(#~glow)');
export const goldStar=(x,y,k)=>at(x,y,path('M0 -10L3 -3L10 -2L5 3L6 10L0 6L-6 10L-5 3L-10 -2L-3 -3Z',sun,ink,1.6)+
    path('M0 -8L1 -1L-7 -1L-2 -2',milk),k);
export const lamp=(x,y,k=1)=>at(x,y,glow(0,0,22)+rect(-5,-7,10,14,3,'#fa8336',ink)+
    rect(-3,-5,6,9,2,'#fff087')+line('M-5 -7H5M-4 7H4M0 7V10',ink,2)+line('M0 -3V1',milk,2),k);
export const bubble=(x,y,k)=>at(x,y,dot(0,0,8,'#98ffff59','#e1ffff',1)+line('M-5 0Q-5 -5 0 -5','#fff',2)+dot(4,3,1.2,'#fff'),k);
export const bloom=(x,y,c,k=1)=>at(x,y,repeat(5,i=>group(`rotate(${i*72})`,dot(0,-4,3.3,c)))+
    dot(0,0,3,sun,'#da6f33',.8)+dot(-.5,-1,1,milk),k);
export const letter=(x,y,k,turn=0)=>at(x,y,rect(-12,-7,24,15,2,'#ffe1a6',ink,1.6)+
    path('M-11 -6L0 3L11 -6',milk,ink)+dot(0,2,3,'#ed5563','#963747',1)+dot(-1,1,1,'#ffcca3'),k,turn);
export const note=(x,y,k,c=ink)=>at(x,y,oval(-2,6,5,3.5,c)+path('M1 6V-13Q12 -11 9 -2Q8 -9 3 -7V6',c),k,12);
export const plane=(x,y,k,turn)=>at(x,y,path('M-17 -6L19 -8L-2 13L-4 4Z','#fffbd5',ink,1.7)+
    path('M-4 4L16 -7L1 3L-2 12Z','#ee9742',ink,1)+line('M-3 4L-6 12L-1 8',ink,1.2),k,turn);
