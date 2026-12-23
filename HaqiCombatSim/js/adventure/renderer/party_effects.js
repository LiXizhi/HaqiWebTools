import {PARTY_AMOUNT_MS} from '../../battle_party_presentation_core.js';
import {impactSource, signedImpact} from '../presenters/party_hits.js';
import {
    TAU,
    clamp,
    easeOutCubic,
    resolveGroundAspect,
    sampleArcPoint,
    drawSoftGlow,
    drawGroundShadow,
    drawCurvedSpriteAlongArc,
    drawEnergyRibbon,
    drawHelicalFlightStrands,
    drawLaunchMuzzleFlash,
    drawSchoolProjectileHead,
    drawFlightWakeParticles,
    drawImpactShockwave,
    drawSchoolBurstParticles,
} from '../../spell_vfx_primitives.js';

// The arc follows projected actor positions as the world camera moves.
export function drawPartyArc(c,{from,to,progress:p,targets,visualScale=1,reducedMotion,camera=null,worldFrom=null,worldTo=null,worldTargets=null,school=null,painterly=null},spec,impact){
    if(!from||!to)return;
    const ends=spec.area&&targets?.length?targets:[to];
    const wEnds=spec.area&&worldTargets?.length?worldTargets:[worldTo];
    const [color,light,shade]=spec.palette;
    const scale=visualScale;
    const aspect=resolveGroundAspect(camera,.46);
    const elem=school||spec.school||'balance';
    const art=painterly?.schoolArt?.(elem)||null;
    if(!art&&painterly?.ensureSchool)void painterly.ensureSchool(elem);
    const origin={x:from.x,y:from.y-48*scale};
    const windup=.18;
    const rawQ=clamp((p-windup)/Math.max(.01,impact-windup));
    const q=clamp(rawQ*.86+easeOutCubic(rawQ)*.14);
    const fade=Math.min(1,p*10,(1-p)*4.5);
    c.save();
    c.globalAlpha*=fade;
    c.lineCap='round';
    if(p<windup){
        const w=clamp(p/windup);
        drawSoftGlow(c,from.x,from.y,36*scale*(.5+w*.5),color,.32*w,aspect);
        drawSoftGlow(c,origin.x,origin.y,26*scale*(.4+w*.6),light,.55*w,1);
        if(!reducedMotion){
            drawSchoolProjectileHead(c,origin.x,origin.y,Math.atan2((ends[0]?.y??from.y)-from.y,(ends[0]?.x??from.x)-from.x),11*scale*w,{school:elem,palette:spec.palette,phase:p*14,alpha:w});
        }
        c.restore();
        return;
    }
    for(let idx=0;idx<ends.length;idx++){
        const end=ends[idx];
        if(!end)continue;
        const bodyEnd={x:end.x,y:end.y-45*scale};
        const wEnd=wEnds[idx]??worldTo;
        const pointAt=t=>sampleArcPoint({t,from,to:end,bodyFrom:origin,bodyTo:bodyEnd,arcHeight:58*scale,lateral:(idx-(ends.length-1)/2)*18*scale,camera,worldFrom,worldTo:wEnd});
        if(p<impact){
            const head=pointAt(q),prev=pointAt(Math.max(0,q-.06));
            const tangent=Math.atan2(head.y-prev.y,head.x-prev.x);
            if(!reducedMotion){
                if(idx===0&&rawQ<.36){
                    drawLaunchMuzzleFlash(c,origin.x,origin.y,Math.atan2(bodyEnd.y-origin.y,bodyEnd.x-origin.x),rawQ/.36,{palette:spec.palette,school:elem,radius:36*scale,scale});
                }
                // Soft dark ground shadow & colored floor reflection racing across the sunlit stone disk
                drawGroundShadow(c,head.groundX,head.groundY,18*scale*head.groundScale,18*scale*aspect*head.groundScale,head.altitudeFactor,.44);
                drawSoftGlow(c,head.groundX,head.groundY,32*scale*head.groundScale,color,.32,aspect);
                drawHelicalFlightStrands(c,pointAt,q,{palette:spec.palette,school:elem,radius:14*scale,scale,alpha:.76,pass:'back'});
                const pts=[];
                for(let k=11;k>=0;k--){const sv=q-k*.044;if(sv>=0)pts.push(pointAt(sv));}
                if(pts.length>=2){
                    drawEnergyRibbon(c,pts,{primary:color,light,dark:shade,school:elem,headWidth:11*scale,alpha:.82,coreRatio:.38});
                }
                drawFlightWakeParticles(c,pointAt,q,{school:elem,palette:spec.palette,scale,seed:idx*31+7,count:12,spread:13});
            }else{
                drawGroundShadow(c,head.groundX,head.groundY,14*scale*head.groundScale,14*scale*aspect*head.groundScale,head.altitudeFactor,.28);
            }
            if(art?.image&&art?.row?.release){
                // Actual curved, undulating hand-painted fireball/ice-lance/lightning-spear/leaf/ghost!
                const rect=art.row.release,ratio=rect[2]/rect[3];
                const len=104*scale,thick=len/Math.max(.9,ratio);
                drawCurvedSpriteAlongArc(c,art.image,rect,pointAt,q,{length:len,thickness:thick,trailSpan:reducedMotion?.18:.36,phase:reducedMotion?0:p*8+idx,alpha:1,waveAmp:reducedMotion?0:4.5*scale,maxWidth:220*scale});
            }else{
                drawSchoolProjectileHead(c,head.x,head.y,tangent,14.5*scale*(head.scale||1),{school:elem,palette:spec.palette,phase:reducedMotion?0:p*12+idx});
            }
            if(!reducedMotion)drawHelicalFlightStrands(c,pointAt,q,{palette:spec.palette,school:elem,radius:14*scale,scale,alpha:.86,pass:'front'});
        }else{
            const bloom=clamp((p-impact)/Math.max(.01,1-impact));
            const bx=pointAt(1).x,by=pointAt(1).y;
            if(!reducedMotion&&bloom>0){
                drawImpactShockwave(c,{x:bx,y:by,groundY:end.y,radius:44*scale,hit:bloom,palette:spec.palette,scale,aspect,school:elem,seed:idx*19+3,camera,worldTarget:wEnd});
                drawSchoolBurstParticles(c,{x:bx,y:by,groundY:end.y,radius:54*scale,hit:bloom,school:elem,palette:spec.palette,scale,seed:idx*19+3,count:16,aspect});
            }
            const pop=easeOutCubic(bloom);
            if(art?.image&&art?.row?.impact){
                const rect=art.row.impact,ratio=rect[2]/rect[3];
                const sz=(64+42*pop)*scale,w=ratio>=1?sz:sz*ratio,h=ratio>=1?sz/ratio:sz;
                c.save();c.globalAlpha*=1-bloom*.75;c.translate(bx,by);
                c.drawImage(art.image,...rect,-w/2,-h/2,w,h);
                c.restore();
            }else{
                drawSoftGlow(c,bx,by,(24+28*pop)*scale,color,1-bloom*.75,1);
                drawSoftGlow(c,bx,by,(14+14*pop)*scale,light,1-bloom*.65,1);
            }
        }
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
