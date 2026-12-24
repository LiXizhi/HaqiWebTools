// One invitation to follow a friend's gift. Only a completed bridge leaves
// a return trail. Practice from a fresh present cannot displace that trail.
import {souvenir,spots} from './echo_day_core.js';
import {createRng} from './rng_core.js';

const choices=['flower','wheel'];
const pathPhases=['trailLook','trailPick','trailGuess','trailBloom'];
export const sharedTrail=s=>pathPhases.includes(s.phase);
export const onTrail=s=>sharedTrail(s)||s.phase==='trailOffer'||s.phase==='trailPact';
const pattern=s=>['star','moon'].includes(s?.shape)&&[1,2,3].includes(s.count);
export function trailSource(friend,place,sign) {
    const gift=souvenir(friend);
    if(!gift||!spots.includes(place))return null;
    return {...gift,place,...(pattern(sign)?{shape:sign.shape,count:sign.count}:{})};
}
export const sameTrail=(a,b)=>a===b||!!(a&&b&&['kind','gift','place','shape','count'].every(k=>a[k]===b[k]));
export function readTrails(raw) {
    const w=raw?.waiting;
    return {
        waiting:pattern(w)?trailSource(w,w.place,w):null,
        guide:raw?.guide===1?1:0,
        sun:choices.includes(raw?.sun)?raw.sun:null,
        drop:choices.includes(raw?.drop)?raw.drop:null
    };
}
export function leaveTrail(memory,promise) {
    return {...readTrails(memory),waiting:trailSource(promise.guest,promise.place,promise)};
}
export function finishTrail(memory,t) {
    const past=readTrails(memory);
    if(t.returning&&sameTrail(past.waiting,t))past.waiting=null;
    return {...past,guide:1-t.guide,[t.gift]:t.secret};
}
export function trailFromBook(book,sign,history) {
    return history?.waiting || trailSource(book?.last,book?.last?.site,sign);
}
export function inviteTrail(s,owner) {
    const pending=['invite','noteOpen'].includes(s.phase);
    const returning=s.phase==='bridge'||pending||(s.phase==='tourOffer'&&s.returning);
    const source=pending?s.pendingTrail:s.phase==='bridge'?trailSource(s.guest,s.place,s.kept):
        s.phase==='present'?trailSource(s,s.place,s.kept):s.source;
    return {phase:'trailOffer',paired:true,seat:1-owner,hand:false,kept:s.kept,source,returning,
        received:s.sent==='followGift'?s.sent:null,sent:null};
}
const countWord=t=>(t.gift==='sun'?'ray':'drop')+['','One','Two','Three'][t.beats];
export const bloomName=t=>t.gift==='sun'?t.secret==='flower'?'sunflower':'pinwheel':t.secret==='flower'?'lily':'waterwheel';
export function trailLines(s,owner) {
    const t=s.trail,guide=t?.guide===owner;
    switch(s.phase){
        case 'trailOffer':return ['leadWay','maybeNext'];
        case 'trailLook':
            return guide?[t.seen[0]?t.side:'whatLeft',t.gift==='sun'?'howManyLights':'howManyDrops']:
                [t.seen[1]?countWord(t):t.gift==='sun'?'gaveSun':'gaveDrop','whichBud'];
        case 'trailPick':{
            // After swapping jobs, don't print the solution again. Asking
            // prompts the partner with an answer but never makes a move.
            const asked=s.speaker===1-owner;
            if(guide){
                const where=asked&&['whichBud','again'].includes(s.sent);
                return [where?t.side:t.gift==='sun'?'howManyLights':'howManyDrops',t.gift==='sun'?'moreLight':'moreWater'];
            }
            const howMany=asked&&['moreLight','moreWater','howManyLights','howManyDrops'].includes(s.sent);
            return [howMany?countWord(t):'whichBud',t.miss?'again':'ready'];
        }
        case 'trailGuess':
            return t.guesses[owner]?[t.guesses[owner]==='flower'?'myFlower':'myWheel','yourGuess']:
                [guide||!t.peek?'yourGuess':t.secret==='flower'?'petal':'spinning','again'];
        case 'trailBloom':
            return guide?[bloomName(t),'growAgain']:[
                t.guesses.every(a=>a===t.secret)?'sameGuess':t.guesses[t.guide]===t.secret?'youKnew':'beautiful','together'];
        case 'trailPact':return ['yesPlease',s.nextGuest.gift==='sun'?'giveDrop':'giveSun','maybeNext'];
    }
}
export function trailActions(s,owner) {
    const t=s.trail,guide=t?.guide===owner;
    switch(s.phase){
        case 'trailOffer':return ['enterTrail','decline'];
        case 'trailLook':
            return guide?['traceSide']:['countTrail',...(t.seen.every(Boolean)?['compareTrail']:[])];
        case 'trailPick':
            return guide?[...(t.power<3?['addPower']:[]),...(t.power?['clearPower']:[]),'lookAgain']:
                ['aimLeft','aimRight',...(t.choice&&t.power?['testTrail']:[])];
        case 'trailGuess':
            return ['guessFlower','guessWheel',...(!guide&&!t.peek&&!t.guesses[owner]?['studyBud']:[]),
                ...(t.guesses.every(Boolean)&&owner!==s.seat?['openBud']:[])];
        case 'trailBloom':
            return [...(owner!==t.opener?['followPaper']:[]),...(guide?['sowSun','sowDrop']:['another','replay','finish'])];
        case 'trailPact':return ['takeGift','switchGift','leave'];
    }
}
export function advanceTrail(s,owner,action,{seed,history}){
    const t=s.trail;
    function change(phase,fields={},extra={}) {
        return {...s,phase,seat:owner,received:null,sent:null,speaker:null,trail:{...t,...fields},...extra};
    }
    if(['finish','leave','decline'].includes(action))return null;
    switch(action){
        case 'enterTrail':{
            const old=readTrails(history),rng=createRng(seed),{kind,gift,place,shape,count}=s.source;
            // On a return the pair's agreed number becomes the recipe. The
            // sign and rendezvous fix the direction even after a reload.
            const marked=s.returning&&pattern(s.source);
            const side=marked?(shape==='star')===(place==='bells')?'right':'left':rng.pick(['left','right']);
            const beats=marked?count:rng.int(1,3);
            const secret=old[gift]?choices.find(c=>c!==old[gift]):rng.pick(choices);
            return change('trailLook',{kind,gift,place,shape:shape||'star',count:count||1,returning:!!marked,
                side,beats,secret,guide:old.guide,seen:[false,false],choice:null,power:0,guesses:[null,null],miss:null},{place});
        }
        case 'traceSide':case 'countTrail':
            return change('trailLook',{seen:[t.seen[0]||action==='traceSide',t.seen[1]||action==='countTrail']});
        case 'compareTrail':return change('trailPick');
        case 'lookAgain':return change('trailLook',{miss:null});
        case 'aimLeft':case 'aimRight':return change('trailPick',{choice:action==='aimLeft'?'left':'right',miss:null});
        case 'addPower':case 'clearPower':return change('trailPick',{power:action==='clearPower'?0:t.power+1,miss:null});
        case 'testTrail':{
            const miss=t.choice!==t.side?'side':t.power!==t.beats?'power':null;
            return change(miss?'trailPick':'trailGuess',{miss});
        }
        case 'studyBud':return change('trailGuess',{peek:true});
        case 'guessFlower':case 'guessWheel':
            return change('trailGuess',{guesses:t.guesses.map((v,i)=>i!==owner?v:action==='guessFlower'?'flower':'wheel')});
        case 'openBud':return change('trailBloom',{opener:owner});
        case 'replay':return change('trailBloom');
        case 'sowSun':case 'sowDrop':case 'switchGift':{
            const sun=action==='switchGift'?s.nextGuest.gift!=='sun':action==='sowSun';
            return change('trailPact',{}, {seat:1-owner,nextGuest:{kind:t.kind,gift:sun?'sun':'drop'},
                received:['giveSun','giveDrop'].includes(s.sent)&&s.sent===(sun?'giveSun':'giveDrop')?s.sent:null});
        }
        case 'takeGift':
            return {phase:s.kept?'plan':'shape',seat:s.kept?owner:0,paired:true,hand:false,kept:s.kept,
                shape:s.kept?.shape||null,count:s.kept?.count||0,nextGuest:s.nextGuest,sent:null,received:null};
    }
    return s;
}
