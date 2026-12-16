const colors = {
    picnic:['#ffc133','#fff198'],
    school:['#b280ff','#f4d6ff'],
    beach:['#09e1dc','#bffffe'],
    party:['#ff71a8','#ffdbfb'],
};

function glint(ctx,x,y,radius,tint) {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(x,y-radius);
    for (let i=1;i<8;i++) {
        const a = i*Math.PI/4;
        const r = i%2 ? radius*.34 : radius;
        ctx.lineTo(x+Math.sin(a)*r,y-Math.cos(a)*r);
    }
    ctx.closePath();
    ctx.fill();
}

// Local cosmetic rendered between the ground and the actors. Forget sampled
// footsteps on a teleport, a long pause, a map change or removing the charm.
export function createCourierEffect() {
    let steps = [], previous, world, charm, sequence=0;
    function clear() { steps=[];previous=world=charm=null;sequence=0; }
    function draw(ctx, scene, point, time, id, reduced) {
        const palette = colors[id];
        if (!palette) { if (charm) clear(); return; }
        const {x,y}=point;
        if (world!==scene || charm!==id || (previous && (time-previous.time>900 || Math.hypot(x-previous.x,y-previous.y)>96))) clear();
        world=scene;
        charm=id;
        if (!previous) previous={x,y,time};
        if (!reduced && Math.hypot(x-previous.x,y-previous.y)>15) {
            steps.push({...previous, n:sequence++});
            previous={x,y,time};
        } else if (reduced || !steps.length) previous.time=time;
        while (steps.length && (steps.length>18 || time-steps[0].time>860)) steps.shift();
        const [tint,light]=palette;
        ctx.save();
        ctx.shadowColor=tint;
        ctx.shadowBlur=reduced?0:10;
        if (!reduced) {
            for (const p of steps) {
                const t=Math.max(0,(time-p.time)/860);
                ctx.globalAlpha=1-t;
                const dx=Math.cos(p.n*2.7)*12, dy=Math.sin(p.n*2.7)*8;
                glint(ctx,p.x+dx,p.y+dy-20*t,11*(1-t),tint);
                glint(ctx,p.x+dx,p.y+dy-20*t,6*(1-t),'#fffddd');
                glint(ctx,p.x-dx,p.y-dy-22*t,4*(1-t),light);
            }
        }
        ctx.globalAlpha=.94;
        const phase=reduced ? .36 : time*.00165;
        for (let i=0;i<4;i++) {
            const angle=phase+i*Math.PI/2;
            const u=x+Math.cos(angle)*37, v=y-4+Math.sin(angle)*13;
            glint(ctx,u,v,i%2?8:11,tint);
            glint(ctx,u,v,i%2?4:6,light);
        }
        ctx.restore();
    }
    return {draw,clear};
}
