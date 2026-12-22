import {displayName,visitId,visitNumber as number,visitCards,visitError as invalid} from './island_visits_core.js';
import {shipItem} from './island_ship_core.js';
import {allianceOperation,visitAlliance,allianceNotice} from './island_alliance_core.js';

const voyages=['joinHarbor','leaveHarbor','cancelHarbor','startHarbor','sendHarbor','matchHarbor','lightHarbor',
    'nextHarbor','cheerHarbor','waveHarbor','againHarbor','waitHarbor'];
const offshore=['signal','match','light'];
const boarding=['visitHarbor','giftHarbor','inviteHarbor'];
export function harborOperation(action) {
    const {kind,squad,target,run,value,from}=action;
    if (!voyages.includes(kind) && !boarding.includes(kind) && kind!=='showHarbor' && kind!=='homeHarbor')
        return allianceOperation(action);
    if (!visitId(squad)) throw invalid(400);
    const op={kind,squad};
    if (boarding.includes(kind)) {
        if (!visitId(target) || target===squad) throw invalid(400);
        op.target=target;
    }
    if (voyages.includes(kind)) {
        if (!visitId(run)) throw invalid(400);
        op.run=run;
    }
    if (kind==='nextHarbor') {
        if (!number(value,0,1)) throw invalid(400);
        op.value=value;
    }
    if (kind==='cheerHarbor' || kind==='waveHarbor') {
        if (!offshore.includes(action.phase)) throw invalid(400);
        op.phase=action.phase;
    }
    if (['showHarbor','giftHarbor','sendHarbor','matchHarbor'].includes(kind)) {
        if (!number(value,0,kind==='showHarbor'?1:kind==='giftHarbor'?2:4)) throw invalid(400);
        op.value=value;
    }
    if (kind==='matchHarbor' && from!==undefined) {
        if (!number(from,0,3)) throw invalid(400);
        op.from=from;
    }
    return op;
}

function vector(rows,n,valid) {
    if (!Array.isArray(rows) || rows.length!==n || !Array.from(rows).every(valid)) throw invalid(502);
    return rows.slice();
}

function crew(rows) {
    if (!Array.isArray(rows) || rows.length>4) throw invalid(502);
    return Array.from(rows,row=>{
        const {name,step}=row||{};
        if (!displayName(name) || !number(step,0,3)) throw invalid(502);
        return {name,step};
    });
}

function raidData(raw,ships) {
    if (raw===null) return null;
    const {run,target,host,phase,me,out,incoming,from}=raw||{};
    const mine=crew(raw?.mine),other=crew(raw?.other);
    const stage=['lobby','signal','match','light','won'].indexOf(phase);
    if (!visitId(run) || !ships.some(row=>row.id===target) || typeof host!=='boolean'
        || stage<0 || !number(me,-1,mine.length-1) || !number(out,-1,4) || !number(incoming,-1,4)
        || !number(from,-1,other.length-1) || (stage>0 && Math.min(mine.length,other.length)<3)
        || [...mine,...other].some(row=>row.step<stage-1 || row.step>stage)) throw invalid(502);
    const result={run,target,host,phase,me,mine,other};
    if (raw.cheers!==undefined) {
        const {sent,thanks}=raw.cheers||{};
        if (!offshore.includes(phase) || typeof sent!=='boolean' || typeof thanks!=='boolean' ||
            (sent && me!==-1)) throw invalid(502);
        result.cheers={sent,thanks};
    }
    // A spectator can follow both progress bars, never the other players' clues.
    if (me===-1 || phase==='lobby') return {...result,out:-1,incoming:-1,from:-1};
    if (stage>=2 && (incoming<0 || from<0)) throw invalid(502);
    return {...result,out,incoming:stage>=2?incoming:-1,from};
}

function signup(raw,ships,raid) {
    const {target,run,mine,other,yes,seconds}=raw||{};
    if (!visitId(run) || !ships.some(row=>row.id===target) ||
        (raid && (raid.target!==target || raid.run!==run)) ||
        typeof yes!=='boolean' || (yes && (!mine || (raid && raid.me!==-1))) ||
        (!mine && !other) || ![mine,other].every(n=>n==='' || displayName(n)) ||
        (raid?.phase==='lobby'?!number(seconds,1,45):seconds!==0)) throw invalid(502);
    const next={target,run,mine,other,yes,seconds};
    for (const [field,allowed] of [['mineAway',mine && !yes],['otherAway',other],['extended',seconds]]) {
        if (raw[field]===undefined) continue;
        if (raw[field]!==true || !allowed) throw invalid(502);
        next[field]=true;
    }
    return next;
}

export function visitHarbor(raw,squad,week) {
    if (raw===undefined) return undefined;
    const {open,guests,visiting,wins}=raw||{};
    if (typeof open!=='boolean' || !number(guests,0,4) || !number(wins)) throw invalid(502);
    const gifts=vector(raw.gifts,3,n=>number(n));
    const ships=visitCards(raw.ships,12,row=>{
        const {id,name,guests,visitors,sent,received,friends,busy}=row||{};
        if (!visitId(id) || id===squad || !number(name,0,2) || !number(guests,0,4) || !number(visitors,0,4)
            || !number(sent,-1,2) || !number(received,-1,2) || typeof friends!=='boolean' || typeof busy!=='boolean')
            throw invalid(502);
        const gear=vector(row.gear,4,(value,slot)=>shipItem(slot,value));
        const shine=vector(row.shine,4,n=>number(n,0,2));
        return {id,name,guests,visitors,sent,received,friends,busy,gear,shine};
    });
    const book=visitCards(raw.book,8,row=>{
        const {id,name,wins}=row||{};
        if (!visitId(id) || id===squad || !number(name,0,2) || !number(wins)) throw invalid(502);
        return {id,name,wins};
    });
    const raid=raidData(raw.raid,ships);
    if ((!open && (visiting || raid || guests)) || (visiting!=='' && !ships.some(s=>s.id===visiting))) throw invalid(502);
    const social=visitAlliance(raw,squad,week);
    if (raw.next!==undefined) {
        if (!open) throw invalid(502);
        social.next=signup(raw.next,ships,raid);
    }
    if (raw.raid?.scheduled!==undefined) {
        if (raw.raid.scheduled!==true || raid.phase!=='lobby' || !social.meeting?.due ||
            social.meeting.id!==raid.target) throw invalid(502);
        raid.scheduled=true;
    }
    return {open,guests,visiting,wins,gifts,ships,book,raid,...social};
}

export function harborNotice(s) {
    const h=s?.harbor;
    if (!h) return '';
    if (h.raid?.phase==='lobby') return h.next?.yes?'轮到你上船':h.raid.host?'双队集合':'联航邀请';
    if (h.raid && h.raid.phase!=='won') return h.next?.yes?'已报名下一局':h.raid.me<0?'星港观战':'双队联航';
    if (h.next) return '下一局集合';
    const notice=allianceNotice(h);
    if (notice) return notice;
    if (h.open && h.ships.some(ship=>ship.received>=0 && ship.sent<0)) return '星港回礼';
    return '';
}

// The marker makes a return trip in 2.4 seconds. A wide inner band and
// unlimited retries keep the lighthouse playable on touch screens.
export function harborTide(elapsed) {
    return 1-Math.abs((Math.max(0,elapsed)%2400)/1200-1);
}
export const harborHit=position=>position>=.32 && position<=.68;
