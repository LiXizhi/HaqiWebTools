import test from 'node:test';
import assert from 'node:assert/strict';
import {paintLargeTerrain} from '../js/adventure_large_terrain.js';

// Only record paths closed with closePath, excluding the water and soil marks.
const coast=Object.freeze([[-500,-500],[500,-500],[500,500],[-500,500]].map(p=>Object.freeze(p)));
const terrain={ocean:'#438b9b',sand:'#e5d5aa',base:'#8eb077',coastWidth:70,
    coastLayers:[[150,'#529ba9'],[95,'#75b8bb'],[48,'#b0d6cc'],[18,'#edf0cf']]};
const identity={a:1,b:0,c:0,d:1,e:0,f:0};
function draw({matrix=identity,overview=false,style={},paint=terrain}={}){
    const layout={coast,regions:[],rivers:[],bridges:[],rules:{terrain:paint,roads:{layers:[]},plaza:{radiusX:5,radiusY:5}}};
    const world={zone:'test',layout,center:{x:1000,y:1000},paths:[]};
    const strokes=[],fills=[];let closed=false;
    const context=new Proxy({
        canvas:{width:100,height:100},getTransform:()=>matrix,globalCompositeOperation:'source-over',...style,
        createRadialGradient:()=>({addColorStop(){}}),
        beginPath(){closed=false;},closePath(){closed=true;},
        stroke(){if(closed)strokes.push([this.lineWidth,this.strokeStyle]);},
        fill(){if(closed)fills.push(this.fillStyle);},clip(){if(closed)fills.push('clip');},
    },{get:(target,key)=>key in target?target[key]:['filter','shadowBlur','shadowOffsetX','shadowOffsetY'].includes(key)?undefined:()=>{}});
    paintLargeTerrain(context,world,{x:0,y:0,w:100,h:100},overview);
    return {strokes,fills};
}

test('distant land and ocean skip strokes, never the coast fills and clipping',()=>{
    for(const matrix of [identity,{...identity,e:850}]){
        const {strokes,fills}=draw({matrix});
        assert.equal(strokes.length,0);
        assert.deepEqual(fills,[terrain.sand,'clip',terrain.base]);
    }
    assert.equal(draw({overview:true}).strokes.length,terrain.coastLayers.length*4+7);
});

test('closing segment, other edges, broad surf, antialias margin and scaled tiles retain the full stroke sequence',()=>{
    const full=draw({matrix:null});
    assert.equal(full.strokes.length,108);
    for(const matrix of [
        {...identity,e:550}, // Closing edge alone crosses the tile. Both vertices are outside.
        {...identity,f:500},{...identity,e:-500},{...identity,f:-500},
        {...identity,e:-291}, // Right edge at 209, just inside 100 + 215/2 + 2.
        {...identity,a:.5,d:.5,e:-95}, // Right edge at 155, margin of 53.75 + 2 pixels.
    ])assert.deepEqual(draw({matrix}),full);
    const wide={...terrain,coastWidth:850};
    assert.deepEqual(draw({paint:wide}),draw({paint:wide,matrix:null}));
});

test('unrecognised transforms or effects fall back to the original painter',()=>{
    const full=draw({matrix:null});
    assert.deepEqual(draw({matrix:{...identity,c:.2}}),full);
    for(const style of [{filter:'blur(20px)'},{shadowOffsetX:440},{globalCompositeOperation:'copy'}]){
        assert.deepEqual(draw({style}),full);
    }
});
