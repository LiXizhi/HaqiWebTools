import {randomBytes} from 'node:crypto';
import {voyageTime} from './island_voyage.mjs';
import {conflict,denied} from './island_fleet.mjs';
import {openWaiting} from './island_waiting.mjs';

const kinds=new Set(['allyHarbor','planHarbor','replyHarbor','declineHarbor','quitHarbor',
    'buildHarbor','arriveHarbor','rallyHarbor','delayHarbor','trailHarbor','offerHarbor','resolveHarbor']);
export const allianceOperation=kind=>kinds.has(kind);
const id=x=>typeof x==='string' && /^[0-9a-f]{32}$/.test(x);
const index=(x,max)=>Number.isInteger(x) && x>=0 && x<=max;
const monday=x=>Number.isSafeInteger(x) && x>0 && (x+3)%7===0;
const weekOf=day=>day-(day+3)%7;
const peer=(e,squad)=>squad===e.host?e.peer:e.host;
const active=e=>e.kind==='alliance' && e.expires===null;
const hour=3600000;
const gathering=(e,at)=>e.kind==='meeting' && at>=e.expires-hour-900000 && at<e.expires;

export function validAllianceOp(op) {
    const {kind,target,run,week,slot,value}=op,n=Object.keys(op).length;
    if (kind==='allyHarbor') return n===3 && id(target);
    if (kind==='planHarbor') return n===6 && id(target) && monday(week) && index(slot,3) && (run==='' || id(run));
    if (!id(run)) return false;
    if (kind==='buildHarbor') return n===5 && monday(week) && index(value,2);
    if (kind==='offerHarbor') return n===5 && monday(week) && index(slot,3);
    if (kind==='resolveHarbor') return n===5 && id(op.key) && index(value,1);
    if (kind==='trailHarbor') return n===5 && index(op.turn,Number.MAX_SAFE_INTEGER-1) && (value===-1 || index(value,124));
    if (kind==='replyHarbor' || kind==='arriveHarbor' || kind==='delayHarbor') return n===4 && index(value,1);
    return n===3 && allianceOperation(kind);
}

// One weekly contribution per account and pair. Re-forming an alliance must
// neither swap unfinished jobs nor mint a second commemorative light.
function openBeacon(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS harbor_builds (
            seq INTEGER PRIMARY KEY,a TEXT,b TEXT,week INTEGER NOT NULL,squad TEXT NOT NULL,
            part INTEGER NOT NULL,account TEXT NOT NULL,name TEXT NOT NULL,note INTEGER NOT NULL,
            FOREIGN KEY(a,b) REFERENCES harbor_bonds(a,b) ON DELETE CASCADE,
            UNIQUE(a,b,week,account)
        );
        CREATE INDEX IF NOT EXISTS builds_week ON harbor_builds(week);
        CREATE TABLE IF NOT EXISTS harbor_lights (
            squad TEXT REFERENCES island_squads(id) ON DELETE CASCADE,partner TEXT,week INTEGER,
            sailed INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(squad,partner,week)
        ) WITHOUT ROWID;
    `);
    const work=db.prepare('SELECT * FROM harbor_builds WHERE a=? AND b=? AND week=? ORDER BY seq');
    const put=db.prepare(`INSERT INTO harbor_builds(a,b,week,squad,part,account,name,note)
        SELECT ?,?,?,?,?,?,name,? FROM island_cards WHERE id=?`);
    const medal=db.prepare('INSERT OR IGNORE INTO harbor_lights(squad,partner,week) VALUES(?,?,?)');
    const gold=db.prepare('UPDATE harbor_lights SET sailed=1 WHERE squad=? AND partner=? AND week=?');
    const totals=db.prepare(`SELECT count(*) AS lights,sum(sailed) AS escorts FROM harbor_lights WHERE squad=?`);
    const season=db.prepare('SELECT sailed FROM harbor_lights WHERE squad=? AND partner=? AND week=?');
    const history=db.prepare(`SELECT count(*) AS lights,coalesce(sum(sailed),0) AS escorts
        FROM harbor_lights WHERE squad=? AND partner=? AND week<?`);
    const prune=db.prepare('DELETE FROM harbor_builds WHERE week<?');
    function jobs(e,{squad,account},week) {
        const pair=[e.host,e.peer].sort();
        const rows=work.all(...pair,week);
        const first=rows[0];
        const body=first?(first.part?peer(e,first.squad):first.squad):((week-e.week)/7%2?e.peer:e.host);
        return {pair,rows,part:Number(body!==squad),done:rows.some(row=>row.account===account)};
    }
    function build(e,mine,week,op) {
        if (!active(e) || op.week!==week) conflict();
        const {squad,account,member}=mine;
        const {pair,rows,part,done}=jobs(e,mine,week);
        const own=rows.filter(row=>row.squad===squad);
        if (done || own.length>=4) conflict();
        put.run(...pair,week,squad,part,account,op.value,member);
        if (!own.length && rows.length) {
            medal.run(e.host,e.peer,week);
            medal.run(e.peer,e.host,week);
        }
    }
    function project(e,mine,week) {
        const {rows,part,done}=jobs(e,mine,week);
        const team=squad=>rows.filter(row=>row.squad===squad).map(({name,note})=>({name,note}));
        const other=peer(e,mine.squad);
        const past=history.get(mine.squad,other,week);
        return {week,part,done,mine:team(mine.squad),other:team(other),
            ...(past.lights?{past}:{}),
            sailed:!!season.get(mine.squad,other,week)?.sailed};
    }
    function collection(squad) {
        const {lights,escorts}=totals.get(squad);
        return lights?{lights,escorts}:{};
    }
    return {build,project,collection,cleanup:week=>prune.run(week),sail(a,b,week){
        gold.run(a,b,week);
        gold.run(b,a,week);
    }};
}

// Both directions are checked inside the mailbox transaction. An invitation
// occupies one of two independent slots: the alliance or the next sailing.
// Ballots belong to this exact stint in a squad, never to a display name.
export function openAlliance(db,roles,fleet) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS harbor_events (
            id TEXT PRIMARY KEY,kind TEXT NOT NULL,
            host TEXT NOT NULL REFERENCES island_squads(id) ON DELETE CASCADE,
            peer TEXT NOT NULL REFERENCES island_squads(id) ON DELETE CASCADE,
            week INTEGER NOT NULL,slot INTEGER NOT NULL,expires INTEGER,
            UNIQUE(host,kind),UNIQUE(peer,kind)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS event_timeout ON harbor_events(expires) WHERE expires IS NOT NULL;
        CREATE TABLE IF NOT EXISTS harbor_votes (
            event TEXT REFERENCES harbor_events(id) ON DELETE CASCADE,
            seat INTEGER REFERENCES squad_seats(seq) ON DELETE CASCADE,PRIMARY KEY(event,seat)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS votes_seat ON harbor_votes(seat);
        CREATE TEMP TABLE harbor_arrivals (
            event TEXT,seat INTEGER,connection TEXT NOT NULL,PRIMARY KEY(event,seat)
        ) WITHOUT ROWID;
    `);
    const beacon=openBeacon(db);
    const waiting=openWaiting(db,fleet);
    const bond=db.prepare('SELECT 1 FROM harbor_bonds WHERE a=? AND b=?');
    const events=db.prepare('SELECT * FROM harbor_events WHERE host=? OR peer=?');
    const find=(squad,kind)=>events.all(squad,squad).find(row=>row.kind===kind);
    const name=db.prepare('SELECT name FROM island_squads WHERE id=?');
    const create=db.prepare('INSERT INTO harbor_events VALUES(?,?,?,?,?,?,?)');
    const seal=db.prepare('UPDATE harbor_events SET expires=NULL,week=? WHERE id=?');
    const erase=db.prepare('DELETE FROM harbor_events WHERE id=?');
    const expired=db.prepare('SELECT * FROM harbor_events WHERE expires<=?');
    const tally=db.prepare(`SELECT s.seq,s.squad,s.account,c.role,r.connection FROM harbor_votes v
        JOIN squad_seats s ON v.seat=s.seq JOIN island_cards c ON c.id=s.member
        LEFT JOIN harbor_arrivals r ON r.event=v.event AND r.seat=v.seat WHERE v.event=?`);
    const vote=db.prepare('INSERT INTO harbor_votes VALUES(?,?)');
    const retract=db.prepare('DELETE FROM harbor_votes WHERE event=? AND seat=?');
    const land=db.prepare('INSERT OR REPLACE INTO harbor_arrivals VALUES(?,?,?)');
    const leave=db.prepare('DELETE FROM harbor_arrivals WHERE event=? AND seat=?');
    const clear=db.prepare('DELETE FROM harbor_arrivals WHERE event=?');
    function cancel(e) {
        clear.run(e.id);
        erase.run(e.id);
    }
    function move(e,item,acceptor) {
        // A launch and a change of date serialize in the mailbox transaction.
        // No vote, live arrival or boarding pass carries over by default.
        const time=voyageTime(item.week,item.slot);
        if (!fleet.releaseLobby(e.host,e.id)) conflict();
        cancel(e);
        const key=randomBytes(16).toString('hex');
        create.run(key,'meeting',item.squad,peer(e,item.squad),item.week,item.slot,time+hour);
        vote.run(key,item.seat);
        if (acceptor) vote.run(key,acceptor);
    }
    function support(e,squad) {
        const rows=tally.all(e.id);
        const mine=rows.filter(r=>r.squad===squad);
        const other=rows.filter(r=>r.squad!==squad);
        return {rows,mine,other};
    }
    function withdraw(e,seq) {
        leave.run(e.id,seq);
        if (!retract.run(e.id,seq).changes) return;
        const {mine,other}=support(e,e.host);
        if (!mine.length || (active(e) && Math.min(mine.length,other.length)<2)) cancel(e);
    }
    function propose(mine,op,week,at) {
        const {target,run}=op,{squad,seq}=mine;
        const meeting=op.kind==='planHarbor',kind=meeting?'meeting':'alliance';
        if (target===squad || !bond.get(...[squad,target].sort())) denied();
        const current=find(squad,kind);
        if (run) {
            if (current?.id!==run || peer(current,squad)!==target || gathering(current,at) ||
                (current.week===op.week && current.slot===op.slot)) conflict();
            cancel(current);
        } else if (current || find(target,kind)) conflict();
        let expires=at+7*24*hour;
        if (meeting) {
            const time=voyageTime(op.week,op.slot);
            if ((op.week!==week && op.week!==week+7) || time<=at) conflict();
            expires=time+hour;
        }
        const key=randomBytes(16).toString('hex');
        create.run(key,kind,squad,target,op.week??week,op.slot??-1,expires);
        vote.run(key,seq);
    }
    const here=r=>!!r.connection && roles.get(r.role)?.playerId===r.connection;
    function perform(mine,op,today,at) {
        const week=weekOf(today),{seq,squad,account}=mine;
        const {kind,run,value}=op;
        if (kind==='allyHarbor' || kind==='planHarbor') return propose(mine,op,week,at);
        const e=events.all(squad,squad).find(row=>row.id===run);
        if (!e) conflict();
        const side=support(e,squad);
        const me=side.mine.find(row=>row.seq===seq);
        if (kind==='resolveHarbor') {
            if (!gathering(e,at)) conflict();
            const item=waiting.resolve(e,mine,op);
            if (item) move(e,item,seq);
            return;
        }
        if (kind==='declineHarbor') {
            // Once anyone on this side accepted, each person can only
            // retract their own vote. A stale decline cannot cancel theirs.
            if (active(e) || side.mine.length) conflict();
            return cancel(e);
        }
        if (kind==='replyHarbor') {
            if (!value) {
                if (!me || active(e)) conflict();
                return withdraw(e,seq);
            }
            if (side.rows.some(row=>row.account===account)) conflict();
            vote.run(run,seq);
            if (e.kind==='alliance' && !active(e) && side.mine.length>=1 && side.other.length>=2)
                seal.run(week,run);
            return;
        }
        if (!me) denied();
        if (kind==='quitHarbor') {
            if (!active(e)) conflict();
            return withdraw(e,seq);
        }
        if (kind==='buildHarbor') return beacon.build(e,mine,week,op);
        if (!gathering(e,at)) conflict();
        if (kind==='offerHarbor') return waiting.suggest(e,seq,week,op);
        if (kind==='delayHarbor') {
            if (here(me)) conflict();
            const p=fleet.find(squad);
            if (p?.meeting===run && [...p.a,...p.b].some(m=>m.id===mine.member)) conflict();
            return waiting.delay(e,seq,value,at);
        }
        if (kind==='trailHarbor') {
            if (!here(me)) denied();
            return waiting.play(e,squad,op);
        }
        if (kind==='arriveHarbor') {
            if (!value) return leave.run(run,seq);
            waiting.arrive(run,seq);
            return land.run(run,seq,roles.get(me.role).playerId);
        }
        if (kind!=='rallyHarbor' || !here(me) || !side.other.some(here)) conflict();
        return peer(e,squad);
    }
    function summary(mine,today,at) {
        const {squad}=mine;
        const result=beacon.collection(squad);
        for (const e of events.all(squad,squad)) {
            const id=peer(e,squad),side=support(e,squad);
            const me=side.mine.find(row=>row.seq===mine.seq);
            const info={id,name:name.get(id).name,run:e.id,host:e.host===squad,
                yes:!!me,mine:side.mine.length,other:side.other.length};
            if (e.kind==='meeting') {
                result.meeting={...info,week:e.week,slot:e.slot,due:gathering(e,at),here:!!me && here(me),
                    arrived:side.mine.filter(here).length,across:side.other.filter(here).length,
                    ...(gathering(e,at)?waiting.project(e,mine,at):{})};
            } else result.alliance={...info,...(active(e)?{island:beacon.project(e,mine,weekOf(today))}:{})};
        }
        return result;
    }
    return {perform,summary,launch:waiting.launch,board:waiting.board,depart(squad,seq){
        for (const e of events.all(squad,squad)) withdraw(e,seq);
    },award(a,b,at,meeting){
        const pact=find(a,'alliance');
        if (pact && active(pact) && peer(pact,a)===b)
            beacon.sail(a,b,weekOf(Math.floor((at+8*hour)/86400000)));
        if (meeting) {
            const date=find(a,'meeting');
            if (date?.id===meeting) cancel(date);
        }
    },cleanup(at,today){
        waiting.cleanup(at);
        for (const e of expired.all(at)) {
            // If nobody was around to reply, leave a fresh invitation for
            // the other squad. Only its author has agreed to the new time.
            const item=waiting.offer(e.id);
            if (item && voyageTime(item.week,item.slot)>at) move(e,item);
            else cancel(e);
        }
        beacon.cleanup(weekOf(today));
    }};
}
