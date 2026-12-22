import {
    visitId,visitNumber as number,visitError as invalid,visitCard,visitCards,
} from './island_visits_core.js';
import {voyageOperation,visitVoyage} from './island_voyage_core.js';
import {harborOperation,visitHarbor} from './island_harbor_core.js';

// Beijing day zero was a Thursday. Each Monday starts the next star chart.
export function squadTheme(week) {
    return ((week+3)/7)%3;
}

export const squadThresholds=Object.freeze([0,6,12,24,48]);

export function squadLevel(xp) {
    let level=1;
    while (level<squadThresholds.length && xp>=squadThresholds[level]) level++;
    return level;
}

export function squadDays(days) {
    let count=0;
    for (let i=0;i<7;i++) count+=(days>>i)&1;
    return count;
}

const decisions=['joinSquad','declineSquad','leaveSquad'];
export function squadOperation(op) {
    const {kind,squad,photo,target,targets,value,day,tone}=op;
    if (kind==='formSquad') {
        if (!visitId(photo) || !number(value,0,2) || !Array.isArray(targets) || !number(targets.length,2,3)
            || !Array.from(targets).every(visitId) || new Set(targets).size!==targets.length) throw invalid(400);
        return {kind,photo,targets:targets.slice(),value};
    }
    if (decisions.includes(kind)) {
        if (!visitId(squad)) throw invalid(400);
        return {kind,squad};
    }
    if (kind==='inviteSquad') {
        if (!visitId(squad) || !visitId(photo) || !visitId(target)) throw invalid(400);
        return {kind,squad,photo,target};
    }
    if (kind==='releaseSquad') {
        if (!visitId(squad) || !visitId(target)) throw invalid(400);
        return {kind,squad,target};
    }
    if (kind==='letterSquad' || kind==='thankSquad' || kind==='readSquad') {
        if (!visitId(squad) || !visitId(target) || !number(day,1)) throw invalid(400);
        if (kind==='readSquad') return {kind,squad,day,target};
        if (kind==='thankSquad') {
            if (!number(value,0,2)) throw invalid(400);
            return {kind,squad,day,target,value};
        }
        if (!number(value,0,24) || !number(tone,0,2)) throw invalid(400);
        return {kind,squad,day,target,value,tone};
    }
    if (kind==='wishSquad' || kind==='answerSquad') {
        if (!visitId(squad) || !number(day,1) || !number(value,0,24)) throw invalid(400);
        if (kind==='wishSquad') return {kind,squad,day,value};
        if (!visitId(target)) throw invalid(400);
        return {kind,squad,day,target,value};
    }
    return voyageOperation(op)??harborOperation(op);
}

function member(row) {
    const card=visitCard(row);
    const {joined,wish,answered}=row;
    // A reply stays credited even if its recipient has since left the team.
    if (typeof joined!=='boolean' || !number(wish,-1,24) || (answered!=='' && !visitId(answered))
        || answered===card.id) throw invalid(502);
    return {...card,joined,wish,answered};
}

function projectLetters(raw,members,me,today) {
    const viewer=members[me];
    if (!viewer.joined || raw===undefined) return [];
    if (!Array.isArray(raw) || raw.length>32) throw invalid(502);
    const joined=id=>members.some(m=>m.id===id && m.joined);
    const seen=new Set(),letters=[];
    for (const row of raw) {
        const {day,owner,wish,writer,tone,thanks,read}=row||{};
        if (!number(day,Math.max(1,today-7),today-1) || !visitId(owner) || !number(wish,0,24)
            || (read!==undefined && (read!==true || thanks===-1))) throw invalid(502);
        if (writer==='') {
            if (day!==today-1 || tone!==-1 || thanks!==-1) throw invalid(502);
        } else if (!visitId(writer) || writer===owner || !number(tone,0,2) || !number(thanks,-1,2)) throw invalid(502);
        const key=day+'/'+owner;
        if (seen.has(key)) throw invalid(502);
        seen.add(key);
        // Once someone has replied the conversation is private. A different
        // teammate must not see it, even if a stale roster was attached.
        if (!joined(owner) || (writer && (!joined(writer) || (viewer.id!==owner && viewer.id!==writer)))) continue;
        letters.push({day,owner,wish,writer,tone,thanks,...(read && writer===viewer.id?{read:true}:{})});
    }
    return letters;
}

function mailPriority(letter,id) {
    if (!letter.writer) return letter.owner===id?3:2;
    if (letter.owner===id && letter.thanks===-1) return 0;
    if (letter.writer===id && letter.thanks>=0 && !letter.read) return 1;
    return 4;
}

export function squadLetters(s) {
    if (!s?.letters?.length || !s.members[s.me].joined) return [];
    const id=s.members[s.me].id;
    return s.letters.slice().sort((a,b)=>mailPriority(a,id)-mailPriority(b,id) || b.day-a.day);
}

export function squadMailNotice(s) {
    if (!s?.letters?.length || !s.members[s.me].joined) return '';
    const id=s.members[s.me].id;
    let first=4;
    for (const letter of s.letters) first=Math.min(first,mailPriority(letter,id));
    return ['letter','thanks','waiting'][first]||'';
}

export function visitSquad(raw) {
    if (!raw || Array.isArray(raw)) throw invalid(502);
    const {id,name,photo,today,week,days,xp,awards,me,used}=raw;
    const members=visitCards(raw.members,4,member);
    if (!visitId(id) || !number(name,0,2) || !visitId(photo) || !number(today,1)
        || !Number.isSafeInteger(week) || week!==today-(today+3)%7 || !number(days,0,127)
        || (used!==undefined && !number(used,1,3))
        || !number(xp) || !number(me,0,members.length-1) || !Array.isArray(awards) || awards.length!==3
        || !Array.from(awards).every(n=>number(n))) throw invalid(502);
    // Only the public roster is visible until a player accepts the invitation.
    for (const m of members) if (!members[me].joined || !m.joined) {
        m.wish=-1;
        m.answered='';
    }
    const letters=projectLetters(raw.letters,members,me,today);
    const voyage=visitVoyage(raw.voyage,{members,me,week,today,xp});
    const harbor=members[me].joined?visitHarbor(raw.harbor,id,week):undefined;
    return {id,name,photo,today,week,days,xp,awards:awards.slice(),me,members,...(used?{used}:{}),
        ...(letters.length?{letters}:{}),...(voyage?{voyage}:{}),...(harbor?{harbor}:{})};
}
