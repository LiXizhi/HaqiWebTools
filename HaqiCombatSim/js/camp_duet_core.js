// A camp activity with no connection to the player's deck, rewards or save.
import {createRng,hashSeed} from './rng_core.js';

const ELEMENTS=['fire','ice','storm'];
const ENEMIES=['fire-scout','ice-scout','life-scout'];
const HEARTS=2;
const goalFor=game=>game===1?2:3;
const isSeat=value=>value===0 || value===1;
const finished=state=>state.phase==='won' || state.phase==='lost';
export const duetPlayerId=value=>typeof value==='string' && /^[a-zA-Z0-9_.:-]{1,96}$/.test(value);

// Public presence carries only the two players' own decisions. Never forward
// a claimed outcome, text, player profile, stats or another person's input.
export function duetBadge(raw) {
    if (!raw || Array.isArray(raw) || raw.v!==1) return null;
    const {key,to,phase,game,turn,sent,pick,ready}=raw;
    if (typeof key!=='string' || !/^[a-f0-9]{16}$/.test(key) || !duetPlayerId(to)) return null;
    const badge={v:1,key,to,phase};
    if (raw.reunion===true) badge.reunion=true;
    if (phase==='ask' || phase==='leave') return badge;
    if (phase!=='play' || !Number.isSafeInteger(game) || game<1 || !Number.isInteger(turn)
        || turn<1 || turn>goalFor(game)+HEARTS-1+Number(!!badge.reunion) || typeof sent!=='boolean' || typeof ready!=='boolean') return null;
    if (pick!==null && (!sent || (!isSeat(pick) && !ELEMENTS.includes(pick)))) return null;
    if (ready && pick===null) return null;
    if (raw.cheer!==undefined) {
        if (raw.cheer!==true || pick===null || turn<2) return null;
        badge.cheer=true;
    }
    return {...badge,game,turn,sent,pick,ready};
}

function beginRound(state,game,turn) {
    const rng=createRng(hashSeed(state.key+':'+game));
    // Each player protects a different person on their next guard turn.
    const target=(rng.int(0,1)+turn-1+Math.floor((turn-1)/2))%2;
    const element=rng.shuffle(ELEMENTS.slice())[(turn-1)%ELEMENTS.length];
    const attacker=(game-1+turn-1)%2;
    const enemy=ENEMIES[(game-1+(state.reunion?2:0))%ENEMIES.length];
    return {...state,phase:'play',game,turn,attacker,target,element,enemy,goal:goalFor(game),
        ward:turn===1 ? !!state.reunion : state.ward,
        hearts:turn===1?HEARTS:state.hearts,hits:turn===1?0:state.hits,last:null,
        sent:false,heard:false,choices:[null,null],ready:false,peerReady:false,cheer:false,peerCheer:false};
}

export function inviteDuet(key,players,me,reunion=false) {
    const state=beginRound({key,players,me,wins:0,reunion},1,1);
    return {...state,phase:me===0?'inviting':'invited'};
}

export function projectDuet(state) {
    const {key,players,me,phase,game,turn,sent,choices,ready}=state;
    const base={v:1,key,to:players[1-me].id};
    if (state.reunion) base.reunion=true;
    if (phase==='invited') return null;
    if (phase==='inviting') return {...base,phase:'ask'};
    return {...base,phase:'play',game,turn,sent,pick:choices[me],ready,...(state.cheer?{cheer:true}:{})};
}

export function duetModel(state) {
    const {me,choices,last}=state;
    const pick=choices[me],peerPicked=choices[1-me]!==null;
    const visible=choices.slice();
    if (!last) visible[1-me]=null;
    return {...state,pick,peerPicked,choices:visible};
}

function legalPick(state,seat,pick) {
    return seat===state.attacker ? ELEMENTS.includes(pick) : isSeat(pick);
}

function choose(state,seat,pick) {
    const choices=state.choices.slice();
    choices[seat]=pick;
    if (choices.includes(null)) return {...state,choices};
    const attackOK=choices[state.attacker]===state.element;
    const guardOK=choices[1-state.attacker]===state.target;
    const hit=attackOK && guardOK;
    const protectedHit=!hit && state.ward;
    const hits=state.hits+(hit?1:0), hearts=state.hearts-(hit || protectedHit?0:1);
    const phase=hits===state.goal?'won':hearts===0?'lost':'round';
    const wins=phase==='won'?state.wins+1:phase==='lost'?0:state.wins;
    return {...state,phase,choices,hits,hearts,wins,ward:state.ward && hit,
        last:{attackOK,guardOK,...(protectedHit?{protectedHit:true}:{})}};
}

function advance(state) {
    return state.phase==='round' ? beginRound(state,state.game,state.turn+1)
        : beginRound(state,state.game+1,1);
}

// Invalid or duplicate input returns the same state, including after settlement.
export function actDuet(state,action,value) {
    if (action==='accept' && state.phase==='invited') return {...state,phase:'play'};
    if (action==='cheer' && finished(state) && !state.cheer) return {...state,cheer:true};
    if (action==='next' && state.last && !state.ready) {
        return state.peerReady ? advance(state) : {...state,ready:true};
    }
    if (state.phase!=='play') return state;
    if (action==='signal' && !state.sent) return {...state,sent:true};
    if (action==='pick' && state.sent && state.heard && state.choices[state.me]===null
        && legalPick(state,state.me,value)) return choose(state,state.me,value);
    return state;
}

// Appearances can be coalesced by the server. Merge monotonically. A player
// may already have seen our vote and sent the first clue of the next turn.
// Never cross this boundary without *our own* completed turn and consent.
export function receiveDuet(state,raw) {
    const badge=duetBadge(raw);
    if (badge?.phase!=='play' || badge.key!==state.key || badge.to!==state.players[state.me].id
        || !!badge.reunion!==state.reunion
        || state.phase==='invited') return state;
    let next=state;
    if (badge.game!==state.game || badge.turn!==state.turn) {
        if (!state.last || !state.ready) return state;
        next=advance(state);
        if (badge.game!==next.game || badge.turn!==next.turn) return state;
    }
    const peer=1-next.me;
    const {sent,pick,ready}=badge;
    if (pick!==null && (!next.sent || !legalPick(next,peer,pick))) return state;
    if (ready && next.choices[next.me]===null) return state;
    const previous=next.choices[peer];
    if (previous!==null && previous!==pick) return state;
    if (next.phase==='inviting') next={...next,phase:'play'};
    if (sent && !next.heard) next={...next,heard:true};
    if (pick!==null && previous===null) next=choose(next,peer,pick);
    if (badge.cheer && finished(next) && !next.peerCheer) next={...next,peerCheer:true};
    if (ready && !next.peerReady) return next.ready ? advance(next) : {...next,peerReady:true};
    return next;
}
