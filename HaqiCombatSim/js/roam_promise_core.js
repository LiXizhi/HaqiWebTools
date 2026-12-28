// A signed-in guest is never needed. Only a jointly accepted day and explicit
// keepsakes cross the boundary between walks. Dates follow the game day in China.
import {roamPlaces} from './roam_places_core.js';
import {giftWords,guestWords} from './roam_gift_words_core.js';
import {gifts,ways,giftThread,giftView,startGiftTrail,privateSign,askFriend} from './roam_gift_core.js';
import {echoOf} from './roam_echo_core.js';

export const dayOf=ms=>Math.floor((ms+28800000)/86400000);
export const slots={
    morning:['上午','tomorrow morning'],afternoon:['下午','tomorrow afternoon'],
    evening:['晚上','tomorrow evening'],any:['随时','tomorrow'],
};
export function cleanLetter(text){
    if(typeof text!=='string')return '';
    const value=text.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim();
    return value.length<=96?value:'';
}
export function nextVisit(plan,seed){
    return {...plan,seed,arrived:[false,false],met:[false,false],opened:[false,false],answers:[null,null],
        request:null,route:null,version:0,finish:null};
}
export const byBook=(p,id)=>{
    const s=roamPlaces[id];
    return !!s&&!!p&&p.zone===s.zone&&['rest','walk','gather'].includes(p.activity)&&Math.hypot(p.x-s.x,p.y-s.y)<=105;
};
export function visitView(r,me){
    if(!r)return null;
    const other=1-me,secret=r.seals[other];
    return {
        ...giftView(r,me),
        day:r.day,slot:r.slot,id:r.id,kind:r.kind,host:r.host,
        arrived:r.arrived,met:r.met,opened:r.opened,answers:r.answers,
        request:r.request,...(!r.route?.gift?{route:r.route}:{}),version:r.version,finish:r.finish,
        letter:secret&&{id:secret.id,...(r.opened[me]?{text:secret.text,kind:secret.kind,...(secret.gift?{gift:secret.gift}:{})}:{})},
        sent:!!r.seals[me],
    };
}
export function planView(plan,me){
    if(!plan)return null;
    const {id,day,kind,from,slot,n,yes,seals}=plan;
    return {id,day,kind,from,slot,n,yes,own:seals[me],sealed:seals.map(Boolean)};
}
export function noteVisits(g,poses){
    const r=g.reunion;
    if(!r||dayOf(g.now)<r.day)return;
    for(const i of [0,1])if(!r.met[i]&&r.arrived[i]&&byBook(poses[i],r.id))r.met[i]=true;
    if(r.route?.gift){
        const id=r.route.id;
        r.found=[0,1].map(i=>!!(r.found?.[i]||g.sites[id].seen&(1<<i)));
    }
    if(r.request&&g.sites[r.request.id].seen){r.request=null;r.version++;}
}
export function promiseAction(g,me,a,poses,send){
    const p=g.plan,r=g.reunion,you=1-me,here=poses[me],live=here&&poses[you],today=dayOf(g.now);
    const sendLine=words=>{send(g,me,words);return true;};
    const matches=p&&a.n===p.n;
    switch(a.type){
    case 'offer': {
        const spot=Number.isInteger(a.id)&&roamPlaces[a.id];
        if(!live||!spot||!Object.hasOwn(slots,a.slot)||p&&(p.yes||p.from===me||!matches))return false;
        const mem=g.memories.find(m=>m.id===a.id);
        const [zh,en]=slots[a.slot];
        const n=send(g,me,[p?'Could we meet '+spot.en+' '+en+' instead?':'Can we meet '+spot.en+' '+en+'?',spot.name+' · 明天'+zh]);
        const kept=r?.finish&&r.route?.gift?{id:r.route.id,kind:r.route.kind,gift:r.route.gift,way:r.route.way}:null;
        g.plan={...(kept?{kept}:{}),id:a.id,kind:mem?.kind||null,host:mem?.host??null,n,from:me,slot:a.slot,day:today+1,yes:false,seals:[null,null]};
        return true;
    }
    case 'keep':
        if(!matches||!live||p.from===me||p.yes||p.day!==today+1)return false;
        g.plan={...p,yes:true};
        return sendLine(['It’s a date! See you there.','约好了，明天见！']);
    case 'drop':
        if(!matches)return false;
        g.plan=null;
        return sendLine(p.yes||p.from===me?['Let’s pick another time.','先取消，下次再约。']:['Maybe another day.','改天吧。']);
    case 'seal':
    case 'unseal': {
        if(!matches||!p.yes||p.day<=today)return false;
        const seals=p.seals.slice();
        if(a.type==='seal'){
            const mem=g.memories.find(m=>m.id===a.id),text=cleanLetter(a.text);
            if(!text||(!mem&&a.id!==p.id))return false;
            if(a.gift!=null&&(typeof a.gift!=='string'||!Object.hasOwn(gifts,a.gift)))return false;
            seals[me]={id:a.id,kind:mem?.kind||null,text,...(a.gift?{gift:a.gift}:{})};
        }else{
            if(!seals[me])return false;
            seals[me]=null;
        }
        g.plan={...p,seals};
        return true;
    }
    }
    if(!r||!r.arrived[me]||today<r.day)return false;
    const secret=r.seals[you],thread=giftThread(r,me);
    const echo=thread?giftWords(thread.gift,thread.way):echoOf(r.kind,me);
    switch(a.type){
    case 'open':
        if(!secret||r.opened[me]||!byBook(here,secret.id))return false;
        r.opened[me]=true;
        send(g,you,[secret.text,(today===r.day?'昨天':'那天')+'留在'+roamPlaces[secret.id].name+'的信']);
        return true;
    case 'reply': {
        const text=cleanLetter(a.text);
        if(!text||(!r.met[me]&&!r.opened[me]))return false;
        if(a.way!=null&&(!secret?.gift||!r.opened[me]||typeof a.way!=='string'||!Object.hasOwn(ways,a.way)))return false;
        if(r.route?.gift&&a.way&&r.ways?.[me]!==a.way)return false;
        if(!r.route){
            r.ways=[...(r.ways||[null,null])];
            r.ways[me]=a.way||null;
            // Consent concerns a specific story. Editing either half retires
            // the old offer so a delayed tap cannot accept changed conditions.
            if(r.request){r.request=null;r.version++;}
        }
        r.answers[me]=text;
        return sendLine([text,'留在约定里的回应']);
    }
    case 'guess': {
        if(!r.route?.gift||r.found?.[me]||r.finish||!privateSign(r.route,me).options.includes(a.kind))return false;
        r.guesses=[...(r.guesses||[null,null])];r.guesses[me]=a.kind;
        return true;
    }
    case 'remember': {
        if(!live||!r.met[me])return false;
        if(r.route?.gift){
            const t=r.route;
            if(a.key==='why')return sendLine(askFriend(t,me));
            if(a.key==='trace'){
                const hint=privateSign(t,me);return sendLine([hint.en,hint.zh]);
            }
            if(a.key==='ask')return sendLine(['What did you notice? What makes you think so?','你注意到了什么？为什么这么想？']);
            if(a.key==='guest'&&r.found?.[me])return sendLine(guestWords(t.kind));
            if(a.key==='after'&&r.finish)return sendLine(giftWords(t.gift,t.way).after);
        }
        if(!echo||!['question','detail','invite','after'].includes(a.key))return false;
        if(a.key==='after'&&!r.finish)return false;
        return sendLine(a.key==='after'?echoOf(r.kind,r.route.from).after:echo[a.key]);
    }
    case 'suggest': {
        if(!echo||!r.met[me]||r.route||g.job||a.version!==r.version||r.request?.from===me)return false;
        const target=Number.isInteger(a.id)&&roamPlaces[a.id],place=roamPlaces[r.id];
        if(!target||target.zone!==place.zone||r.id===a.id||r.seals.some(s=>s?.id===a.id)||g.sites[a.id].seen)return false;
        r.request={from:me,id:a.id,n:++r.version,...thread};
        return sendLine([echo.invite[0],target.name+' · '+echo.invite[1]]);
    }
    case 'decide': {
        const q=r.request;
        if(!q||q.n!==a.n||typeof a.yes!=='boolean')return false;
        if(!a.yes){
            r.request=null;
            return sendLine(['Let’s keep looking.','再到处看看吧。']);
        }
        if(!live||!r.met[me]||q.from===me||g.job||g.sites[q.id].seen)return false;
        r.route=q.gift?startGiftTrail(r,q):{...q,kind:echoOf(r.kind,q.from).next};
        g.sites[q.id].kind=r.route.kind;
        r.request=null;
        return sendLine(['Let’s go together!','一起去'+roamPlaces[q.id].name+'！']);
    }
    default:return false;
    }
}
