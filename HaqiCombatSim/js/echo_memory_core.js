// A moment is made only by completing a shared action. It contains no transcript,
// player name, answer text or private draft. Copies in delivered gifts stand alone.
import {visitors,moves,spots} from './echo_day_core.js';
import {bloomName} from './echo_gift_core.js';
import {createRng} from './rng_core.js';

export const toyKeys=['kite','boat','lantern','umbrella','balloon','plane','crown','pinwheel'];
const blooms=['sunflower','pinwheel','lily','waterwheel'];
const marks=['one','two'];
const isSeat=n=>n===0||n===1;
const cap=s=>s[0].toUpperCase()+s.slice(1);
export function readMoment(raw){
    if(!raw||typeof raw!=='object')return null;
    const {type,key,place,detail}=raw;
    if(type==='rescue'&&marks.includes(key)&&place==='spring')return {type,key,place};
    if(!spots.includes(place))return null;
    if(type==='friend'&&visitors.includes(key)&&moves.includes(detail))return {type,key,place,detail,...(raw.miss===true?{miss:true}:{})};
    if(type==='bloom'&&blooms.includes(key)&&[1,2,3].includes(detail))return {type,key,place,detail};
    if(type==='toy'&&toyKeys.includes(key)&&Array.isArray(detail)&&detail.length===2&&[0,1].every(i=>toyKeys.includes(detail[i]))){
        const changed=isSeat(raw.changed)&&detail[raw.changed]!==key?raw.changed:null;
        return {type,key,place,detail:[...detail],...(changed!==null?{changed}:{})};
    }
    return null;
}
export function momentFrom(s,action){
    if(action==='home'&&s.phase==='sail')return readMoment({type:'rescue',place:'spring',key:marks[s.flashes-1]});
    if(action==='uncover'&&s.phase==='rustle')return readMoment({type:'friend',key:s.kind,place:s.site,detail:s.trick,miss:s.detour});
    if(action==='openBud'&&s.phase==='trailGuess')return readMoment({type:'bloom',place:s.trail.place,key:bloomName(s.trail),detail:s.trail.beats});
    if(action==='tearPaper'&&s.phase==='pocketGuess'){
        const p=s.pocket,detail=p.guesses.map((g,i)=>p.first?.[i]||g);
        return readMoment({type:'toy',place:p.place,key:p.item,detail,changed:detail.findIndex((g,i)=>g!==p.item&&p.guesses[i]===p.item)});
    }
    return null;
}
export function readMoments(raw){
    const list=[];
    if(Array.isArray(raw))for(const entry of raw.slice(0,4)){
        const m=readMoment(entry);
        if(m&&!list.some(old=>old.type===m.type))list.push(m);
    }
    return list;
}
export function readKeepsakes(raw){
    if(!Array.isArray(raw))return [];
    return raw.slice(0,4).flatMap(r=>{
        const moment=readMoment(r?.moment);
        return moment&&toyKeys.includes(r.gift)&&isSeat(r.owner)?[{moment,gift:r.gift,owner:r.owner}]:[];
    });
}
export function memoryAlbum(past,keepsakes){
    const opened=readKeepsakes(keepsakes);
    const recent=readMoments(past).filter(m=>!opened.some(row=>JSON.stringify(row.moment)===JSON.stringify(m)));
    return [...opened,...recent.map((moment,i)=>({moment,owner:i%2}))];
}

// Only a previously opened gift can return with a visitor.
export function returningGift(keepsakes,visitor,visit=0){
    const opened=readKeepsakes(keepsakes);
    if(!opened.length||!visitors.includes(visitor))return null;
    return {...opened[visit%opened.length],visitor};
}
export const memoryPhase=s=>['memoryShelf','memoryOffer','memoryLook','memoryFind','memorySky','memoryRise'].includes(s.phase);
export const sharedMemory=s=>['memoryLook','memoryFind','memorySky','memoryRise'].includes(s.phase);
export const memoryTarget=s=>['memorySky','memoryRise'].includes(s.phase)?s.memory.moment.place:null;
export const sceneLine=m=>({rescue:'mRescue',friend:'m'+cap(m.key),bloom:m.key,toy:'pFound'+cap(m.key)})[m.type];
export const whereLine=m=>({spring:'mSpring',fireflies:'mTree',bells:'mBell'})[m.place];
export function deedLine(m){
    if(m.type==='friend')return 'm'+cap(m.detail);
    if(m.type==='rescue')return 'm'+cap(m.key);
    if(m.type==='bloom')return (['lily','waterwheel'].includes(m.key)?'mWater':'mLight')+m.detail;
    return 'pFound'+cap(m.key);
}
export function talkAbout(m,i,recipient){
    const other=i!==recipient;
    if(m.type==='toy'){
        if(m.changed===i)return ['mChanged',sceneLine(m)];
        if(m.changed===1-i)return ['mGuess','p'+cap(m.detail[1-i])];
        return other?['mToy',m.detail[0]===m.detail[1]?'mSame':'mDifferent']:[sceneLine(m),'p'+cap(m.detail[i])];
    }
    if(m.type==='friend')return other?['mFriend',m.miss?'mMiss':deedLine(m)]:[sceneLine(m),'mWhere'];
    if(m.type==='bloom')return other?['mBloom',deedLine(m)]:[sceneLine(m),'mTogether'];
    return other?['mRemember',deedLine(m)]:['mRescue','mThanks'];
}
const trace=m=>m.type==='friend'||m.type==='bloom'?String(m.detail):m.key;
const effect={rescue:'mSwing',friend:'mShip',bloom:'mParasol',toy:'mTrain'};
export function memoryLines(s,i){
    const r=s.memory,m=r?.moment,lead=i===r?.owner;
    switch(s.phase){
        case 'memoryShelf':return [];
        case 'memoryOffer':return ['mWish','maybeNext'];
        case 'memoryLook':
            if(!r.seen[i])return lead?['mWhere','mRemember']:[m.type==='toy'?'mToy':'mWhat','mRemember'];
            return lead?[deedLine(m),'mWhere']:[whereLine(m),m.type==='toy'?'mToy':'mWhat'];
        case 'memoryFind':return lead?['mWhere',deedLine(m)]:[m.type==='toy'?'mToy':'mWhat',whereLine(m)];
        case 'memorySky':return lead?['mWind','mRain']:[r.weather==='rain'?'mWet':r.weather==='wind'?'mFly':'ready','mAgain'];
        case 'memoryRise':return i===(r.recipient??r.owner)?[effect[m.type],r.gift?'mFromYou':'mOurs']:['mTogether','mAgain'];
    }
}
export function memoryActions(s,i){
    const r=s.memory,lead=i===r?.owner;
    switch(s.phase){
        case 'memoryShelf':return [...s.album.map((_,j)=>'album-'+j),'finish'];
        case 'memoryOffer':return ['joinMemory','decline'];
        case 'memoryLook':return [...(r.seen[i]?[]:['peekMemory']),...(lead&&r.seen.every(Boolean)?['compareMemory']:[])];
        case 'memoryFind':return lead?['place-bells','place-fireflies','place-spring','repeatMemory']:
            [...r.choices.map(k=>'trace-'+k),...(r.trace&&r.place?['visitMemory']:[])];
        case 'memorySky':return lead?['wind','rain']:[...(r.weather?['launchMemory']:[]),'repeatMemory'];
        case 'memoryRise':return lead?['otherSky','finish']:['replay','memories'];
    }
}
export function stepMemory(s,i,action,{seed,album}){
    const r=s.memory;
    const enter=(phase,owner=i,fields={})=>({phase,paired:true,seat:owner,kept:s.kept,hand:false,sent:null,speaker:null,received:null,...fields});
    const change=(phase,fields)=>enter(phase,i,{memory:{...r,...fields}});
    if(action==='memories')return album?.length?enter('memoryShelf',i,{album}):s;
    if(action==='recallGift'||action==='bringAlong'||action.startsWith('album-')){
        const row=action==='recallGift'?{moment:s.pocket.moment,gift:s.pocket.item,owner:s.pocket.owner}:
            action==='bringAlong'?s.visitingGift:s.album[Number(action.slice(6))];
        return enter('memoryOffer',1-i,{memory:row});
    }
    if(action==='joinMemory'){
        const m=r.moment,rng=createRng(seed),other=rng.shuffle(toyKeys.filter(k=>k!==m.key));
        const choices=({friend:moves,rescue:marks,bloom:['1','2','3'],toy:[m.key,...other.slice(0,2)]})[m.type];
        return change('memoryLook',{seen:[false,false],choices:rng.shuffle([...choices])});
    }
    if(action==='peekMemory')return change('memoryLook',{seen:r.seen.map((v,n)=>i===n||v)});
    if(action==='compareMemory')return change('memoryFind',{});
    if(action==='repeatMemory')return change('memoryLook',{seen:[false,false],miss:null});
    if(action.startsWith('place-'))return change('memoryFind',{place:action.slice(6),miss:null});
    if(action.startsWith('trace-'))return change('memoryFind',{trace:action.slice(6),miss:null});
    if(action==='visitMemory'){
        const wrongPlace=r.place!==r.moment.place,wrongTrace=r.trace!==trace(r.moment);
        if(wrongPlace||wrongTrace)return change('memoryFind',{miss:wrongPlace?(wrongTrace?'both':'place'):'trace'});
        return change('memorySky',{weather:null});
    }
    if(action==='wind'||action==='rain')return change('memorySky',{weather:action});
    if(action==='otherSky')return change('memorySky',{owner:1-r.owner,weather:null,recipient:r.recipient??r.owner});
    if(action==='replay'||action==='launchMemory')return change('memoryRise',{});
    if(action==='finish'||action==='decline')return null;
    return s;
}
