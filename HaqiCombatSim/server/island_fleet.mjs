import {randomBytes} from 'node:crypto';

export const conflict=(code='harbor-changed')=>{throw Object.assign(Error(code),{status:409,code});};
export const denied=()=>{throw Object.assign(Error('harbor-forbidden'),{status:403,code:'harbor-forbidden'});};
const fresh=id=>({id,step:0,value:-1});
const all=p=>p.a.concat(p.b);
// A pending rematch belongs to this pair. Closing a berth is still allowed,
// but a third ship cannot replace either end of the signup list.
const busy=(p,requester)=>!!p && ((p.phase!=='won' && p.phase!=='returned') ||
    !!(requester && p.next?.length && requester!==p.host && requester!==p.peer));
const liveLobby=p=>p.phase==='lobby' && (p.meeting || p.until);
const boardingTime=45000;
const extraTime=30000;
const lastCall=15000;
const held=(p,at)=>p.phase==='lobby' && p.until>at && p.next?.length;
const other=(p,squad)=>p.host===squad?p.peer:p.host;
const seats=(p,squad)=>p.host===squad?p.a:p.b;
const timeout=5*60000;

function perspective(p,squad,id) {
    const target=other(p,squad),mine=seats(p,squad),crew=seats(p,target);
    const me=mine.findIndex(m=>m.id===id);
    // With uneven fleets, seat one on the smaller side pairs with seats
    // one and four. Its captain must match both signals, one at a time.
    const from=me<0 || p.phase==='lobby'?-1:mine[me].second?3:me%crew.length;
    const incoming=from<0 || p.phase==='signal'?-1:crew[from].value;
    return {target,mine,crew,me,from,incoming};
}

function act(p,squad,id,{kind,value,from}) {
    const {mine,crew,me,incoming,from:sender}=perspective(p,squad,id);
    const m=mine[me];
    if (!m) denied();
    if (kind==='sendHarbor' && p.phase==='signal' && m.step===0) {
        m.step=1;
        m.value=value;
        if (all(p).every(row=>row.step===1)) p.phase='match';
    } else if (kind==='matchHarbor' && p.phase==='match' && m.step===1 && value===incoming) {
        // Identical signals need distinct acknowledgements. A retried first
        // click can never complete the second match, even for equal icons.
        if ((from!==undefined || m.second) && from!==sender) conflict();
        if (!me && mine.length<crew.length && !m.second) {
            m.second=true;
            return;
        }
        m.step=2;
        if (all(p).every(row=>row.step===2)) p.phase='light';
    } else if (kind==='lightHarbor' && p.phase==='light' && m.step===2) {
        m.step=3;
        if (all(p).every(row=>row.step===3)) p.phase='won';
    } else conflict();
}

// One row is shared by the two ships. Both ends are checked in the enclosing
// BEGIN IMMEDIATE transaction. Closing either berth also clears the run.
export function openFleet(db,roles,award,launch) {
    db.exec(`
        CREATE TEMP TABLE harbor_fleets (
            host TEXT PRIMARY KEY REFERENCES harbor_ships(squad) ON DELETE CASCADE,
            peer TEXT NOT NULL UNIQUE REFERENCES harbor_ships(squad) ON DELETE CASCADE,
            expires INTEGER NOT NULL, state TEXT NOT NULL
        ) WITHOUT ROWID;
        CREATE INDEX fleet_timeout ON harbor_fleets(expires);
        CREATE TEMP TABLE harbor_pauses (
            source TEXT, target TEXT, expires INTEGER NOT NULL, PRIMARY KEY(source,target)
        ) WITHOUT ROWID;
        CREATE INDEX pause_timeout ON harbor_pauses(expires);
    `);
    const read=db.prepare('SELECT state FROM harbor_fleets WHERE host=? OR peer=?');
    const save=db.prepare('INSERT OR REPLACE INTO harbor_fleets VALUES(?,?,?,?)');
    const reseat=db.prepare('UPDATE harbor_fleets SET state=? WHERE host=?');
    const cancel=db.prepare('DELETE FROM harbor_fleets WHERE host=? OR peer=?');
    const expire=db.prepare('DELETE FROM harbor_fleets WHERE expires<=?');
    const refuse=db.prepare('INSERT OR REPLACE INTO harbor_pauses VALUES(?,?,?)');
    const paused=db.prepare('SELECT 1 FROM harbor_pauses WHERE source=? AND target=?');
    const resume=db.prepare('DELETE FROM harbor_pauses WHERE expires<=?');
    const seat=db.prepare(`SELECT s.account,s.squad,s.seq,c.role,c.name FROM squad_seats s JOIN island_cards c ON c.id=s.member
        WHERE s.member=? AND s.account IS NOT NULL`);
    function find(squad) {
        const row=read.get(squad,squad);
        if (!row) return null;
        const p=JSON.parse(row.state);
        // Only pre-launch rendezvous seats follow a live connection. Once
        // sailing, keep the crew intact so each person can reconnect.
        if (liveLobby(p)) {
            const present=m=>!!m.connection && m.connection===connection(m.id);
            p.a=p.a.filter(present);
            p.b=p.b.filter(present);
        }
        // A signup follows this membership through a dropped connection.
        // It is never a seat. Rejoining the squad cannot restore an old signup.
        if (p.next) p.next=p.next.filter(m=>{
            const entry=seat.get(m.id);
            return entry && entry.seq===m.seq && entry.squad===m.squad && entry.account===m.account;
        });
        if (p.phase==='returned' && !p.next.length) return null;
        return p;
    }
    function connection(id) {
        const row=seat.get(id);
        return row && roles.get(row.role)?.playerId;
    }
    function releaseLobby(host,meeting) {
        const p=find(host);
        if (p?.meeting!==meeting) return true;
        if (p.phase!=='lobby') return false;
        cancel.run(host,host);
        return true;
    }
    function project(p,squad,id) {
        if (!p || p.phase==='returned') return null;
        const {target,mine,crew,me,from,incoming}=perspective(p,squad,id);
        const publicSeat=m=>({name:seat.get(m.id).name,step:m.step});
        const cheers=p.cheers?.length?{sent:p.cheers.includes(id),thanks:!!p.thanks}:null;
        return {target,run:p.run,host:p.host===squad,phase:p.phase,me,from,incoming,...(cheers?{cheers}:{}),
            out:mine[me]?.value??-1,mine:mine.map(publicSeat),other:crew.map(publicSeat)};
    }
    function next(p,squad,id,at) {
        if (!p?.next?.length || (p.phase==='lobby' && !held(p,at))) return;
        const target=other(p,squad);
        const result={target,run:p.run,yes:p.next.some(m=>m.id===id),mine:'',other:'',
            seconds:p.phase==='lobby'?Math.ceil((p.until-at)/1000):0};
        for (const row of p.next) {
            const side=row.squad===squad?'mine':'other';
            const entry=seat.get(row.id);
            result[side]=entry.name;
            if (roles.get(entry.role)?.account!==entry.account) result[side+'Away']=true;
        }
        if (p.extended) result.extended=true;
        return result;
    }
    function watch(p,{member:id,squad,account,seq},op,at) {
        const aboard=seats(p,squad).some(m=>m.id===id);
        if (op.kind==='nextHarbor') {
            const pending=p.next??=[];
            const index=pending.findIndex(m=>m.id===id);
            if (op.value) {
                if (p.phase==='lobby' || p.phase==='returned' || index>=0) conflict();
                if (all(p).some(m=>seat.get(m.id).account===account) ||
                    pending.some(m=>m.squad===squad || seat.get(m.id).account===account)) denied();
                pending.push({id,squad,seq,account});
            } else {
                if (index<0 || (p.phase==='lobby' && !held(p,at))) conflict();
                pending.splice(index,1);
                if (p.phase==='returned' && !pending.length) return cancel.run(squad,squad);
            }
        } else {
            if (p.phase!==op.phase) conflict();
            if (op.kind==='cheerHarbor') {
                if (all(p).some(m=>seat.get(m.id).account===account)) denied();
                const cheers=p.cheers??=[];
                if (cheers.includes(id)) conflict();
                cheers.push(id);
            } else {
                if (!aboard) denied();
                if (!p.cheers?.length || p.thanks) conflict();
                p.thanks=true;
            }
        }
        // Shore activity must not keep an abandoned voyage alive.
        reseat.run(JSON.stringify(p),p.host);
    }
    function dock(p) {
        if (p.phase==='lobby' || !p.next?.length) return cancel.run(p.host,p.host);
        const {host,peer,run,next}=p;
        reseat.run(JSON.stringify({host,peer,run,next,phase:'returned',a:[],b:[]}),host);
    }
    function ensureOnline(p) {
        for (const m of all(p)) {
            const entry=seat.get(m.id);
            if (roles.get(entry.role)?.account!==entry.account) conflict();
        }
    }
    function invite(squad,id,target,current,aboard,at) {
        if (!aboard && !(current?.phase==='won' && other(current,squad)===target)) denied();
        if (paused.get(squad,target)) conflict('harbor-cooldown');
        if (busy(current,target) || busy(find(target),squad)) conflict();
        cancel.run(squad,squad);
        cancel.run(target,target);
        const p={host:squad,peer:target,run:randomBytes(16).toString('hex'),phase:'lobby',a:[fresh(id)],b:[]};
        if (current?.next?.length && other(current,squad)===target) {
            p.next=current.next.filter(m=>m.id!==id);
            if (p.next.some(m=>seat.get(m.id).account===seat.get(id).account)) denied();
            p.until=at+boardingTime;
            p.a[0].connection=connection(id);
        }
        return p;
    }
    function perform(mine,op,at,aboard,meeting) {
        const {squad,member:id,account}=mine;
        const {kind,run,target}=op;
        let p=find(squad);
        if (kind==='againHarbor') {
            if (!p || p.run!==run || busy(p) || !p.next?.length) conflict();
            p=invite(squad,id,other(p,squad),p,true,at);
        } else if (kind==='inviteHarbor') {
            p=invite(squad,id,target,p,aboard,at);
            if (meeting) {
                p.meeting=meeting;
                p.a[0].connection=connection(id);
            }
        } else {
            if (!p || run!==p.run) conflict();
            if (kind==='waitHarbor') {
                // The two crews share one extension. Polls, retries and
                // reconnects never restart the countdown or the idle timer.
                if (!held(p,at) || p.extended || p.until-at>lastCall) conflict();
                if (!seats(p,squad).some(m=>m.id===id)) denied();
                p.until+=extraTime;
                p.extended=true;
                return reseat.run(JSON.stringify(p),p.host);
            }
            if (['nextHarbor','cheerHarbor','waveHarbor'].includes(kind)) {
                watch(p,mine,op,at);
                return;
            }
            if (p.phase==='returned') conflict();
            if (kind==='cancelHarbor') {
                // While waiting to board, a signup can be withdrawn individually.
                if (held(p,at) && p.next.some(m=>m.id===id)) denied();
                if (p.phase!=='lobby' && p.phase!=='won' && !seats(p,squad).some(m=>m.id===id)) denied();
                if (p.phase==='lobby' && p.peer===squad) refuse.run(p.host,p.peer,at+60000);
                return dock(p);
            }
            if (p.phase==='won') conflict();
            const side=seats(p,squad),index=side.findIndex(m=>m.id===id);
            if (kind==='joinHarbor') {
                if (p.phase!=='lobby' || index>=0 || side.length>=4) conflict();
                if (all(p).some(m=>seat.get(m.id).account===account)) denied();
                if (held(p,at) && p.next.some(m=>m.id!==id && seat.get(m.id).account===account)) denied();
                const sailor=fresh(id);
                if (liveLobby(p)) sailor.connection=connection(id);
                if (p.next) p.next=p.next.filter(m=>m.id!==id);
                side.push(sailor);
            } else if (kind==='leaveHarbor') {
                if (index<0) denied();
                side.splice(index,1);
                if (!p.a.length || p.phase!=='lobby') return dock(p);
            } else if (kind==='startHarbor') {
                if (index<0) denied();
                if (p.phase!=='lobby' || p.a.length<3 || p.b.length<3 || held(p,at)) conflict();
                ensureOnline(p);
                delete p.next;
                delete p.until;
                delete p.extended;
                if (p.meeting) launch(p.meeting);
                p.phase='signal';
            } else {
                const before=p.phase;
                act(p,squad,id,op);
                if (before!==p.phase) {delete p.cheers;delete p.thanks;}
                if (p.phase==='won') {
                    ensureOnline(p);
                    award(p.host,p.peer,at,p.meeting);
                }
            }
        }
        save.run(p.host,p.peer,at+timeout,JSON.stringify(p));
        if (kind==='joinHarbor') return p.meeting;
    }
    function depart(squad,id) {
        const p=find(squad);
        if (!p) return;
        if (p.next) p.next=p.next.filter(m=>m.id!==id);
        if (p.cheers) {
            p.cheers=p.cheers.filter(m=>m!==id);
            if (!p.cheers.length) delete p.thanks;
        }
        if (liveLobby(p)) {
            // find() already omitted any disconnected sailors. Flush that
            // filtered roster before this member's squad seat is deleted.
            p.a=p.a.filter(m=>m.id!==id);
            p.b=p.b.filter(m=>m.id!==id);
            reseat.run(JSON.stringify(p),p.host);
        } else if (seats(p,squad).some(m=>m.id===id)) dock(p);
        else if (p.next || p.cheers) reseat.run(JSON.stringify(p),p.host);
    }
    return {perform,depart,find,busy,other,project,next,releaseLobby,cleanup(at){expire.run(at);resume.run(at);}};
}
