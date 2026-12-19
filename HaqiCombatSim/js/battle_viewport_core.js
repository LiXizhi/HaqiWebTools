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
export function ringBubbleLanes(width,anchors,{right=0,bottom=0,controls=0}={}) {
    const beside=width-right>=448;
    const minX=beside?right+8:8, maxX=width-8;
    const minY=Math.max(controls,beside?0:bottom)+6;
    if(anchors.length<2)return [{minX,maxX,minY}];
    const room=Math.min(200,(maxX-minX)/2);
    const split=Math.max(minX+room,Math.min(maxX-room,(anchors[0]+anchors[1])/2));
    const left={minX,maxX:split-5,minY},rightLane={minX:split+5,maxX,minY};
    return anchors[0]<=anchors[1]?[left,rightLane]:[rightLane,left];
}
