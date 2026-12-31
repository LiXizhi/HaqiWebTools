// One crossing belongs to the day's migration. A released boat keeps its
// chosen shore even when the player closes the map or restarts the game.
import {createRng,hashSeed} from './rng_core.js';
import {roamPlaces as places} from './roam_places_core.js';
import {brookBoard,brookResult} from './brook_board_core.js';

const species=['bird','fox','turtle','hare'];
const skies=['flood','gust','glow'];
const inRange=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
const legs=['from','a','b','c'];
const keys=[...legs,'day','seed','kind','variant','sky','care','trace','bank'];
const spot=i=>inRange(i,places.length-1);
const member=(p,i)=>spot(i)&&places[p].zone===places[i].zone;
const safe=b=>b.bank==='a'?'water':'seed';
export const landing=b=>b.stage==='far'||b.reward==='both'?b.c:b[b.bank];
export function validBrook(b,pending=false){
    if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).length!==keys.length+1||
        !keys.every(k=>Object.hasOwn(b,k))||!['a','b'].includes(b.bank)||!spot(b.from)||
        !member(b.from,b.trace)||!legs.every(k=>member(b.from,b[k]))||
        new Set(legs.map(k=>b[k])).size!==4||!species.includes(b.kind)||!skies.includes(b.sky)||
        !['nest','food','wild'].includes(b.care)||!inRange(b.variant,2)||
        !inRange(b.seed,0xffffffff)||!inRange(b.day,4000000))return false;
    return pending?['near','rapid','far'].includes(b.stage):[safe(b),'both','miss'].includes(b.reward);
}
export function validRiver(w){
    const {last,brook,eddy}=w;
    if(Object.hasOwn(w,'brook')&&(!validBrook(brook)||w.song||brook.day!==last.day||
        brook.from!==last.origin||last.id!==landing(brook)||last.via!==brook[brook.bank]||
        last.bond!==(brook.reward==='both'?3:2)||last.style!==(last.bond===3?'wild':'calm')||last.fish))return false;
    if(Object.hasOwn(w,'eddy')&&(!validBrook(eddy)||eddy.day>=last.day||eddy.reward==='miss'||w.echo))return false;
    return true;
}
export function riverAt(wake,id,day){
    const b=wake?.last?.day===day?wake.eddy:wake?.brook;
    if(!b||b.day>=day)return null;
    if((b.reward==='water'||b.reward==='seed')&&id===landing(b))return {...b,gift:'harbor'};
    if(id===b.b&&['both','water'].includes(b.reward))return {...b,gift:'water'};
    if(id===b.a&&['both','seed'].includes(b.reward))return {...b,gift:'seed'};
    return null;
}
export function crossing(save,trail){
    const {start:r}=trail,book=save.wildlife;
    if(book.ferry?.day===r.day&&book.ferry.from===r.id)return book.ferry;
    const sites=book.sites,records=book.weather.records,previous=book.wake;
    const ids=places.map((p,i)=>i).filter(i=>member(r.id,i));
    const rng=createRng(hashSeed([r.seed,'boat',previous?.song?.phase,previous?.brook?.reward].join('/')));
    const traces=rng.shuffle(ids.filter(i=>sites[i])).sort((a,b)=>sites[b].day-sites[a].day);
    const trace=traces[0]??r.id;
    const animal=sites[trace]||records[trace]||previous?.brook||previous?.song;
    const care=sites[trace]?.care||'wild';
    const kind=animal?.kind||'turtle',variant=animal?.variant??0;
    const sky=r.sky;
    const seed=hashSeed(['leaves',r.seed,trace,kind,variant,care,previous?.brook?.seed,previous?.song?.to].join('/'));
    const recent=previous?.recent||[],last=previous?.brook,song=previous?.song;
    const unused=ids.filter(i=>i!==r.id);
    // A moored boat can revisit its spring on water or by air. Rainbow
    // crossings reserve only the air routes so the river can find new banks.
    function take(goal,score){
        const choices=unused.map(id=>({id,cost:score(id)+rng.float()*6}));
        const best=unused.includes(goal)?goal:choices.sort((a,b)=>a.cost-b.cost)[0].id;
        unused.splice(unused.indexOf(best),1);
        return best;
    }
    const age=id=>(recent.includes(id)?(recent.indexOf(id)+1)*.42:0)+
        (last&&id===last[last.bank]?4.5:0);
    // Keep the promised flight guaranteed. A second water trip can
    // revisit the unchosen bank, but doesn't reserve that bank forever.
    const tide=['duet','chorus'].includes(song?.phase)?song.to:null;
    const a=take(null,
        i=>(i===tide?100:0)+age(i)-(last?.reward==='seed'&&last.a===i?1:0)+(sites[i]?.care==='nest'?-3:0)+(records[i]?.type==='flood'?-2:0));
    const b=take(tide,
        i=>age(i)-(last?.reward==='water'&&last.b===i?1:0)+(sites[i]?.care==='food'?-3:0)+(records[i]?.type==='glow'?-2:0));
    const c=take(null,i=>age(i)+(records[i]?2:0)+(sites[i]?1:0)+(last?.c===i?8:0));
    return {day:r.day,from:r.id,kind,variant,trace,care,seed,sky,a,b,c};
}
const near=(save,id)=>save.zone===places[id].zone&&Math.hypot(save.position.x-places[id].x,save.position.y-places[id].y)<=86;
export function currentBank(save,day){
    const b=save.wildlife?.ferry;
    return b?.day===day&&save.zone===places[b.from].zone?b:null;
}
// Only the first release commits to the water instead of the air.
export function launchBoat(save,trail,b,moves){
    const book=save.wildlife,day=trail.start.day;
    if(book.wake?.last?.day>=day||currentBank(save,day)||book.ferry?.day>=day||
        !near(save,trail.start.id))return false;
    const live=crossing(save,trail);
    if(!Object.keys(live).every(k=>b[k]===live[k]))return false;
    const {exit:bank}=brookResult(brookBoard(live.seed,false,live.sky),moves);
    if(!['a','b'].includes(bank))return false;
    book.ferry={...live,bank,stage:'near'};
    save.revision++;
    return true;
}
export function ferryAction(save,start,b,key,moves,settle){
    const live=currentBank(save,start.day);
    if(!live||start.id!==live.from||b.seed!==live.seed||b.stage!==live.stage||
        !near(save,landing(live)))return false;
    const {stage,...route}=live;
    if(key==='rapid'&&stage==='near'){
        live.stage='rapid';save.revision++;return true;
    }
    let reward;
    if(key==='sail'&&stage==='rapid'){
        const result=brookResult(brookBoard(live.seed,true,live.sky),moves);
        if(result.reason==='invalid')return false;
        if(result.exit==='c'){
            live.stage='far';save.revision++;return true;
        }
        reward='miss';
    }else if(key==='moor'&&stage==='near')reward=safe(live);
    else if(key==='finish'&&stage==='far')reward='both';
    else return false;
    const far=reward==='both',id=landing(live),via=live[live.bank];
    const sky=save.wildlife.weather.records[id]?.type||live.sky;
    const home={...start,id,via,sky,bond:far?3:2,style:far?'wild':'calm',
        seed:hashSeed([start.seed,live.seed,via,reward].join('/'))};
    return settle(save,home,start.day,{...route,reward});
}
