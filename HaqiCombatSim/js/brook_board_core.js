// Rows grow downwards. A boat follows one leaf per column, including the
// last turn into the bank. A rock is not a leaf and can never be rotated.
import {createRng,hashSeed} from './rng_core.js';

const rows=[0,1,2,3],cells=Array.from({length:20},(_,i)=>i);
const onward=row=>rows.filter(next=>Math.abs(next-row)<=1);
const result=(exit,reason,path,row,found,tiles)=>({exit,reason,path,row,found,tiles});

export function brookResult(board,moves){
    const tiles=board.tiles.slice();
    const invalid=()=>result('miss','invalid',[],board.start,0,board.tiles.slice());
    if(!Array.isArray(moves))return invalid();
    for(const i of moves){
        if(!Number.isInteger(i)||i<0||i>=20||tiles[i]===null)return invalid();
        const row=Math.floor(i/5);
        tiles[i]=tiles[i]===Math.min(1,3-row)?(row===0?0:-1):tiles[i]+1;
    }
    let row=board.start,found=0;
    const path=[];
    for(let col=0;col<5;col++){
        const n=5*row+col;
        path.push(n);
        if(tiles[n]===null)return result('miss','rock',path,row,found,tiles);
        if(board.seeds.includes(n))found++;
        row+=tiles[n];
    }
    const exit=Object.keys(board.shores).find(key=>board.shores[key]===row);
    if(!exit)return result('miss','shore',path,row,found,tiles);
    if(found!==board.seeds.length)return result('miss','seeds',path,row,found,tiles);
    return result(exit,'',path,row,found,tiles);
}

// Carve a channel to each bank *before* placing rocks. Do not store a
// solution in the board. The player can find other ways through the reeds.
function channel(rng,start,end){
    const path=[];
    let row=start;
    for(let col=0;col<5;col++){
        path.push(5*row+col);
        row=rng.pick(onward(row).filter(next=>Math.abs(end-next)<=4-col));
    }
    return path;
}
export function brookBoard(seed,deep=false,sky='glow'){
    const rng=createRng(hashSeed(['brook',seed,deep,sky].join('/')));
    const start=rng.pick(rows),a=rng.pick(rows),b=rng.pick(rows.filter(r=>Math.abs(r-a)>1));
    const shores=deep?{c:a}:{a,b};
    const first=channel(rng,start,a),other=deep?[]:channel(rng,start,b);
    const seeds=deep?[first[rng.int(1,2)],first[rng.int(3,4)]]:[];
    const free=cells.filter(i=>i%5!==0&&!first.includes(i)&&!other.includes(i));
    const rocks=rng.shuffle(free).slice(0,deep?5:4);
    const tiles=cells.map(i=>{
        if(rocks.includes(i))return null;
        const row=Math.floor(i/5);
        return rng.pick(onward(row))-row;
    });
    const board={start,deep,sky,shores,seeds,tiles};
    // A live boat should always need at least one choice. At the last
    // column, any row has an adjacent bank which is not a destination.
    const opening=brookResult(board,[]);
    if(opening.exit!=='miss'){
        const i=opening.path[4],row=Math.floor(i/5);
        tiles[i]=rng.pick(onward(row).filter(r=>!Object.values(shores).includes(r)))-row;
    }
    return board;
}
