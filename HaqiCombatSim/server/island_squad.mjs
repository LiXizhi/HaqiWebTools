import {randomBytes} from 'node:crypto';
import {openVoyage,validVoyageOp,voyageOperation} from './island_voyage.mjs';
import {openHarbor,harborOperation,validHarborOp} from './island_harbor.mjs';

const letters=new Set(['letterSquad','thankSquad','readSquad']);
const kinds=new Set(['formSquad','inviteSquad','releaseSquad','joinSquad','declineSquad','leaveSquad','wishSquad','answerSquad',...letters]);
export const squadOperation=kind=>kinds.has(kind) || voyageOperation(kind) || harborOperation(kind);
const validId=id=>typeof id==='string' && /^[0-9a-f]{32}$/.test(id);
const fail=(status,code)=>{throw Object.assign(new Error(code),{status,code});};
const conflict=(code='squad-changed')=>fail(409,code);
const denied=()=>fail(403,'squad-forbidden');
const weekOf=day=>day-(day+3)%7; // Epoch day zero was Thursday.
const invitationLifetime=7*86400000;
const letterDays=7;
const tone=value=>Number.isInteger(value) && value>=0 && value<=2;
const symbols=value=>Number.isInteger(value) && value>=0 && value<=24;

function litDays(days) {
    let count=0;
    for (let i=0;i<7;i++) count+=(days>>i)&1;
    return count;
}

export function validSquadOp(op) {
    const {kind,squad,photo,targets,target,day,value}=op;
    const n=Object.keys(op).length;
    if (kind==='formSquad') return n===4 && validId(photo) && tone(value)
        && Array.isArray(targets) && (targets.length===2 || targets.length===3)
        && targets.every(validId) && new Set(targets).size===targets.length;
    if (!validId(squad)) return false;
    if (voyageOperation(kind)) return validVoyageOp(op);
    if (harborOperation(kind)) return validHarborOp(op);
    if (kind==='inviteSquad') return n===4 && validId(photo) && validId(target);
    if (kind==='releaseSquad') return n===3 && validId(target);
    if (kind==='wishSquad' || kind==='answerSquad' || letters.has(kind)) {
        if (!Number.isSafeInteger(day) || day<1) return false;
        if (kind==='wishSquad') return n===4 && symbols(value);
        if (!validId(target)) return false;
        if (kind==='readSquad') return n===4;
        if (kind==='thankSquad') return n===5 && tone(value);
        if (kind==='letterSquad') return n===6 && symbols(value) && tone(op.tone);
        return n===5 && symbols(value);
    }
    return squadOperation(kind) && n===2;
}

// The visit transaction already owns the write lock and authenticates the
// current role. A public photo id never substitutes for a recorded appearance.
export function openIslandSquad(db,roles) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS island_squads (
            id TEXT PRIMARY KEY,name INTEGER NOT NULL,week INTEGER NOT NULL,days INTEGER NOT NULL DEFAULT 0,
            xp INTEGER NOT NULL DEFAULT 0,award0 INTEGER NOT NULL DEFAULT 0,
            award1 INTEGER NOT NULL DEFAULT 0,award2 INTEGER NOT NULL DEFAULT 0
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS squad_seats (
            seq INTEGER PRIMARY KEY,squad TEXT NOT NULL REFERENCES island_squads(id) ON DELETE CASCADE,
            member TEXT NOT NULL REFERENCES island_cards(id),photo TEXT NOT NULL REFERENCES island_photos(id),
            account TEXT,expires INTEGER,joined_day INTEGER NOT NULL DEFAULT 0,
            UNIQUE(squad,member),UNIQUE(squad,account)
        );
        CREATE UNIQUE INDEX IF NOT EXISTS one_squad ON squad_seats(member) WHERE account IS NOT NULL;
        CREATE INDEX IF NOT EXISTS squad_invites ON squad_seats(member,seq) WHERE account IS NULL;
        CREATE INDEX IF NOT EXISTS squad_expiry ON squad_seats(expires) WHERE expires IS NOT NULL;
        CREATE TABLE IF NOT EXISTS squad_tasks (
            day INTEGER,squad TEXT,member TEXT,account TEXT NOT NULL,
            wish INTEGER NOT NULL DEFAULT -1,answered TEXT NOT NULL DEFAULT '',
            PRIMARY KEY(day,squad,member)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS squad_attempts ON squad_tasks(day,account);
        CREATE TABLE IF NOT EXISTS squad_letters (
            squad TEXT NOT NULL REFERENCES island_squads(id) ON DELETE CASCADE,
            day INTEGER NOT NULL,owner TEXT NOT NULL,writer TEXT NOT NULL,wish INTEGER NOT NULL,
            tone INTEGER NOT NULL,thanks INTEGER NOT NULL DEFAULT -1,seen INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(squad,day,owner)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS squad_letter_expiry ON squad_letters(day);
    `);
    const voyage=openVoyage(db,roles);
    const harbor=openHarbor(db,roles);
    const sql=text=>db.prepare(text);
    // Existing members predate this feature. A new acceptance, even of an
    // older invitation, must not unlock wishes from before that membership.
    if (!sql('PRAGMA table_info(squad_seats)').all().some(c=>c.name==='joined_day'))
        db.exec('ALTER TABLE squad_seats ADD COLUMN joined_day INTEGER NOT NULL DEFAULT 0');
    const pictured=sql(`SELECT 1 FROM island_photos p JOIN island_members m ON p.seq=m.seq
        WHERE p.id=? AND m.member=?`);
    const create=sql('INSERT INTO island_squads(id,name,week) VALUES(?,?,?)');
    const read=sql('SELECT * FROM island_squads WHERE id=?');
    const active=sql('SELECT * FROM squad_seats WHERE member=? AND account IS NOT NULL');
    const seat=sql('SELECT * FROM squad_seats WHERE squad=? AND member=?');
    const pending=sql('SELECT * FROM squad_seats WHERE member=? AND account IS NULL ORDER BY seq');
    const add=sql('INSERT INTO squad_seats(squad,member,photo,account,expires,joined_day) VALUES(?,?,?,?,?,?)');
    const join=sql('UPDATE squad_seats SET account=?,expires=NULL,joined_day=? WHERE seq=?');
    const remove=sql('DELETE FROM squad_seats WHERE seq=?');
    const release=sql('DELETE FROM squad_seats WHERE squad=? AND member=? AND account IS NULL');
    const expire=sql('DELETE FROM squad_seats WHERE expires<=? RETURNING squad');
    const cancel=sql('DELETE FROM squad_seats WHERE member=? AND account IS NULL RETURNING squad');
    const size=sql('SELECT count(*) AS total,count(account) AS joined FROM squad_seats WHERE squad=?');
    const erase=sql('DELETE FROM island_squads WHERE id=?');
    const roster=sql(`SELECT s.member AS id,c.name,s.account,t.wish,t.answered FROM squad_seats s
        JOIN island_cards c ON c.id=s.member
        LEFT JOIN squad_tasks t ON t.day=? AND t.squad=s.squad AND t.member=s.member
        WHERE s.squad=? ORDER BY s.seq`);
    // Retain a day's contributions through departures and re-invitations. A
    // second role or squad cannot earn XP twice for the same action that day.
    const attempts=sql('SELECT squad,member,wish,answered FROM squad_tasks WHERE day=? AND account=?');
    const start=sql('INSERT OR IGNORE INTO squad_tasks(day,squad,member,account) VALUES(?,?,?,?)');
    const wish=sql('UPDATE squad_tasks SET wish=? WHERE day=? AND squad=? AND member=?');
    const answer=sql('UPDATE squad_tasks SET answered=? WHERE day=? AND squad=? AND member=?');
    const purge=sql('DELETE FROM squad_tasks WHERE day<?');
    const score=sql(`UPDATE island_squads SET xp=xp+1,week=?,days=?,award0=?,award1=?,award2=? WHERE id=?`);
    // Count all ordinary replies, including those of players who later left.
    // A delivered letter also reserves the wish until its reply window closes.
    const waiting=sql(`SELECT t.day,t.member AS owner,t.wish FROM squad_tasks t
        JOIN squad_seats m ON m.squad=t.squad AND m.member=t.member AND m.account=t.account
        WHERE t.squad=? AND t.day=? AND t.wish>=0
        AND NOT EXISTS(SELECT 1 FROM squad_tasks a WHERE a.squad=t.squad AND a.day=t.day AND a.answered=t.member)
        AND NOT EXISTS(SELECT 1 FROM squad_letters l WHERE l.squad=t.squad AND l.day=t.day AND l.owner=t.member)`);
    const sent=sql(`SELECT day,owner,wish,writer,tone,thanks,seen FROM squad_letters
        WHERE squad=? AND day BETWEEN ? AND ? AND (writer=? OR owner=?)`);
    const write=sql('INSERT INTO squad_letters(squad,day,owner,writer,wish,tone) VALUES(?,?,?,?,?,?)');
    const thank=sql('UPDATE squad_letters SET thanks=? WHERE squad=? AND day=? AND owner=? AND writer=? AND thanks=-1');
    const seen=sql('UPDATE squad_letters SET seen=1 WHERE squad=? AND day=? AND owner=? AND writer=? AND thanks>=0');
    const expireLetters=sql('DELETE FROM squad_letters WHERE day<?');

    function prune(squad) {
        const {total,joined}=size.get(squad);
        // An established squad keeps its progress while its last member
        // waits for teammates, even after all outstanding invitations expire.
        if (joined===0 || (joined===1 && total<3 && !read.get(squad).xp)) {
            harbor.close(squad);
            erase.run(squad);
        }
    }
    function invite(squad,target,photo,at) {
        if (!pictured.get(photo,target)) denied();
        if (active.get(target) || seat.get(squad,target)) conflict();
        if (pending.all(target).length>=8) fail(429,'squad-inbox-full');
        add.run(squad,target,photo,null,at+invitationLifetime,0);
    }
    function spent(day,account,except) {
        let used=0;
        for (const t of attempts.all(day,account)) {
            if (except && t.squad===except.squad && t.member===except.member) continue;
            if (t.wish>=0) used|=1;
            if (t.answered) used|=2;
        }
        return used;
    }
    function play(squad,id,account,today,{kind,day,target,value}) {
        if (day!==today) conflict('day-changed');
        const players=roster.all(day,squad).filter(m=>m.account);
        if (players.length<3) conflict('squad-waiting');
        const sending=kind==='wishSquad';
        if (spent(day,account)&(sending?1:2)) conflict('already-played');
        if (!sending) {
            const partner=players.find(m=>m.id===target);
            if (!partner || target===id) denied();
            if (partner.wish!==value) conflict('wish-changed');
        }
        start.run(day,squad,id,account);
        if (sending) wish.run(value,day,squad,id);
        else answer.run(target,day,squad,id);
        const team=read.get(squad),week=weekOf(day);
        const awards=[team.award0,team.award1,team.award2];
        let days=week===team.week?team.days:0;
        const bit=1<<(day-week);
        if (!(days&bit) && roster.all(day,squad).filter(m=>m.account && m.wish>=0 && m.answered).length>=3) {
            days|=bit;
            if (litDays(days)===3) awards[((week+3)/7)%3]++;
        }
        score.run(week,days,...awards,squad);
    }
    function deliver(mine,today,{kind,squad,target,day,value,tone}) {
        const id=mine.member;
        if (target===id || !seat.get(squad,target)?.account) denied();
        if (day>=today || day<today-letterDays) conflict('letter-expired');
        if (kind==='letterSquad') {
            if (day!==today-1) conflict('letter-expired');
            if (mine.joined_day>day) denied();
            const row=waiting.all(squad,day).find(m=>m.owner===target);
            if (row?.wish!==value) conflict('wish-changed');
            write.run(squad,day,target,id,value,tone);
        } else if (kind==='thankSquad') {
            if (!thank.run(value,squad,day,id,target).changes) conflict();
        } else if (!seen.run(squad,day,target,id).changes) conflict();
    }
    function inbox(mine,today,members) {
        if (!mine.account) return {};
        const {squad,member:id}=mine;
        const joined=new Set(members.filter(m=>m.joined).map(m=>m.id));
        const rows=waiting.all(squad,today-1)
            .filter(m=>m.owner===id || mine.joined_day<=m.day)
            .map(m=>({...m,writer:'',tone:-1,thanks:-1}));
        for (const {seen,...row} of sent.all(squad,today-letterDays,today-1,id,id)) {
            if (!joined.has(row.owner) || !joined.has(row.writer)) continue;
            if (seen && row.writer===id) row.read=true;
            rows.push(row);
        }
        // At most one letter per active owner per day and four active owners.
        rows.sort((a,b)=>b.day-a.day || a.owner.localeCompare(b.owner));
        return rows.length?{letters:rows}:{};
    }
    function perform(id,account,op,today,at) {
        const {kind,squad,photo,target,targets,value}=op;
        if (kind==='formSquad') {
            if (!pictured.get(photo,id) || targets.includes(id)) denied();
            if (active.get(id)) conflict();
            const key=randomBytes(16).toString('hex');
            create.run(key,value,weekOf(today));
            add.run(key,id,photo,account,null,today);
            for (const other of targets) invite(key,other,photo,at);
            for (const row of cancel.all(id)) prune(row.squad);
            return;
        }
        const mine=seat.get(squad,id);
        if (!mine) denied();
        if (kind==='joinSquad') {
            if (active.get(id) || roster.all(today,squad).some(m=>m.account===account)) conflict();
            join.run(account,today,mine.seq);
            for (const row of cancel.all(id)) prune(row.squad);
        } else if (kind==='declineSquad' || kind==='leaveSquad') {
            if (!!mine.account!==(kind==='leaveSquad')) conflict();
            if (mine.account) {
                voyage.depart(squad,id);
                harbor.depart(squad,id,mine.seq);
            }
            remove.run(mine.seq);
            prune(squad);
        } else {
            if (mine.account!==account) denied();
            if (voyageOperation(kind)) {
                voyage.perform(read.get(squad),id,op,weekOf(today),today,at);
            } else if (harborOperation(kind)) {
                harbor.perform(mine,op,today,at);
            } else if (letters.has(kind)) {
                deliver(mine,today,op);
            } else if (kind==='inviteSquad') {
                if (!pictured.get(photo,id)) denied();
                if (size.get(squad).total>=4) conflict('squad-full');
                invite(squad,target,photo,at);
            } else if (kind==='releaseSquad') {
                if (target===id) denied();
                if (!release.run(squad,target).changes) conflict();
                prune(squad);
            } else play(squad,id,account,today,op);
        }
    }
    function summary(id,today,at) {
        const mine=active.get(id)||pending.all(id)[0];
        if (!mine) return {};
        const team=read.get(mine.squad),week=weekOf(today);
        // Only the viewer learns about actions spent as another character or
        // on a different team. No related account, role or team id is shared.
        const used=mine.account?spent(today,mine.account,mine):0;
        const members=roster.all(today,team.id).map(m=>({
            id:m.id,name:m.name,joined:!!m.account,
            wish:mine.account && m.account?m.wish??-1:-1,
            answered:mine.account && m.account?m.answered??'':'',
        }));
        return {squad:{id:team.id,name:team.name,photo:mine.photo,today,week,days:week===team.week?team.days:0,
            xp:team.xp,awards:[team.award0,team.award1,team.award2],me:members.findIndex(m=>m.id===id),members,
            ...(used?{used}:{}),...inbox(mine,today,members),
            ...(mine.account?{voyage:voyage.summary(team,id,week,at),harbor:harbor.summary(mine,today,at)}:{})}};
    }
    function cleanup(at,today) {
        voyage.cleanup(at);
        harbor.cleanup(at,today);
        for (const row of expire.all(at)) prune(row.squad);
        purge.run(today-1);
        expireLetters.run(today-letterDays);
    }
    return {perform,summary,cleanup};
}
