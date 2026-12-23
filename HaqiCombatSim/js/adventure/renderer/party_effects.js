import {PARTY_AMOUNT_MS} from '../../battle_party_presentation_core.js';
import {impactSource, signedImpact} from '../presenters/party_hits.js';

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

// Work in CSS pixels. The open-world camera can be much smaller than
// the battle canvas, particularly in landscape on a phone.
export function placeImpact({x,y,side,gap,w,h},width,height,occupied){
    const left=side==='near'?-1:1;
    const top=Math.min(84,height*.22), bottom=height-h-8;
    let best, cost=Infinity;
    for(const step of [0,-1,1,-2,2,-3,3,-4,4]){
        for(const sign of [left,-left]){
            const bx=sign>0?x+gap:x-gap-w;
            const by=Math.min(bottom,Math.max(top,y-h/2+step*(h+4)));
            if(bx<4||bx+w>width-4)continue;
            const box={x:bx,y:by,w,h};
            let score=Math.abs(by+h/2-y)+(sign===left?0:2*h+10);
            for(const r of occupied){
                if(bx<r.x+r.w+3&&bx+w+3>r.x&&by<r.y+r.h+3&&by+h+3>r.y)score+=r.penalty??10000;
            }
            if(score<cost){cost=score;best=box;}
            if(!score)return box;
        }
    }
    return best;
}

export function drawPartyAmounts(c,rows,positions,now,battle,reduced,view,bubbles=[]) {
    if(!rows.length)return [];
    // Report only the labels actually painted, in canvas CSS pixels. Speech
    // is positioned after this pass and must not cover hits or healing.
    const painted=[];
    const {x=0,y=0,scale=1,width,height}=view;
    const small=height<=450||width<=650;
    const h=small?25:32;
    const occupied=bubbles.map(b=>({x:(b.x-x)*scale,y:(b.y-y)*scale,w:b.w*scale,h:b.h*scale,penalty:500}));
    for(const at of Object.values(positions)){
        occupied.push({x:(at.x-x-33)*scale,y:(at.y-y-71)*scale,w:66*scale,h:107*scale,penalty:160});
    }
    const font='"PingFang SC","Microsoft YaHei",sans-serif';
    c.save();
    c.translate(x,y);
    c.scale(1/scale,1/scale);
    c.textAlign='left';
    c.textBaseline='middle';
    // New hits stay closest to their target. Keep earlier numbers in
    // separate rows, including ticks that follow the initial hit by one frame.
    for(let i=rows.length-1;i>=0;i--){
        const row=rows[i],at=positions[row.target],unit=battle.unitsById[row.target];
        if(!at||!unit)continue;
        const age=Math.max(0,now-row.start);
        const ax=(at.x-x)*scale,ay=(at.y-y-33*(at.scale||1))*scale;
        if(ax<0||ax>width||ay<0||ay>height)continue;
        const credit=impactSource(battle,row);
        const number=signedImpact(row);
        const tone=row.heal?'#abffbd':row.amount===0?'#d5e6fa':row.critical?'#ffac75':'#ffe89c';
        const labelFont='600 '+(small?11:14)+'px '+font;
        const digitFont='900 '+(small?17:22)+'px '+font;
        c.font=labelFont;
        const labelWidth=Math.min(small?57:94,Math.ceil(c.measureText(credit).width));
        c.font=digitFont;
        const w=labelWidth+Math.ceil(c.measureText(number).width)+22;
        const gap=Math.max(21,Math.min(60,42*scale));
        const box=placeImpact({x:ax,y:ay,side:unit.side,gap,w,h},width,height,occupied);
        if(!box)continue;
        occupied.push(box);
        painted.push({x:box.x,y:box.y,width:w,height:h});
        const right=box.x>ax,edge=right?box.x:box.x+w;
        const cy=box.y+h/2;
        c.save();
        if(!reduced)c.globalAlpha*=Math.min(1,Math.max(0,(PARTY_AMOUNT_MS-age)/225));
        c.lineWidth=1.5;
        c.strokeStyle=tone;
        c.beginPath();c.moveTo(ax+(right?1:-1)*(gap-10),ay);c.lineTo(edge,cy);c.stroke();
        c.fillStyle=row.heal?'#103e34f5':'#302238f5';
        c.beginPath();c.roundRect(box.x,box.y,w,h,9);
        c.fill();c.stroke();
        c.font=labelFont;c.fillStyle='#fffdf1';
        if(labelWidth)c.fillText(credit,box.x+8,cy+1,labelWidth);
        c.font=digitFont;c.fillStyle=tone;
        c.fillText(number,box.x+labelWidth+14,cy+1);
        c.restore();
    }
    c.restore();
    return painted;
}
