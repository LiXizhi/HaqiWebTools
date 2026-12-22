import {randomBytes,randomInt} from 'node:crypto';
import {openShip,validShipOp} from './island_ship.mjs';

const port=new Set(['planSquad','rsvpSquad','planNextSquad','rsvpNextSquad',
    'fitSquad','routeSquad','readySquad','startSquad']);
const sailing=new Set(['leaveVoyageSquad','beaconSquad','matchSquad','steerSquad','igniteSquad']);
export const voyageOperation=kind=>port.has(kind) || sailing.has(kind);
const denied=()=>{throw Object.assign(Error('voyage-forbidden'),{status:403,code:'voyage-forbidden'});};
const conflict=()=>{throw Object.assign(Error('voyage-changed'),{status:409,code:'voyage-changed'});};
const between=(n,min,max)=>Number.isInteger(n) && n>=min && n<=max;
const hour=3600000;
const midnight=day=>day*86400000-8*hour;
export const voyageTime=(week,slot)=>midnight(week+5+Math.floor(slot/2))+(slot%2?20:15)*hour;
const boost=xp=>xp>=48?2:xp>=24?1:0;

export function validVoyageOp(op) {
    const {kind,week,value,slot,run}=op;
    if (!Number.isSafeInteger(week) || week<1 || (week+3)%7!==0) return false;
    const n=Object.keys(op).length;
    if (kind==='fitSquad' || kind==='routeSquad') return validShipOp(op,n);
    if (kind==='planSquad' || kind==='planNextSquad') return n===4 && between(value,-1,3);
    if (kind==='rsvpSquad' || kind==='rsvpNextSquad') return n===5 && between(value,0,1) && between(slot,0,3);
    if (kind==='readySquad') return n===4 && between(value,0,1)
        || n===5 && value===1 && between(op.route,0,2);
    if (kind==='startSquad') return n===3;
    if (!sailing.has(kind) || typeof run!=='string' || !/^[a-f0-9]{32}$/.test(run)) return false;
    if (kind==='matchSquad') return n===5 && between(value,0,4);
    if (kind==='steerSquad') return n===5 && between(value,0,3);
    return n===4;
}

function deal(crew,values) {
    return crew.map(()=>values.splice(randomInt(values.length),1)[0]);
}

function incoming(p,index) {
    const prev=(index+p.crew.length-1)%p.crew.length;
    return p.sent.includes(p.crew[prev])?p.clues[prev]:-1;
}

function signal(p,id,index,kind,value) {
    if (kind==='beaconSquad') {
        if (p.sent.includes(id)) conflict();
        p.sent.push(id);
    } else {
        if (kind!=='matchSquad' || p.done.includes(id) || value!==incoming(p,index)) conflict();
        p.done.push(id);
        if (p.done.length===p.crew.length) {
            p.phase='storm';
            p.done=[];
            p.winds=deal(p.crew,[0,1,2,3]);
        }
    }
}

function steer(p,id,index,kind,value) {
    const offset=[2,0,1][p.route]; // Against the wind, downwind, clockwise.
    if (kind!=='steerSquad' || index!==p.done.length || value!==(p.winds[index]+offset)%4) conflict();
    p.done.push(id);
    if (p.done.length===p.crew.length) {
        p.phase='charge';
        p.done=[];
        p.until=0;
    }
}

// Project only the viewer's own clue and delivered message. Neither observers
// nor the next helm can discover an answer early by reading a poll response.
function project(p,id) {
    const {phase,crew=[],done=[],run=''}=p;
    const index=crew.indexOf(id);
    const relay=index>=0 && phase==='signal';
    return {phase,run,crew,done,ready:phase==='port'?p.ready.map(m=>m.id):[],
        clue:relay?p.clues[index]:-1,signal:relay?incoming(p,index):-1,sent:relay && p.sent.includes(id),
        wind:phase==='storm' && index===done.length?p.winds[index]:-1,until:phase==='charge'?p.until:0};
}

const lobby=(ready=[])=>({phase:'port',ready});

// Two independent invitation books use the original table format. Existing
// bookings stay in place on upgrade, including their membership constraints.
function openSchedule(db,name) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS ${name}_plans (
            squad TEXT PRIMARY KEY,host TEXT NOT NULL,slot INTEGER NOT NULL,expires INTEGER NOT NULL,
            FOREIGN KEY(squad,host) REFERENCES squad_seats(squad,member) ON DELETE CASCADE
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS ${name}_dates ON ${name}_plans(expires);
        CREATE TABLE IF NOT EXISTS ${name}_answers (
            squad TEXT REFERENCES ${name}_plans(squad) ON DELETE CASCADE,member TEXT,
            PRIMARY KEY(squad,member),
            FOREIGN KEY(squad,member) REFERENCES squad_seats(squad,member) ON DELETE CASCADE
        ) WITHOUT ROWID;
    `);
    const plan=db.prepare(`SELECT host,slot FROM ${name}_plans WHERE squad=?`);
    const book=db.prepare(`INSERT INTO ${name}_plans VALUES(?,?,?,?)`);
    const cancel=db.prepare(`DELETE FROM ${name}_plans WHERE squad=?`);
    const accept=db.prepare(`INSERT OR IGNORE INTO ${name}_answers VALUES(?,?)`);
    const withdraw=db.prepare(`DELETE FROM ${name}_answers WHERE squad=? AND member=?`);
    const replies=db.prepare(`SELECT member FROM ${name}_answers WHERE squad=?`);
    const expire=db.prepare(`DELETE FROM ${name}_plans WHERE expires<=?`);
    function schedule(squad,id,week,at,{kind,value,slot}) {
        const old=plan.get(squad);
        if (kind==='planSquad' || kind==='planNextSquad') {
            if (old && old.host!==id) denied();
            const when=value<0?0:voyageTime(week,value);
            if (value<0?!old:when<=at) conflict();
            if (old?.slot===value) return;
            if (old) cancel.run(squad);
            if (value<0) return;
            book.run(squad,id,value,when+hour/2);
            accept.run(squad,id);
        } else {
            if (old?.slot!==slot) conflict();
            if (old.host===id) denied();
            (value?accept:withdraw).run(squad,id);
        }
    }
    function summary(squad) {
        const meeting=plan.get(squad);
        return meeting?{...meeting,yes:replies.all(squad).map(m=>m.member)}:null;
    }
    return {schedule,summary,expire:at=>expire.run(at)};
}

// Scheduling and weekly trophies survive gateway restarts. The ephemeral
// voyage (including seats bound to live sessions) shares the visit transaction.
export function openVoyage(db,roles) {
    const ship=openShip(db);
    const current=openSchedule(db,'voyage'),next=openSchedule(db,'voyage_next');
    db.exec(`
        CREATE TABLE IF NOT EXISTS voyage_records (
            squad TEXT PRIMARY KEY REFERENCES island_squads(id) ON DELETE CASCADE,
            week INTEGER NOT NULL,wins INTEGER NOT NULL
        ) WITHOUT ROWID;
        CREATE TEMP TABLE voyage_runs (
            squad TEXT PRIMARY KEY,expires INTEGER NOT NULL,state TEXT NOT NULL
        ) WITHOUT ROWID;
        CREATE INDEX voyage_timeout ON voyage_runs(expires);
    `);
    const sql=text=>db.prepare(text);
    const promote=sql(`INSERT INTO voyage_plans(squad,host,slot,expires)
        SELECT squad,host,slot,expires FROM voyage_next_plans WHERE expires<?`);
    const promoteAnswers=sql(`INSERT INTO voyage_answers(squad,member)
        SELECT p.squad,a.member FROM voyage_next_plans p JOIN voyage_next_answers a ON p.squad=a.squad
        WHERE p.expires<?`);
    const award=sql(`INSERT INTO voyage_records VALUES(?,?,1)
        ON CONFLICT(squad) DO UPDATE SET week=excluded.week,wins=wins+1 WHERE week<excluded.week`);
    const record=sql('SELECT week,wins FROM voyage_records WHERE squad=?');
    const seats=sql(`SELECT s.member AS id,c.role FROM squad_seats s JOIN island_cards c ON c.id=s.member
        WHERE s.squad=? AND s.account IS NOT NULL ORDER BY s.seq`);
    const read=sql('SELECT state,expires FROM voyage_runs WHERE squad=?');
    const save=sql('INSERT OR REPLACE INTO voyage_runs VALUES(?,?,?)');
    const clear=sql('DELETE FROM voyage_runs WHERE squad=?');
    const expireRuns=sql('DELETE FROM voyage_runs WHERE expires<=?');

    function depart(squad,id) {
        ship.depart(squad,id);
        const row=read.get(squad);
        if (!row) return;
        const p=JSON.parse(row.state);
        if (p.crew?.includes(id)) clear.run(squad);
        else if (p.phase==='port') saveReady(squad,p.ready.filter(m=>m.id!==id),row.expires);
    }
    function saveReady(squad,ready,expires) {
        if (ready.length) save.run(squad,expires,JSON.stringify(lobby(ready)));
        else clear.run(squad);
    }
    function load(squad,at) {
        const row=read.get(squad);
        if (!row) return lobby();
        const p=JSON.parse(row.state);
        if (p.phase==='port') {
            const ready=p.ready.filter(m=>roles.get(m.role)?.playerId===m.connection);
            if (ready.length!==p.ready.length) saveReady(squad,ready,row.expires);
            return lobby(ready);
        }
        if (p.phase==='charge' && p.until && p.until<=at) {
            p.until=0;
            p.done=[];
            save.run(squad,row.expires,JSON.stringify(p));
        }
        return p;
    }

    function perform(team,id,op,week,today,at) {
        const {kind,value}=op,squad=team.id;
        if (op.week!==week) conflict();
        if (kind==='planSquad' || kind==='rsvpSquad') return current.schedule(squad,id,week,at,op);
        if (kind==='planNextSquad' || kind==='rsvpNextSquad') return next.schedule(squad,id,week+7,at,op);
        let p=load(squad,at);
        if (kind==='fitSquad' || kind==='routeSquad') {
            if (p.phase!=='won' && (p.phase!=='port' || p.ready.length)) conflict();
            if (ship.change(squad,id,op) && kind==='routeSquad') clear.run(squad);
            return;
        }
        if (team.xp<12 || today-week<5) conflict();
        if (kind==='readySquad') {
            // A legacy client only knows the original steering rule. Require
            // an explicit match before boarding a ship on any newer route.
            if (value && (op.route??0)!==ship.route(squad)) conflict();
            if (p.phase==='won' && value===1) p=lobby();
            if (p.phase!=='port') conflict();
            const ready=p.ready.filter(m=>m.id!==id);
            if (value) {
                const {role}=seats.all(squad).find(m=>m.id===id);
                ready.push({id,role,connection:roles.get(role).playerId});
            }
            return saveReady(squad,ready,midnight(today+1));
        }
        if (kind==='startSquad') {
            if (p.phase!=='port' || p.ready.length<3) conflict();
            const crew=seats.all(squad).filter(m=>p.ready.some(r=>r.id===m.id)).map(m=>m.id);
            if (!crew.includes(id)) denied();
            if (crew.length<3) conflict();
            p={phase:'signal',run:randomBytes(16).toString('hex'),route:ship.route(squad),
                crew,done:[],sent:[],clues:deal(crew,[0,1,2,3,4])};
        } else {
            if (p.run!==op.run || p.phase==='won') conflict();
            const index=p.crew.indexOf(id);
            if (index<0) denied();
            if (kind==='leaveVoyageSquad') return clear.run(squad);
            if (p.phase==='signal') signal(p,id,index,kind,value);
            else if (p.phase==='storm') steer(p,id,index,kind,value);
            else {
                if (kind!=='igniteSquad' || p.done.includes(id)) conflict();
                if (!p.until) p.until=at+(10+3*boost(team.xp))*1000;
                p.done.push(id);
                if (p.done.length===p.crew.length) {
                    const online=seats.all(squad).filter(m=>roles.has(m.role));
                    if (!p.crew.every(member=>online.some(m=>m.id===member))) conflict();
                    award.run(squad,week);
                    ship.collect(squad,week,today,p.route,p.crew);
                    p.phase='won';
                    p.done=p.crew;
                }
            }
        }
        const end=midnight(week+7);
        const expires=p.phase==='won'?end:Math.min(at+5*60000,end);
        save.run(squad,expires,JSON.stringify(p));
    }

    function summary(team,id,week,at) {
        const squad=team.id;
        const p=load(squad,at);
        const meeting=current.summary(squad);
        const stats=record.get(squad);
        const unit=p.phase==='charge'?1000:60000;
        return {now:at-at%unit,...(meeting||{slot:-1,host:'',yes:[]}),
            ...project(p,id),wins:stats?.wins??0,won:stats?.week===week,boost:boost(team.xp),
            ship:ship.summary(squad,week,next.summary(squad))};
    }

    return {perform,summary,depart,cleanup(at){
        current.expire(at);
        next.expire(at);
        // Promote at Beijing Monday, before processing the first new-week
        // request. Expiry ran first, so skipped weeks cannot revive old plans.
        const today=Math.floor((at+8*hour)/86400000);
        const end=midnight(today-(today+3)%7+7);
        // The background expiry sweep also calls cleanup without a write
        // transaction. Move plans and replies only inside a request.
        if (db.isTransaction && promote.run(end).changes) {
            promoteAnswers.run(end);
            next.expire(end);
        }
        expireRuns.run(at);
    }};
}
