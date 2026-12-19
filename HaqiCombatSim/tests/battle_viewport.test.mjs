import test from 'node:test';
import assert from 'node:assert/strict';
import {battleViewport} from '../js/battle_viewport_core.js';
import {battleTargetRects,pickBattleTarget} from '../js/battle_target_pick_core.js';

test('large screens preserve the arena, actor and effect proportions in design coordinates',()=>{
    const reference=battleViewport(1024,640);
    for(const multiplier of [1,1.5,2,3,4]){
        const view=battleViewport(1024*multiplier,640*multiplier);
        assert.equal(view.w,reference.w);
        assert.equal(view.h,reference.h);
        assert.equal(view.scale,multiplier);
        const radius=Math.min(view.w*.46,view.h*.76);
        assert.equal(90*view.scale/(radius*view.scale),90/(1024*.46));
        const positions={hero:{x:200,y:320},enemy:{x:800,y:320}};
        const rects=battleTargetRects(positions,{},view.scale);
        assert.equal(pickBattleTarget(rects,{}, {x:200*view.scale,y:250*view.scale}),'hero');
    }
});

test('height limits ultrawide scaling and compact layouts retain their existing sizes',()=>{
    assert.deepEqual(battleViewport(2560,1080),{scale:1080/640,w:2560/(1080/640),h:640});
    for(const [width,height] of [[878,585],[390,844],[844,390],[640,240]]){
        const view=battleViewport(width,height);
        assert.equal(view.scale,Math.min(1,height/270));
        assert.equal(view.w*view.scale,width);
        assert.equal(view.h*view.scale,height);
    }
});

test('双语战斗气泡分开站位，避开竖屏叠放的血条和横屏左上角',async()=>{
    const {ringBubbleLanes}=await import('../js/battle_viewport_core.js');
    for(const [width,anchors,header] of [
        [340,[104,134],{right:202,bottom:125,controls:54}],
        [390,[154,104],{right:202,bottom:125,controls:54}],
        [844,[287,371],{right:202,bottom:78,controls:54}],
        [690,[180,160],{right:185,bottom:75,controls:48}],
    ]){
        const lanes=ringBubbleLanes(width,anchors,header);
        assert.equal(lanes.length,2);
        const [left,right]=lanes.toSorted((a,b)=>a.minX-b.minX);
        assert.ok(right.minX-left.maxX>=8);
        assert.equal(lanes[0]===left,anchors[0]<anchors[1]);
        for(const box of lanes){
            assert.ok(box.minX>=0 && box.maxX<=width);
            assert.ok(box.maxX-box.minX>=150);
            assert.ok(box.minY>=header.controls);
            assert.ok(box.minX>header.right||box.minY>header.bottom);
        }
    }
});
