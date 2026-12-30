// The lamp left in the pool has its own journey. Flowers persist independently
// of the invitation, the pool and the animal's regular gift.
import {createRng,hashSeed} from './rng_core.js';
import {roamPlaces as places} from './roam_places_core.js';

const blooms=['bell','fan','star'];
const zone=id=>Number.isInteger(id)&&places[id]?.zone;
const date=d=>Number.isInteger(d)&&d>=0&&d<=4000000;
const same=(a,b)=>zone(a.id)===zone(b.id)&&a.color===b.color;
function overlap(a,b){
    if(zone(a.id)!==zone(b.id))return false;
    if(a.picked!==null&&b.picked!==null)return true;
    return a.color===b.color&&(a.seed===b.seed||a.picked===null&&b.picked===null);
}
const keys=(v,names)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===names.length&&names.every(k=>Object.hasOwn(v,k));
const others=(id,origin)=>places.flatMap((p,i)=>i!==id&&i!==origin&&p.zone===zone(id)?[i]:[]);
export const pollenName={bell:'铃兰',fan:'银杏',star:'星花'};
export const mothName=v=>v.color==='gold'?'灯蛾':'月蝶';

function trail(book,v,color,id,seed,legacy){
    return {id,origin:v.id,day:v.day,color,sky:v.sky,seed,legacy,
        kind:book.sites?.[id]?.kind||v.kind,tint:book.weather?.records?.[id]?.type||v.tint,picked:null};
}
function history(book){
    if(book.firefly)return book.firefly;
    const state={trails:[],flowers:{},dew:[]};
    const old=book.starwake?.view;
    if(old&&!old.rare){
        // Previous releases stored the first landing only. Do not claim to
        // know the missing lamp's original colour or exact position.
        const seed=hashSeed([old.id,old.day,old.lead,old.sky,'oldPetal'].join('/'));
        const id=createRng(seed).pick(others(old.id,old.origin).filter(i=>i!==old.lead));
        state.trails.push(trail(book,old,old.sky==='rain'?'gold':'blue',id,seed,true));
    }
    return state;
}
// Called before replacing a pool view, including on a double. A double does
// not produce a new visitor, nor does it discard a visitor already flying.
export function releaseLamp(book,v,b,source){
    const f=history(book);
    if(!v.rare){
        const gold=b.gems[0]===b.blue;
        const seed=hashSeed([source.seed,v.day,v.id,b.gems[0],'wing'].join('/'));
        const next=trail(book,v,gold?'gold':'blue',gold?b.goldSite:b.blueSite,seed,false);
        // A carried bag has its own place. A new visitor of the same colour
        // can wait behind it without changing its gust or its destination.
        if(!f.trails.some(t=>same(t,next)&&t.seed===next.seed)){
            f.trails=f.trails.filter(t=>!same(t,next)||t.picked!==null);
            f.trails.push(next);
        }
    }
    book.firefly=f;
}

export function flowerAt(book,id,day){
    const p=book?.firefly?.flowers[id];
    return p&&p.day<day?p:null;
}
export function gatherDew(book,id,day){
    const p=flowerAt(book,id,day),z=zone(id);
    if(!p||p.taken||book.firefly.dew.includes(z))return false;
    p.taken=true;
    book.firefly.dew.push(z);
    return true;
}
export function visitor(save,day){
    if(!save.wildlife)return null;
    const state=history(save.wildlife);
    const here=state.trails.filter(t=>zone(t.id)===save.zone&&t.day<day);
    const v=here.find(t=>t.picked!==null)||here[0];
    return v?{...v,guard:state.dew.includes(save.zone)}:null;
}

// A thread passes through three adjustable knots. Between knots the wind
// bows the thread. Rendering, hit testing and the board generator sample
// the same curve, so even a narrow near miss can be checked before release.
export function pathPoint(map,knots,u){
    const i=Math.min(3,Math.floor(u)),t=u-i;
    const from=i===0?map.start:knots[i-1],to=i===3?map.finish:knots[i];
    return {x:20+70*u,y:27+42*(from+(to-from)*t)+map.wind[i]*4*t*(1-t)};
}
export function traceFlight(map,knots){
    if(!Array.isArray(knots)||knots.length!==3||![...knots].every(k=>Number.isInteger(k)&&k>=0&&k<=4))return null;
    const picked=map.rows.indexOf(knots[1]);
    let hit=null;
    for(let i=0;i<=128;i++){
        const {x,y}=pathPoint(map,knots,i/32);
        if(y<6||y>216){hit=i;break;}
        const thorn=map.thorns[Math.min(3,i>>5)];
        if((x-thorn.x)**2+(y-thorn.y)**2<=18**2){hit=i;break;}
    }
    return {picked,hit,ok:hit===null&&picked>=0};
}
function usable(m){
    let count=0;
    for(const y of m.rows){
        let paths=0;
        for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(traceFlight(m,[a,y,b]).ok)paths++;
        if(!paths)return false;
        count+=paths;
    }
    return count;
}
const charts=new Map();
export function pollenMap(v,far=false){
    const key=[v.id,v.origin,v.seed,v.sky,v.kind,v.tint,v.color,far?v.picked:'near'].join('/');
    if(charts.has(key))return charts.get(key);
    const rng=createRng(hashSeed(key));
    const start={hare:2,turtle:3,fox:1,bird:0}[v.kind];
    const finish=rng.int(1,3);
    const rows=rng.pick([[0,3],[1,4],[1,3],[0,4],[0,2],[2,4]]);
    const fields=rng.shuffle(others(v.id,v.origin));
    const petals=rng.shuffle([...blooms]);
    const targets=rows.map((row,i)=>({row,bloom:petals[i],id:fields[i],lead:fields[2+i]}));
    let best,score=51;
    // Both flowers must be reachable. The smaller set of viable routes is
    // deliberate on the gusty leg. A chart depends on the first pollen too.
    for(let tries=0;tries<36;tries++){
        const wind=Array.from({length:4},(_,i)=>(v.color==='gold'?1:-1)*(i%2?-1:1)*
            (far?rng.int(14,26):rng.int(3,v.tint==='gust'?15:10)));
        const thorns=wind.map((w,i)=>({x:55+i*70,y:27+21*rng.int(1,7)}));
        const m={start,finish,rows,targets,wind,thorns};
        const n=usable(m);
        if(!n||n>=score)continue;
        best=m;score=n;
        if(n<=(far?9:21))break;
    }
    if(!best){
        const m={start,finish,rows,targets,wind:[0,0,0,0],thorns:[0,1,2,3].map(i=>({x:55+i*70,y:i%2?180:42}))};
        if(!usable(m))m.thorns.forEach(t=>{t.y=27;});
        best=m;
    }
    if(charts.size>=64)charts.clear();
    charts.set(key,best);
    return best;
}

function land(save,live,target,day,deep){
    const book=save.wildlife,state=book.firefly;
    const {id,lead,bloom}=target;
    const view={id,lead,bloom,origin:live.id,day,deep,sky:live.sky,color:live.color,
        kind:book.sites[id]?.kind||live.kind,tint:book.weather?.records?.[id]?.type||live.tint};
    state.view=view;
    // A sheltered garden bears a single drop of nectar. An exposed sea
    // scatters the same flowers at two sites instead, with no spare nectar.
    state.flowers[lead]={bloom,day,taken:deep};
    if(deep)state.flowers[id]={bloom,day,taken:true};
    return view;
}
export function steer(save,day,expected,action,knots){
    const v=visitor(save,day);
    if(!expected||!v||!['plant','carry','gust'].includes(action)||
        v.id!==expected.id||v.seed!==expected.seed||v.picked!==expected.picked||v.guard!==expected.guard)return false;
    const p=places[v.id];
    if(!(Math.hypot(save.position.x-p.x,save.position.y-p.y)<=86))return false;
    const far=action==='gust',bank=action==='plant';
    if((v.picked!==null)!==(bank||far))return false;
    const map=pollenMap(v,far);
    const path=bank?null:traceFlight(map,knots);
    if(!bank&&(!path||!far&&!path.ok))return false;
    const book=save.wildlife,f=history(book);
    book.firefly=f;
    const live=f.trails.find(a=>same(a,v)&&a.seed===v.seed&&a.picked===v.picked);
    save.revision++;
    if(!bank&&!far){
        live.picked=path.picked;
        return {outcome:'rest'};
    }
    f.trails=f.trails.filter(t=>t!==live);
    if(far&&!path.ok){
        if(!v.guard)return {outcome:'lost'};
        f.dew=f.dew.filter(z=>z!==save.zone);
        return {outcome:'saved',view:land(save,v,pollenMap(v).targets[v.picked],day,false)};
    }
    return {outcome:far?'sea':'garden',view:land(save,v,map.targets[bank?v.picked:path.picked],day,far)};
}

const base=['id','origin','kind','sky','color','tint','day'];
const valid=v=>zone(v.id)&&zone(v.origin)===zone(v.id)&&v.id!==v.origin&&date(v.day)&&
    ['gold','blue'].includes(v.color)&&['hare','fox','bird','turtle'].includes(v.kind)&&
    ['rain','moon'].includes(v.sky)&&['glow','gust','flood'].includes(v.tint);
export function validFirefly(f){
    const view=f&&Object.hasOwn(f,'view');
    if(!keys(f,['trails','flowers','dew',...(view?['view']:[])])||!Array.isArray(f.trails)||f.trails.length>6||
        !Array.isArray(f.dew)||f.dew.length>2||new Set(f.dew).size!==f.dew.length||!f.dew.every(z=>z==='camp'||z==='town')||
        !f.flowers||typeof f.flowers!=='object'||Array.isArray(f.flowers))return false;
    for(const [i,t] of f.trails.entries()){
        if(!keys(t,[...base,'seed','legacy','picked'])||!valid(t)||![null,0,1].includes(t.picked)||
            !Number.isInteger(t.seed)||t.seed<0||t.seed>4294967295||typeof t.legacy!=='boolean'||
            f.trails.slice(0,i).some(q=>overlap(t,q)))return false;
    }
    if(Object.entries(f.flowers).some(([k,v])=>!zone(+k)||String(+k)!==k||
        !keys(v,['bloom','day','taken'])||!date(v.day)||!blooms.includes(v.bloom)||typeof v.taken!=='boolean'))return false;
    const v=f.view;
    return view?keys(v,[...base,'lead','bloom','deep'])&&valid(v)&&zone(v.lead)===zone(v.id)&&
        v.lead!==v.id&&v.lead!==v.origin&&blooms.includes(v.bloom)&&typeof v.deep==='boolean'&&
        !!f.flowers[v.lead]&&f.flowers[v.lead].day===v.day&&f.flowers[v.lead].bloom===v.bloom:
        !f.dew.length&&!Object.keys(f.flowers).length;
}
