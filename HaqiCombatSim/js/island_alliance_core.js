import {visitId,visitNumber as number,displayName,visitError as invalid} from './island_visits_core.js';
import {voyageTime} from './island_voyage_core.js';

const operations=['allyHarbor','planHarbor','replyHarbor','declineHarbor','quitHarbor',
    'buildHarbor','arriveHarbor','rallyHarbor','delayHarbor','trailHarbor','offerHarbor','resolveHarbor'];

export function allianceOperation({kind,squad,target,run,week,slot,value,key,turn}) {
    if (!operations.includes(kind)) return null;
    if (!visitId(squad)) throw invalid(400);
    if (kind==='allyHarbor' || kind==='planHarbor') {
        if (!visitId(target) || squad===target) throw invalid(400);
        if (kind==='allyHarbor') return {kind,squad,target};
        if ((run!=='' && !visitId(run)) || !voyageTime(week,slot)) throw invalid(400);
        return {kind,squad,target,run,week,slot};
    }
    if (!visitId(run)) throw invalid(400);
    if (kind==='buildHarbor') {
        if (!voyageTime(week,0) || !number(value,0,2)) throw invalid(400);
        return {kind,squad,run,week,value};
    }
    if (kind==='offerHarbor') {
        if (!voyageTime(week,slot)) throw invalid(400);
        return {kind,squad,run,week,slot};
    }
    if (kind==='resolveHarbor') {
        if (!visitId(key) || !number(value,0,1)) throw invalid(400);
        return {kind,squad,run,key,value};
    }
    if (kind==='trailHarbor') {
        if (!number(turn,0,Number.MAX_SAFE_INTEGER-1) || !number(value,-1,124)) throw invalid(400);
        return {kind,squad,run,turn,value};
    }
    if (kind==='replyHarbor' || kind==='arriveHarbor' || kind==='delayHarbor') {
        if (!number(value,0,1)) throw invalid(400);
        return {kind,squad,run,value};
    }
    return {kind,squad,run};
}

function builders(rows) {
    if (!Array.isArray(rows) || rows.length>4) throw invalid(502);
    return Array.from(rows,row=>{
        if (!displayName(row?.name) || !number(row.note,0,2)) throw invalid(502);
        return {name:row.name,note:row.note};
    });
}

function event(raw,squad) {
    const {id,name,run,host,yes,mine,other}=raw||{};
    if (!visitId(id) || id===squad || !visitId(run) || !number(name,0,2) ||
        typeof host!=='boolean' || typeof yes!=='boolean' || !number(mine,yes?1:0,4) ||
        !number(other,0,4) || !(host?mine:other)) throw invalid(502);
    return {id,name,run,host,yes,mine,other};
}

function waiting(m,raw) {
    if (raw.offer!==undefined) {
        const {key,week,slot,ours,own}=raw.offer||{};
        if (!m.due || !visitId(key) || (week!==m.week && week!==m.week+7) ||
            !(voyageTime(week,slot)>voyageTime(m.week,m.slot)) ||
            typeof ours!=='boolean' || typeof own!=='boolean' || (own && (!ours || !m.yes)) ||
            !(ours?m.mine:m.other)) throw invalid(502);
        m.offer={key,week,slot,ours,own};
    }
    if (raw.trail!==undefined) {
        const {turn,code,mine,other}=raw.trail||{},step=turn%4;
        if (!m.due || !number(turn) || !number(mine,0,step) || !number(other,0,step) || mine+other!==step ||
            !(step===3?code===-1:number(code,0,step===2?124:24))) throw invalid(502);
        m.trail={turn,code,mine,other};
    }
    if (raw.later!==undefined) {
        if (!m.due || !m.yes || m.here || !number(raw.later,1,5)) throw invalid(502);
        m.later=raw.later;
    }
    if (raw.wait!==undefined) {
        if (!m.due || !m.other || !number(raw.wait,1,5)) throw invalid(502);
        m.wait=raw.wait;
    }
}

// Whitelist the two teams' counts, the viewer's own replies and the names
// deliberately signed on a building. Never copy ballots or connection ids.
export function visitAlliance(raw,squad,currentWeek) {
    const result={};
    if (raw.lights!==undefined || raw.escorts!==undefined) {
        const {lights,escorts}=raw;
        if (!number(lights,1) || !number(escorts,0,lights)) throw invalid(502);
        Object.assign(result,{lights,escorts});
    }
    if (raw.meeting!==undefined) {
        const m=event(raw.meeting,squad);
        const {week,slot,due,here,arrived,across}=raw.meeting;
        if (!voyageTime(week,slot) || (currentWeek && week!==currentWeek && week!==currentWeek+7) ||
            typeof due!=='boolean' || typeof here!=='boolean' || (here && !m.yes) ||
            !number(arrived,here?1:0,m.mine) || !number(across,0,m.other) ||
            (!due && (arrived || across))) throw invalid(502);
        result.meeting={...m,week,slot,due,here,arrived,across};
        waiting(result.meeting,raw.meeting);
    }
    if (raw.alliance!==undefined) {
        const a=result.alliance=event(raw.alliance,squad);
        const island=raw.alliance.island;
        if (island!==undefined) {
            const {week,part,done,sailed}=island||{};
            if (Math.min(a.mine,a.other)<2 || !voyageTime(week,0) || (currentWeek && week!==currentWeek)
                || !number(part,0,1) || typeof done!=='boolean' || typeof sailed!=='boolean') throw invalid(502);
            const mine=builders(island.mine),other=builders(island.other);
            if (sailed && !(mine.length && other.length)) throw invalid(502);
            a.island={week,part,done,sailed,mine,other};
            if (island.past!==undefined) {
                const {lights,escorts}=island.past||{};
                if (!number(lights,1) || !number(escorts,0,lights) || !result.lights ||
                    lights>result.lights || escorts>result.escorts) throw invalid(502);
                a.island.past={lights,escorts};
            }
        }
    }
    return result;
}

export function allianceNotice(h) {
    const a=h.alliance,m=h.meeting;
    if (m?.offer && !m.offer.ours) return '改约提议';
    if (m?.due && m.yes) return '联航赴约';
    if (m && !m.yes) return '周末约航';
    if (a && !a.island && !a.yes) return '结盟邀请';
    if (a?.island && a.yes && !a.island.done && a.island.mine.length<4) return '共建灯塔';
    return '';
}
