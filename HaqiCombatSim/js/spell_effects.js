// Canvas presentation. All card choices/timing/art references live in spell-effects.json.
import { effectParticles, spellEffect } from './spell_effects_core.js';
import { spellChoreography, subjectPose } from './spell_choreography_core.js';
import { cachedRunePath } from './spell_render_cache.js';
import {
    TAU,
    clamp,
    easeOutCubic,
    seedInt,
    schoolDeep,
    resolveGroundAspect,
    sampleArcPoint,
    drawSoftGlow,
    drawGroundShadow,
    drawCurvedSpriteAlongArc,
    drawEnergyRibbon,
    drawHelicalFlightStrands,
    drawLaunchMuzzleFlash,
    drawSchoolProjectileHead,
    drawBranchingLightning,
    drawImpactShockwave,
    drawSchoolBurstParticles,
    drawFlightWakeParticles,
    drawOrbiting3DRings,
    drawScatteredLightRays,
    drawGroundCracks,
    drawImpactDebris,
    drawSparkleField,
    drawGroundElementalTrail,
    drawCastLightPillar,
    drawCrescentShockFronts,
    drawVolumetricSmokePlume,
    drawBouncingSparks,
    drawFacetedCrystals,
    drawVoidSphere,
    drawSunIrisPillar,
} from './spell_vfx_primitives.js';

function disc(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU);c.fill();}
function line(c,points,color,width=2){c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function rune(c,x,y,r,t,color,aspect=.44){
    const path=cachedRunePath();
    c.save();c.translate(x,y);c.scale(1,aspect);c.rotate(t*TAU*.3);c.strokeStyle=color;
    if(path){c.scale(r,r);c.lineWidth=2.4/r;c.stroke(path);}
    else {c.lineWidth=2.4;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.beginPath();c.arc(0,0,r*.8,0,TAU);c.stroke();for(let i=0;i<10;i++){c.save();c.rotate(i*TAU/10);c.strokeRect(r*.87,-3,6,6);c.restore();}c.beginPath();for(let i=0;i<=5;i++){const a=i*TAU*2/5;c.lineTo(Math.cos(a)*r*.75,Math.sin(a)*r*.75);}c.stroke();}
    c.restore();
}
function shard(c,x,y,size,angle,color,outline='#142438'){c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=color;c.beginPath();c.moveTo(0,-size*2.4);c.lineTo(size*.55,0);c.lineTo(0,size*.7);c.lineTo(-size*.55,0);c.closePath();c.fill();c.strokeStyle=outline;c.lineWidth=1.1;c.stroke();c.restore();}
// Faceted masses and blades are silhouettes, not oversized arrow-shaped particles.
function rock(c,x,y,r,rotation,palette) {
    const [primary,light,dark]=palette;c.save();c.translate(x,y);c.rotate(rotation);
    const points=Array.from({length:9},(_,i)=>{const a=i*TAU/9,rr=r*(.82+.16*Math.sin(i*9+1));return [Math.cos(a)*rr,Math.sin(a)*rr];});
    for(let i=0;i<points.length;i++){c.fillStyle=[dark,primary,light,primary,dark][i%5];c.beginPath();c.moveTo(-r*.18,-r*.22);c.lineTo(...points[i]);c.lineTo(...points[(i+1)%points.length]);c.closePath();c.fill();}
    c.shadowBlur=0;line(c,[...points,points[0]],dark,2);line(c,[...points,points[0]],light,1);line(c,[points[6],[-r*.18,-r*.22],points[2]],light+'cc',1);c.restore();
}
function sword(c,x,y,size,angle,palette) {
    const [primary,light,dark]=palette;c.save();c.translate(x,y);c.rotate(angle);
    // Crisp dark rim for bright-arena silhouette readability
    c.fillStyle=dark;c.beginPath();c.moveTo(size*1.74,0);c.lineTo(size*.68,-size*.28);c.lineTo(-size*.78,-size*.24);c.lineTo(-size*.78,size*.24);c.lineTo(size*.68,size*.28);c.closePath();c.fill();
    c.fillStyle=primary;c.beginPath();c.moveTo(size*1.6,0);c.lineTo(size*.65,-size*.20);c.lineTo(-size*.7,-size*.17);c.lineTo(-size*.7,size*.17);c.lineTo(size*.65,size*.20);c.closePath();c.fill();
    c.fillStyle=light;c.beginPath();c.moveTo(size*1.6,0);c.lineTo(-size*.7,0);c.lineTo(-size*.7,-size*.17);c.lineTo(size*.65,-size*.20);c.closePath();c.fill();
    line(c,[[-size*.8,-size*.44],[-size*.68,0],[-size*.8,size*.44]],dark,3.4);
    line(c,[[-size*.8,-size*.42],[-size*.68,0],[-size*.8,size*.42]],light,1.8);
    line(c,[[-size*.7,0],[-size*1.12,0]],dark,4.5);disc(c,-size*1.15,0,2.5,light);c.restore();
}
function mist(c,x,y,r,color,alpha) {
    c.save();c.globalAlpha*=alpha;c.shadowBlur=0;
    const g=c.createRadialGradient?.(x,y,0,x,y,Math.max(1,r));
    if(g?.addColorStop){g.addColorStop(0,color);g.addColorStop(1,color+'00');disc(c,x,y,r,g);}
    else disc(c,x,y,r,color);
    c.restore();
}
// One persistent arena-sized ring; drawn behind actors so hits never change its depth.
export function drawArenaEnvironment(c,{palette,center,radius,aspect=.54,time=0,reducedMotion=false,strength=1}){
    if(!center||!(radius>0)||strength<=0)return;
    const [primary,light,dark]=palette,rotation=reducedMotion?0:time*.22;
    c.save();c.translate(center.x,center.y);c.scale(1,aspect);c.rotate(rotation);
    c.globalAlpha*=strength;c.shadowColor=primary;c.shadowBlur=12;
    c.strokeStyle=primary;c.lineWidth=8;c.beginPath();c.arc(0,0,radius,0,TAU);c.stroke();
    c.shadowBlur=0;c.strokeStyle=dark||primary;c.lineWidth=2.6;
    c.beginPath();c.arc(0,0,radius*1.045,0,TAU);c.stroke();
    c.strokeStyle=light;c.lineWidth=1.8;
    for(const factor of [.96,1.035]){c.beginPath();c.arc(0,0,radius*factor,0,TAU);c.stroke();}
    for(let i=0;i<20;i++){
        const a=i*TAU/20;c.save();c.rotate(a);c.strokeStyle=i%2?primary:light;
        c.beginPath();c.moveTo(radius*.985,-4);c.lineTo(radius*1.065,0);c.lineTo(radius*.985,4);c.stroke();
        c.beginPath();c.arc(0,0,radius*1.065,.035,.20);c.stroke();c.restore();
    }
    if(!reducedMotion){
        c.fillStyle=light;c.beginPath();
        for(let i=0;i<10;i++){
            const a=i*TAU/10-time*.35,rr=radius*1.01;
            const px=Math.cos(a)*rr,py=Math.sin(a)*rr;
            c.moveTo(px+4.5,py);c.arc(px,py,4.5,0,TAU);
        }
        c.fill();
    }
    c.restore();
}
function discs(c,color,items){
    c.fillStyle=color;c.beginPath();
    for(const [x,y,r] of items){const rr=Math.max(.1,r);c.moveTo(x+rr,y);c.arc(x,y,rr,0,TAU);}
    c.fill();
}
function supportEffect(c,kind,{a,b,to,center,radius,scale,p,palette,particles,assets,aspect=.46,school='balance'}) {
    const [primary,light,dark]=palette,r=radius,fade=Math.sin(p*Math.PI),ground=to.y;
    const ink=dark||schoolDeep(school,palette);
    c.save();c.globalAlpha*=fade;
    if(['absorb','reflect'].includes(kind)) {
        drawSoftGlow(c,b.x,ground,r*1.08,primary,.36,aspect);
        drawOrbiting3DRings(c,b.x,b.y,r*.88,p,palette,{aspect:aspect*.9,scale,rings:2,nodesPerRing:6,alpha:.92,school});
        c.fillStyle=primary+'30';c.strokeStyle=ink;c.lineWidth=4.5*scale;
        c.beginPath();c.ellipse(b.x,b.y,r*.78,r*1.02,0,0,TAU);c.fill();c.stroke();
        c.strokeStyle=light;c.lineWidth=2.2*scale;c.stroke();
        for(let i=0;i<6;i++){const ang=p*2+i*TAU/6,px=b.x+Math.cos(ang)*r*.65,py=b.y+Math.sin(ang)*r*.8;c.strokeStyle=i%2?light:primary;c.beginPath();for(let j=0;j<=6;j++)c.lineTo(px+Math.cos(j*TAU/6)*r*.18,py+Math.sin(j*TAU/6)*r*.18);c.stroke();}
        if(kind==='reflect'){const q=(p*2)%1;line(c,[[b.x+r*1.3*(1-q),b.y-r*.8],[b.x+r*.5,b.y],[b.x+r*1.3*q,b.y+r*.8]],ink,6*scale);line(c,[[b.x+r*1.3*(1-q),b.y-r*.8],[b.x+r*.5,b.y],[b.x+r*1.3*q,b.y+r*.8]],light,3*scale);}
    } else if(['aura','enrage'].includes(kind)) {
        const at=kind==='aura'?(center||b):b;
        drawSoftGlow(c,at.x,at.y,r*1.55,primary,.32,aspect);
        rune(c,at.x,at.y,r*1.65,p,ink,aspect);rune(c,at.x,at.y,r*1.3,-p,light,aspect);
        drawOrbiting3DRings(c,at.x,at.y-r*.35,r*1.15,p,palette,{aspect,scale,rings:2,nodesPerRing:8,alpha:.88,school});
        discs(c,primary,particles.groups[40].map(v=>{const q=(v.phase+p)%1,ang=v.angle+p*3;return [at.x+Math.cos(ang)*r*1.45,at.y+Math.sin(ang)*r*aspect-q*r*1.6,v.size*scale];}));
    } else if(['cleanse','steal'].includes(kind)) {
        const q=clamp(p*1.3),cx=kind==='steal'?b.x+(a.x-b.x)*q:b.x,cy=kind==='steal'?b.y+(a.y-b.y)*q-Math.sin(q*Math.PI)*r*.52:b.y;
        drawOrbiting3DRings(c,cx,cy,r*(.45+p*.65),p*1.4,palette,{aspect,scale,rings:2,nodesPerRing:6,alpha:.94,school});
        for(let i=0;i<3;i++){c.strokeStyle=i%2?light:ink;c.lineWidth=2.6*scale;c.beginPath();c.arc(cx,cy,r*(.3+p*.8),p*8+i*TAU/3,p*8+i*TAU/3+1.3);c.stroke();}
        discs(c,light,particles.groups[24].map(v=>[cx+Math.cos(v.angle+p*5)*r*(1-q),cy+Math.sin(v.angle+p*5)*r*(1-q),v.size*scale]));
    } else if(kind==='stun') {
        for(let i=0;i<5;i++){const ang=i*TAU/5+p*6,x=b.x+Math.cos(ang)*r*.74,y=b.y-r*.78+Math.sin(ang)*r*.24;c.fillStyle=i%2?light:primary;c.strokeStyle=ink;c.lineWidth=1.4*scale;c.beginPath();for(let j=0;j<10;j++){const rr=(j%2?3.5:9.5)*scale;c.lineTo(x+Math.cos(j*Math.PI/5)*rr,y+Math.sin(j*Math.PI/5)*rr);}c.closePath();c.fill();c.stroke();}
        rune(c,b.x,ground,r*.65,p,primary,aspect);
    } else if(kind==='freeze') {
        drawSoftGlow(c,b.x,ground,r*1.12,primary,.38,aspect);
        for(let i=0;i<7;i++){const ang=i*TAU/7;shard(c,b.x+Math.cos(ang)*r*.65,ground+Math.sin(ang)*r*aspect*.5-r*.55,26*scale*(.3+fade),Math.cos(ang)*.3,i%2?light:primary,ink);}
        line(c,[[b.x-r*.6,b.y-r*.5],[b.x+r*.6,b.y+r*.3]],light,2.8*scale);
    } else if(kind==='stealth') {
        for(let i=0;i<6;i++){c.strokeStyle=i%2?primary:ink;c.lineWidth=3.4*scale;c.beginPath();c.ellipse(b.x,b.y+i*9*scale-r*.3,r*(.3+i*.08),r*.17,p*.3,0,Math.PI*1.6);c.stroke();}
    } else if(kind==='pips') {
        drawSoftGlow(c,b.x,ground,r*.98,'#ffcf48',.4,aspect);
        drawOrbiting3DRings(c,b.x,b.y,r*.78,p,['#ffcf48','#fff7be','#6b3e06'],{aspect,scale,rings:1,nodesPerRing:7,alpha:.92,school:'balance'});
        for(let i=0;i<7;i++){const ang=i*TAU/7+p*2,q=clamp(p*1.4-i*.035),x=b.x+Math.cos(ang)*r*(1-q),y=b.y-r+q*r;mist(c,x,y,12*scale,'#ffcf48',.8);disc(c,x,y,5.2*scale,'#6b3e06');disc(c,x,y,3.6*scale,'#fff7be');}
    } else if(['capture','pet'].includes(kind)) {
        rune(c,b.x,ground,r,p,primary,aspect);
        drawOrbiting3DRings(c,b.x,b.y,r*.85,p,palette,{aspect,scale,rings:2,nodesPerRing:6,alpha:.88,school});
        if(kind==='pet')assets.tile?.(c,'creatures',6,b.x-r*.5,ground-r,r,r);
        else {c.strokeStyle=light;c.lineWidth=2.6*scale;for(let i=0;i<5;i++){c.beginPath();c.ellipse(b.x,b.y,r*(1-p*.4),r*(.4+i*.15),i*.4,0,TAU);c.stroke();}}
    } else if(kind==='dissolve') {
        discs(c,primary,particles.groups[32].map(v=>[b.x+Math.cos(v.angle)*r*p,b.y+Math.sin(v.angle)*r*p-p*r,v.size*scale*(1-p)]));
    } else if(kind==='pass') {
        c.strokeStyle=primary;c.lineWidth=2.4*scale;c.beginPath();c.arc(b.x,b.y,r*.42,p*TAU,p*TAU+Math.PI*1.5);c.stroke();
    }
    c.restore();
}
// High-contrast batched elemental accents (no additive wash-out on sunlit stone; preserves fills < arcs * 0.65).
function elementalParticles(c,school,{a,b,radius:r,scale,p,hit,particles,palette:[primary,light,dark],friendly,echo,aspect=.46,arrive=.3}) {
    const gather=clamp(p/Math.max(.1,arrive)),at=p<arrive?a:b,group=particles.groups[echo?24:48];
    const ink=dark||schoolDeep(school);
    c.save();c.shadowBlur=0;
    // Batched pass 0 = rich dark rim, pass 1 = vivid school pigment, pass 2 = crisp highlight
    for(let layer=0;layer<2;layer++){
        c.fillStyle=layer===0?ink:primary;
        c.beginPath();
        for(let i=0;i<group.length;i++){
            if(layer===1&&(i&1)===0)continue;
            const v=group[i],q=(v.phase+p*1.35)%1,angle=v.angle+p*(school==='storm'?9.5:3.4);
            const spread=r*(p<arrive?1.45-gather*1.05:.42+q*.98);
            const x=at.x+Math.cos(angle)*spread*v.speed;
            const y=at.y+Math.sin(angle)*spread*(aspect+.14)-q*r*.68;
            const baseSz=Math.max(1,(v.size+1.2)*scale*Math.sin(q*Math.PI));
            const size=layer===0?baseSz*1.32:baseSz;
            if(school==='ice'){
                const cs=Math.cos(angle),sn=Math.sin(angle);
                c.moveTo(x+cs*size*2.2,y+sn*size*2.2);c.lineTo(x-sn*size*.7,y+cs*size*.7);
                c.lineTo(x-cs*size*1.2,y-sn*size*1.2);c.lineTo(x+sn*size*.7,y-cs*size*.7);c.closePath();
            }else if(school==='life'){
                const cs=Math.cos(angle),sn=Math.sin(angle);
                c.moveTo(x+cs*size*2,y+sn*size*2);c.lineTo(x-sn*size*.8,y+cs*size*.8);
                c.lineTo(x-cs*size*2,y-sn*size*2);c.lineTo(x+sn*size*.8,y-cs*size*.8);c.closePath();
            }else{
                c.moveTo(x+size,y);c.arc(x,y,size,0,TAU);
            }
        }
        c.globalAlpha=layer===0?.52:.92;
        c.fill();
    }
    // Bright highlight center dots batched in one fill
    c.fillStyle=light;c.globalAlpha=.95;c.beginPath();
    for(let i=0;i<group.length;i+=2){
        const v=group[i],q=(v.phase+p*1.35)%1,angle=v.angle+p*(school==='storm'?9.5:3.4);
        const spread=r*(p<arrive?1.45-gather*1.05:.42+q*.98);
        const x=at.x+Math.cos(angle)*spread*v.speed,y=at.y+Math.sin(angle)*spread*(aspect+.14)-q*r*.68;
        const size=Math.max(.7,(v.size+.8)*scale*Math.sin(q*Math.PI)*.7);
        c.moveTo(x+size,y);c.arc(x,y,size,0,TAU);
    }
    c.fill();
    if(school==='fire'||school==='storm'){
        c.globalAlpha=.78;c.strokeStyle=school==='storm'?light:primary;c.lineWidth=1.8*scale;
        c.beginPath();
        for(let i=0;i<group.length;i+=3){
            const v=group[i],q=(v.phase+p*1.35)%1,angle=v.angle+p*(school==='storm'?9.5:3.4);
            const spread=r*(p<arrive?1.45-gather*1.05:.42+q*.98);
            const x=at.x+Math.cos(angle)*spread*v.speed,y=at.y+Math.sin(angle)*spread*(aspect+.14)-q*r*.68;
            const sz=(v.size+1)*scale;
            if(school==='fire'){c.moveTo(x,y+sz*3.4);c.lineTo(x+Math.sin(angle)*sz,y);}
            else{c.moveTo(x-sz*2,y+sz);c.lineTo(x,y-sz);c.lineTo(x+sz,y+sz*.5);c.lineTo(x+sz*3,y-sz*2);}
        }
        c.stroke();
    }
    if(p<.32){
        c.globalAlpha=.88;
        for(let i=0;i<3;i++){c.strokeStyle=i%2?light:ink;c.lineWidth=2.2*scale;c.beginPath();c.ellipse(a.x,a.y,r*(1.35-gather*.55),r*aspect*1.15,i*.7,p*12+i*2,p*12+i*2+1.8);c.stroke();}
    }
    if(hit>0&&!friendly){
        c.globalAlpha=1-hit;c.strokeStyle=ink;c.lineWidth=3.6*scale;c.beginPath();
        for(let i=0;i<10;i++){const angle=i*TAU/10,inner=r*(.2+hit),outer=inner+r*.4*(1-hit);c.moveTo(b.x+Math.cos(angle)*inner,b.y+Math.sin(angle)*inner*.6);c.lineTo(b.x+Math.cos(angle)*outer,b.y+Math.sin(angle)*outer*.6);}
        c.stroke();
        c.strokeStyle=light;c.lineWidth=1.8*scale;c.stroke();
    }
    c.restore();
}
// Zero-pip quick attack: dazzling 3-stage 2.5D bullet (前摇聚能散射光 -> 子弹带地痕跨阵飞行 -> 地裂碎石、尘雾与弹跳火星爆发).
// Uses ONLY arc/ellipse/filled paths & radial gradients (zero drawImage/fillRect/stroke).
function drawQuickAttack(c,{caster,from,to,b,radius,scale,p,impact,palette,school,particles,failed,reducedMotion,enchanted,aspect,camera,worldFrom,worldTo,seed=0,layer='both'}){
    const drawBack=layer!=='front';
    const drawFront=layer!=='back';
    const [primary,light,dark]=palette;
    const windup=.18,dir=b.x>=caster.x?1:-1;
    const launchOrigin={x:caster.x+dir*18*scale,y:caster.y};
    const launchGround={x:from.x+dir*18*scale,y:from.y,scale:from.scale??1};
    const rawFlight=clamp((p-windup)/Math.max(.01,impact-windup));
    const hit=clamp((p-impact)/Math.max(.01,1-impact));
    const coreColor=enchanted?'#fff8c8':light;
    const auraColor=enchanted?'#ffcf48':primary;
    const rimColor=enchanted?'#8a520a':(dark||schoolDeep(school,palette));
    const activePal=[auraColor,coreColor,rimColor];
    const eq=clamp(rawFlight*.85+easeOutCubic(rawFlight)*.15);
    const pointAt=t=>sampleArcPoint({t,from:launchGround,to,bodyFrom:launchOrigin,bodyTo:b,arcHeight:reducedMotion?28*scale:58*scale,lateral:reducedMotion?0:12*scale,camera,worldFrom,worldTo});
    c.globalAlpha=Math.min(1,p*12,(1-p)*8);c.shadowBlur=0;
    if(!failed&&p<windup){
        const w=clamp(p/windup);
        const orbR=(4.5+9*easeOutCubic(w))*scale;
        if(!reducedMotion&&drawBack){
            c.save();c.globalAlpha*=.38*w;c.fillStyle=auraColor;
            c.beginPath();c.ellipse(from.x,from.y,30*scale*(.5+w*.55),30*scale*(.5+w*.55)*aspect,0,0,TAU);c.fill();c.restore();
        }
        if(drawFront){
            if(!reducedMotion){
                drawSoftGlow(c,launchOrigin.x,launchOrigin.y,orbR*2.8,auraColor,.52*w,1);
                if(w>.35){
                    drawScatteredLightRays(c,launchOrigin.x,launchOrigin.y,34*scale*w,1-w,activePal,{school,scale:scale*.75,seed:seed+3,count:8,alpha:w*.78,anamorphic:false});
                }
                drawSparkleField(c,launchOrigin.x,launchOrigin.y,32*scale,p*5,activePal,{school,scale:scale*.85,seed:seed+11,count:10,alpha:w*.88,rise:16});
            }
            disc(c,launchOrigin.x,launchOrigin.y,orbR*.95,auraColor);
            disc(c,launchOrigin.x,launchOrigin.y,orbR*.55,coreColor);
        }
    }else if(!failed&&p<impact){
        const head=pointAt(eq);
        const hs=head.scale||1;
        if(!reducedMotion&&drawBack){
            drawGroundElementalTrail(c,pointAt,eq,activePal,{school,scale,aspect,seed:seed+29,alpha:.78});
            c.save();c.globalAlpha*=.48*(1-head.altitudeFactor*.34);c.fillStyle='rgba(14,20,30,0.86)';
            c.beginPath();c.ellipse(head.groundX,head.groundY,16*scale*head.groundScale,16*scale*aspect*head.groundScale,0,0,TAU);c.fill();c.restore();
        }
        if(drawFront){
            if(!reducedMotion){
                if(rawFlight<.28){
                    const mf=rawFlight/.28;
                    drawScatteredLightRays(c,launchOrigin.x,launchOrigin.y,44*scale,mf,activePal,{school,scale:scale*.85,seed:seed+17,count:10,alpha:(1-mf)*.92,anamorphic:true});
                    drawSoftGlow(c,launchOrigin.x,launchOrigin.y,(18+24*mf)*scale,coreColor,(1-mf)*.75,1);
                }
                const pts=[];for(let k=11;k>=0;k--){const sv=eq-k*.046;if(sv>=0)pts.push(pointAt(sv));}
                if(pts.length>=2){
                    drawEnergyRibbon(c,pts,{primary:auraColor,light:coreColor,dark:rimColor,school,headWidth:15*scale,alpha:.96,coreRatio:.46});
                }
                drawFlightWakeParticles(c,pointAt,eq,{school,palette:activePal,scale,seed:seed+41,count:18,spread:16});
                drawSoftGlow(c,head.x,head.y,26*scale*hs,auraColor,.55,1);
            }
            disc(c,head.x,head.y,14*scale*hs,rimColor);
            disc(c,head.x,head.y,10.5*scale*hs,auraColor);
            disc(c,head.x,head.y,5.6*scale*hs,coreColor);
        }
    }
    if(drawFront){
        const rimPts=[],primaryPts=[],lightPts=[];
        for(const particle of particles.groups[20]){
            let point;
            if(failed)point={x:caster.x+Math.cos(particle.angle)*16*scale*p,y:caster.y+Math.sin(particle.angle)*16*scale*p};
            else if(p<windup){
                const w=clamp(p/windup),dist=(1-easeOutCubic(w))*36*scale*(.45+particle.speed*.55);
                const ang=particle.angle+w*2.6;
                point={x:launchOrigin.x+Math.cos(ang)*dist,y:launchOrigin.y+Math.sin(ang)*dist*.72};
            }else if(p<impact){
                const travel=clamp(eq-particle.phase*(reducedMotion?.12:.22)),spread=(reducedMotion?5:12)*scale*Math.sin(travel*Math.PI);
                const pt=pointAt(travel);
                point={x:pt.x+Math.cos(particle.angle)*spread,y:pt.y+Math.sin(particle.angle)*spread*.75};
            }else{
                const spread=(reducedMotion?22:56)*scale*easeOutCubic(hit)*particle.speed;
                point={x:b.x+Math.cos(particle.angle)*spread,y:b.y+Math.sin(particle.angle)*spread*.82-(reducedMotion?0:Math.sin(hit*Math.PI)*18*scale)};
            }
            const sz=Math.max(.8,(particle.size+.7)*scale*(1-hit*.55));
            if(!failed)rimPts.push([point.x,point.y,sz*1.35]);
            (particle.phase>.5?primaryPts:lightPts).push([point.x,point.y,sz]);
        }
        if(rimPts.length)discs(c,rimColor,rimPts);
        discs(c,failed?'#9aa1af':auraColor,primaryPts);
        discs(c,failed?'#dbe2ee':coreColor,lightPts);
    }
    if(!failed&&hit>0){
        const ease=easeOutCubic(hit);
        c.save();
        if(!reducedMotion){
            if(drawBack){
                drawGroundCracks(c,b.x,to.y,radius*1.12,hit,activePal,{school,scale,aspect,seed:seed+59,alpha:1,fissures:7,camera,worldTarget:worldTo});
                drawVolumetricSmokePlume(c,b.x,to.y,radius*.86,hit,activePal,{school,scale,aspect,seed:seed+67,count:8,alpha:.76,mode:'dust'});
                c.save();c.globalAlpha*=(1-hit);
                c.fillStyle=rimColor+'55';c.beginPath();c.ellipse(b.x,to.y,radius*(.28+ease*.72),radius*(.28+ease*.72)*aspect,0,0,TAU);c.fill();
                c.fillStyle=auraColor+'88';c.beginPath();c.ellipse(b.x,to.y,radius*(.22+ease*.55),radius*(.22+ease*.55)*aspect,0,0,TAU);c.fill();
                c.restore();
            }
            if(drawFront){
                if(hit<.58)drawCrescentShockFronts(c,b.x,to.y,radius*.96,hit/.58,activePal,{school,scale,aspect,alpha:.86});
                drawImpactDebris(c,b.x,b.y,to.y,radius*.98,hit,activePal,{school,scale,aspect,seed:seed+71,count:10,alpha:1});
                drawBouncingSparks(c,b.x,b.y,to.y,radius*.96,hit,activePal,{school,scale,aspect,seed:seed+79,count:12,alpha:.95});
                if(hit<.72){
                    drawScatteredLightRays(c,b.x,b.y,radius*(1.15+ease*.55),hit/.72,activePal,{school,scale,seed:seed+83,count:12,alpha:(1-hit/.72)*.96,anamorphic:true});
                }
                drawSparkleField(c,b.x,b.y,radius*1.25,p*5.5,activePal,{school,scale,seed:seed+97,count:16,alpha:(1-hit*.8)*.95,rise:36});
                c.globalAlpha*=(1-hit);
                disc(c,b.x,b.y,radius*(.16+ease*.32)*(1-hit*.35),coreColor);
            }
        }else if(drawFront){
            c.globalAlpha*=(1-hit);
            disc(c,b.x,b.y,radius*(.16+ease*.32)*(1-hit*.35),coreColor);
        }
        c.restore();
    }
}
const SUPPORT_KINDS=new Set(['shield','blade','trap','heal','absorb','reflect','aura','cleanse','steal','stun','freeze','stealth','enrage','pips','capture','pet','dissolve','pass']);
// Shared 3-stage choreography for support/buff/shield/blade/trap/heal spells (depth-split across back/front!).
function drawSupportCastSequence(c,{p,caster,from,b,to,radius,scale,palette,school,aspect,camera,worldFrom,worldTo,schoolArt,echo,seed,kind,layer='both'}){
    const drawBack=layer!=='front';
    const drawFront=layer!=='back';
    const [primary,light,dark]=palette;
    const windup=.24,arrive=.46;
    if(p<windup){
        const w=clamp(p/windup);
        if(!echo){
            const gatherY=caster.y+(1-easeOutCubic(w))*16*scale;
            if(drawBack){
                if(kind==='heal')drawSunIrisPillar(c,caster.x,from.y,radius*.88,w,palette,{school,scale,aspect,seed,alpha:.74,height:215,pass:'back'});
                else drawCastLightPillar(c,caster.x,from.y,radius*.85,w,palette,{school,scale,aspect,alpha:.62,height:210,ribbons:2});
                drawSoftGlow(c,caster.x,from.y,radius*(.56+w*.48),primary,.42*w,aspect);
            }
            if(drawFront){
                if(kind==='heal')drawSunIrisPillar(c,caster.x,from.y,radius*.88,w,palette,{school,scale,aspect,seed,alpha:.74,height:215,pass:'front'});
                drawSoftGlow(c,caster.x,gatherY,radius*(.3+w*.38),primary,.52*w,1);
                drawSoftGlow(c,caster.x,gatherY,radius*(.16+w*.2),light,.84*w,1);
                drawOrbiting3DRings(c,caster.x,gatherY,radius*(.92-w*.38),p*2.2,palette,{aspect:aspect*.9,scale,rings:1,nodesPerRing:6,alpha:w*.9,school});
                drawSparkleField(c,caster.x,caster.y,radius*1.05,p*3.5,palette,{school,scale,seed:seed+13,count:14,alpha:w*.9,rise:30});
            }
        }
        return {ready:false,effectP:0};
    }
    if(p<arrive&&kind!=='pass'){
        const tr=clamp((p-windup)/(arrive-windup));
        const eq=clamp(tr*.82+easeOutCubic(tr)*.18);
        const dist=Math.hypot(b.x-caster.x,b.y-caster.y);
        if(dist>28){
            const pointAt=v=>sampleArcPoint({t:v,from,to,bodyFrom:caster,bodyTo:b,arcHeight:64*scale,lateral:14*scale,camera,worldFrom,worldTo});
            const head=pointAt(eq),prev=pointAt(Math.max(0,eq-.06));
            if(drawBack){
                drawGroundElementalTrail(c,pointAt,eq,palette,{school,scale,aspect,seed:seed+19,alpha:.74});
                drawGroundShadow(c,head.groundX,head.groundY,radius*.32*head.groundScale,radius*.32*aspect*head.groundScale,head.altitudeFactor,.42);
            }
            if(drawFront){
                if(!echo&&tr<.42)drawLaunchMuzzleFlash(c,caster.x,caster.y,Math.atan2(b.y-caster.y,b.x-caster.x),tr/.42,{palette,school,radius:radius*.76,scale,seed});
                const pts=[];for(let k=9;k>=0;k--){const sv=eq-k*.05;if(sv>=0)pts.push(pointAt(sv));}
                if(pts.length>=2)drawEnergyRibbon(c,pts,{primary,light,dark,school,headWidth:13*scale,alpha:.92,coreRatio:.44});
                drawFlightWakeParticles(c,pointAt,eq,{school,palette,scale,seed,count:18,spread:15});
                if(schoolArt?.image&&schoolArt?.row?.release&&['trap','stun','freeze','steal','dissolve'].includes(kind)){
                    const rect=schoolArt.row.release,ratio=rect[2]/rect[3],len=Math.min(radius*1.9,180*scale);
                    drawCurvedSpriteAlongArc(c,schoolArt.image,rect,pointAt,eq,{length:len,thickness:len/Math.max(.9,ratio),trailSpan:.3,phase:p*8,alpha:.95,waveAmp:4*scale,maxWidth:210*scale});
                }else{
                    drawSchoolProjectileHead(c,head.x,head.y,Math.atan2(head.y-prev.y,head.x-prev.x),16*scale*(head.scale||1),{school,palette,phase:p*10});
                }
            }
        }else if(!echo){
            if(drawBack){
                if(kind==='heal')drawSunIrisPillar(c,caster.x,from.y,radius*.96,tr,palette,{school,scale,aspect,seed:seed+23,alpha:.84,height:245,pass:'back'});
                else drawCastLightPillar(c,caster.x,from.y,radius*.96,tr,palette,{school,scale,aspect,alpha:.82,height:245,ribbons:3});
                drawSoftGlow(c,caster.x,from.y,radius*(.68+eq*.58),primary,.48*(1-tr*.2),aspect);
            }
            if(drawFront){
                if(tr<.45)drawLaunchMuzzleFlash(c,caster.x,caster.y,-Math.PI/2,tr/.45,{palette,school,radius:radius*.76,scale,seed});
                if(kind==='heal')drawSunIrisPillar(c,caster.x,from.y,radius*.96,tr,palette,{school,scale,aspect,seed:seed+23,alpha:.84,height:245,pass:'front'});
                drawOrbiting3DRings(c,caster.x,from.y-radius*1.2*eq,radius*(.54+eq*.46),p*2.4,palette,{aspect,scale,rings:2,nodesPerRing:6,alpha:Math.sin(tr*Math.PI)*.95,school});
                drawSparkleField(c,caster.x,caster.y,radius*1.1,p*4,palette,{school,scale,seed:seed+29,count:16,alpha:Math.sin(tr*Math.PI)*.95,rise:38});
            }
        }
        return {ready:false,effectP:0};
    }
    const effectP=kind==='pass'?clamp((p-windup)/(1-windup)):clamp((p-arrive)/(1-arrive));
    if(drawBack){
        if(kind==='trap'||kind==='stun'||kind==='freeze'){
            drawGroundCracks(c,b.x,to.y,radius*1.18,effectP,palette,{school,scale,aspect,seed:seed+51,alpha:.95,fissures:8,camera,worldTarget:worldTo});
            if(kind==='freeze')drawFacetedCrystals(c,b.x,to.y,radius*1.05,effectP,palette,{school:'ice',scale,aspect,seed:seed+57,count:8,alpha:.94,pass:'back'});
        }else if(kind==='heal'){
            drawSunIrisPillar(c,b.x,to.y,radius*1.16,effectP,palette,{school,scale,aspect,seed:seed+61,alpha:.88,height:280,pass:'back'});
        }else if(['shield','blade','absorb','reflect','aura','pips'].includes(kind)){
            drawCastLightPillar(c,b.x,to.y,radius*.92,effectP,palette,{school,scale,aspect,alpha:.56,height:225,ribbons:2});
        }
        if(effectP<.48){
            const ft=effectP/.48;
            drawSoftGlow(c,b.x,to.y,radius*(.55+easeOutCubic(ft)*.9),light,(1-ft)*.6,aspect);
        }
    }
    if(drawFront){
        if(kind==='freeze')drawFacetedCrystals(c,b.x,to.y,radius*1.05,effectP,palette,{school:'ice',scale,aspect,seed:seed+57,count:8,alpha:.96,pass:'front'});
        if(kind==='heal')drawSunIrisPillar(c,b.x,to.y,radius*1.16,effectP,palette,{school,scale,aspect,seed:seed+61,alpha:.88,height:280,pass:'front'});
        if(effectP<.48){
            const ft=effectP/.48;
            drawScatteredLightRays(c,b.x,b.y,radius*(1.05+easeOutCubic(ft)*.5),ft,palette,{school,scale,seed:seed+43,count:12,alpha:(1-ft)*.9,anamorphic:true});
        }
        drawSparkleField(c,b.x,b.y,radius*1.2,p*4,palette,{school,scale,seed:seed+67,count:18,alpha:(1-effectP*.75)*.94,rise:40});
    }
    return {ready:true,effectP};
}
export function createSpellEffects(assets) {
    const config=assets.effects,cache=new Map(),specs=new Map();
    function resolve(card){
        if(!card)return null;
        if(!specs.has(card.key)){const spec=spellEffect(config,card);spec.choreography??=spellChoreography(spec,card);specs.set(card.key,spec);}
        return specs.get(card.key);
    }
    function atlasEffect(c,spec,{a,b,origin,to,radius,scale,p,attackStart,flight,hit,particles,centered,echo,aspect}) {
        const art=assets.skillArt,entry=art?.manifest.bases[spec.base];if(!entry)return false;
        const kind=spec.choreography.attack;
        // Never stamp a target-anchored spell subject directly on the target during caster wind-up!
        let revealMul=1;
        if(!centered&&spec.choreography.placement==='target'){
            const threshold=SUPPORT_KINDS.has(kind)?.44:attackStart;
            if(p<threshold)return false;
            revealMul=clamp((p-threshold)/.12);
        }
        const color=spec.palette[0];
        let x=b.x,y=b.y,size=radius*2.9,angle=0;
        if(centered){
            if(echo)return true; // One summon, even when its attack hits several targets.
            x=origin.x;y=origin.y-radius*.8;
            size=radius*3.6*(.8+.2*clamp(p/.2));
        }
        const pose=subjectPose(spec.choreography,{p,flight,hit,radius,a,b,center:{x:origin.x,y:origin.y-radius*.8},ground:to.y});
        x=pose.x;y=pose.y;angle=pose.angle;
        const groundY=centered?origin.y:to.y;
        const altitude=clamp(Math.max(0,groundY-y)/Math.max(1,radius*1.8));
        drawGroundShadow(c,x,groundY,radius*.54,radius*.54*aspect,altitude,.42*pose.alpha*revealMul);
        drawSoftGlow(c,x,groundY,radius*.88,color,.28*pose.alpha*revealMul,aspect);
        c.save();c.shadowBlur=0;c.globalAlpha*=pose.alpha*revealMul;c.translate(x,y);c.rotate(angle);c.scale(pose.sx,pose.sy);
        const drawn=art.drawSubject(c,spec.base,-size/2,-size/2,size,size,p);
        c.restore();if(!drawn)return false;
        rune(c,centered?origin.x:b.x,groundY,radius*(.7+hit*.4),p,color,aspect);
        if(spec.variantAura.color){c.save();c.globalAlpha*=.6*revealMul;for(let i=0;i<spec.variantAura.rings;i++)rune(c,x,groundY,radius*(1+i*.15),p,spec.variantAura.color,aspect);c.restore();}
        discs(c,color,particles.groups[24].map(v=>{
            const q=(p+v.phase)%1,spread=radius*(.5+q*.8);
            return [x+Math.cos(v.angle+p)*spread,y+Math.sin(v.angle+p)*spread*aspect-q*radius*.4,v.size*scale*(1-q)];
        }));
        if(hit>0&&!spec.friendly){c.save();c.globalAlpha*=1-hit;c.strokeStyle=spec.palette[1];c.lineWidth=3.2*scale;c.beginPath();c.ellipse(b.x,to.y,radius*(.5+hit*1.5),radius*(.2+hit*.4),0,0,TAU);c.stroke();c.restore();}
        return true;
    }
    function draw(c,{card,spec,progress,from,to,center,width,height,seed=0,reducedMotion=false,failed=false,echo=false,reflection=false,environmentManaged=false,arenaRadius,arenaAspect,visualScale=1,enchanted=false,camera=null,worldFrom=null,worldTo=null,layer='both'}) {
        if(!spec||!from||!to)return;
        const drawBack=layer!=='front';
        const drawFront=layer!=='back';
        const p=clamp(progress),col=spec.palette,[primary,light,dark]=col;
        const school=card.spellSchool||'balance',ink=dark||schoolDeep(school,col);
        const schoolArt=assets.skillArt?.painterly?.schoolArt?.(school)||null;
        const aspect=resolveGroundAspect(camera,.46);
        if(spec.choreography.placement==='field'&&!failed){
            if(echo||!drawBack)return;
            if(p<config.timeline.impact){c.save();c.globalAlpha*=Math.sin(p/config.timeline.impact*Math.PI)*.85;rune(c,from.x,from.y,Math.min(width,height)*.12,reducedMotion?0:p,primary,aspect);c.restore();}
            else if(!environmentManaged)drawArenaEnvironment(c,{palette:col,center,radius:arenaRadius??Math.min(width*.4,height*.62),aspect:arenaAspect??aspect,time:p*spec.duration/1000,reducedMotion,strength:clamp((p-config.timeline.impact)/.1)});
            return;
        }
        const scale=Math.min(1,width/650,height/330)*visualScale,radius=70*scale*spec.scale;
        const centered=['center','field'].includes(spec.choreography.placement);
        const origin=centered&&!failed?(center||{x:(from.x+to.x)/2,y:(from.y+to.y)/2}):from;
        const a={x:origin.x,y:origin.y-52*(origin.scale??visualScale)*Math.min(1,width/650,height/330)},b={x:to.x,y:to.y-52*(to.scale??visualScale)*Math.min(1,width/650,height/330)},caster={x:from.x,y:from.y-52*(from.scale??visualScale)*Math.min(1,width/650,height/330)};
        if(assets.skillArt?.painterly?.draw(c,{spec,p,a,b,caster,from,to,radius,scale,timeline:config.timeline,width,height,echo,reflection,failed,reducedMotion,seed,camera,worldFrom,worldTo,enchanted,layer}))return;
        const cacheKey=spec.base+':'+seed;
        if(!cache.has(cacheKey)){if(cache.size>=128)cache.delete(cache.keys().next().value);const values=effectParticles(spec.base,spec.count,seed);values.groups={};for(const n of [20,22,24,30,32,38,40,48])values.groups[n]=values.slice(0,n);cache.set(cacheKey,values);}
        const particles=cache.get(cacheKey);
        const numSeed=seedInt(seed)+seedInt(spec.base);
        c.save();c.lineCap='round';
        if(spec.quickAttack){
            drawQuickAttack(c,{caster,from,to,b,radius,scale,p,impact:config.timeline.impact,palette:col,school,particles,failed,reducedMotion,enchanted,aspect,camera,worldFrom,worldTo,seed:numSeed,layer});
            c.restore();return;
        }
        if(reducedMotion){
            c.globalAlpha=Math.sin(p*Math.PI)*.72;
            if(centered){
                if(!echo){if(drawBack)rune(c,a.x,a.y+40*scale,radius,0,primary,aspect);if(drawFront&&!failed)assets.skillArt?.drawSubject(c,spec.base,a.x-radius,a.y-radius,radius*2,radius*2);}
            }else if(p<config.timeline.attack){
                if(!echo){if(drawBack)rune(c,caster.x,from.y+4,radius*.78,0,primary,aspect);if(drawFront)disc(c,caster.x,caster.y,11*scale,light);}
            }else if(p<config.timeline.impact&&!failed){
                if(drawFront){
                    const rq=clamp((p-config.timeline.attack)/(config.timeline.impact-config.timeline.attack));
                    const gx=caster.x+(b.x-caster.x)*rq,gy=caster.y+(b.y-caster.y)*rq-Math.sin(rq*Math.PI)*radius*.35;
                    disc(c,gx,gy,13*scale,primary);disc(c,gx,gy,6.5*scale,light);
                    assets.skillArt?.drawSubject(c,spec.base,gx-radius*.75,gy-radius*.75,radius*1.5,radius*1.5);
                }
            }else{
                if(drawBack)rune(c,b.x,b.y+40*scale,radius,0,primary,aspect);
                if(drawFront&&!failed)assets.skillArt?.drawSubject(c,spec.base,b.x-radius,b.y-radius,radius*2,radius*2);
            }
            c.restore();return;
        }
        // Soft darkening & floor cast rune render in the BACK pass behind characters!
        if(drawBack){
            if(!echo){c.fillStyle=`rgba(10,16,32,${Math.sin(p*Math.PI)*.24})`;c.fillRect(0,0,width,height);}
            c.shadowColor=primary;c.shadowBlur=12*scale;c.globalAlpha=Math.min(1,p*8,(1-p)*7);
            if(!echo)rune(c,a.x,origin.y+4,radius*(.65+Math.sin(p*Math.PI)*.15),p,primary,aspect);
            c.shadowBlur=0;
        }else{
            c.globalAlpha=Math.min(1,p*8,(1-p)*7);
        }
        const summon=spec.kind==='summon',attackStart=summon?config.timeline.summonAttack:config.timeline.attack,impact=summon?config.timeline.summonImpact:config.timeline.impact;
        const flight=clamp((p-attackStart)/(impact-attackStart)),hit=clamp((p-impact)/(1-impact));
        if(failed){if(drawFront){c.globalAlpha*=1-p;discs(c,'#9aa1af',particles.groups[20].map(v=>[a.x+Math.cos(v.angle)*radius*p,a.y-Math.sin(v.angle)*radius*p,2*scale]));}c.restore();return;}
        const hasSubject=drawFront?atlasEffect(c,spec,{a,b,origin,to,radius,scale,p,attackStart,flight,hit,particles,centered,echo,aspect}):false;
        const particleArrive=SUPPORT_KINDS.has(spec.choreography.attack)?.46:.3;
        if(drawFront&&(!echo||p>=attackStart))elementalParticles(c,school,{a,b,radius,scale,p,hit,particles,palette:col,friendly:spec.friendly,echo,aspect,arrive:particleArrive});
        const illustration=assets.images?.get('spell:'+spec.base);
        if(drawFront&&!hasSubject&&!summon&&!echo&&illustration&&p<.72) {
            const at=center||{x:(from.x+to.x)/2,y:(from.y+to.y)/2};
            const grow=clamp(p/.18),fade=clamp((.72-p)/.18),orb=radius*.92;
            c.save();c.globalAlpha*=grow*fade*.85;
            rune(c,at.x,at.y,radius*1.18,p,primary,aspect);
            c.translate(at.x,at.y-orb*(.7+grow*.25));
            c.scale(.7+.3*grow,.7+.3*grow);
            c.save();c.beginPath();c.arc(0,0,orb,0,TAU);c.clip();
            c.drawImage(illustration,illustration.width*.16,illustration.height*.24,illustration.width*.68,illustration.height*.32,-orb,-orb,orb*2,orb*2);c.restore();
            c.strokeStyle=light;c.lineWidth=2.2*scale;c.beginPath();c.arc(0,0,orb,0,TAU);c.stroke();
            for(let i=0;i<8;i++){const angle=i*TAU/8+p*3;shard(c,Math.cos(angle)*orb*1.13,Math.sin(angle)*orb*1.13,3*scale,angle,primary,ink);}
            c.restore();
        }
        if(drawFront&&!hasSubject&&summon&&!echo) {
            const def=spec.summonDef,emerge=clamp(p/.26),fade=clamp((1-p)/.15),dir=b.x>=a.x?1:-1;
            const sx=a.x,sy=origin.y;
            c.save();c.globalAlpha*=emerge*fade;
            drawGroundShadow(c,sx,sy,radius*.74,radius*.74*aspect,0,.44);
            rune(c,sx,sy,radius*1.1,p,light,aspect);
            discs(c,primary,particles.groups[24].map(v=>{const phase=(p*1.4+v.phase)%1;return [sx+Math.cos(v.angle+p*5)*radius*(1-phase),sy-phase*170*scale,v.size*scale];}));
            c.shadowBlur=0;c.translate(sx,sy);c.scale(dir,1);c.rotate(Math.sin(flight*TAU)*.065);
            const size=def.size*scale*(.75+.25*emerge),tile=flight>.05?(def.attackTile??def.tile):def.tile;
            assets.draw(c,{id:def.asset,crop:config.frames[tile].map((v,i)=>v*(i%2?assets.media.entries[def.asset].height/config.atlasSize[1]:assets.media.entries[def.asset].width/config.atlasSize[0]))},-size/2,-size*emerge,size,size*emerge);c.restore();
        }
        const kind=spec.choreography.attack;
        if(!echo&&!failed&&(spec.variantAura.rings||spec.variant.level>0||enchanted)){
            if(drawBack){
                c.save();c.globalAlpha*=enchanted?.82:.55;const ac=enchanted?'#ffcf48':(spec.variantAura.color||primary);
                for(let i=0;i<Math.max(enchanted?2:1,spec.variantAura.rings);i++)rune(c,a.x,origin.y+4,radius*(.9+i*.15+Math.min(10,spec.variant.level)*.018),p*(i%2?-1:1),ac,aspect);
                c.restore();
            }
            if(drawFront&&(spec.variant.rank==='gold'||enchanted)){
                c.save();c.globalAlpha*=enchanted?.82:.55;const ac=enchanted?'#ffcf48':(spec.variantAura.color||primary);
                for(let i=0;i<12;i++){const ang=i*TAU/12+p*2.6;shard(c,a.x+Math.cos(ang)*radius*1.32,origin.y+Math.sin(ang)*radius*aspect-p*24*scale,3.6*scale,ang,ac,ink);}
                c.restore();
            }
        }
        if(drawFront&&!reflection&&spec.secondary&&p>impact&&(!echo||spec.choreography.secondaryTarget!=='caster'))supportEffect(c,spec.secondary==='dot'?'enrage':spec.secondary,{a:caster,b:spec.choreography.secondaryTarget==='caster'?caster:b,to:spec.choreography.secondaryTarget==='caster'?from:to,center,radius:radius*.6,scale,p:hit,palette:col,particles,assets,aspect,school});
        if(['absorb','reflect','aura','cleanse','steal','stun','freeze','stealth','enrage','pips','capture','pet','dissolve','pass'].includes(kind)){
            const seq=drawSupportCastSequence(c,{p,caster,from,b,to,radius,scale,palette:col,school,aspect,camera,worldFrom,worldTo,schoolArt,echo,seed:numSeed,kind,layer});
            if(seq.ready&&drawFront)supportEffect(c,kind,{a:caster,b,to,center:spec.choreography.placement==='field'?center:b,radius,scale,p:seq.effectP,palette:col,particles,assets,aspect,school});
            c.restore();return;
        }

        if(['shield','blade','trap','heal'].includes(kind)) {
            const seq=drawSupportCastSequence(c,{p,caster,from,b,to,radius,scale,palette:col,school,aspect,camera,worldFrom,worldTo,schoolArt,echo,seed:numSeed,kind,layer});
            if(!seq.ready){c.restore();return;}
            const ep=seq.effectP,settleFade=ep>.72?clamp((1-ep)/.28):1;
            const r=radius*(.46+.54*easeOutCubic(clamp(ep/.32)));
            c.globalAlpha*=settleFade;
            if(drawBack){
                drawSoftGlow(c,b.x,to.y,r*1.15,primary,.34,aspect);
                rune(c,b.x,to.y,r,p,primary,aspect);
            }
            if(!drawFront){c.restore();return;}
            drawOrbiting3DRings(c,b.x,b.y,r*.92,p,col,{aspect:aspect*.9,scale,rings:kind==='heal'?2:1,nodesPerRing:6,alpha:.92,school});
            if(kind==='shield') {
                c.save();c.translate(b.x,b.y);c.scale(scale,scale);const grow=easeOutCubic(Math.min(1,ep*4.2));c.scale(grow,grow);
                c.fillStyle=primary+'58';c.strokeStyle=ink;c.lineWidth=6;
                c.beginPath();c.moveTo(-49,-54);c.lineTo(0,-72);c.lineTo(49,-54);c.lineTo(41,12);c.quadraticCurveTo(24,43,0,59);c.quadraticCurveTo(-24,43,-41,12);c.closePath();c.fill();c.stroke();
                c.strokeStyle=light;c.lineWidth=2.6;c.stroke();
                line(c,[[0,-47],[0,29]],ink,6.5);line(c,[[-24,-10],[24,-10]],ink,6.5);
                line(c,[[0,-47],[0,29]],light,3.4);line(c,[[-24,-10],[24,-10]],light,3.4);c.restore();
            } else if(kind==='blade') {
                for(let i=0;i<3;i++){const ang=ep*TAU*1.2+i*TAU/3,depth=.82+.28*Math.sin(ang);shard(c,b.x+Math.cos(ang)*r,b.y+Math.sin(ang)*r*aspect,17*scale*depth,ang+.8,light,ink);}
            } else if(kind==='trap') {
                const snap=easeOutCubic(clamp(ep/.28));
                for(let i=0;i<8;i++){const ang=i*TAU/8+ep*.8;shard(c,b.x+Math.cos(ang)*r,to.y+Math.sin(ang)*r*aspect-18*scale*snap,18*scale*snap,0,i%2?light:primary,ink);}
            } else if(kind==='heal') {
                const grad=c.createLinearGradient?.(b.x,to.y-r*2.2,b.x,to.y);
                if(grad?.addColorStop){
                    grad.addColorStop(0,light+'00');grad.addColorStop(.55,primary+'48');grad.addColorStop(1,light+'78');
                    c.save();c.globalAlpha*=Math.sin(ep*Math.PI);c.fillStyle=grad;c.fillRect(b.x-r*.55,to.y-r*2.2,r*1.1,r*2.2);c.restore();
                }
            }
            const risePts=[];
            for(const v of particles.groups[echo?20:32]){
                const q=(v.phase+ep*.9)%1,px=b.x+Math.cos(v.angle+ep*1.8)*r*v.speed,py=to.y-q*150*scale;
                if(kind==='heal'){c.save();c.globalAlpha=Math.sin(ep*Math.PI)*Math.sin(q*Math.PI);line(c,[[px-4*scale,py],[px+4*scale,py]],ink,4);line(c,[[px,py-4*scale],[px,py+4*scale]],ink,4);line(c,[[px-3.5*scale,py],[px+3.5*scale,py]],light,2);line(c,[[px,py-3.5*scale],[px,py+3.5*scale]],light,2);c.restore();}
                else risePts.push([px,py,v.size*scale*Math.sin(q*Math.PI)]);
            }
            if(risePts.length)discs(c,primary,risePts);
        } else {
            if(p>=attackStart&&flight<1) {
                const eq=clamp(flight*.84+easeOutCubic(flight)*.16);
                const launchDist=Math.hypot(b.x-caster.x,b.y-caster.y);
                if(kind==='burst') {
                    const seekQ=clamp(flight/.46);
                    if(launchDist>28&&seekQ<1){
                        const pointAt=v=>sampleArcPoint({t:v,from,to,bodyFrom:caster,bodyTo:b,arcHeight:54*scale,lateral:10*scale,camera,worldFrom,worldTo});
                        const head=pointAt(seekQ),prev=pointAt(Math.max(0,seekQ-.05));
                        if(drawBack)drawGroundShadow(c,head.groundX,head.groundY,radius*.34*head.groundScale,radius*.34*aspect*head.groundScale,head.altitudeFactor,.44);
                        if(drawFront){
                            if(!echo&&seekQ<.35)drawLaunchMuzzleFlash(c,caster.x,caster.y,Math.atan2(b.y-caster.y,b.x-caster.x),seekQ/.35,{palette:col,school,radius:radius*.75,scale});
                            const pts=[];for(let k=9;k>=0;k--){const sv=seekQ-k*.045;if(sv>=0)pts.push(pointAt(sv));}
                            if(pts.length>=2)drawEnergyRibbon(c,pts,{primary,light,dark,school,headWidth:14*scale,alpha:.96,coreRatio:.44});
                            drawSchoolProjectileHead(c,head.x,head.y,Math.atan2(head.y-prev.y,head.x-prev.x),16*scale*(head.scale||1),{school,palette:col,phase:p*8});
                        }
                    }
                    const eruptT=launchDist>28?clamp((flight-.36)/.64):flight;
                    if(eruptT>0){
                        const grow=easeOutCubic(eruptT),spread=radius*(.3+grow*.72);
                        if(drawBack){
                            drawSoftGlow(c,b.x,to.y,spread*1.25,primary,.38*grow,aspect);
                            rune(c,b.x,to.y,spread,p,primary,aspect);
                            if(school==='ice')drawFacetedCrystals(c,b.x,to.y,spread*1.05,eruptT,col,{school:'ice',scale,aspect,seed:numSeed+5,count:8,alpha:.94,pass:'back'});
                        }
                        if(drawFront){
                            if(school==='ice'){
                                drawFacetedCrystals(c,b.x,to.y,spread*1.05,eruptT,col,{school:'ice',scale,aspect,seed:numSeed+5,count:8,alpha:.96,pass:'front'});
                            }else{
                                for(let i=0;i<9;i++){
                                    const ang=i*TAU/9,px=b.x+Math.cos(ang)*spread*.82,py=to.y+Math.sin(ang)*spread*aspect*.7;
                                    mist(c,px,py-radius*grow*(.4+.3*Math.sin(i*2)),radius*.3,primary,.5);
                                    line(c,[[px,py],[px+Math.sin(i*3+p*8)*radius*.12,py-radius*1.12*grow]],ink,4.2*scale);
                                    line(c,[[px,py],[px+Math.sin(i*3+p*8)*radius*.12,py-radius*1.12*grow]],light,2*scale);
                                }
                            }
                        }
                    }
                } else if(kind==='lightning') {
                    if(drawBack)drawSoftGlow(c,b.x,to.y,radius*.95,primary,.4,aspect);
                    if(drawFront){
                        if(!echo&&flight<.28)drawLaunchMuzzleFlash(c,a.x,a.y,Math.atan2(b.y-a.y,b.x-a.x),flight/.28,{palette:col,school,radius:radius*.8,scale});
                        drawBranchingLightning(c,a.x,a.y,b.x,b.y,{palette:col,school,scale:scale*1.15,seed:numSeed,phase:p,alpha:1,branches:4});
                        drawBranchingLightning(c,a.x,a.y-12*scale,b.x,b.y+8*scale,{palette:col,school,scale:scale*.8,seed:numSeed+37,phase:p+.2,alpha:.82,branches:2});
                    }
                } else if(kind==='meteor') {
                    const q=flight*.55+flight*flight*.45,dir=b.x>=a.x?1:-1;
                    const point=v=>({x:b.x-dir*145*scale*(1-v),y:b.y-205*scale*(1-v),scale:.78+v*.34});
                    const head=point(q);
                    if(drawBack){
                        drawGroundShadow(c,b.x,to.y,radius*(.28+q*.52),radius*(.28+q*.52)*aspect,1-q,.52);
                        c.save();c.globalAlpha*=.32+q*.48;c.strokeStyle=ink;c.lineWidth=4.2*scale;c.beginPath();c.ellipse(b.x,to.y,radius*(.35+q*.35),radius*(.35+q*.35)*aspect,0,0,TAU);c.stroke();c.strokeStyle=primary;c.lineWidth=2*scale;c.stroke();c.restore();
                    }
                    if(drawFront){
                        if(!echo&&flight<.38){
                            const ft=flight/.38,sky=point(0);
                            const fAt=v=>({x:caster.x+(sky.x-caster.x)*v,y:caster.y+(sky.y-caster.y)*v-Math.sin(v*Math.PI)*34*scale,scale:1});
                            const fPts=[];for(let k=7;k>=0;k--){const sv=ft-k*.06;if(sv>=0)fPts.push(fAt(sv));}
                            if(fPts.length>=2)drawEnergyRibbon(c,fPts,{primary,light,dark,school,headWidth:10*scale,alpha:.9,coreRatio:.44});
                        }
                        const ribbonPts=[];for(let k=11;k>=0;k--){const sv=q-k*.032;if(sv>=0)ribbonPts.push(point(sv));}
                        if(ribbonPts.length>=2)drawEnergyRibbon(c,ribbonPts,{primary,light,dark,school,headWidth:24*scale*spec.scale,alpha:.94,coreRatio:.44});
                        for(let i=17;i>=0;i--){const v=Math.max(0,q-i*.014),at=point(v);c.save();c.globalAlpha*=1-i/19;mist(c,at.x,at.y,(24-i*.8)*scale,primary,.46);c.restore();}
                        const emberPts=[];
                        for(const v of particles.groups[echo?20:38]){
                            const tail=point(Math.max(0,q-v.phase*.25)),spread=(1+v.phase*22)*scale;
                            const px=tail.x+Math.cos(v.angle)*spread,py=tail.y+Math.sin(v.angle)*spread;
                            if(school==='ice'){c.save();c.globalAlpha*=1-v.phase;rock(c,px,py,(2+v.size)*scale,v.spin+p*3,col);c.restore();}
                            else emberPts.push([px,py,v.size*scale*(1-v.phase*.6)]);
                        }
                        if(emberPts.length)discs(c,light,emberPts);
                        drawSoftGlow(c,head.x,head.y,38*scale*spec.scale,primary,.45,1);
                        rock(c,head.x,head.y,29*scale*spec.scale,p*3.5,col);
                    }
                } else if(kind==='swords') {
                    if(drawFront&&!echo&&flight<.28)drawLaunchMuzzleFlash(c,a.x,a.y,Math.atan2(b.y-a.y,b.x-a.x),flight/.28,{palette:col,school,radius:radius*.8,scale});
                    for(let i=0;i<5;i++){
                        const q=clamp(flight*1.4-i*.09);
                        const lat=(i-2)*28*scale;
                        const point=v=>sampleArcPoint({t:v,from:centered?origin:from,to,bodyFrom:a,bodyTo:b,arcHeight:76*scale,lateral:lat,camera,worldFrom:centered?null:worldFrom,worldTo:centered?null:worldTo});
                        const head=point(q),prev=point(Math.max(0,q-.035));
                        if(drawBack)drawGroundShadow(c,head.groundX,head.groundY,13*scale*head.groundScale,13*scale*aspect*head.groundScale,head.altitudeFactor,.32);
                        if(drawFront){
                            const trailPts=[];for(let k=8;k>=0;k--){const sv=q-k*.024;if(sv>=0)trailPts.push(point(sv));}
                            if(trailPts.length>=2)drawEnergyRibbon(c,trailPts,{primary,light,dark,school,headWidth:6.8*scale,alpha:.9,coreRatio:.45});
                            sword(c,head.x,head.y,19*scale*(head.scale||1),Math.atan2(head.y-prev.y,head.x-prev.x),col);
                        }
                    }
                } else if(kind==='vines') {
                    const seekQ=clamp(flight/.42);
                    if(drawFront&&launchDist>28&&seekQ<1){
                        const pointAt=v=>sampleArcPoint({t:v,from,to,bodyFrom:caster,bodyTo:b,arcHeight:48*scale,lateral:12*scale,camera,worldFrom,worldTo});
                        const head=pointAt(seekQ),prev=pointAt(Math.max(0,seekQ-.05));
                        const pts=[];for(let k=8;k>=0;k--){const sv=seekQ-k*.05;if(sv>=0)pts.push(pointAt(sv));}
                        if(pts.length>=2)drawEnergyRibbon(c,pts,{primary,light,dark,school,headWidth:12*scale,alpha:.95,coreRatio:.44});
                        drawSchoolProjectileHead(c,head.x,head.y,Math.atan2(head.y-prev.y,head.x-prev.x),15*scale*(head.scale||1),{school,palette:col,phase:p*8});
                    }
                    const vineGrow=launchDist>28?clamp((flight-.30)/.70):flight;
                    if(drawBack)drawSoftGlow(c,b.x,to.y,radius*1.08,primary,.34,aspect);
                    if(drawFront){
                        for(let i=0;i<7;i++){
                            const vx=b.x+(i-3)*17*scale;
                            c.strokeStyle=ink;c.lineWidth=8*scale;
                            c.beginPath();c.moveTo(vx,to.y);c.bezierCurveTo(vx-35*scale,to.y-40*scale*vineGrow,vx+40*scale,to.y-80*scale*vineGrow,vx,to.y-155*scale*vineGrow);c.stroke();
                            c.strokeStyle=i%2?light:primary;c.lineWidth=4.6*scale;c.stroke();
                            shard(c,vx,to.y-115*scale*vineGrow,11*scale,.7,i%2?light:primary,ink);
                        }
                    }
                } else if(kind==='vortex') {
                    const seekQ=clamp(flight/.40);
                    if(drawFront&&launchDist>28&&seekQ<1){
                        const pointAt=v=>sampleArcPoint({t:v,from,to,bodyFrom:caster,bodyTo:b,arcHeight:58*scale,lateral:-14*scale,camera,worldFrom,worldTo});
                        const head=pointAt(seekQ),prev=pointAt(Math.max(0,seekQ-.05));
                        const pts=[];for(let k=8;k>=0;k--){const sv=seekQ-k*.05;if(sv>=0)pts.push(pointAt(sv));}
                        if(pts.length>=2)drawEnergyRibbon(c,pts,{primary,light,dark,school,headWidth:13*scale,alpha:.95,coreRatio:.44});
                        drawSchoolProjectileHead(c,head.x,head.y,Math.atan2(head.y-prev.y,head.x-prev.x),15*scale*(head.scale||1),{school,palette:col,phase:p*10});
                    }
                    const grow=Math.sin(flight*Math.PI)*.35+.65;
                    if(drawBack){
                        drawGroundShadow(c,b.x,to.y,radius*.78*grow,radius*.78*aspect*grow,0,.42);
                        drawSoftGlow(c,b.x,to.y,radius*1.2*grow,primary,.34,aspect);
                    }
                    if(drawFront){
                        for(let band=0;band<4;band++){
                            const pts=[];for(let j=0;j<=36;j++){const v=j/36,ang=v*TAU*2.5+p*18+band*TAU/4,rr=radius*(.2+v*.85)*grow;pts.push([b.x+Math.cos(ang)*rr,to.y-v*158*scale+Math.sin(ang)*rr*aspect*.7]);}
                            c.save();c.globalAlpha*=.65;line(c,pts,ink,9.5*scale);c.globalAlpha=1;line(c,pts,primary,5.2*scale);line(c,pts,light,1.8*scale);c.restore();
                        }
                        for(const v of particles.groups[echo?20:32]){const lift=(p*1.7+v.phase)%1,ang=lift*12+p*15+v.angle,rr=radius*(.2+lift*.88);shard(c,b.x+Math.cos(ang)*rr,to.y-lift*158*scale+Math.sin(ang)*rr*aspect*.65,v.size*scale,ang,v.phase>.5?light:primary,ink);}
                    }
                } else {
                    const activePal=enchanted?['#ffcf48','#fff7be','#8a520a']:col;
                    const pointAt=v=>sampleArcPoint({t:v,from:centered?origin:from,to,bodyFrom:a,bodyTo:b,arcHeight:76*scale,lateral:14*scale,camera,worldFrom:centered?null:worldFrom,worldTo:centered?null:worldTo});
                    const head=pointAt(eq),prev=pointAt(Math.max(0,eq-.05));
                    const tangent=Math.atan2(head.y-prev.y,head.x-prev.x);
                    if(drawBack){
                        drawGroundElementalTrail(c,pointAt,eq,activePal,{school,scale,aspect,seed:numSeed,alpha:.8});
                        drawGroundShadow(c,head.groundX,head.groundY,radius*.42*head.groundScale,radius*.42*aspect*head.groundScale,head.altitudeFactor,.48);
                        drawSoftGlow(c,head.groundX,head.groundY,radius*.74*head.groundScale,activePal[0],.36,aspect);
                    }
                    if(drawFront){
                        if(!echo&&flight<.30)drawLaunchMuzzleFlash(c,a.x,a.y,Math.atan2(b.y-a.y,b.x-a.x),flight/.30,{palette:activePal,school,radius:radius*.84,scale,seed:numSeed});
                        drawHelicalFlightStrands(c,pointAt,eq,{palette:activePal,school,radius:radius*.32,scale,alpha:.82,pass:'back'});
                        const ribbonPts=[];for(let k=12;k>=0;k--){const sv=eq-k*.036;if(sv>=0)ribbonPts.push(pointAt(sv));}
                        if(ribbonPts.length>=2)drawEnergyRibbon(c,ribbonPts,{primary:activePal[0],light:activePal[1],dark:activePal[2],school,headWidth:17*scale,alpha:.9,coreRatio:.42});
                        drawFlightWakeParticles(c,pointAt,eq,{school,palette:activePal,scale,seed:numSeed,count:echo?14:24,spread:18});
                        if(schoolArt?.image&&schoolArt?.row?.release){
                            const rect=schoolArt.row.release,ratio=rect[2]/rect[3],len=Math.min(radius*2.5,width*.45);
                            drawCurvedSpriteAlongArc(c,schoolArt.image,rect,pointAt,eq,{length:len,thickness:len/Math.max(.9,ratio),trailSpan:.34,phase:p*6,alpha:1,slices:9,waveAmp:6*scale,maxWidth:width*.52});
                        }else{
                            drawSchoolProjectileHead(c,head.x,head.y,tangent,18*scale*(head.scale||1),{school,palette:activePal,phase:p*9});
                        }
                        drawHelicalFlightStrands(c,pointAt,eq,{palette:activePal,school,radius:radius*.3,scale,alpha:.86,pass:'front'});
                    }
                }
                if(drawFront&&!['meteor','vortex','vines','burst'].includes(kind)){
                    const qPts=[];
                    for(const v of particles.groups[echo?20:30]){
                        const q=clamp(eq-v.phase*.2);
                        qPts.push([a.x+(b.x-a.x)*q+Math.cos(v.angle)*12*scale,a.y+(b.y-a.y)*q-Math.sin(q*Math.PI)*64*scale+Math.sin(v.angle)*12*scale,v.size*scale]);
                    }
                    discs(c,primary,qPts);
                }
            }
            if(hit>0) {
                const heavy=['meteor','lightning','vortex','vines','burst'].includes(kind);
                if(drawBack){
                    drawGroundCracks(c,b.x,to.y,radius*(heavy?1.48:1.22),hit,col,{school,scale,aspect,seed:numSeed+17,alpha:1,fissures:heavy?9:7,camera,worldTarget:worldTo});
                    drawVolumetricSmokePlume(c,b.x,to.y,radius*(heavy?1.24:1.0),hit,col,{school,scale,aspect,seed:numSeed+43,count:echo?6:(heavy?12:9),alpha:.8,mode:kind==='meteor'?'dust':'plume'});
                    if(heavy)drawCastLightPillar(c,b.x,to.y,radius*1.04,hit,col,{school,scale,aspect,alpha:.62,height:245,ribbons:2});
                    if(school==='ice')drawFacetedCrystals(c,b.x,to.y,radius*1.12,hit,col,{school:'ice',scale,aspect,seed:numSeed+53,count:echo?5:8,alpha:.92,pass:'back'});
                }
                c.globalAlpha=1-hit;
                drawImpactShockwave(c,{x:b.x,y:b.y,groundY:to.y,radius:radius*1.2,hit,palette:col,scale,aspect,school,seed:numSeed,enchanted,camera,worldTarget:worldTo,pass:layer});
                if(drawFront){
                    if(school==='death')drawVoidSphere(c,b.x,b.y,radius*.96,hit,col,{school:'death',scale,seed:numSeed+67,alpha:.9});
                    if(school==='ice')drawFacetedCrystals(c,b.x,to.y,radius*1.12,hit,col,{school:'ice',scale,aspect,seed:numSeed+53,count:echo?5:8,alpha:.95,pass:'front'});
                    drawImpactDebris(c,b.x,b.y,to.y,radius*(heavy?1.32:1.08),hit,col,{school,scale,aspect,seed:numSeed+37,count:echo?7:(heavy?14:10),alpha:1});
                    drawBouncingSparks(c,b.x,b.y,to.y,radius*(heavy?1.28:1.08),hit,col,{school,scale,aspect,seed:numSeed+79,count:echo?8:(heavy?16:12),alpha:.95});
                    // Preserve exact target-body ellipse ring at (b.x, b.y) for impact framing
                    c.strokeStyle=enchanted?'#fff0a8':light;c.lineWidth=(1-hit)*6*scale;c.beginPath();c.ellipse(b.x,b.y,radius*hit*1.55,radius*hit*1.05,0,0,TAU);c.stroke();
                    if(enchanted){
                        for(let i=0;i<8;i++){const ang=i*TAU/8+hit*1.8;shard(c,b.x+Math.cos(ang)*radius*(.3+hit*1.25),b.y+Math.sin(ang)*radius*(.22+hit*.85),4.5*scale*(1-hit*.4),ang,'#ffe885','#6b3e06');}
                    }
                    if(kind==='meteor') {
                        const spread=Math.sqrt(hit)*radius*1.38;
                        for(let ring=0;ring<3;ring++){c.save();c.globalAlpha*=(1-hit)*(.76-ring*.16);c.strokeStyle=ring%2?primary:ink;c.lineWidth=(4.2-ring*.7)*scale;c.beginPath();c.ellipse(b.x,to.y,spread*(1-ring*.2),spread*(1-ring*.2)*aspect,0,0,TAU);c.stroke();c.restore();}
                        for(const v of particles.groups[22]){
                            const px=b.x+Math.cos(v.angle)*spread*v.speed,py=to.y+Math.sin(v.angle)*spread*aspect-Math.sin(hit*Math.PI)*(22+v.speed*68)*scale;
                            rock(c,px,py,(2+v.size*1.6)*(1-hit*.7)*scale,v.spin+hit*6,col);
                        }
                        for(let i=0;i<7;i++)mist(c,b.x+Math.cos(i*2.4)*spread*.7,to.y+Math.sin(i*2.4)*spread*aspect,26*scale*(1+hit),primary,(1-hit)*.24);
                    }
                    drawSchoolBurstParticles(c,{x:b.x,y:b.y,groundY:to.y,radius:radius*1.5,hit,school,palette:col,scale,seed:numSeed,count:echo?16:28,aspect});
                    drawSparkleField(c,b.x,b.y,radius*1.38,p*4.4,col,{school,scale,seed:numSeed+61,count:echo?8:16,alpha:(1-hit*.8)*.92,rise:40});
                    const burstA=[],burstB=[];
                    for(const v of particles.groups[echo?20:32]){
                        const travel=radius*(.2+easeOutCubic(hit)*1.55)*v.speed,px=b.x+Math.cos(v.angle)*travel,py=b.y+Math.sin(v.angle)*travel*.82+hit*hit*36*scale;
                        const sz=v.size*scale*(1-hit*.6);
                        if(v.phase>.5)burstA.push([px,py,sz]);else burstB.push([px,py,sz]);
                    }
                    discs(c,primary,burstA);discs(c,light,burstB);
                    if(kind==='drain'&&!reflection){
                        const drainAt=v=>sampleArcPoint({t:v,from:to,to:from,bodyFrom:b,bodyTo:caster,arcHeight:68*scale,lateral:16*scale,camera,worldFrom:worldTo,worldTo:worldFrom});
                        const dq=clamp(hit*1.22);
                        const pts=[];for(let k=8;k>=0;k--){const sv=dq-k*.05;if(sv>=0&&sv<=1)pts.push(drainAt(sv));}
                        if(pts.length>=2)drawEnergyRibbon(c,pts,{primary,light,dark,school,headWidth:11*scale,alpha:Math.sin(dq*Math.PI)*.92,coreRatio:.45});
                        discs(c,primary,particles.groups[20].map(v=>{const q=clamp(hit*1.4-v.phase*.3);return [b.x+(caster.x-b.x)*q,b.y+(caster.y-b.y)*q+Math.sin(q*TAU+v.angle)*20*scale,3*scale];}));
                    }
                }
            }
        }
        c.restore();
    }
    return {drawEnvironment(c,{card,...options}){
        const spec=resolve(card);if(spec?.choreography.placement==='field')drawArenaEnvironment(c,{...options,palette:spec.palette});
    },draw(c,options){
        if(options.progress<=0||options.progress>=1)return;
        const spec=resolve(options.card),targets=spec?.area&&options.targets?.length?options.targets:[options.to];
        const worldTargets=spec?.area&&options.worldTargets?.length?options.worldTargets:[options.worldTo];
        const center=options.center||(options.from&&options.to?{x:(options.from.x+options.to.x)/2,y:(options.from.y+options.to.y)/2}:undefined);
        for(let i=0;i<targets.length;i++)draw(c,{...options,spec,center,to:targets[i],worldTo:worldTargets[i]??options.worldTo,echo:i>0});
    }};
}
