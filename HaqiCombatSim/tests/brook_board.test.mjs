import test from 'node:test';
import assert from 'node:assert/strict';
import {brookBoard,brookResult} from '../js/brook_board_core.js';

// Enumerate playable channels column by column using the gestures available
// on a phone. Blocks are skipped, never replaced with a convenient arrow.
function crossings(board){
    const routes={};
    function enter(col,row,found,moves){
        if(col===5){
            const exit=Object.keys(board.shores).find(key=>board.shores[key]===row);
            if(exit){
                const key=found===board.seeds.length?exit:'short';
                if(!routes[key]||routes[key].length>moves.length)routes[key]=moves;
            }
            return;
        }
        const i=row*5+col,dir=board.tiles[i];
        if(dir===null)return;
        const directions=[-1,0,1].filter(d=>row+d>=0&&row+d<=3);
        const start=directions.indexOf(dir);
        assert.notEqual(start,-1);
        for(let j=0;j<directions.length;j++){
            const next=row+directions[(start+j)%directions.length];
            enter(col+1,next,found+Number(board.seeds.includes(i)),[...moves,...Array(j).fill(i)]);
        }
    }
    enter(0,board.start,0,[]);
    return routes;
}

test('the same clue always restores the same channel, with no guaranteed first shot',()=>{
    const signs=new Set();
    for(const seed of [0,1,7,122,4689,0xffffffff])for(const sky of ['glow','flood','gust']){
        for(const deep of [false,true]){
            const board=brookBoard(seed,deep,sky);
            assert.deepEqual(board,brookBoard(seed,deep,sky));
            assert.equal(brookResult(board,[]).exit,'miss');
            assert.equal(board.tiles.length,20);
            assert.equal(board.seeds.length,deep?2:0);
            assert.equal(new Set(board.seeds).size,board.seeds.length);
            assert.ok(board.seeds.every(i=>board.tiles[i]!==null));
            assert.equal(new Set(Object.values(board.shores)).size,deep?1:2);
            signs.add(board.tiles.join('/'));
        }
    }
    assert.equal(signs.size,36);
});

test('both near banks and the mist bank have reachable yet variable routes',()=>{
    const lengths={a:new Set(),b:new Set(),c:new Set()};
    for(let seed=0;seed<180;seed++)for(const deep of [false,true]){
        const board=brookBoard(seed,deep,['flood','gust','glow'][seed%3]);
        const routes=crossings(board);
        for(const exit of deep?['c']:['a','b']){
            const moves=routes[exit];
            assert.ok(moves?.length>0&&moves.length<=10);
            lengths[exit].add(moves.length);
            const result=brookResult(board,moves);
            assert.equal(result.exit,exit);
            assert.equal(result.row,board.shores[exit]);
            assert.equal(result.found,deep?2:0);
            assert.equal(result.path.length,5);
            assert.ok(result.path.every((cell,i)=>cell%5===i));
        }
    }
    for(const lengthsSeen of Object.values(lengths))assert.ok(lengthsSeen.size>=4);
});

test('a right bank without both seeds is a miss, unlike an actual delivery',()=>{
    let skipped=0;
    for(let seed=0;seed<60;seed++){
        const board=brookBoard(seed,true),routes=crossings(board);
        if(!routes.short)continue;
        const result=brookResult(board,routes.short);
        assert.equal(result.exit,'miss');
        assert.equal(result.reason,'seeds');
        assert.equal(result.row,board.shores.c);
        assert.ok(result.found<2);
        skipped++;
    }
    assert.ok(skipped>30);
});

test('undoing taps restores the trajectory, and the two banks only offer inward turns',()=>{
    const board=brookBoard(33004,true);
    const copy=structuredClone(board);
    const start=brookResult(board,[]);
    for(const [i,d] of board.tiles.entries()){
        if(d===null)continue;
        const cycle=Array(i<5||i>=15?2:3).fill(i);
        assert.deepEqual(brookResult(board,cycle),start);
        assert.notEqual(brookResult(board,[i]).tiles[i],d);
    }
    assert.deepEqual(board,copy);
});

test('malformed input, rocks and impossible taps do not pass even after a valid path',()=>{
    const b=brookBoard(17),route=crossings(b).a;
    for(const bad of [null,{},false,1,'123',...[-1,20,15.5,undefined,true,'1',NaN,b.tiles.indexOf(null)].map(k=>[...route,k])]){
        const r=brookResult(b,bad);
        assert.equal(r.exit,'miss');
        assert.equal(r.reason,'invalid');
    }
    const stone=brookResult({...b,start:1,tiles:[...Array(6).fill(0),null,...Array(13).fill(0)]},[]);
    assert.deepEqual(stone.path,[5,6]);
    assert.equal(stone.reason,'rock');
    const land=brookResult({...b,start:1,shores:{a:0,b:3},tiles:Array(20).fill(0)},[]);
    assert.equal(land.reason,'shore');
    assert.equal(land.row,1);
});
