// An optional longer walk to the star changes all weather tiles on contact.
// This board lives only until the outer trail is abandoned or completed.
import {createRng,hashSeed} from './rng_core.js';

export const relayWeather={
    flood:{tile:'水洼',before:2,after:1,change:'水退了'},
    gust:{tile:'逆风',before:2,after:0,change:'风转向了'},
    glow:{tile:'浓雾',before:3,after:0,change:'萤火驱散了雾'},
};
const width=5,count=20;
const cells=Array.from({length:count},(_,i)=>i);
const distance=(a,b)=>Math.abs(a%width-b%width)+Math.abs(Math.floor(a/width)-Math.floor(b/width));
const near=cells.map(a=>cells.filter(b=>distance(a,b)===1));

export function relayCost(board,i,star=board.star){
    const tile=board.tiles[i];
    if(tile==='weather')return relayWeather[board.type][star?'after':'before'];
    if(tile==='paw')return 0;
    return tile==='rock'?Infinity:1;
}

// Find a budget that allows both paths. Reaching the flag ends the trip,
// so it cannot be used to shorten the walk to the star.
function price(board,from,to,star,avoid){
    const best=cells.map(()=>Infinity);
    best[from]=0;
    const queue=[from];
    for(let n=0;n<queue.length;n++){
        const i=queue[n];
        for(const j of near[i]){
            if(j===avoid)continue;
            const next=best[i]+relayCost(board,j,star);
            if(next>=best[j])continue;
            best[j]=next;
            queue.push(j);
        }
    }
    return best[to];
}

function valley(rng,fromType,mode){
    const entry=fromType==='glow'?rng.int(15,19):5*rng.int(0,3)+(fromType==='gust'?4:0);
    const goal=fromType==='glow'?rng.int(0,4):5*rng.int(0,3)+(fromType==='gust'?0:4);
    if(distance(entry,goal)<4)return;
    const available=rng.shuffle(cells.filter(i=>i!==entry&&i!==goal));
    const prize=available.find(i=>distance(entry,i)>=2&&distance(i,goal)>=2&&
        distance(entry,i)+distance(i,goal)>distance(entry,goal));
    if(prize===undefined)return;
    const tiles=cells.map(()=> 'path');
    const free=available.filter(i=>i!==prize);
    for(const i of free.splice(0,mode==='deep'?4:3))tiles[i]='rock';
    if(mode==='guide')for(const i of free.splice(0,2))tiles[i]='paw';
    for(const i of free.splice(0,4))tiles[i]='weather';
    return {entry,goal,prize,tiles};
}

function reservePass(fromType,mode){
    const vertical=fromType==='glow';
    const [entry,goal,prize]=vertical?[15,1,14]:fromType==='gust'?[4,0,17]:[0,4,17];
    const tiles=cells.map(()=> 'path');
    const rocks=vertical?[4,12,19,3]:[5,9,15,19];
    for(const i of rocks.slice(0,mode==='deep'?4:3))tiles[i]='rock';
    if(mode==='guide')for(const i of vertical?[10,5]:[1,3])tiles[i]='paw';
    for(const i of vertical?[8,9,13,18]:[7,12,16,18])tiles[i]='weather';
    return {entry,goal,prize,tiles};
}

export function beginRelay({seed,fromType,type,mode,level=0,stage=1,bright=false}){
    if(!Object.hasOwn(relayWeather,fromType)||!Object.hasOwn(relayWeather,type)||
        !['bank','deep','guide'].includes(mode))throw Error('引路的来处不明');
    const rng=createRng(hashSeed(['valley',seed,fromType,type,mode,stage].join('/')));
    for(let attempt=0;attempt<=96;attempt++){
        const board=attempt<96?valley(rng,fromType,mode):reservePass(fromType,mode);
        if(!board)continue;
        const {entry,goal,prize}=board;
        board.type=type;
        const direct=price(board,entry,goal,false,prize);
        const out=price(board,entry,prize,false,goal);
        const home=price(board,prize,goal,true,-1);
        const detour=out+home;
        if(!Number.isFinite(detour)||detour<=direct||attempt<96&&detour>11)continue;
        // Reward learning the change. Prefer maps where following the old
        // weather costs back to the gate would waste steps.
        if(attempt<24&&home===price(board,prize,goal,false,-1))continue;
        const energy=detour+Number(mode==='bank')+Number(bright||stage===3);
        return {...board,mode,fromType,pos:entry,star:false,energy,history:[],
            knots:Number(level>=1),result:null};
    }
    throw Error('山谷缺少通路');
}

export function relaySteps(s){
    return s.result?[]:near[s.pos].filter(i=>s.tiles[i]!=='rock');
}

export function relayMove(s,i){
    if(s.result)return s;
    if(i==='undo'){
        if(!s.knots||!s.history.length)return s;
        return {...s,...s.history.at(-1),history:s.history.slice(0,-1),knots:s.knots-1};
    }
    if(!relaySteps(s).includes(i))return s;
    const {pos,star,energy}=s;
    const left=energy-relayCost(s,i);
    const arrived=i===s.goal&&left>=0;
    const empty=!arrived&&left<=0;
    const next={...s,pos:i,star:star||i===s.prize,energy:Math.max(0,left),
        history:[...s.history.slice(-1),{pos,energy,star}]};
    if(arrived||empty)next.result={won:arrived,star:arrived&&next.star,
        reason:arrived?next.star?'捎着星光抵达了旗门。':'平安抵达了旗门。':'体力耗尽，没能送到旗门。'};
    return next;
}
