// Local pass-and-play and split controls use the same two seats. Invitations,
// messages and unfinished runs are ephemeral. Tomorrow requires two opt-ins.
import {createRng} from './rng_core.js';
import {roleIdValid} from './adventure_roles_core.js';
import {beginLetter,isLetter,letterActions,letterBeat,letterLines,letterTarget,stepLetter} from './echo_letter_core.js';
import {openSides,sideActions,sideEntry,sideLines,sidePass,sideSay,sideStep,sideTarget} from './echo_side_core.js';
import {exploring} from './echo_discovery_core.js';
import {onTrail} from './echo_gift_core.js';

import {paperGuess,paperJob,paperPhase} from './echo_pocket_core.js';
import {crossStop,crossTouches} from './echo_cross_core.js';
import {wishIds} from './echo_wish_core.js';
import {teamTouchIds,teamStops} from './echo_team_core.js';
import {answerPhase} from './echo_answer_core.js';
import {memoryPhase} from './echo_memory_core.js';

export const ECHO_PLACES = ['spring','fireflies','bells'];
export const ECHO_TIMES = {third:4300, return:6300, wrong:2300, reveal:4400, sail:8200, sign:3500,letter:4500,thanks:3500,bridge:6000,surprise:4500,present:2300,trailBloom:5000,pocketOpen:3600,noteOpen:3600,memoryRise:4500,answerRise:5000,answerFind:4600,answerHelped:6600,answerThanks:5600};

export function echoScope(ids) {
    if (!Array.isArray(ids) || ![1,2].includes(ids.length) || new Set(ids).size!==ids.length || !ids.every(roleIdValid)) return null;
    return 'haqi.echo-spring.v1.' + [...ids].sort().join('.');
}
export function echoSign(value) {
    const {shape,count,complete}=value||{};
    return complete===true && ['star','moon'].includes(shape) && [1,2,3].includes(count) ? {shape,count,complete} : null;
}
export function beginEcho(seed,keeper=0,prior=null,kept=null) {
    const rng=createRng(seed);
    const clue=prior ? (prior.clue==='bells'?'fireflies':'bells') : rng.pick(['bells','fireflies']);
    return {phase:'invite', seat:0, keeper, kept:echoSign(kept), clue, flashes:prior ? 3-prior.flashes : rng.int(1,2),
        hand:false, received:null, sent:null, place:null, taps:0, boat:false, light:false, shape:null, count:0};
}
export function echoJob(s,seat=s.seat) {
    if(answerPhase(s)){
        const reader=seat===s.reader;
        if(s.phase==='answerWrite')return '悄悄回一封';
        if(s.phase==='answerPin')return '只有你能看';
        if(s.phase==='answerGuess')return reader?'猜心思':'藏细节';
        if(s.phase==='answerRecall')return reader?'听你说':'说给你听';
        if(s.phase==='answerOffer')return seat===s.inviter?'我来邀你':'一起吗';
        if(s.phase==='answerSearch')return s.following?(seat===s.finder?'跟脚印':'指路'):seat===s.inviter?'发出邀请':'去看看吗';
        if(s.phase==='answerNest')return seat===s.finder?'找一找':'照亮';
        if(s.phase==='answerWho')return seat===s.finder?'看印记':'数水纹';
        if(s.phase==='answerWhy')return seat===s.finder?'看工具':'看物件';
        if(s.phase==='answerFind'||s.phase==='answerHelped')return seat===s.finder?'我发现了':'换我来';
        if(s.phase==='answerBuild'&&s.votes)return '先帮谁';
        if(s.phase==='answerBuild')return seat===s.finder?'借什么':'帮谁';
        if(s.phase==='answerReunion')return seat===s.finder?'还记得吗':'一起呼唤';
        if(s.phase==='answerThanks')return seat===s.finder?'收回礼':'约下次';
        if(s.phase==='answerCross'){
            if(s.heart)return '猜心意';
            if(s.stage==='trail'||s.stage==='listen')return seat===s.cross.leaf.scout?'找脚印':'听动静';
            if(s.stage==='care')return '怎么帮';
            if(s.stage==='leaf'||s.stage==='exchange')return seat===s.cross.leaf.scout?'看小鼠':'装篮子';
            if(s.stage==='return'&&s.cross?.outlook)return seat?'我来帮它':'我来搭手';
            return {peek:'想一想',guess:'谁接到星',open:'猜到了吗',help:'先帮谁',won:'记下啦',return:'一起叫',both:'做到啦'}[s.stage];
        }
        if(s.phase==='answerDesk')return '回信';
        if(s.phase==='answerSent')return seat===s.seat?'写回信':'收回信';
        if(s.phase==='answerRead')return reader?'选心愿':'一起去吗';
        if(s.phase==='answerRoute')return reader?'带路':'认路';
        if(s.phase==='answerRise')return reader?'看奇遇':'约下次';
        return reader?'来帮忙':'扶稳';
    }
    if(memoryPhase(s)){
        const lead=seat===s.memory?.owner;
        if(s.phase==='memoryLook')return lead?'看动作':'看地点';
        if(s.phase==='memoryFind')return lead?'选地点':'重现那天';
        if(s.phase==='memorySky')return lead?'选天气':'来揭晓';
        if(s.phase==='memoryRise')return lead?'换分工':'看奇景';
        return '一起的回忆';
    }
    if(paperPhase(s))return paperJob(s,seat);
    if(onTrail(s)){
        if(s.phase==='trailOffer')return '礼物带路';
        if(s.phase==='trailPact')return '明天的小惊喜';
        if(s.phase==='trailGuess')return '猜一猜';
        if(s.phase==='trailBloom')return s.trail.guide===seat?'挑礼物':'看发现';
        if(s.phase==='trailPick')return s.trail.guide!==seat?'选方向':s.trail.gift==='sun'?'借光':'浇水';
        return s.trail.guide===seat?'找方向':s.trail.gift==='sun'?'数亮点':'数水珠';
    }
    if(s.phase==='tourOffer')return '探险邀请';
    if(exploring(s))return s.lead===seat?'看路标':'听水声';
    if(['plan','proposal','booked','meetInvite','saveDay','savedDay','manageDay','forgetDay'].includes(s.phase))return '约在营地见';
    if(sideTarget(s)!==undefined)return seat===0?'暖光':'水滴';
    if(isLetter(s))return seat===s.writer?'藏信人':'找信人';
    return seat===s.keeper?'守泉人':'探路人';
}
export function echoLines(s,owner=s.seat) {
    if (s.hand) return [];
    if (s.paired){
        if(owner!==s.seat&&!openSides(s))return [];
        const lines=sideLines(s,owner);
        if(lines)return lines;
    }
    if (isLetter(s))return letterLines(s);
    switch(s.phase) {
        case 'invite': return [s.keeper?'turn':'come','exploreNext'];
        case 'third': return ['where'];
        case 'seek': return [s.received?'again':'where'];
        case 'miss': return ['again'];
        case 'watch': return [s.clue==='bells'?'bell':'tree'];
        case 'leaf': return ['wait'];
        case 'check': return ['ready'];
        case 'reeds': return [s.flashes===1?'one':'two'];
        case 'reply': case 'wrong': return ['again'];
        case 'shore': return [s.seat===s.keeper?s.light?'ready':'wait':s.boat?'ready':'wait'];
        case 'home': return ['turn'];
        default: return [];
    }
}

// A location choice is only a request to walk. A separate, nearby action
// searches it. No prompt or route is selected from the answer.
export function echoTarget(s) {
    if(s.paired&&s.hand)return null;
    if(sideTarget(s)!==undefined)return sideTarget(s);
    if (isLetter(s))return letterTarget(s);
    if (s.hand && s.phase==='shore')return 'spring';
    if (s.hand && s.phase!=='accept') return null;
    switch(s.phase) {
        case 'search': case 'leaf': case 'return': return s.place;
        case 'home': case 'shape': case 'count': case 'approve': case 'seal': return 'fireflies';
        case 'sail': case 'sign': case 'miss': case 'seek': case 'check': return null;
        default: return 'spring';
    }
}
export function echoBeat(s) {
    if(s.paired&&s.hand)return 'idle';
    if(['noteDesk','noteFold','noteSign','noteStamp'].includes(s.phase))return 'idle';
    if(memoryPhase(s)&&s.phase!=='memoryRise')return 'idle';
    if(answerPhase(s)&&!['answerCross','answerRead','answerSeek','answerHelp','answerRise','answerGuess','answerRecall','answerSearch','answerNest','answerWho','answerWhy','answerFind','answerBuild','answerHelped','answerReunion','answerThanks'].includes(s.phase))return 'idle';
    if(s.phase==='trailOffer'||s.phase==='trailPact')return 'idle';
    if(s.phase==='tourOffer'||s.phase==='route')return 'idle';
    if(s.phase==='rustle')return 'discover';
    if(s.phase==='present')return 'surprise';
    if(['saveDay','savedDay','manageDay','forgetDay'].includes(s.phase))return 'memory';
    if(s.paired&&s.phase==='hint')return s.place?'peek':'find';
    if(['plan','proposal','booked','meetInvite'].includes(s.phase))return 'memory';
    if (isLetter(s))return letterBeat(s);
    if (s.hand) return s.phase==='shore'?'shore':['shape','count','approve','seal'].includes(s.phase)?'home':
        s.phase==='second'?'touch':s.phase==='reply'?'reply':s.phase==='accept' || s.phase==='first'?'idle':'seek';
    switch (s.phase) {
        case 'invite': case 'accept': case 'first': return 'idle';
        case 'second': return 'touch';
        case 'search': return 'seek';
        case 'check': return 'leaf';
        case 'shape': case 'count': return 'home';
        case 'approve': case 'seal': return 'sign';
        default: return s.phase;
    }
}

export function echoActions(s,owner=s.seat) {
    if(owner!==s.seat&&!openSides(s))return [];
    if (s.hand) {
        const help=s.phase==='shore' && s.openBank && s.received!=='wait' && !(s.seat===s.keeper?s.light:s.boat);
        return help?['take','join']:['take'];
    }
    if(s.paired){
        const actions=sideActions(s,owner);
        if(actions)return actions;
    }
    if (isLetter(s))return [...letterActions(s),...(s.paired&&s.phase==='thanks'?['plan']:[])];
    switch(s.phase) {
        case 'invite': return ['invite',...(s.kept?['post']:[]),'leave'];
        case 'accept': return ['accept','decline'];
        case 'first': case 'second': return ['touch'];
        case 'third': return ['look','explore','replay'];
        case 'watch': return ['tell','replay'];
        case 'miss': case 'seek': return ['fireflies','bells','ask'];
        case 'search': return ['search','back','ask'];
        case 'leaf': return ['carry','show','inspect'];
        case 'check': return ['giveBack','inspect'];
        case 'return': return ['follow','replay'];
        case 'reeds': return ['request','replay'];
        case 'reply': return [...(s.taps<2?['tap']:[]),...(s.taps?['confirm','clear']:[]),'repeat'];
        case 'wrong': return ['retry','repeat'];
        case 'reveal': return ['rescue','replay'];
        case 'shore': return [s.seat===s.keeper?(s.light?'dark':'light'):(s.boat?'lift':'boat'),'pass',...(s.boat&&s.light?['sail']:[])];
        case 'sail': return ['home','replay'];
        case 'home': return ['sign','leave'];
        case 'shape': return ['star','moon','leave'];
        case 'count': return ['1','2','3','changeShape'];
        case 'approve': return ['approve','changeCount','changeShape','replay','leave'];
        case 'seal': return ['seal','changeShape','replay','leave'];
        case 'sign': return [...(s.paired?['plan']:[]),'finish','replay'];
        default: return [];
    }
}

// Browsers normally send a click only for the first finger. Validate both
// assists against the same visible pair of buttons. Only accept two explicit
// approvals of the same unchanged project, never a proposal plus approval.
export function stepEchoTouches(s,touches,options) {
    if(!s||!openSides(s)||options?.dual||!Array.isArray(touches)||touches.length!==2||
        typeof touches[0]!=='string'||typeof touches[1]!=='string')return s;
    if(s.phase==='answerCross'){
        const can=(id,i)=>id==='say:xWait'?echoLines(s,i).includes('xWait'):
            crossTouches.includes(id)&&echoActions(s,i).includes(id);
        if(!touches.every(can))return s;
        // A retraction takes precedence over a simultaneous edit or nod.
        // Both players may retract their own words in the same gesture.
        if(touches.includes('crossForget')){
            return touches.reduce((state,id,i)=>id==='crossForget'?stepEcho(state,i,id,options):state,s);
        }
        if(touches.every(id=>id==='crossHeartEdit'))
            return touches.reduce((state,id,i)=>stepEcho(state,i,id,options),s);
        const stop=touches.findIndex(crossStop);
        if(stop>=0)return stepEcho(s,stop,touches[stop],options);
        if(touches[0].split('-')[0]!==touches[1].split('-')[0]){
            const edit=touches.findIndex(id=>/^cross(Pick|Guess|Friend|Care)-/.test(id));
            return edit<0?s:stepEcho(s,edit,touches[edit],options);
        }
        const first=stepEcho(s,0,touches[0],options);
        return stepEcho(first,1,touches[1],options);
    }
    const expected=s.phase==='shore'?['light','boat']:s.phase==='scout'?['readSite','readTrick']:
        s.phase==='trailLook'?['traceSide','countTrail']:['warm','cool'];
    const predictions=s.phase==='trailGuess'&&touches.every(id=>id==='guessFlower'||id==='guessWheel');
    const aiming=s.phase==='trailPick'&&touches.includes('addPower')&&touches.some(id=>id==='aimLeft'||id==='aimRight');
    const paper=paperGuess(s)&&touches.every((id,i)=>typeof id==='string'&&(id==='peekPaper'||id.startsWith('try-'))&&echoActions(s,i).includes(id));
    const memory=s.phase==='memoryLook'&&touches.every((id,i)=>id==='peekMemory'&&echoActions(s,i).includes(id));
    const rescue=['answerSeek','answerHelp'].includes(s.phase)&&touches.includes('steady')&&
        touches.every((id,i)=>['steady','untie','lift','pop','push'].includes(id)&&echoActions(s,i).includes(id));
    const nest=s.phase==='answerNest'&&touches.includes('shine')&&
        touches.every((id,i)=>['knock','fan','water','shine'].includes(id)&&echoActions(s,i).includes(id));
    const clues=['answerWho','answerWhy'].includes(s.phase)&&
        touches.every((id,i)=>['seeMark','countRipples','lookTool','lookObject'].includes(id)&&echoActions(s,i).includes(id));
    // An explicit "wait" always beats the other player's final tap. Check
    // the exact pair on the old panel, including the speaker of a veto.
    if(s.phase==='answerBuild'&&options?.near&&touches.includes('commitHelp')){
        const i=touches.findIndex(id=>teamStops.includes(id)||wishIds.includes(id));
        if(i!==-1&&echoActions(s,1-i).includes('commitHelp'))return stepEcho(s,i,touches[i],options);
    }
    const team=['answerBuild','answerReunion'].includes(s.phase)&&
        (!touches.includes('commitHelp')||touches.every(id=>id==='commitHelp'))&&
        touches.every((id,i)=>teamTouchIds.includes(id)&&echoActions(s,i).includes(id));
    if(!team&&!clues&&!nest&&!rescue&&!memory&&!paper&&!aiming&&!predictions&&!expected.every(id=>touches.includes(id)))return s;
    const left=stepEcho(s,0,touches[0],options);
    // During a counterproposal one partner may tap their current choice again.
    // Preserve the other finger's change only for this fully validated pair.
    if(left===s&&!team)return s;
    const right=stepEcho(left,1,touches[1],options);
    return left===right&&!team?s:right;
}

// A stale action returns the same reference. The controller binds each event
// to one immutable state and rechecks scope, proximity and actual input owner.
export function stepEcho(s,owner,action,options={}) {
    const {near=false,ready=true,dual=false}=options;
    if (!s || typeof action!=='string' || ![0,1].includes(owner) || (owner!==s.seat&&!openSides(s)) || !ready) return s;
    if(!dual && near && sideEntry(s).includes(action))return sideStep(s,owner,action,options);
    if (action.startsWith('say:')) {
        const id=action.slice(4);
        if(!echoLines(s,owner).includes(id))return s;
        return s.paired?sideSay(s,owner,id):{...s,sent:id};
    }
    if (!echoActions(s,owner).includes(action)) return s;
    if (echoTarget(s) && !near && !['take','decline','leave','back','ask','repeat','changeShape','changeCount'].includes(action)) return s;
    if(action==='take')return {...s,hand:false,covered:false,openBank:false};
    if(s.paired){
        const change=sideStep(s,owner,action,options);
        if(change!==undefined)return change;
    }
    return sidePass(s,advanceEcho(s,action));
}
function advanceEcho(s,action) {
    if(isLetter(s))return stepLetter(s,action);
    const next=(phase,fields={})=>({...s,phase,inspect:false,...fields});
    const pass=(phase,seat,fields={})=>next(phase,{seat,hand:true,received:s.sent,sent:null,...fields});
    const change=(phase,seat,fields)=>seat===s.seat ? next(phase,fields) : pass(phase,seat,fields);
    const finder=1-s.keeper;
    switch(action) {
        case 'post':return beginLetter(s);
        case 'join':return next('shore',{hand:false,openBank:false,[s.seat===s.keeper?'light':'boat']:true});
        case 'invite': return pass('accept',1);
        case 'accept': return change('first',s.keeper);
        case 'touch': return s.phase==='first'?pass('second',finder):next('third');
        case 'look': case 'ask': return pass('watch',s.keeper);
        case 'tell': return pass('seek',finder);
        case 'back': case 'explore': return next('seek');
        case 'bells': case 'fireflies': return next('search',{place:action});
        case 'search': return next(s.place===s.clue?'leaf':'miss',{received:null,sent:null});
        case 'show': return pass('check',s.keeper);
        case 'giveBack': return pass('leaf',finder);
        case 'carry': return next('return',{received:null,sent:null});
        case 'follow': return next('reeds',{sent:null,received:null});
        case 'request': return pass('reply',s.keeper,{taps:0});
        case 'repeat': return pass('reeds',finder,{taps:0});
        case 'tap': return next('reply',{taps:s.taps+1});
        case 'clear': case 'retry': return next('reply',{taps:0});
        case 'confirm': return next(s.taps===s.flashes?'reveal':'wrong',{sent:null});
        case 'rescue': return next('shore',{sent:null,received:null});
        case 'boat': case 'light': return next('shore',{[action]:true,sent:null});
        case 'dark': return next('shore',{light:false,sent:null});
        case 'lift': return next('shore',{boat:false,sent:null});
        case 'pass': return pass('shore',1-s.seat,{openBank:true});
        case 'sail': return next('sail',{received:null,sent:null});
        case 'home': return next('home');
        case 'sign': case 'changeShape': return change('shape',0,{shape:null,count:0});
        case 'star': case 'moon': return pass('count',1,{shape:action});
        case '1': case '2': case '3': return next('approve',{count:Number(action)});
        case 'changeCount': return next('count',{count:0});
        case 'approve': return pass('seal',0);
        case 'seal': return next('sign');
        case 'inspect': return {...s,inspect:true};
        case 'replay': return {...s};
        case 'finish': case 'leave': case 'decline': return null;
        default: return s;
    }
}
