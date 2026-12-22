import {visitId,visitNumber as number,visitError as invalid} from './island_visits_core.js';
import {shipItem,visitShip} from './island_ship_core.js';

// The server numbers Beijing dates from the Unix epoch and starts each week on Monday.
export const voyageCost=12;
const hour=3600000;
const isWeek=n=>number(n,1) && (n+3)%7===0;
const isSlot=n=>number(n,0,3);

export function voyageTime(week,slot) {
    if (!isWeek(week) || !isSlot(slot)) return 0;
    const day=week+(slot<2?5:6);
    return (day*24+(slot%2?20:15)-8)*hour;
}

export function voyageWeekend(today,week) {
    return isWeek(week) && (today===week+5 || today===week+6);
}

export function voyageWindow(boost) {
    return 10+3*boost;
}

const meetings=['planSquad','rsvpSquad','planNextSquad','rsvpNextSquad','readySquad','startSquad','fitSquad','routeSquad'];
const actions=['leaveVoyageSquad','beaconSquad','matchSquad','steerSquad','igniteSquad'];

// Never send another player's id or a proposed result. The server identifies
// each player through their session and resolves the current turn itself.
export function voyageOperation({kind,squad,week,run,value,slot,revision,previous,route}) {
    if (!meetings.includes(kind) && !actions.includes(kind)) return null;
    if (!visitId(squad) || !isWeek(week)) throw invalid(400);
    const op={kind,squad,week};
    if (kind==='startSquad') return op;
    if (kind==='fitSquad') {
        if (!shipItem(slot,value) || !number(revision)) throw invalid(400);
        return {...op,slot,value,revision};
    }
    if (kind==='routeSquad') {
        if (!number(value,0,2) || !number(previous,0,2)) throw invalid(400);
        return {...op,value,previous};
    }
    if (kind==='planSquad' || kind==='planNextSquad') {
        if (!number(value,-1,3)) throw invalid(400);
        return {...op,value};
    }
    if (kind==='readySquad' || kind==='rsvpSquad' || kind==='rsvpNextSquad') {
        if (!number(value,0,1)) throw invalid(400);
        if (kind==='readySquad') {
            if (route===undefined) return {...op,value};
            if (value!==1 || !number(route,0,2)) throw invalid(400);
            return {...op,value,route};
        }
        if (!isSlot(slot)) throw invalid(400);
        return {...op,slot,value};
    }
    if (!visitId(run)) throw invalid(400);
    if (kind==='matchSquad' || kind==='steerSquad') {
        if (!number(value,0,kind==='matchSquad'?4:3)) throw invalid(400);
        return {...op,run,value};
    }
    return {...op,run};
}

function roster(values,eligible) {
    if (!Array.isArray(values) || values.length>eligible.length || new Set(values).size!==values.length
        || !Array.from(values).every(id=>eligible.includes(id))) throw invalid(502);
    return values.slice();
}

// Optional on old servers. Only joined players can see the voyage, and
// personal clues must never survive a switch to spectator mode.
export function visitVoyage(raw,{members,me,week,today,xp}) {
    const viewer=members[me];
    if (!viewer.joined || raw===undefined) return undefined;
    if (!raw || Array.isArray(raw)) throw invalid(502);
    const {now,slot,host,phase,run,until,wins,won,boost}=raw;
    const joined=members.filter(m=>m.joined).map(m=>m.id);
    const yes=roster(raw.yes,joined),ready=roster(raw.ready,joined);
    const crew=roster(raw.crew,joined),done=roster(raw.done,crew);
    if (!number(now,1) || Math.floor((now+8*hour)/(24*hour))!==today
        || !number(slot,-1,3) || (slot===-1 ? host!=='' || yes.length>0 : !yes.includes(host))
        || !number(wins) || typeof won!=='boolean' || (won && !wins)
        || boost!==(xp>=48?2:xp>=24?1:0)) throw invalid(502);

    // The team may schedule a trip before it earns enough starlight.
    // Once underway the roster is fixed and only the helm is sequential.
    if ((won || ready.length || phase!=='port') && (xp<voyageCost || !voyageWeekend(today,week))) throw invalid(502);
    if (phase==='port') {
        if (run!=='' || crew.length) throw invalid(502);
    } else {
        if (!['signal','storm','charge','won'].includes(phase) || !visitId(run) || crew.length<3 || ready.length
            || (phase==='won')!==(done.length===crew.length) || (phase==='won' && !won)
            || (phase==='storm' && done.some((id,i)=>crew[i]!==id))) throw invalid(502);
    }

    // now is rounded down to seconds during the final countdown.
    const ticking=phase==='charge' && done.length>0;
    if (ticking ? !number(until,now+1,now+voyageWindow(boost)*1000+999) : until!==0) throw invalid(502);

    const aboard=crew.includes(viewer.id);
    const transmitting=aboard && phase==='signal';
    const steering=phase==='storm' && crew[done.length]===viewer.id;
    const clue=transmitting?raw.clue:-1;
    const signal=transmitting?raw.signal:-1;
    const sent=transmitting && raw.sent;
    const wind=steering?raw.wind:-1;
    if ((transmitting && (!number(clue,0,4) || !number(signal,done.includes(viewer.id)?0:-1,4)
        || typeof sent!=='boolean')) || (steering && !number(wind,0,3))) throw invalid(502);
    const ship=raw.ship===undefined?undefined:visitShip(raw.ship,joined,today);
    return {now,slot,host,yes,ready,phase,run,crew,done,clue,signal,sent,wind,until,wins,won,boost,...(ship?{ship}:{})};
}
