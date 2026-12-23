// Presentation only. Camera grammar: CombatCameraView.lua PlayMotion and
// config/Aries/Cameras/Cameras.xml caster / target / ground shots (kids).
// The original 3D distances are deliberately not battle balance parameters.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,t)=>a+(b-a)*t;
export const GROUND_ASPECT=.39/.76;

export function cinematicCast(event,card,reducedMotion=false){
    if(reducedMotion||event?.relay)return false;
    if(['pass','fizzle'].includes(event?.type))return true;
    return event?.type==='cast'&&event.label!=='reflection'&&event.sourceType!=='reflection'
        &&typeof card?.pipcost==='number'&&Number.isFinite(card.pipcost)&&card.pipcost>=1;
}
export function battleCameraTemplate(card,spec={}){
    if(spec.friendly||/Heal|Shield|Ward|Absorb|Guardian|Cleanse|Revive|Pip|Blade|Aura/.test(card?.type||'')&&!/Attack|LifeTap/.test(card?.type||''))return 'support';
    if(spec.kind==='summon'||['center','field'].includes(spec.choreography?.placement))return 'summon';
    if(spec.area||/^Area/.test(card?.type||'')||['meteor','vines','vortex'].includes(spec.kind))return 'area';
    return 'strike';
}

function actorBox(bounds,id){
    const height=Math.max(85,-(bounds[id]?.hitTop??-100));
    const width=Math.max(80,(bounds[id]?.right??52)-(bounds[id]?.left??-52));
    return {height,width};
}

function solveWideZoom(cameraBase,subjects,rect){
    let fit=1;
    for(const {at,half,height:actorHeight} of subjects){
        const foot=projectBattlePoint({...cameraBase,blend:1},at),head=projectBattlePoint({...cameraBase,blend:1},at,actorHeight);
        for(const x of [foot.x-half*foot.scale,foot.x+half*foot.scale]){
            const dx=x-cameraBase.screenX;fit=Math.min(fit,(dx<0?cameraBase.screenX-rect.x:rect.x+rect.width-cameraBase.screenX)/Math.max(1,Math.abs(dx)));
        }
        for(const y of [foot.y+20*foot.scale,head.y]){
            const dy=y-cameraBase.screenY;fit=Math.min(fit,(dy<0?cameraBase.screenY-rect.y:rect.y+rect.height-cameraBase.screenY)/Math.max(1,Math.abs(dy)));
        }
    }
    return cameraBase.zoom*fit*.94;
}

export function sampleBattleCamera({event,card,spec={},progress=0,positions={},targets=[],bounds={},center,width,height,safeRect,reducedMotion=false,timeline={}}){
    const caster=positions[event?.caster],target=positions[event?.target]||caster;
    const base={active:false,blend:0,center,width,height,otherActorAlpha:1};
    if(!cinematicCast(event,card,reducedMotion)||!caster||!target||(event.target&&!positions[event.target]))return base;
    const p=clamp(progress),blend=ease(p/.055)*(1-ease((p-.87)/.13));
    if(blend===0)return base;
    const rect=safeRect||{x:16,y:40,width:width-32,height:height-72};
    const template=battleCameraTemplate(card,spec),summon=spec.kind==='summon';
    const attack=timeline[summon?'summonAttack':'attack']??.35,impact=timeline[summon?'summonImpact':'impact']??.7;
    const reveal=clamp((p-attack)/Math.max(.06,impact-attack));
    const close=event.type!=='cast'||p<attack,hit=event.type==='cast'&&p>=impact;
    const targetId=event.target||event.caster;
    const focusId=close?event.caster:template==='support'||hit&&template==='strike'?targetId:null;
    const distance=Math.max(width,height)*2.4;
    const screenX=rect.x+rect.width/2,screenY=rect.y+rect.height*.52;

    const yawFor=pt=>clamp(Math.atan2(pt.x-center.x,-(pt.y-center.y)/GROUND_ASPECT),-.75,.75);
    const casterBox=actorBox(bounds,event.caster);
    const targetBox=actorBox(bounds,targetId);
    const desiredCaster=clamp(Math.min(rect.height*.51/casterBox.height,rect.width*.82/casterBox.width),.5,3.7);
    const desiredTarget=clamp(Math.min(rect.height*.51/targetBox.height,rect.width*.82/targetBox.width),.5,3.7);

    // Subtle cinematic push-in during cast wind-up (never exceeds desiredCaster so actor stays strictly inside safeRect).
    const windupFrac=clamp(p/Math.max(.08,attack));
    const casterPose={
        focus:caster,
        yaw:yawFor(caster)+Math.sin(p*7)*.025,
        pitch:.32,
        zoom:desiredCaster*(.94+.06*ease(windupFrac)),
        focusHeight:casterBox.height*.48,
        dimOthers:.94,
    };

    const middle=template==='summon'?center:{x:mix(caster.x,target.x,.5),y:mix(caster.y,target.y,.5)};
    const wideSeed={
        ...base,active:true,blend:1,focus:middle,rect,
        yaw:yawFor(caster)*.78,
        pitch:template==='summon'?.36:.44,
        distance,
        zoom:Math.min(Math.max(desiredCaster,desiredTarget),1.8),
        focusHeight:55,
        screenX,screenY,
    };
    const subjects=[caster,...(targets.length?targets:[target])].map(at=>({at,half:52,height:110}));
    if(template==='summon')subjects.push({at:center,half:110,height:220});
    const widePose={
        focus:middle,
        yaw:wideSeed.yaw,
        pitch:wideSeed.pitch,
        zoom:solveWideZoom(wideSeed,subjects,rect),
        focusHeight:55,
        dimOthers:0,
    };

    // Subtle elastic settle after impact without ever adding camera shake (shake belongs exclusively to battleDamageFeedback).
    const hitAge=hit?clamp((p-impact)/Math.max(.08,1-impact)):0;
    const impactZoomBoost=template==='strike'&&hit?Math.sin(clamp(hitAge/.28)*Math.PI)*.045:0;
    const targetPose={
        focus:target,
        yaw:template==='support'?yawFor(caster):yawFor(target),
        pitch:template==='support'?.38:.34,
        zoom:desiredTarget*(1+impactZoomBoost),
        focusHeight:targetBox.height*.48,
        dimOthers:template==='support'?.82:.76,
    };

    // Smooth 3D flight-tracking camera choreography:
    // 1) Crisp caster close-up during wind-up (0..attack).
    // 2) Fast smooth pull-out (0.065) into angled 3D wide arena framing so the player watches
    //    the full 3D projectile flight across the rotating stone disk with subtle orbital sweep.
    // 3) Smooth punch-in to target right before impact (0.055) for an explosive close-up finish.
    let pose=casterPose;
    if(event.type==='cast'&&p>=attack){
        const flightSpan=Math.max(.08,impact-attack);
        const pullWindow=Math.min(.05,Math.max(.032,flightSpan*.15));
        const pullT=ease((p-attack)/pullWindow);
        if(template==='support'){
            pose={
                focus:{x:mix(casterPose.focus.x,targetPose.focus.x,pullT),y:mix(casterPose.focus.y,targetPose.focus.y,pullT)},
                yaw:mix(casterPose.yaw,targetPose.yaw,pullT),
                pitch:mix(casterPose.pitch,targetPose.pitch,pullT),
                zoom:mix(casterPose.zoom,targetPose.zoom,pullT),
                focusHeight:mix(casterPose.focusHeight,targetPose.focusHeight,pullT),
                dimOthers:mix(casterPose.dimOthers,targetPose.dimOthers,pullT),
            };
        }else if(template==='strike'){
            // Subtle 3D orbital yaw sweep across the wide arena while tracking the flying projectile.
            const orbitFrac=ease((p-attack)/flightSpan);
            const orbitYaw=mix(widePose.yaw,clamp(yawFor(target)*.42,-.68,.68),orbitFrac);
            const orbitFocus={x:mix(widePose.focus.x,mix(caster.x,target.x,.58),orbitFrac),y:mix(widePose.focus.y,mix(caster.y,target.y,.56),orbitFrac)};
            const toWide={
                focus:{x:mix(casterPose.focus.x,orbitFocus.x,pullT),y:mix(casterPose.focus.y,orbitFocus.y,pullT)},
                yaw:mix(casterPose.yaw,orbitYaw,pullT),
                pitch:mix(casterPose.pitch,widePose.pitch,pullT),
                zoom:mix(casterPose.zoom,widePose.zoom,pullT),
                focusHeight:mix(casterPose.focusHeight,widePose.focusHeight,pullT),
                dimOthers:mix(casterPose.dimOthers,widePose.dimOthers,pullT),
            };
            const trackWindow=Math.min(.05,Math.max(.03,flightSpan*.15));
            const trackT=ease((p-(impact-trackWindow))/trackWindow);
            pose={
                focus:{x:mix(toWide.focus.x,targetPose.focus.x,trackT),y:mix(toWide.focus.y,targetPose.focus.y,trackT)},
                yaw:mix(toWide.yaw,targetPose.yaw,trackT),
                pitch:mix(toWide.pitch,targetPose.pitch,trackT),
                zoom:mix(toWide.zoom,targetPose.zoom,trackT),
                focusHeight:mix(toWide.focusHeight,targetPose.focusHeight,trackT),
                dimOthers:mix(toWide.dimOthers,targetPose.dimOthers,trackT),
            };
        }else{
            pose={
                focus:{x:mix(casterPose.focus.x,widePose.focus.x,pullT),y:mix(casterPose.focus.y,widePose.focus.y,pullT)},
                yaw:mix(casterPose.yaw,widePose.yaw,pullT),
                pitch:mix(casterPose.pitch,widePose.pitch,pullT),
                zoom:mix(casterPose.zoom,widePose.zoom,pullT),
                focusHeight:mix(casterPose.focusHeight,widePose.focusHeight,pullT),
                dimOthers:mix(casterPose.dimOthers,widePose.dimOthers,pullT),
            };
        }
    }

    return {
        ...base,
        active:true,
        blend,
        template,
        focusId,
        focus:pose.focus,
        rect,
        yaw:pose.yaw,
        pitch:pose.pitch,
        distance,
        zoom:pose.zoom,
        focusHeight:pose.focusHeight,
        screenX,
        screenY,
        shakeX:0,
        shakeY:0,
        otherActorAlpha:clamp(1-blend*pose.dimOthers,.06,1),
        close,
        impact,
        attack,
        reveal,
    };
}

// Input coordinates retain the existing arena ellipse. Height is above its floor.
export function projectBattlePoint(camera,point,height=0){
    if(!camera.active)return {x:point.x,y:point.y-height,scale:1,depth:point.y};
    // A single view/projection transform, not a blend of projected pixels.
    // All floor points share one homogeneous denominator: straight lines stay straight.
    const t=camera.blend,focusX=mix(camera.center.x,camera.focus.x,t),focusY=mix(camera.center.y,camera.focus.y,t);
    const yaw=camera.yaw*t,pitch=mix(Math.asin(GROUND_ASPECT),camera.pitch,t);
    const dx=point.x-focusX,dz=(point.y-focusY)/GROUND_ASPECT;
    const lateral=dx*Math.cos(yaw)+dz*Math.sin(yaw);
    const forward=dx*Math.sin(yaw)-dz*Math.cos(yaw);
    const vertical=height-camera.focusHeight*t;
    const depth=forward*Math.cos(pitch)-vertical*Math.sin(pitch);
    const denominator=1+t*depth/camera.distance;
    // Keep geometry behind the near plane out of the draw path; never clamp each
    // vertex to an arbitrary depth (which folds circles into non-conic shapes).
    if(denominator<=.05)return {x:0,y:0,scale:0,depth,visible:false};
    const k=mix(1,camera.zoom,t)/denominator;
    return {x:mix(camera.center.x,camera.screenX,t)+lateral*k,
        y:mix(camera.center.y,camera.screenY,t)-(forward*Math.sin(pitch)+vertical*Math.cos(pitch))*k,
        scale:k,depth,visible:true};
}

export function cameraActorFacing(camera,id,position,standardFacing){
    if(!camera.active||camera.blend<.5)return standardFacing;
    if(id===camera.focusId)return 0; // Existing down/front body and head frames.
    const x=position.x-camera.center.x,z=(position.y-camera.center.y)/GROUND_ASPECT;
    const horizontal=-x*Math.cos(camera.yaw)-z*Math.sin(camera.yaw);
    const towardCamera=x*Math.sin(camera.yaw)-z*Math.cos(camera.yaw);
    return Math.abs(towardCamera)>Math.abs(horizontal)?(towardCamera>0?0:3):(horizontal>0?2:1);
}
