import {shipDisplay} from './island_ship.mjs';
import {openFleet,conflict,denied} from './island_fleet.mjs';
import {allianceOperation,validAllianceOp,openAlliance} from './island_alliance.mjs';

const kinds=new Set(['showHarbor','visitHarbor','homeHarbor','giftHarbor','inviteHarbor',
    'joinHarbor','leaveHarbor','cancelHarbor','startHarbor','sendHarbor','matchHarbor','lightHarbor',
    'nextHarbor','cheerHarbor','waveHarbor','againHarbor','waitHarbor']);
const validId=id=>typeof id==='string' && /^[0-9a-f]{32}$/.test(id);
const validValue=(n,max)=>Number.isInteger(n) && n>=0 && n<=max;
const displayTime=30*60000;

export const harborOperation=kind=>kinds.has(kind) || allianceOperation(kind);
export function validHarborOp(op) {
    if (allianceOperation(op.kind)) return validAllianceOp(op);
    const {kind,value,target,run}=op;
    const n=Object.keys(op).length;
    if (kind==='showHarbor') return n===3 && validValue(value,1);
    if (kind==='homeHarbor') return n===2;
    if (kind==='visitHarbor' || kind==='inviteHarbor') return n===3 && validId(target);
    if (kind==='giftHarbor') return n===4 && validId(target) && validValue(value,2);
    if (!validId(run)) return false;
    if (kind==='nextHarbor') return n===4 && validValue(value,1);
    if (kind==='cheerHarbor' || kind==='waveHarbor') return n===4 && ['signal','match','light'].includes(op.phase);
    if (kind==='matchHarbor') return validValue(value,4) && (n===4 || n===5 && validValue(op.from,3));
    if (kind==='sendHarbor') return n===4 && validValue(value,4);
    return harborOperation(kind) && n===3;
}

// Keep received souvenirs and victories after the other team disbands.
// The address book and daily receipts use squad ids only, never role ids.
function records(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS harbor_records (
            squad TEXT PRIMARY KEY REFERENCES island_squads(id) ON DELETE CASCADE,
            gift0 INTEGER NOT NULL,gift1 INTEGER NOT NULL,gift2 INTEGER NOT NULL,wins INTEGER NOT NULL
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS harbor_bonds (
            a TEXT REFERENCES island_squads(id) ON DELETE CASCADE,
            b TEXT REFERENCES island_squads(id) ON DELETE CASCADE,
            wins INTEGER NOT NULL,seen INTEGER NOT NULL,PRIMARY KEY(a,b)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS harbor_bonds_b ON harbor_bonds(b);
        CREATE TABLE IF NOT EXISTS harbor_gifts (
            source TEXT REFERENCES island_squads(id) ON DELETE CASCADE,
            target TEXT REFERENCES island_squads(id) ON DELETE CASCADE,
            day INTEGER NOT NULL,item INTEGER NOT NULL,PRIMARY KEY(source,target,day)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS harbor_gifts_target ON harbor_gifts(target);
        CREATE INDEX IF NOT EXISTS harbor_gifts_day ON harbor_gifts(day);
    `);
    const add=db.prepare(`INSERT INTO harbor_records VALUES(?,?,?,?,?)
        ON CONFLICT(squad) DO UPDATE SET gift0=gift0+excluded.gift0,gift1=gift1+excluded.gift1,
        gift2=gift2+excluded.gift2,wins=wins+excluded.wins`);
    const read=db.prepare('SELECT * FROM harbor_records WHERE squad=?');
    const remember=db.prepare(`INSERT INTO harbor_bonds VALUES(?,?,?,?)
        ON CONFLICT(a,b) DO UPDATE SET wins=wins+excluded.wins,seen=excluded.seen`);
    const book=db.prepare(`SELECT i.id,i.name,b.wins FROM harbor_bonds b
        JOIN island_squads i ON i.id=CASE WHEN b.a=? THEN b.b ELSE b.a END
        WHERE b.a=? OR b.b=? ORDER BY b.seen DESC,i.id LIMIT 8`);
    const send=db.prepare('INSERT OR IGNORE INTO harbor_gifts VALUES(?,?,?,?)');
    const received=db.prepare('SELECT 1 FROM harbor_gifts WHERE source=? AND target=? AND day=?');
    const expire=db.prepare('DELETE FROM harbor_gifts WHERE day<?');
    function gift(squad,target,today,value,at) {
        if (!send.run(squad,target,today,value).changes) conflict();
        add.run(target,+(value===0),+(value===1),+(value===2),0);
        if (received.get(target,squad,today)) remember.run(...[squad,target].sort(),0,at);
    }
    function award(a,b,at) {
        add.run(a,0,0,0,1);
        add.run(b,0,0,0,1);
        remember.run(...[a,b].sort(),1,at);
    }
    function summary(squad) {
        const stats=read.get(squad);
        return {wins:stats?.wins??0,gifts:stats?[stats.gift0,stats.gift1,stats.gift2]:[0,0,0],
            book:book.all(squad,squad,squad)};
    }
    return {award,gift,summary,cleanup:today=>expire.run(today)};
}

// Public berths are opt-in. Only signed-in members of an accepted squad can
// see the harbor. Visits are scoped to the guest's live world connection.
export function openHarbor(db,roles) {
    db.exec(`
        CREATE TEMP TABLE harbor_ships (
            squad TEXT PRIMARY KEY, expires INTEGER NOT NULL
        ) WITHOUT ROWID;
        CREATE INDEX harbor_expiry ON harbor_ships(expires);
        CREATE TEMP TABLE harbor_guests (
            member TEXT PRIMARY KEY,source TEXT NOT NULL REFERENCES harbor_ships(squad) ON DELETE CASCADE,
            target TEXT NOT NULL REFERENCES harbor_ships(squad) ON DELETE CASCADE,connection TEXT NOT NULL
        ) WITHOUT ROWID;
        CREATE INDEX harbor_target ON harbor_guests(target);
        CREATE INDEX harbor_source ON harbor_guests(source);
    `);
    const log=records(db);
    const fleet=openFleet(db,roles,(a,b,at,meeting)=>{
        log.award(a,b,at);
        alliance.award(a,b,at,meeting);
    },meeting=>alliance.launch(meeting));
    const alliance=openAlliance(db,roles,fleet);
    const opened=db.prepare('SELECT 1 FROM harbor_ships WHERE squad=?');
    const open=db.prepare('INSERT INTO harbor_ships VALUES(?,?)');
    const hide=db.prepare('DELETE FROM harbor_ships WHERE squad=?');
    const expire=db.prepare('DELETE FROM harbor_ships WHERE expires<=?');
    const board=db.prepare('INSERT OR REPLACE INTO harbor_guests VALUES(?,?,?,?)');
    const card=db.prepare('SELECT role FROM island_cards WHERE id=?');
    const leave=db.prepare('DELETE FROM harbor_guests WHERE member=?');
    const roster=db.prepare(`SELECT g.member,g.source,g.connection,c.role FROM harbor_guests g
        JOIN island_cards c ON c.id=g.member WHERE g.target=?`);
    const visiting=db.prepare(`SELECT g.target,g.connection,c.role FROM harbor_guests g
        JOIN island_cards c ON c.id=g.member WHERE g.member=?`);
    // Bound the hot poll before touching outfit blobs. A player may already
    // be on a much older ship, or be invited by one outside the latest page.
    const ships=db.prepare(`WITH
        recent AS (SELECT squad FROM harbor_ships WHERE squad<>:squad ORDER BY expires DESC LIMIT 12),
        senders AS (SELECT source FROM harbor_gifts WHERE target=:squad AND day=:today LIMIT 12),
        candidates(id) AS (
            SELECT :visit UNION SELECT :peer UNION SELECT :meeting
            UNION SELECT source FROM harbor_guests WHERE target=:squad
            UNION SELECT value FROM json_each(:mates)
            UNION SELECT source FROM senders
            UNION SELECT squad FROM recent
        )
        SELECT h.squad AS id,i.name,v.state,s.item AS sent,r.item AS received,b.seen
        FROM harbor_ships h JOIN island_squads i ON i.id=h.squad
        LEFT JOIN voyage_ships v ON v.squad=h.squad
        LEFT JOIN harbor_gifts s ON s.source=:squad AND s.target=h.squad AND s.day=:today
        LEFT JOIN harbor_gifts r ON r.source=h.squad AND r.target=:squad AND r.day=:today
        LEFT JOIN harbor_bonds b ON b.a=min(:squad,h.squad) AND b.b=max(:squad,h.squad)
        WHERE h.squad IN (SELECT id FROM candidates) ORDER BY h.squad IN (:visit,:peer,:meeting) DESC,
        EXISTS (SELECT 1 FROM harbor_guests g WHERE g.target=:squad AND g.source=h.squad) DESC,
        r.item IS NOT NULL DESC,b.seen DESC,h.expires DESC,h.squad LIMIT 12`);
    const close=squad=>hide.run(squad);
    function guests(squad) {
        return roster.all(squad).filter(g=>{
            if (roles.get(g.role)?.playerId===g.connection) return true;
            leave.run(g.member);
            return false;
        });
    }
    function aboard(id) {
        const pass=visiting.get(id);
        if (!pass) return '';
        if (roles.get(pass.role)?.playerId===pass.connection) return pass.target;
        leave.run(id);
        return '';
    }
    function perform(mine,op,today,at) {
        const {kind,value,target}=op;
        const {squad,member}=mine;
        const visible=!!opened.get(squad);
        if (allianceOperation(kind)) {
            const peer=alliance.perform(mine,op,today,at);
            if (kind!=='rallyHarbor') return;
            if (!visible || !opened.get(peer)) conflict();
            return fleet.perform(mine,{kind:'inviteHarbor',target:peer},at,true,op.run);
        }
        if (kind==='showHarbor') {
            if (!!value===visible || fleet.busy(fleet.find(squad))) conflict();
            return value?open.run(squad,at+displayTime):close(squad);
        }
        if (!visible) conflict();
        if (kind==='homeHarbor') return leave.run(member);
        if (target===squad) denied();
        if (target && !opened.get(target)) conflict();
        const here=aboard(member);
        if (kind==='visitHarbor') {
            if (here===target || guests(target).length>=4) conflict();
            const session=roles.get(card.get(member).role);
            board.run(member,squad,target,session.playerId);
        } else if (kind==='giftHarbor') {
            if (here!==target) denied();
            log.gift(squad,target,today,value,at);
        } else {
            const meeting=fleet.perform(mine,op,at,here===target);
            if (kind==='joinHarbor' && meeting) alliance.board(meeting,mine.seq);
        }
    }
    function summary(mine,today,at) {
        const {squad,member}=mine;
        const p=fleet.find(squad);
        const visit=aboard(member);
        const people=guests(squad);
        const record=log.summary(squad);
        const mates=JSON.stringify(record.book.map(m=>m.id));
        const social=alliance.summary(mine,today,at);
        const raid=fleet.project(p,squad,member);
        const next=fleet.next(p,squad,member,at);
        if (p?.phase==='lobby' && social.meeting?.due && p.meeting===social.meeting.run) raid.scheduled=true;
        const rows=ships.all({squad,today,visit,peer:p?fleet.other(p,squad):'',meeting:social.meeting?.id??'',mates});
        return {...record,...social,open:!!opened.get(squad),guests:people.length,
            visiting:visit,raid,...(next?{next}:{}),
            ships:rows.map(({id,name,state,sent,received,seen})=>({
                id,name,...shipDisplay(state),sent:sent??-1,received:received??-1,
                friends:seen!==null,busy:fleet.busy(fleet.find(id),squad) || !!(next && next.target!==id),
                guests:guests(id).length,visitors:people.filter(g=>g.source===id).length,
            }))};
    }
    function depart(squad,id,seq) {
        alliance.depart(squad,seq);
        leave.run(id);
        fleet.depart(squad,id);
    }
    return {perform,summary,depart,close,cleanup(at,today){
        expire.run(at);
        log.cleanup(today);
        alliance.cleanup(at,today);
        fleet.cleanup(at);
    }};
}
