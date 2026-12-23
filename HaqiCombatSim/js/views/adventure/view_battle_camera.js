import {projectBattlePoint,GROUND_ASPECT} from '../../battle_camera_core.js';
import {compactReplyRect} from '../../battle_viewport_core.js';
import {battlePointerAngle} from '../../battle_pointer_core.js';

// The enemy HP bar moves below the controls on narrow screens. Read its
// actual bounds once per HUD layout, in the same units as the battle canvas.
export function ringBubbleHeader(canvas,scale) {
    const root=canvas.closest?.('.battle-layer');
    const header=root?.querySelector('.battle-heading');
    if(!header || !canvas.getBoundingClientRect)return {};
    const panel=root.classList?.contains('island-duel') && header.querySelector('.tactical-intent-panel');
    const expanded=!!panel && !!panel.querySelector('details[open]');
    const cached=canvas.ringHeader;
    if(cached?.header===header && cached.expanded===expanded && cached.width===canvas.clientWidth && cached.height===canvas.clientHeight)return cached;
    const box=canvas.getBoundingClientRect();
    const bars=Array.from(header.querySelectorAll('.roster-far .combatant-status'),n=>n.getBoundingClientRect());
    const controls=header.querySelector('.battle-heading-actions')?.getBoundingClientRect();
    const intent=panel && panel.getBoundingClientRect();
    if(intent)for(const node of header.querySelectorAll('.roster-far, .battle-active-buffs')){
        bars.push(node.getBoundingClientRect());
    }
    canvas.ringHeader={header,expanded,width:canvas.clientWidth,height:canvas.clientHeight,
        intent:intent?.width?{left:(intent.left-box.left)/scale,right:(intent.right-box.left)/scale,
            bottom:(intent.bottom-box.top)/scale}:null,
        right:Math.max(0,...bars.map(r=>r.right-box.left))/scale,
        bottom:Math.max(0,...bars.map(r=>r.bottom-box.top))/scale,
        controls:controls?(controls.bottom-box.top)/scale:0};
    // The forecast and rescue call may fill the space below the HP bars
    // even before selecting a card. The HUD observer invalidates this snapshot.
    const avoidForecast = root.classList?.contains('rescue-battle') && !root.classList.contains('battle-playing');
    const avoidWarning = root.classList?.contains('spark-battle') && root.classList.contains('has-selected-card');
    if(avoidForecast || avoidWarning){
        const blocked=root.battleSpeechObstacles.map(node=>node.getBoundingClientRect())
            .filter(r=>r.width&&r.height).map(r=>({x:(r.left-box.left)/scale,y:(r.top-box.top)/scale,
                width:r.width/scale,height:r.height/scale}));
        const bounds={width:box.width/scale,height:box.height/scale};
        canvas.ringHeader.place=({x,y,w,h,below})=>{
            if(!blocked.some(r=>x+w+4>r.x&&x<r.x+r.width+4&&y+h+4>r.y&&y<r.y+r.height+4))return {left:x,top:y,below};
            const fit=compactReplyRect({x:x+w/2,y:y+h},{width:w,height:h},bounds,blocked);
            return fit&&{left:fit.x,top:fit.y,below};
        };
    }
    return canvas.ringHeader;
}

// Measure only when the layout or playback mode changes; never force layout per frame.
export function battleCameraViewport(canvas,active,scale){
    const root=canvas.closest?.('.battle-layer'),key=`${canvas.clientWidth}:${canvas.clientHeight}:${active}`;
    root?.classList.toggle('battle-cinematic',active);
    if(!active||!canvas.getBoundingClientRect){canvas.cameraLayoutKey=null;return undefined;}
    const header=root?.querySelector('.battle-heading-actions');
    if(canvas.cameraLayoutKey!==key||canvas.cameraHeader!==header){
        canvas.cameraHeader=header;
        canvas.cameraLayoutKey=key;
        const box=canvas.getBoundingClientRect(),margin=16;
        let top=margin,bottom=box.height-margin,left=margin,right=box.width-margin;
        for(const element of root?.querySelectorAll('.battle-heading-actions,.battle-controls>.battle-actions,.battle-hand,.prologue-hud')||[]){
            const style=getComputedStyle(element),r=element.getBoundingClientRect();
            if(style.visibility==='hidden'||style.display==='none'||!r.width||!r.height)continue;
            if(r.bottom<=box.top||r.top>=box.bottom)continue;
            if(element===header||r.width>box.width*.45){
                if(r.top<box.top+box.height*.3)top=Math.max(top,r.bottom-box.top+44);
                else if(r.bottom>box.top+box.height*.7)bottom=Math.min(bottom,r.top-box.top-8);
            }
        }
        // Reserve a single readable name/skill caption, including on very short screens.
        top=Math.max(top,48);bottom=Math.max(top+100,bottom);
        canvas.cameraSafeRect={x:left/scale,y:top/scale,width:(right-left)/scale,height:(bottom-top)/scale};
    }
    return canvas.cameraSafeRect;
}

export function drawCameraGround(c,camera,{center,radius,time,pointer,positions}){
    const point=(x,z)=>projectBattlePoint(camera,{x:center.x+x,y:center.y+z*GROUND_ASPECT});
    const path=(vertices,fill,stroke)=>{
        const projected=vertices.map(([x,z])=>point(x,z));
        if(projected.some(p=>p.visible===false))return;
        c.beginPath();projected.forEach((p,i)=>{i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);});c.closePath();
        if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}
    };
    const ring=(r,fill,stroke)=>path(Array.from({length:96},(_,i)=>{const a=i*Math.PI/48;return [Math.cos(a)*r,Math.sin(a)*r];}),fill,stroke);
    c.save();ring(radius+24,'#112f3c99');ring(radius,'#809580');ring(radius-9,'#c5c4a4');
    for(const r of [radius-18,radius*.83,radius*.62,radius*.51])ring(r,null,'#91a084');
    for(const r of [radius-18,radius*.62])path(Array.from({length:5},(_,i)=>{const a=i*Math.PI*4/5+time*.05;return [Math.cos(a)*r*.75,Math.sin(a)*r*.75];}),null,'#9da98c');
    for(const at of Object.values(positions)){
        const x=at.x-center.x,z=(at.y-center.y)/GROUND_ASPECT;
        path(Array.from({length:24},(_,i)=>[x+Math.cos(i*Math.PI/12)*19,z+Math.sin(i*Math.PI/12)*19]),null,'#ecdfb1aa');
    }
    if(positions[pointer.to]){
        const angle=battlePointerAngle(center,positions[pointer.from],positions[pointer.to],pointer.progress),length=radius*.49;
        const rotate=([x,z])=>[x*Math.cos(angle)-z*Math.sin(angle),x*Math.sin(angle)+z*Math.cos(angle)];
        path([[18,-3],[length*.68,-3],[length*.68,-20],[length,0],[length*.68,20],[length*.68,3],[18,3]].map(rotate),'#a2c9b477','#568d87');
    }
    c.restore();
}
