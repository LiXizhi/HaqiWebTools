// The device's calendar determines "tomorrow". Never assume a day is 24 hours.
// Only explicitly accepted plans survive a reload. A late return is welcome.
import {createRng} from './rng_core.js';

export const visitors=['whale','fox','owl','bunny','kitten','turtle'];
export const visitorNames={whale:'口袋鲸',fox:'纸飞机小狐',owl:'点星猫头鹰',bunny:'蘑菇伞兔',kitten:'毛线小猫',turtle:'花背龟'};
export const spots=['fireflies','bells'];
export const moves=['tap','blow','splash'];
const routes=spots.flatMap(site=>moves.map(trick=>({site,trick})));
const routeId=({site,trick})=>routes.findIndex(p=>p.site===site&&p.trick===trick);

export function localDay(now=new Date(),plus=0) {
    const date=new Date(now.getFullYear(),now.getMonth(),now.getDate()+plus,12);
    return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(v=>String(v).padStart(2,'0')).join('-');
}
export const dayLabel=day=>Number(day.slice(5,7))+'月'+Number(day.slice(8))+'日';
export const currentOffer=(day,now=new Date())=>day===localDay(now,1);
export const sameSign=(a,b)=>a===b||!!(a&&b&&a.shape===b.shape&&a.count===b.count&&a.complete===b.complete);
export function meetingChoice(date,promise,calendar) {
    const due=!!promise&&promise.day<=calendar;
    // Keep both destinations reachable. A different just-agreed place is
    // visited first. A due plan is spent only at its actual landmark.
    const arrived=due&&(!date||date===promise.place);
    return {date:date||(arrived?promise.place:null),promise,arrived,waiting:due&&!arrived};
}
const isGift=v=>v==='sun'||v==='drop';
export const souvenir=friend=>visitors.includes(friend?.kind)&&isGift(friend.gift)?{kind:friend.kind,gift:friend.gift}:null;
export function validPromise(raw,sign) {
    if(!sign?.complete || raw?.shape!==sign.shape || raw.count!==sign.count || !spots.includes(raw.place))return null;
    if(typeof raw.day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(raw.day)||localDay(new Date(raw.day+'T12:00:00'))!==raw.day)return null;
    const guest=souvenir(raw.guest);
    return {day:raw.day,place:raw.place,shape:sign.shape,count:sign.count,...(guest?{guest}:{})};
}
export const samePromise=(a,b)=>a===b||!!(a&&b&&a.day===b.day&&a.place===b.place&&a.shape===b.shape&&
    a.count===b.count&&a.guest?.kind===b.guest?.kind&&a.guest?.gift===b.guest?.gift);
export function readBook(value) {
    const book={found:[],round:[],routes:[],lead:0,last:null,gifts:{}};
    const list=a=>Array.isArray(a)?[...new Set(a.filter(v=>visitors.includes(v)))]:[];
    book.found=list(value?.found);
    for(const kind of book.found)if(isGift(value?.gifts?.[kind]))book.gifts[kind]=value.gifts[kind];
    book.round=list(value?.round).filter(v=>book.found.includes(v));
    const old=value?.last;
    if(old&&visitors.includes(old.kind)&&book.round.at(-1)===old.kind&&spots.includes(old.site)&&moves.includes(old.trick)&&['sun','drop'].includes(old.gift)){
        book.last={kind:old.kind,site:old.site,trick:old.trick,gift:old.gift};
        book.gifts[old.kind]=old.gift;
        book.lead=value.lead===1?1:0;
        const past=value.routes;
        book.routes=Array.isArray(past)&&past.length<=6&&past.every(i=>Number.isInteger(i)&&routes[i])&&
            new Set(past).size===past.length&&past.at(-1)===routeId(old)?[...past]:[routeId(old)];
    }
    return book;
}
function canFinish(options,previous) {
    return !options.length||options.some(p=>p.trick!==previous&&canFinish(options.filter(o=>o!==p),p.trick));
}
export function nextDiscovery(raw,seed) {
    const book=readBook(raw),rng=createRng(seed),last=book.last;
    const candidates=visitors.filter(id=>!book.round.includes(id));
    const kind=rng.pick(candidates.length?candidates:visitors.filter(id=>id!==last?.kind));
    // Draw each combination once. Leave a playable tail so we don't have
    // two identical gestures left for the last two partners.
    const remaining=routes.filter((p,i)=>!book.routes.includes(i));
    const legal=remaining.filter(p=>p.trick!==last?.trick&&canFinish(remaining.filter(o=>o!==p),p.trick));
    const clue=rng.pick(legal.length?legal:routes.filter(p=>p.trick!==last?.trick));
    return {kind,...clue,lead:book.lead,seen:[false,false],remembered:book.gifts[kind]};
}
export function saveDiscovery(raw,{kind,site,trick,gift,lead}) {
    const old=readBook(raw);
    if(!visitors.includes(kind)||!spots.includes(site)||!moves.includes(trick)||!['sun','drop'].includes(gift))return old;
    const round=old.round.length===visitors.length?[]:old.round;
    const id=routeId({site,trick});
    const seen=old.routes.includes(id)?[]:old.routes;
    return readBook({found:[...old.found,kind],round:[...round,kind],routes:[...seen,id],
        gifts:old.gifts,lead:1-lead,last:{kind,site,trick,gift}});
}

// One current goal and one small field guide per local role scope. A failed
// write must never look like the pair made a durable appointment.
export function springMemory(scope,storage) {
    const key=id=>scope.replace('echo-spring.v1.',id+'.v1.');
    const load=id=>{try{return JSON.parse(storage().getItem(key(id)));}catch{return null;}};
    const save=(id,value)=>{
        try{
            if(value)storage().setItem(key(id),JSON.stringify(value));
            else storage().removeItem(key(id));
            return true;
        }catch{return false;}
    };
    return {
        promise:sign=>validPromise(load('echo-day'),sign),
        change:(sign,before,after)=>{
            if(after&&!validPromise(after,sign))return false;
            if(!samePromise(before,validPromise(load('echo-day'),sign)))return false;
            return save('echo-day',after?validPromise(after,sign):null);
        },
        book:()=>readBook(load('echo-book')),
        writeBook:book=>save('echo-book',readBook(book)),
        paper:()=>load('echo-paper'),
        storePaper:value=>save('echo-paper',value),
        moments:()=>load('echo-moments'),
        storeMoments:value=>save('echo-moments',value),
        trails:()=>load('echo-trails'),
        storeTrails:value=>save('echo-trails',value)
    };
}
