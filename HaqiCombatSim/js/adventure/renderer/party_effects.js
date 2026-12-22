// The arc follows projected actor positions as the world camera moves.
export function drawPartyArc(c,{from,to,progress:p,targets,visualScale=1,reducedMotion},spec,impact){
    if(!from||!to)return;
    const ends=spec.area&&targets?.length?targets:[to];
    const [color,light,shade]=spec.palette;
    const scale=visualScale;
    const origin={x:from.x,y:from.y-48*scale};
    const q=Math.min(1,p/impact);
    const fade=Math.min(1,p*8,(1-p)*4);
    c.save();
    c.globalAlpha*=fade;
    c.lineCap='round';
    for(const end of ends){
        if(!end)continue;
        const x=end.x,y=end.y-45*scale;
        const at=t=>[origin.x+(x-origin.x)*t,origin.y+(y-origin.y)*t-35*scale*Math.sin(t*Math.PI)];
        if(!reducedMotion&&p<impact){
            for(const [size,ink] of [[9,shade],[6,color],[2,light]]){
                c.beginPath();c.lineWidth=size*scale;c.strokeStyle=ink;
                for(let k=0;k<=10;k++){
                    const [ax,ay]=at(Math.max(0,q-(10-k)*.026));
                    if(k===0)c.moveTo(ax,ay);else c.lineTo(ax,ay);
                }
                c.stroke();
            }
        }
        const [bx,by]=reducedMotion?[x,y]:at(q);
        const bloom=reducedMotion?0:Math.max(0,(p-impact)/(1-impact));
        c.save();c.translate(bx,by);c.scale(scale,scale);
        c.beginPath();c.arc(0,0,12+27*bloom,0,2*Math.PI);
        c.strokeStyle=color;c.lineWidth=3;c.stroke();
        c.fillStyle=light;c.strokeStyle=shade;c.lineWidth=1.5;
        c.beginPath();
        for(let i=0;i<8;i++){
            const a=i*Math.PI/4,r=i%2?4:14+10*bloom;
            c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
        }
        c.closePath();c.fill();c.stroke();c.restore();
    }
    c.restore();
}

export function drawPartyAmounts(c,rows,positions,now,text,reduced) {
    for(const [i,row] of rows.entries()){
        const at=positions[row.target];
        if(!at)continue;
        const t=Math.min(1,Math.max(0,(now-row.start)/850));
        const above=rows.slice(i+1).filter(other=>other.target===row.target).length;
        c.save();c.globalAlpha*=Math.min(1,(1-t)*3);
        const label=(row.heal?'+':'−')+row.amount+(row.critical?' 暴击':'');
        text(c,label,at.x,at.y-88-24*above-(reduced?0:32*t),24,row.heal?'#adf8a0':'#fff0b4');
        c.restore();
    }
}
