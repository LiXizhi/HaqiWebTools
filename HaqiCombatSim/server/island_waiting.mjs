import {randomBytes,randomInt} from 'node:crypto';
import {voyageTime} from './island_voyage.mjs';
import {conflict,denied} from './island_fleet.mjs';

const minute=60000;
const clue=step=>step===3?-1:randomInt(step===2?125:25);

// Progress belongs to the appointment, not a browser or a public berth.
// A delay or a suggested date is void as soon as its author withdraws.
export function openWaiting(db,fleet) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS harbor_trails (
            event TEXT PRIMARY KEY REFERENCES harbor_events(id) ON DELETE CASCADE,
            turn INTEGER NOT NULL,code INTEGER NOT NULL,a INTEGER NOT NULL,b INTEGER NOT NULL
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS harbor_delays (
            event TEXT,seat INTEGER,until INTEGER NOT NULL,PRIMARY KEY(event,seat),
            FOREIGN KEY(event,seat) REFERENCES harbor_votes(event,seat) ON DELETE CASCADE
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS delays_until ON harbor_delays(until);
        CREATE TABLE IF NOT EXISTS harbor_offers (
            event TEXT PRIMARY KEY,seat INTEGER NOT NULL,key TEXT NOT NULL,week INTEGER NOT NULL,slot INTEGER NOT NULL,
            FOREIGN KEY(event,seat) REFERENCES harbor_votes(event,seat) ON DELETE CASCADE
        ) WITHOUT ROWID;
    `);
    const trail=db.prepare('SELECT * FROM harbor_trails WHERE event=?');
    const start=db.prepare('INSERT OR IGNORE INTO harbor_trails VALUES(?,0,?,0,0)');
    const lit=db.prepare('UPDATE harbor_trails SET turn=?,code=?,a=?,b=? WHERE event=?');
    const delay=db.prepare('INSERT OR REPLACE INTO harbor_delays VALUES(?,?,?)');
    const clear=db.prepare('DELETE FROM harbor_delays WHERE event=? AND seat=?');
    const prune=db.prepare('DELETE FROM harbor_delays WHERE until<=?');
    const times=db.prepare(`SELECT d.seat,d.until,s.squad FROM harbor_delays d
        JOIN squad_seats s ON s.seq=d.seat WHERE d.event=?`);
    const put=db.prepare('INSERT INTO harbor_offers VALUES(?,?,?,?,?)');
    const drop=db.prepare('DELETE FROM harbor_offers WHERE event=?');
    const offer=db.prepare(`SELECT o.*,s.squad,s.account FROM harbor_offers o
        JOIN squad_seats s ON s.seq=o.seat WHERE o.event=?`);
    function play(e,squad,{turn,value}) {
        const row=trail.get(e.id);
        // The same step may be solved by two people before their next poll.
        // Only the first answer advances it, even if the next clue is identical.
        if (!row || row.turn!==turn || row.code!==value) conflict();
        const step=(turn+1)%4;
        const a=step?row.a+Number(squad===e.host):0;
        lit.run(turn+1,clue(step),a,step-a,e.id);
    }
    function suggest(e,seat,week,op) {
        if (offer.get(e.id) || (op.week!==week && op.week!==week+7) ||
            voyageTime(op.week,op.slot)<=e.expires) conflict();
        const p=fleet.find(e.host);
        if (p?.meeting===e.id && p.phase!=='lobby') conflict();
        put.run(e.id,seat,randomBytes(16).toString('hex'),op.week,op.slot);
    }
    function resolve(e,mine,op) {
        const item=offer.get(e.id);
        if (!item || item.key!==op.key) conflict();
        if (item.squad===mine.squad && (op.value || item.seat!==mine.seq)) denied();
        if (item.squad!==mine.squad && item.account===mine.account) denied();
        if (!op.value) {drop.run(e.id);return;}
        return item;
    }
    function project(e,{squad,seq},at) {
        const result={};
        const row=trail.get(e.id);
        if (row) {
            const {turn,code,a,b}=row;
            result.trail={turn,code,mine:e.host===squad?a:b,other:e.host===squad?b:a};
        }
        const item=offer.get(e.id);
        if (item) {
            const {key,week,slot}=item;
            result.offer={key,week,slot,ours:item.squad===squad,own:item.seat===seq};
        }
        for (const d of times.all(e.id)) {
            const remaining=Math.ceil((d.until-at)/minute);
            if (d.seat===seq) result.later=remaining;
            if (d.squad!==squad) result.wait=Math.max(result.wait||0,remaining);
        }
        return result;
    }
    return {play,suggest,resolve,project,offer:id=>offer.get(id),cleanup:at=>prune.run(at),
        launch:id=>drop.run(id),board:(id,seat)=>clear.run(id,seat),
        arrive(id,seat){
            clear.run(id,seat);
            start.run(id,clue(0));
        },
        delay(e,seat,value,at){
            if (value) delay.run(e.id,seat,Math.min(e.expires,at+5*minute));
            else clear.run(e.id,seat);
        }};
}
