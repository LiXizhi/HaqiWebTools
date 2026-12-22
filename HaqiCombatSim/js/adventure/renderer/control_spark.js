// The same silhouette appears at the poisoned lake and on the last ring.
// Use the presentation snapshot so the shell opens at impact, not on input.
export function sparkProtected(unit,status){
    return unit.template?.controlSpark&&(status?
        status.some(icon=>icon.stackKey==='ward:45:false'):unit.wards?.some(w=>w.id===45));
}

export function drawControlSpark(c,time,scale,protectedNow){
    c.save();
    c.scale(scale,scale);
    c.translate(0,-49+Math.sin(time*2.8)*3);
    const glow=c.createRadialGradient(0,0,12,0,0,52);
    glow.addColorStop(0,'#ff8626ee');
    glow.addColorStop(1,'#ff481000');
    c.fillStyle=glow;
    c.fillRect(-52,-52,104,104);
    const fire=c.createLinearGradient(0,-29,0,26);
    fire.addColorStop(0,'#fff487');
    fire.addColorStop(.45,'#ff9b21');
    fire.addColorStop(1,'#da2340');
    c.lineJoin='round';
    c.lineWidth=3;
    c.strokeStyle='#721939';
    c.fillStyle=fire;
    c.beginPath();
    c.moveTo(-17,23);
    c.bezierCurveTo(-32,12,-25,-5,-28,-14);
    c.quadraticCurveTo(-19,-12,-15,-3);
    c.bezierCurveTo(-20,-19,5,-23,-3+4*Math.sin(time*4),-38);
    c.bezierCurveTo(13,-32,20,-18,17,-4);
    c.quadraticCurveTo(25,-8,25,-17);
    c.bezierCurveTo(35,7,23,33,0,30);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.ellipse(0,6,20,15,0,0,Math.PI*2);
    c.fillStyle='#4f1940';
    c.fill();
    c.fillStyle='#fff3aa';
    for(const sign of [-1,1]){
        c.beginPath();
        c.ellipse(sign*9,5,4,7,sign*.65,0,Math.PI*2);
        c.fill();
    }
    for(let i=0;i<3;i++){
        const phase=time*2+i*2*Math.PI/3;
        c.beginPath();
        c.arc(Math.cos(phase)*32,Math.sin(phase)*31,2.8,0,Math.PI*2);
        c.fill();
    }
    if(protectedNow){
        c.beginPath();
        c.moveTo(0,-45);
        c.lineTo(39,-30);
        c.bezierCurveTo(41,14,33,32,0,45);
        c.bezierCurveTo(-33,32,-41,14,-39,-30);
        c.closePath();
        c.fillStyle='#5eeeff30';
        c.fill();
        c.strokeStyle='#115279';
        c.lineWidth=7;
        c.stroke();
        c.strokeStyle='#a7fcff';
        c.lineWidth=3.5;
        c.stroke();
    }
    c.restore();
}
