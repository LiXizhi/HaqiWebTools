// All arena artwork uses design coordinates; DPR only controls raster sharpness.
export const BATTLE_DESIGN_WIDTH=1024;
export const BATTLE_DESIGN_HEIGHT=640;

export function battleViewport(pixelWidth,pixelHeight){
    // Preserve the compact phone layout; enlarge the whole scene on larger displays.
    const compactScale=Math.min(1,pixelHeight/270);
    const designScale=Math.min(pixelWidth/BATTLE_DESIGN_WIDTH,pixelHeight/BATTLE_DESIGN_HEIGHT);
    const scale=Math.max(compactScale,designScale);
    return {scale,w:pixelWidth/scale,h:pixelHeight/scale};
}

// Commands and replies can arrive on the same frame. Give each speaker a
// separate horizontal range so clamping at the top never stacks their text.
export function ringBubbleLanes(width,anchors,{right=0,bottom=0,controls=0,intent}={}) {
    // Bilingual lines are painted on the canvas underneath the intent HUD.
    // Wrap in the free space beside it, or start below on a narrow portrait.
    if(intent){
        const minY=Math.max(bottom,controls)+6;
        const split=anchors.length>1;
        const left={minX:8,maxX:Math.min(intent.left-6,split?width/2-5:width-8),minY};
        const rightLane={minX:Math.max(intent.right+6,split?width/2+5:8),maxX:width-8,minY};
        return anchors.map((x,i)=>{
            const onLeft=split?x<anchors[1-i]||(x===anchors[1-i]&&i===0):x<=(intent.left+intent.right)/2;
            const lane=onLeft?left:rightLane;
            if(lane.maxX-lane.minX>=150)return lane;
            const other=onLeft?rightLane:left;
            if(!split && other.maxX-other.minX>=150)return other;
            return {minX:split&&!onLeft?width/2+5:8,maxX:split&&onLeft?width/2-5:width-8,
                minY:Math.max(minY,intent.bottom+6)};
        });
    }
    const beside=width-right>=448;
    const minX=beside?right+8:8, maxX=width-8;
    const minY=Math.max(controls,beside?0:bottom)+6;
    if(anchors.length<2)return [{minX,maxX,minY}];
    const room=Math.min(200,(maxX-minX)/2);
    const split=Math.max(minX+room,Math.min(maxX-room,(anchors[0]+anchors[1])/2));
    const left={minX,maxX:split-5,minY},rightLane={minX:split+5,maxX,minY};
    return anchors[0]<=anchors[1]?[left,rightLane]:[rightLane,left];
}

// In a packed phone HUD the only free space can be a corner between
// controls. Test both axes together, with a smaller gap and no pointer.
export function compactReplyRect(anchor,size,bounds,blocked) {
    const gap=4, {width,height}=size;
    const left=bounds.width-width-gap, top=bounds.height-height-gap;
    const xs=new Set([gap,left]),ys=new Set([gap,top]);
    for(const r of blocked){
        xs.add(r.x+r.width+gap);
        xs.add(r.x-width-gap);
        ys.add(r.y+r.height+gap);
        ys.add(r.y-height-gap);
    }
    let best=null,distance=Infinity;
    for(const y of ys)for(const x of xs){
        if(x<gap||x>left||y<gap||y>top)continue;
        const d=Math.hypot(x+width/2-anchor.x,y+height-anchor.y);
        if(d>=distance)continue;
        if(blocked.some(r=>x+width+gap>r.x&&x<r.x+r.width+gap&&y+height+gap>r.y&&y<r.y+r.height+gap))continue;
        best={x,y,width,height};
        distance=d;
    }
    return best;
}
