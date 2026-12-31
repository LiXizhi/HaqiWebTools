import {inviteImageUrl} from './invite_image_url.js';
import {assetUrl} from './adventure_media_core.js';
import {
    TAU,
    clamp,
    smoothstep,
    easeOutCubic,
    mix,
    schoolDeep,
    resolveGroundAspect,
    sampleArcPoint,
    drawSoftGlow,
    drawGroundShadow,
    drawCurvedSpriteAlongArc,
    drawPerspectiveMagicCircle,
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
    drawVolumetricSmokePlume,
    drawBouncingSparks,
    drawFacetedCrystals,
    drawVoidSphere,
    drawSunIrisPillar,
} from './spell_vfx_primitives.js';

const smooth=smoothstep;
// Canonical horizontal (left->right, rot=0) hand-painted projectile & impact entry per school.
// Used for curved sprite-ribbon flight on seeker bolts, party relay arcs, and non-painterly spells.
const SCHOOL_CANONICAL_BASE={
    fire:'Fire_SingleAttack_Level1',
    ice:'Ice_SingleAttack_Level2',
    storm:'Storm_SingleAttack_Level1',
    life:'Life_SingleAttack_Level1',
    death:'Death_SingleAttackWithDOT_Level4',
    balance:'Fire_SingleAttack_Level1',
};

function visualSeed(value){
    if(typeof value==='number'&&Number.isFinite(value))return Math.abs(value)%10000;
    let hash=2166136261;for(const char of String(value))hash=Math.imul(hash^char.charCodeAt(0),16777619);
    return (hash>>>0)%10000;
}

export function validatePainterlySpells(manifest) {
    if(manifest?.version!==1||!manifest.sheets||!manifest.bases)throw new Error('手绘法术清单无效');
    const styles=['comet','meteor','nova','icefall','icecrown','lightning','orb','cyclone','leaf','vines','heal','ghost','seal','drain'];
    for(const [base,row] of Object.entries(manifest.bases)){
        const sheet=manifest.sheets[row.sheet];
        if(!sheet||!styles.includes(row.style)||!row.school||!Array.isArray(row.palette)||row.palette.length!==3)throw new Error('手绘法术配置无效：'+base);
        if(row.upright!==undefined&&typeof row.upright!=='boolean')throw new Error('手绘法术朝向无效：'+base);
        for(const rect of [row.release,row.impact])if(!Array.isArray(rect)||rect.length!==4||rect.some(v=>!Number.isInteger(v))||rect[0]<0||rect[1]<0||rect[2]<=0||rect[3]<=0||rect[0]+rect[2]>sheet.width||rect[1]+rect[3]>sheet.height)throw new Error('手绘法术裁切越界：'+base);
    }
    for(const row of Object.values(manifest.sheets)){
        if(!/^[a-f0-9]{64}$/.test(row.sha256)||row.size<=0||row.size>100000||row.width<=0||row.height<=0)throw new Error('手绘图集超过预算或缺少校验信息');
        assetUrl(row,'cdn');assetUrl(row,'local');
    }
    return Object.keys(manifest.bases).length;
}

// Visual time follows the engine's existing impact boundary; no battle clock or RNG is changed.
export function painterlySpellPhase(p,timeline={attack:.24,impact:.7}){
    return {charge:smooth(p/timeline.attack),flight:smooth((p-timeline.attack)/(timeline.impact-timeline.attack)),hit:clamp((p-timeline.impact)/(1-timeline.impact)),impacted:p>=timeline.impact,alpha:Math.min(1,p*10,(1-p)*8)};
}

export async function loadPainterlySpellArt(mode,read){
    const manifest=await read('data/adventure/painterly-spells.json');validatePainterlySpells(manifest);
    const images=new Map(),pending=new Map(),reported=new Set();
    function ensureSheet(id){
        if(!id||!manifest.sheets[id])return Promise.resolve(null);
        if(images.has(id))return Promise.resolve(images.get(id));
        if(!pending.has(id))pending.set(id,new Promise((resolve,reject)=>{
            const image=new Image();image.crossOrigin='anonymous';
            const done=()=>{clearTimeout(timer);image.onload=image.onerror=null;};
            const fail=()=>{done();pending.delete(id);reject(new Error('手绘法术图集加载失败：'+id));};
            const timer=setTimeout(fail,12000);
            image.onerror=fail;image.onload=async()=>{done();try{await image.decode?.();}catch{/* onload already confirms usable pixels. */}images.set(id,image);reported.delete(id);resolve(image);};
            image.src=inviteImageUrl(assetUrl(manifest.sheets[id],mode));
        }));
        return pending.get(id);
    }
    function ensure(base){
        const row=manifest.bases[base];if(!row)return Promise.resolve(null);
        // Also warm the school's canonical horizontal projectile sheet when a spell uses a secondary sheet (e.g. fire-a/ice-a).
        const schoolBase=SCHOOL_CANONICAL_BASE[row.school];
        const schoolSheet=schoolBase&&manifest.bases[schoolBase]?.sheet;
        if(schoolSheet&&schoolSheet!==row.sheet)void ensureSheet(schoolSheet).catch(()=>{});
        return ensureSheet(row.sheet);
    }
    function schoolArt(school){
        const base=SCHOOL_CANONICAL_BASE[school]||SCHOOL_CANONICAL_BASE.fire;
        const row=manifest.bases[base];if(!row)return null;
        const image=images.get(row.sheet);if(!image)return null;
        return {image,row};
    }
    function draw(c,options){
        const row=manifest.bases[options.spec.base];if(!row)return false;
        const image=images.get(row.sheet);if(!image)return false;
        drawPainterlySpell(c,image,row,{...options,schoolArt:schoolArt(row.school)});return true;
    }
    async function warm(base){try{return await ensure(base);}catch(error){const id=manifest.bases[base]?.sheet;if(!reported.has(id)){reported.add(id);console.warn('手绘法术暂不可用，保留原特效：',error);}return null;}}
    async function warmSchool(school){const base=SCHOOL_CANONICAL_BASE[school];return base?warm(base):null;}
    return {manifest,images,ensure:warm,ensureSchool:warmSchool,schoolArt,draw};
}

function sprite(c,image,rect,x,y,size,angle=0,alpha=1,sx=1,sy=1){
    if(size<=0||alpha<=0)return;
    const ratio=rect[2]/rect[3],w=ratio>=1?size:size*ratio,h=ratio>=1?size/ratio:size;
    c.save();
    c.globalAlpha*=clamp(alpha);
    c.translate(x,y);
    if(angle)c.rotate(angle);
    if(sx!==1||sy!==1)c.scale(sx,sy);
    c.drawImage(image,...rect,-w/2,-h/2,w,h);
    c.restore();
}

function chargeStreams(c,row,x,y,r,charge,seed,scale,aspect){
    const [primary,light]=row.palette;
    const deep=schoolDeep(row.school,row.palette);
    c.save();
    for(let i=0;i<16;i++){
        const v=(i*.61803398875+seed*.017)%1;
        const t=clamp(charge*1.45-v*.45);
        if(t<=0||t>=1)continue;
        const ang=i*2.399963+seed*.19+t*3.2;
        const dist=r*(1.35-easeOutCubic(t)*1.12)*(.55+v*.65);
        const px=x+Math.cos(ang)*dist;
        const py=y+Math.sin(ang)*dist*aspect-(1-t)*r*.22;
        const prevDist=dist+r*.24*(1-t);
        const tx=x+Math.cos(ang-.35)*prevDist;
        const ty=y+Math.sin(ang-.35)*prevDist*aspect-(1-t)*r*.22;
        const w=Math.max(1.2,(1.6+v*1.8)*scale*(1-t*.25));
        c.globalAlpha=Math.sin(t*Math.PI)*.36;
        c.strokeStyle=deep;c.lineWidth=w*2.2;
        c.beginPath();c.moveTo(tx,ty);c.lineTo(px,py);c.stroke();
        c.globalAlpha=Math.sin(t*Math.PI)*.92;
        c.strokeStyle=i%2?light:primary;c.lineWidth=w;
        c.beginPath();c.moveTo(tx,ty);c.lineTo(px,py);c.stroke();
    }
    c.restore();
}

function drawTargetReticle(c,x,y,r,t,palette,school,aspect,scale){
    const [primary,light]=palette;
    const deep=schoolDeep(school,palette);
    const shrink=1.24-easeOutCubic(t)*.42;
    c.save();
    c.translate(x,y);c.scale(1,aspect);
    c.beginPath();c.arc(0,0,r*shrink,0,TAU);
    c.globalAlpha=Math.min(1,t*2.4)*.32;
    c.strokeStyle=deep;c.lineWidth=5.4*scale;c.stroke();
    c.globalAlpha=Math.min(1,t*2.4)*.82;
    c.strokeStyle=primary;c.lineWidth=2.2*scale;c.stroke();
    c.rotate(t*TAU*.65);
    c.strokeStyle=light;c.lineWidth=1.4*scale;
    c.beginPath();c.arc(0,0,r*(.45+t*.32),0,TAU);c.stroke();
    for(let i=0;i<4;i++){
        const ang=i*Math.PI/2;
        c.beginPath();c.moveTo(Math.cos(ang)*r*shrink*.76,Math.sin(ang)*r*shrink*.76);
        c.lineTo(Math.cos(ang)*r*shrink*1.12,Math.sin(ang)*r*shrink*1.12);c.stroke();
    }
    c.restore();
}

// Painterly 2.5D curved-sprite seeker missile launched from caster to target (reuses canonical
// hand-painted school comet/lance/lightning/leaf/wisp sprite with curved trailing echoes!).
function drawPainterlySeeker(c,{q,from,to,caster,target,arcHeight,lateral,palette,school,scale,aspect,seed,r,width,camera,worldFrom,worldTo,enchanted,schoolArt,phase,drawBack=true,drawFront=true}){
    if(q<=0||q>=1)return;
    const activePalette=enchanted?['#ffcf48','#fff7be','#8a520a']:palette;
    const [primary,light,dark]=activePalette;
    const pointAt=t=>sampleArcPoint({t,from,to,bodyFrom:caster,bodyTo:target,arcHeight,lateral,camera,worldFrom,worldTo});
    const head=pointAt(q),prev=pointAt(Math.max(0,q-.05));
    const tangent=Math.atan2(head.y-prev.y,head.x-prev.x);
    if(drawBack){
        drawGroundElementalTrail(c,pointAt,q,activePalette,{school,scale,aspect,seed,alpha:.78});
        drawGroundShadow(c,head.groundX,head.groundY,r*.48*head.groundScale,r*.48*aspect*head.groundScale,head.altitudeFactor,.54);
        drawSoftGlow(c,head.groundX,head.groundY,r*.78*head.groundScale,primary,.38,aspect);
    }
    if(!drawFront)return head;
    if(q<.34){
        drawLaunchMuzzleFlash(c,caster.x,caster.y,Math.atan2(target.y-caster.y,target.x-caster.x),q/.34,{palette:activePalette,school,radius:r*.78,scale,seed});
    }
    drawHelicalFlightStrands(c,pointAt,q,{palette:activePalette,school,radius:r*.28,scale,alpha:.82,pass:'back'});
    const pts=[];for(let k=10;k>=0;k--){const sv=q-k*.042;if(sv>=0)pts.push(pointAt(sv));}
    if(pts.length>=2)drawEnergyRibbon(c,pts,{primary,light,dark,school,headWidth:r*.24,alpha:.88,coreRatio:.42});
    drawFlightWakeParticles(c,pointAt,q,{school,palette:activePalette,scale,seed,count:20,spread:17});
    if(schoolArt?.image&&schoolArt?.row?.release){
        const rect=schoolArt.row.release,ratio=rect[2]/rect[3];
        const len=Math.min(r*2.4,width*.44),thick=len/Math.max(.8,ratio);
        drawSoftGlow(c,head.x,head.y,r*.52*(head.scale||1),primary,.42,1);
        drawCurvedSpriteAlongArc(c,schoolArt.image,rect,pointAt,q,{length:len,thickness:thick,trailSpan:.34,phase,alpha:1,slices:9,waveAmp:6*scale,maxWidth:width*.52});
    }else{
        drawSchoolProjectileHead(c,head.x,head.y,tangent,r*.3*(head.scale||1),{school,palette:activePalette,phase});
    }
    drawHelicalFlightStrands(c,pointAt,q,{palette:activePalette,school,radius:r*.26,scale,alpha:.86,pass:'front'});
    return head;
}

// Boiling dual-layer living impact burst using the hand-painted impact sprite (feels hand-animated, not a frozen sticker).
function drawLivingImpactSprite(c,image,rect,x,y,impactSize,hit,style,fade,maxWidth){
    const capped=Math.min(impactSize,maxWidth);
    const punch=Math.sin(clamp(hit/.2)*Math.PI)*.18;
    const sx=1+punch*.5+hit*.08,sy=1+punch*.36-hit*.04;
    const baseAngle=style==='seal'?hit*.48:0;
    // Secondary swirling under-layer: horizontally mirrored & phase-shifted so flames/crystals visibly churn and billow!
    const churnAngle=style==='seal'?-hit*.35:Math.sin(hit*14)*.08;
    sprite(c,image,rect,x,y-hit*capped*.04,capped*(.92+hit*.14),churnAngle,fade*.58,-sx*.96,sy*1.04);
    // Primary elastic impact burst
    sprite(c,image,rect,x,y,capped,baseAngle,fade,sx,sy);
    // Quick radiant peak-frame expansion pulse right on impact (hit 0..0.28)
    if(hit<.28){
        const flash=(1-hit/.28)*.46;
        sprite(c,image,rect,x,y,capped*(1.04+hit*.32),baseAngle,flash,sx,sy);
    }
}

export function drawPainterlySpell(c,image,row,{spec,p,a,b,caster,from,to,radius,scale,timeline,width,height,echo=false,reflection=false,failed=false,reducedMotion=false,seed=0,camera=null,worldFrom=null,worldTo=null,enchanted=false,schoolArt=null,layer='both'}){
    seed=visualSeed(seed);
    const drawBack=layer!=='front';
    const drawFront=layer!=='back';
    // Cinematic cameras already enlarge actors. Keep painted impacts inside the shot.
    const r=Math.min(radius,width*.12,height*.15);
    const {charge,hit,impacted,alpha}=painterlySpellPhase(p,timeline);
    const rawFlight=clamp((p-timeline.attack)/Math.max(.01,timeline.impact-timeline.attack));
    // Immediate, crisp flight progression across the entire travel window (no sluggish double-easing!).
    const flight=clamp(rawFlight*.85+easeOutCubic(rawFlight)*.15);
    const palette=row.palette,[primary,light,dark]=palette;
    const activePalette=enchanted?['#ffcf48','#fff7be','#8a520a']:palette;
    const dir=b.x>=caster.x?1:-1;
    const size=r*3.4,style=row.style,aspect=resolveGroundAspect(camera,.46);
    const groundFrom={x:from?.x??caster.x,y:from?.y??caster.y+45*scale,scale:from?.scale??1};
    const groundTo={x:to?.x??b.x,y:to?.y??b.y+45*scale,scale:to?.scale??1};
    const upright=!!row.upright;
    // Horizontal sprites without custom rotation bend smoothly along the 3D arc!
    const canSliceCurve=!upright&&!(row.releaseRotation)&&row.release[2]>=row.release[3]*1.15;
    const release=(x,y,sz,ang=0,al=1,sx=1,sy=1)=>{
        const capped=Math.min(sz,width*.56);
        sprite(c,image,row.release,x,y,capped,upright?0:ang+(row.releaseRotation??0),al,upright?dir:sx,upright?1:sy);
    };
    c.save();c.globalAlpha*=alpha;c.shadowBlur=0;
    if(failed){
        if(!echo&&drawFront){
            release(caster.x,caster.y-p*r*.65,r*(.7+charge*.45),-.25*p,(1-p)*.42,dir,1);
            drawSchoolBurstParticles(c,{x:caster.x,y:caster.y,groundY:groundFrom.y,radius:r*.55,hit:p,school:row.school,palette:['#9aa1af','#dbe2ee','#5a616d'],scale,seed,count:12,aspect});
        }
        c.restore();return;
    }
    if(reducedMotion){
        // Calm, low-flash accessibility choreography: still preserves readable caster wind-up -> smooth glide -> gentle impact fade.
        if(p<timeline.attack){
            if(!echo){
                if(drawBack)drawSoftGlow(c,caster.x,groundFrom.y,r*.92,primary,.24+.18*charge,aspect);
                if(drawFront)release(caster.x,caster.y,r*(.45+charge*.42),0,charge*.75,upright?dir:1,1);
            }
        }else if(!impacted){
            const gx=mix(caster.x,b.x,flight),gy=mix(caster.y,b.y,flight)-Math.sin(flight*Math.PI)*r*.42;
            const ang=Math.atan2(b.y-caster.y,b.x-caster.x);
            if(drawBack)drawGroundShadow(c,mix(groundFrom.x,groundTo.x,flight),mix(groundFrom.y,groundTo.y,flight),r*.34,r*.34*aspect,Math.sin(flight*Math.PI),.34);
            if(drawFront)release(gx,gy,Math.min(size*.68,width*.48),upright?0:ang,.88,upright?dir:1,1);
        }else{
            const fade=1-smooth((hit-.45)/.55);
            if(drawBack)drawSoftGlow(c,b.x,groundTo.y,r*(.6+hit*.45),primary,.28*fade,aspect);
            if(drawFront)sprite(c,image,row.impact,b.x,b.y,Math.min(size*(.68+hit*.16),width*.52),0,.82*fade,upright?dir:1,1);
        }
        c.restore();return;
    }
    // Theatrical atmospheric contrast veil renders in the BACK pass so the sunlit stone dims while characters stay vibrant!
    if(!echo){
        if(drawBack){
            c.fillStyle=`rgba(10,16,32,${Math.sin(p*Math.PI)*.28})`;c.fillRect(0,0,width,height);
        }
        // Progressive self-drawing magic circle split across back/front so caster stands INSIDE the circle & floating runes!
        const circleAlpha=p<timeline.attack?(.42+charge*.58):(1-rawFlight*.55)*.62;
        const circleReveal=p<timeline.attack?charge:1;
        drawPerspectiveMagicCircle(c,caster.x,groundFrom.y,r*(.78+charge*.3),p,activePalette,{aspect,alpha:circleAlpha,scale,school:row.school,camera,worldCenter:worldFrom,pass:layer,reveal:circleReveal});
        const rings=spec?.variantAura?.rings||0;
        if(drawFront&&(rings>0||enchanted)){
            drawOrbiting3DRings(c,caster.x,caster.y,r*.84,p,enchanted?['#ffcf48','#fff7be','#8a520a']:[spec.variantAura.color||primary,light,dark],{aspect:aspect*.9,scale,rings:enchanted?2:1,nodesPerRing:6,alpha:(1-rawFlight*.65)*.84,school:row.school});
        }
        if(p<timeline.attack){
            // Dramatic 2-beat wind-up (前摇): back volumetric light pillar + floor shadow, front converging streams + sparkles + coiled spell!
            const coil=smooth((charge-.32)/.68);
            const gatherX=caster.x-dir*10*scale*coil;
            const gatherY=caster.y+mix(14,-12,easeOutCubic(charge))*scale;
            const breath=1+Math.sin(charge*Math.PI*3)*.06;
            if(drawBack){
                if(style==='heal'){
                    drawSunIrisPillar(c,caster.x,groundFrom.y,r*.92,charge,activePalette,{school:row.school,scale,aspect,seed,alpha:.74,height:220,pass:'back'});
                }else{
                    drawCastLightPillar(c,caster.x,groundFrom.y,r*.92,charge,activePalette,{school:row.school,scale,aspect,alpha:.66,height:220,ribbons:2});
                }
                drawGroundShadow(c,caster.x,groundFrom.y,r*.5*charge,r*.5*aspect*charge,.18,.42);
            }
            if(drawFront){
                if(style==='heal')drawSunIrisPillar(c,caster.x,groundFrom.y,r*.92,charge,activePalette,{school:row.school,scale,aspect,seed,alpha:.74,height:220,pass:'front'});
                chargeStreams(c,row,gatherX,gatherY,r*1.28,charge,seed,scale,aspect);
                drawSparkleField(c,caster.x,caster.y,r*1.15,p*3.2,activePalette,{school:row.school,scale,seed,count:16,alpha:charge*.92,rise:34});
                drawSoftGlow(c,gatherX,gatherY,r*(.42+charge*.62),primary,charge*.52,1);
                drawSoftGlow(c,gatherX,gatherY,r*(.2+coil*.3),light,coil*.82,1);
                if(coil>.28){
                    drawScatteredLightRays(c,gatherX,gatherY,r*(.62+coil*.48),1-coil,activePalette,{school:row.school,scale:scale*.75,seed:seed+7,count:8,alpha:coil*.68,anamorphic:false});
                }
                if(coil>.04){
                    release(gatherX,gatherY,r*(.26+coil*.98)*breath,Math.sin(p*10)*.05,coil*.96,dir,1);
                }
            }
        }
    }
    if(p>=timeline.attack&&!impacted){
        const swell=.82+Math.sin(rawFlight*Math.PI)*.24;
        if(['comet','orb','leaf','ghost','drain'].includes(style)){
            const arcH=r*(style==='leaf'?.95:style==='ghost'?.72:.86);
            const curveAmp=style==='leaf'?r*.36:style==='ghost'?-r*.26:r*.14;
            const pointAt=t=>sampleArcPoint({t,from:groundFrom,to:groundTo,bodyFrom:caster,bodyTo:b,arcHeight:arcH,lateral:curveAmp,camera,worldFrom,worldTo});
            const head=pointAt(flight),prev=pointAt(Math.max(0,flight-.045));
            const tangent=Math.atan2(head.y-prev.y,head.x-prev.x);
            const depthMul=Math.max(.72,Math.min(1.32,head.scale||1));
            if(drawBack){
                drawGroundElementalTrail(c,pointAt,flight,activePalette,{school:row.school,scale,aspect,seed,alpha:.82});
                drawGroundShadow(c,head.groundX,head.groundY,r*.52*head.groundScale,r*.52*aspect*head.groundScale,head.altitudeFactor,.56);
                drawSoftGlow(c,head.groundX,head.groundY,r*.88*head.groundScale,primary,.38*(1-head.altitudeFactor*.25),aspect);
            }
            if(drawFront){
                if(!echo&&rawFlight<.32){
                    drawLaunchMuzzleFlash(c,caster.x,caster.y,Math.atan2(b.y-caster.y,b.x-caster.x),rawFlight/.32,{palette:activePalette,school:row.school,radius:r*.86,scale,seed});
                }
                drawHelicalFlightStrands(c,pointAt,flight,{palette:activePalette,school:row.school,radius:r*.34,scale,alpha:.82,pass:'back'});
                const ribbonPts=[];
                for(let k=11;k>=0;k--){const sampleT=flight-k*.036;if(sampleT>=0)ribbonPts.push(pointAt(sampleT));}
                if(ribbonPts.length>=2){
                    drawEnergyRibbon(c,ribbonPts,{primary:activePalette[0],light:activePalette[1],dark:activePalette[2],school:row.school,headWidth:r*.28,alpha:.88,coreRatio:.42});
                }
                drawFlightWakeParticles(c,pointAt,flight,{school:row.school,palette:activePalette,scale,seed,count:echo?16:28,spread:20});
                drawSoftGlow(c,head.x,head.y,r*.68*depthMul,primary,.46,1);
                if(canSliceCurve){
                    const ratio=row.release[2]/row.release[3];
                    const len=Math.min(size*.96*swell,width*.54),thick=len/Math.max(.9,ratio);
                    drawCurvedSpriteAlongArc(c,image,row.release,pointAt,flight,{length:len,thickness:thick,trailSpan:.34,phase:p*5,alpha:1,slices:9,waveAmp:6.5*scale,maxWidth:width*.54});
                }else{
                    const speedStretch=upright?1:1+Math.sin(rawFlight*Math.PI)*.14;
                    const speedSquash=upright?1:1-Math.sin(rawFlight*Math.PI)*.08;
                    for(let i=2;i>=1;i--){
                        const f=clamp(flight-i*.045),ghost=pointAt(f);
                        release(ghost.x,ghost.y,size*.66*swell*(ghost.scale||1),tangent,.2/i,speedStretch,speedSquash);
                    }
                    release(head.x,head.y,size*.88*swell*depthMul,tangent,1,speedStretch,speedSquash);
                }
                drawHelicalFlightStrands(c,pointAt,flight,{palette:activePalette,school:row.school,radius:r*.34,scale,alpha:.92,pass:'front'});
            }
        }else if(['meteor','icefall'].includes(style)){
            const skyStart={x:b.x-dir*r*2.2,y:b.y-r*3.6};
            const flareT=clamp(rawFlight/.36);
            if(drawFront&&flareT>0&&flareT<1){
                const flareAt=t=>({x:mix(caster.x,skyStart.x,t),y:mix(caster.y,skyStart.y,t)-Math.sin(t*Math.PI)*r*.4,scale:1});
                if(!echo&&flareT<.42)drawLaunchMuzzleFlash(c,caster.x,caster.y,Math.atan2(skyStart.y-caster.y,skyStart.x-caster.x),flareT/.42,{palette:activePalette,school:row.school,radius:r*.78,scale,seed});
                const fPts=[];for(let k=8;k>=0;k--){const sv=flareT-k*.05;if(sv>=0)fPts.push(flareAt(sv));}
                if(fPts.length>=2)drawEnergyRibbon(c,fPts,{primary:activePalette[0],light:activePalette[1],dark:activePalette[2],school:row.school,headWidth:r*.22,alpha:.88,coreRatio:.42});
                if(schoolArt?.image&&schoolArt?.row?.release){
                    const rect=schoolArt.row.release,ratio=rect[2]/rect[3];
                    const len=Math.min(r*1.9,width*.36),thick=len/Math.max(.9,ratio);
                    drawCurvedSpriteAlongArc(c,schoolArt.image,rect,flareAt,flareT,{length:len,thickness:thick,trailSpan:.36,phase:p*6,alpha:.95,slices:7,waveAmp:4*scale,maxWidth:width*.42});
                }else{
                    const fh=flareAt(flareT),fp=flareAt(Math.max(0,flareT-.06));
                    drawSchoolProjectileHead(c,fh.x,fh.y,Math.atan2(fh.y-fp.y,fh.x-fp.x),r*.26,{school:row.school,palette:activePalette,phase:p*8});
                }
            }
            const dropT=clamp((rawFlight-.18)/.82);
            const dropQ=dropT*.55+dropT*dropT*.45;
            if(drawBack){
                drawTargetReticle(c,b.x,groundTo.y,r*1.02,rawFlight,activePalette,row.school,aspect,scale);
                drawGroundShadow(c,b.x,groundTo.y,r*(.28+dropQ*.66),r*(.28+dropQ*.66)*aspect,1-dropQ,.56);
                drawSoftGlow(c,b.x,groundTo.y,r*(.48+dropQ*.82),primary,.32+dropQ*.34,aspect);
            }
            if(drawFront&&dropT>0){
                if(dropT<.45){
                    drawScatteredLightRays(c,skyStart.x,skyStart.y,r*1.2,dropT/.45,activePalette,{school:row.school,scale,seed:seed+101,count:10,alpha:(1-dropT/.45)*.82,anamorphic:true});
                }
                const head={x:mix(skyStart.x,b.x,dropQ),y:mix(skyStart.y,b.y,dropQ)};
                const theta=Math.atan2(b.y-skyStart.y,b.x-skyStart.x);
                const pointAt=v=>({x:mix(skyStart.x,b.x,v),y:mix(skyStart.y,b.y,v),scale:.76+v*.36});
                const ribbonPts=[];for(let k=10;k>=0;k--){const sv=dropQ-k*.042;if(sv>=0)ribbonPts.push(pointAt(sv));}
                if(ribbonPts.length>=2){
                    drawEnergyRibbon(c,ribbonPts,{primary:activePalette[0],light:activePalette[1],dark:activePalette[2],school:row.school,headWidth:r*.38,alpha:.9,coreRatio:.44});
                }
                drawFlightWakeParticles(c,pointAt,dropQ,{school:row.school,palette:activePalette,scale,seed,count:echo?18:30,spread:26});
                const reentrySize=size*(.84+dropQ*.3);
                drawSoftGlow(c,head.x,head.y,r*.74,primary,.48,1);
                if(canSliceCurve){
                    const ratio=row.release[2]/row.release[3];
                    drawCurvedSpriteAlongArc(c,image,row.release,pointAt,dropQ,{length:Math.min(reentrySize,width*.54),thickness:Math.min(reentrySize,width*.54)/Math.max(.9,ratio),trailSpan:.34,phase:p*6,alpha:Math.min(1,dropT*5),slices:8,waveAmp:5*scale,maxWidth:width*.54});
                }else{
                    release(head.x,head.y,reentrySize,theta,Math.min(1,dropT*5),upright?dir:1.12,upright?1:.9);
                }
            }
        }else if(style==='lightning'){
            const boltQ=clamp(rawFlight/.44);
            if(boltQ<1){
                const boltHead=drawPainterlySeeker(c,{q:boltQ,from:groundFrom,to:groundTo,caster,target:b,arcHeight:r*.82,lateral:-r*.14,palette:activePalette,school:row.school,scale,aspect,seed,r,width,camera,worldFrom,worldTo,enchanted,schoolArt:{image,row},phase:p*7,drawBack,drawFront});
                if(drawFront&&boltHead)drawBranchingLightning(c,caster.x,caster.y,boltHead.x,boltHead.y,{palette:activePalette,school:row.school,scale:scale*.82,seed:seed+19,phase:p,alpha:.92,branches:3});
            }
            const skyX=b.x-dir*r*.24,skyY=Math.max(12,b.y-r*3.3);
            const strike=smooth((rawFlight-.32)/.16);
            if(drawBack){
                drawTargetReticle(c,b.x,groundTo.y,r*.92,rawFlight,activePalette,row.school,aspect,scale);
                if(strike>.02){
                    drawGroundCracks(c,b.x,groundTo.y,r*1.15,clamp((rawFlight-.32)/.68)*.6,activePalette,{school:row.school,scale,aspect,seed:seed+13,alpha:strike*.82,fissures:7,camera,worldTarget:worldTo});
                    drawSoftGlow(c,b.x,groundTo.y,r*1.3,primary,strike*.52,aspect);
                }
            }
            if(drawFront&&strike>.02){
                drawSoftGlow(c,skyX,skyY+r*.35,r*1.25,dark||primary,strike*.52,.48);
                drawScatteredLightRays(c,skyX,skyY+r*.3,r*1.15,clamp((rawFlight-.32)/.68),activePalette,{school:row.school,scale:scale*.9,seed:seed+31,count:10,alpha:strike*.78,anamorphic:true});
                drawBranchingLightning(c,skyX,skyY,b.x,b.y,{palette:activePalette,school:row.school,scale:scale*1.22,seed,phase:p,alpha:strike,branches:5});
                drawBranchingLightning(c,caster.x,caster.y,b.x,b.y,{palette:activePalette,school:row.school,scale:scale*.7,seed:seed+71,phase:p+.17,alpha:strike*(1-rawFlight*.5)*.76,branches:2});
                release(b.x,b.y-r*.82,size*1.24,Math.PI/2,strike*.95,.96,1.12);
            }
        }else if(style==='nova'){
            if(drawFront&&!echo&&rawFlight<.32){
                drawLaunchMuzzleFlash(c,caster.x,caster.y,Math.atan2(b.y-caster.y,b.x-caster.x),rawFlight/.32,{palette:activePalette,school:row.school,radius:r*.86,scale,seed});
            }
            for(let i=0;i<3;i++){
                const lt=clamp((rawFlight-i*.08)/.84);
                if(lt<=0)continue;
                const eq=lt*.82+easeOutCubic(lt)*.18;
                const lat=(i-1)*r*.68;
                const arcH=r*(.78+(i===1?.34:.08));
                const pointAt=v=>sampleArcPoint({t:v,from:groundFrom,to:groundTo,bodyFrom:caster,bodyTo:b,arcHeight:arcH,lateral:lat,camera,worldFrom,worldTo});
                const head=pointAt(eq),prev=pointAt(Math.max(0,eq-.045));
                const tangent=Math.atan2(head.y-prev.y,head.x-prev.x);
                if(drawBack){
                    if(i===1)drawGroundElementalTrail(c,pointAt,eq,activePalette,{school:row.school,scale,aspect,seed:seed+i*17,alpha:.72});
                    drawGroundShadow(c,head.groundX,head.groundY,r*.34*head.groundScale,r*.34*aspect*head.groundScale,head.altitudeFactor,.42);
                }
                if(drawFront){
                    const pts=[];for(let k=9;k>=0;k--){const sv=eq-k*.042;if(sv>=0)pts.push(pointAt(sv));}
                    if(pts.length>=2)drawEnergyRibbon(c,pts,{primary:activePalette[0],light:activePalette[1],dark:activePalette[2],school:row.school,headWidth:r*.2,alpha:.88,coreRatio:.42});
                    drawFlightWakeParticles(c,pointAt,eq,{school:row.school,palette:activePalette,scale:scale*.85,seed:seed+i*29,count:12,spread:14});
                    drawSoftGlow(c,head.x,head.y,r*.44,primary,.42,1);
                    if(canSliceCurve){
                        const ratio=row.release[2]/row.release[3];
                        const len=Math.min(size*(.58+i*.06),width*.42);
                        drawCurvedSpriteAlongArc(c,image,row.release,pointAt,eq,{length:len,thickness:len/Math.max(.9,ratio),trailSpan:.34,phase:p*5+i,alpha:Math.min(1,lt*5),slices:7,waveAmp:4.5*scale,maxWidth:width*.48});
                    }else{
                        release(head.x,head.y,size*(.52+i*.05)*(head.scale||1),tangent,Math.min(1,lt*5),upright?dir:1.12,upright?1:.9);
                    }
                }
            }
        }else{
            // Ground-emergent & aura styles (vines, icecrown, cyclone, heal, seal):
            const dist=Math.hypot(b.x-caster.x,b.y-caster.y);
            const seekQ=clamp(rawFlight/.48);
            if(dist>28&&seekQ<1){
                drawPainterlySeeker(c,{q:seekQ,from:groundFrom,to:groundTo,caster,target:b,arcHeight:r*(style==='heal'?.92:.62),lateral:r*.16,palette:activePalette,school:row.school,scale,aspect,seed,r,width,camera,worldFrom,worldTo,enchanted,schoolArt,phase:p*6,drawBack,drawFront});
            }else if(dist<=28&&seekQ<1){
                if(drawBack){
                    if(style==='heal')drawSunIrisPillar(c,caster.x,groundFrom.y,r*.96,seekQ,activePalette,{school:row.school,scale,aspect,seed,alpha:.84,height:245,pass:'back'});
                    else drawCastLightPillar(c,caster.x,groundFrom.y,r*.96,seekQ,activePalette,{school:row.school,scale,aspect,alpha:.82,height:240,ribbons:3});
                }
                if(drawFront){
                    if(!echo&&seekQ<.45)drawLaunchMuzzleFlash(c,caster.x,caster.y,-Math.PI/2,seekQ/.45,{palette:activePalette,school:row.school,radius:r*.82,scale,seed});
                    if(style==='heal')drawSunIrisPillar(c,caster.x,groundFrom.y,r*.96,seekQ,activePalette,{school:row.school,scale,aspect,seed,alpha:.84,height:245,pass:'front'});
                    drawOrbiting3DRings(c,caster.x,caster.y-r*.45*seekQ,r*(.46+seekQ*.46),p*1.5,activePalette,{aspect,scale,rings:2,nodesPerRing:6,alpha:Math.sin(seekQ*Math.PI)*.92,school:row.school});
                    drawSoftGlow(c,caster.x,caster.y-r*.38*seekQ,r*(.42+seekQ*.35),light,Math.sin(seekQ*Math.PI)*.55,1);
                }
            }
            const eruptT=clamp((rawFlight-.36)/.64);
            if(eruptT>0){
                const grow=easeOutCubic(eruptT),lift=(1-grow)*r*.68;
                const elastic=grow<.45?mix(.45,1.14,grow/.45):mix(1.14,1,(grow-.45)/.55);
                if(drawBack){
                    if(style==='heal'){
                        drawSunIrisPillar(c,b.x,groundTo.y,r*1.12,eruptT*.85,activePalette,{school:row.school,scale,aspect,seed:seed+5,alpha:.86,height:280,pass:'back'});
                    }else{
                        drawGroundCracks(c,b.x,groundTo.y,r*1.25,eruptT*.55,activePalette,{school:row.school,scale,aspect,seed:seed+23,alpha:grow*.92,fissures:8,camera,worldTarget:worldTo});
                        drawCastLightPillar(c,b.x,groundTo.y,r*.95,eruptT*.9,activePalette,{school:row.school,scale,aspect,alpha:.58,height:230,ribbons:2});
                    }
                    if(style==='icecrown'||row.school==='ice'){
                        drawFacetedCrystals(c,b.x,groundTo.y,r*1.08,eruptT*.85,activePalette,{school:row.school,scale,aspect,seed:seed+47,count:8,alpha:grow*.94,pass:'back'});
                    }
                    drawGroundShadow(c,b.x,groundTo.y,r*.58*grow,r*.58*aspect*grow,0,.4);
                }
                drawPerspectiveMagicCircle(c,b.x,groundTo.y,r*(.68+grow*.6),p,activePalette,{aspect,alpha:grow*.95,scale,school:row.school,camera,worldCenter:worldTo,pass:layer,reveal:eruptT});
                if(drawFront){
                    if(style==='heal')drawSunIrisPillar(c,b.x,groundTo.y,r*1.12,eruptT*.85,activePalette,{school:row.school,scale,aspect,seed:seed+5,alpha:.86,height:280,pass:'front'});
                    if(style==='icecrown'||row.school==='ice'){
                        drawFacetedCrystals(c,b.x,groundTo.y,r*1.08,eruptT*.85,activePalette,{school:row.school,scale,aspect,seed:seed+47,count:8,alpha:grow*.94,pass:'front'});
                    }
                    drawOrbiting3DRings(c,b.x,b.y,r*(.72+grow*.32),p,activePalette,{aspect:aspect*.95,scale,rings:style==='cyclone'?3:2,nodesPerRing:style==='heal'?8:6,alpha:grow*.9,school:row.school});
                    release(b.x,b.y+lift,size*(.4+.56*grow),style==='seal'?eruptT*.65:Math.sin(eruptT*6)*.05,grow,upright?dir:elastic,upright?1:(.45+.55*grow));
                    drawSchoolBurstParticles(c,{x:b.x,y:b.y,groundY:groundTo.y,radius:r*1.05,hit:1-eruptT*.82,school:row.school,palette:activePalette,scale,seed,count:18,aspect});
                    drawSparkleField(c,b.x,b.y,r*1.15,p*3.6,activePalette,{school:row.school,scale,seed:seed+9,count:16,alpha:grow*.9,rise:36});
                }
            }
        }
    }
    if(impacted){
        const punch=Math.sin(clamp(hit/.2)*Math.PI)*.2;
        const impactSize=size*(.76+.36*easeOutCubic(clamp(hit/.3))+punch),fade=1-smooth((hit-.54)/.46);
        const ground=['icecrown','vines','cyclone','heal'].includes(style);
        const heavy=['meteor','icefall','nova','lightning','cyclone','vines','icecrown','seal'].includes(style);
        const isIce=row.school==='ice'||style==='icecrown'||style==='icefall';
        const isDeath=row.school==='death'&&['ghost','seal','drain'].includes(style);
        const iy=ground?groundTo.y-impactSize*.27:b.y;
        // BACK LAYER: Ground cracks + raised crater lip + crack embers, back shockwave arcs, back volumetric smoke/dust, back ice crystals, back light shafts!
        if(drawBack){
            if(style!=='heal'){
                drawGroundCracks(c,b.x,groundTo.y,r*(heavy?1.62:1.34),hit,activePalette,{school:row.school,scale,aspect,seed:seed+17,alpha:1,fissures:heavy?10:8,camera,worldTarget:worldTo});
                drawVolumetricSmokePlume(c,b.x,groundTo.y,r*(heavy?1.32:1.05),hit,activePalette,{school:row.school,scale,aspect,seed:seed+73,count:echo?6:(heavy?12:9),alpha:.82,mode:['meteor','icefall','vines','cyclone'].includes(style)?'dust':'plume'});
            }
            if(style==='heal'){
                drawSunIrisPillar(c,b.x,groundTo.y,r*1.22,hit,activePalette,{school:row.school,scale,aspect,seed:seed+29,alpha:.9,height:295,pass:'back'});
            }else if(heavy){
                drawCastLightPillar(c,b.x,groundTo.y,r*1.08,hit,activePalette,{school:row.school,scale,aspect,alpha:.64,height:260,ribbons:2});
            }
            if(isIce){
                drawFacetedCrystals(c,b.x,groundTo.y,r*(heavy?1.22:1.0),hit,activePalette,{school:row.school,scale,aspect,seed:seed+89,count:echo?5:9,alpha:.94,pass:'back'});
            }
            if(ground)drawGroundShadow(c,b.x,groundTo.y,r*.72*(1-hit*.35),r*.72*aspect*(1-hit*.35),0,.4*fade);
        }
        // SPLIT LAYER: 3D triple floor shockwaves (back half behind target; front half + Hero Dome + Twin Crescent Shock Fronts + Scattered Rays in front!)
        drawImpactShockwave(c,{x:b.x,y:b.y,groundY:groundTo.y,radius:r*(heavy?1.32:1.22),hit,palette:activePalette,scale,aspect,school:row.school,seed,enchanted,camera,worldTarget:worldTo,pass:layer});
        // FRONT LAYER: Void sphere (death), front faceted crystals (ice), overhead solar iris (heal), living painted sprite, debris, bouncing velocity-stretched sparks & star glints!
        if(drawFront){
            if(isDeath){
                drawVoidSphere(c,b.x,b.y,r*(heavy?1.08:.92),hit,activePalette,{school:row.school,scale,seed:seed+97,alpha:.92});
            }
            if(style==='heal'){
                drawSunIrisPillar(c,b.x,groundTo.y,r*1.22,hit,activePalette,{school:row.school,scale,aspect,seed:seed+29,alpha:.9,height:295,pass:'front'});
            }
            drawLivingImpactSprite(c,image,row.impact,b.x,iy,impactSize,hit,style,fade,width*.56);
            if(isIce){
                drawFacetedCrystals(c,b.x,groundTo.y,r*(heavy?1.22:1.0),hit,activePalette,{school:row.school,scale,aspect,seed:seed+89,count:echo?5:9,alpha:.96,pass:'front'});
            }
            if(style!=='heal'){
                drawImpactDebris(c,b.x,b.y,groundTo.y,r*(heavy?1.45:1.18),hit,activePalette,{school:row.school,scale,aspect,seed:seed+37,count:echo?8:(heavy?16:12),alpha:1});
                drawBouncingSparks(c,b.x,b.y,groundTo.y,r*(heavy?1.35:1.12),hit,activePalette,{school:row.school,scale,aspect,seed:seed+113,count:echo?8:(heavy?18:14),alpha:.96});
            }
            drawSchoolBurstParticles(c,{x:b.x,y:b.y,groundY:groundTo.y,radius:r*1.68,hit,school:row.school,palette:activePalette,scale,seed,count:echo?18:34,aspect});
            drawSparkleField(c,b.x,b.y,r*1.45,p*4.2,activePalette,{school:row.school,scale,seed:seed+61,count:echo?10:22,alpha:(1-hit*.85)*.95,rise:44});
            if(style==='lightning'&&hit<.54){
                drawBranchingLightning(c,b.x,b.y-r*2.0,b.x,groundTo.y,{palette:activePalette,school:row.school,scale:scale*1.05,seed:seed+199,phase:p,alpha:(1-hit/.54)*.92,branches:4});
            }
            if(style==='heal'){
                drawOrbiting3DRings(c,b.x,b.y,r*(.72+hit*.5),p,activePalette,{aspect,scale,rings:2,nodesPerRing:8,alpha:(1-hit)*.94,school:row.school});
                release(b.x,b.y-r*.35-hit*r*.75,size*.68,Math.sin(hit*4)*.07,(1-hit)*.82,upright?dir:1,1);
            }
            if(style==='drain'&&!reflection){
                const siphonAt=v=>sampleArcPoint({t:v,from:groundTo,to:groundFrom,bodyFrom:b,bodyTo:caster,arcHeight:r*.92,lateral:r*.24,camera,worldFrom:worldTo,worldTo:worldFrom});
                const headQ=clamp(hit/.76);
                if(headQ>.04&&headQ<.98){
                    const pts=[];for(let k=9;k>=0;k--){const sv=headQ-k*.05;if(sv>=0)pts.push(siphonAt(sv));}
                    if(pts.length>=2)drawEnergyRibbon(c,pts,{primary:activePalette[0],light:activePalette[1],dark:activePalette[2],school:row.school,headWidth:r*.2,alpha:Math.sin(headQ*Math.PI)*.86,coreRatio:.42});
                }
                for(let i=0;i<3;i++){
                    const q=clamp((hit-i*.07)/.68);if(q<=0||q>=1)continue;
                    const pt=siphonAt(q),prev=siphonAt(Math.max(0,q-.045));
                    const ang=Math.atan2(pt.y-prev.y,pt.x-prev.x);
                    release(pt.x,pt.y,r*(.66-i*.1)*(pt.scale||1),upright?0:ang,Math.sin(q*Math.PI)*.92,upright?(caster.x>=b.x?1:-1):1,1);
                }
                if(!echo){
                    const healPop=smooth((hit-.46)/.22)*(1-hit);
                    drawSoftGlow(c,caster.x,groundFrom.y,r*1.1,primary,healPop*.48,aspect);
                    drawOrbiting3DRings(c,caster.x,caster.y,r*.78,p,activePalette,{aspect,scale,rings:1,nodesPerRing:6,alpha:healPop*.88,school:row.school});
                }
            }
        }
    }
    c.restore();
}
