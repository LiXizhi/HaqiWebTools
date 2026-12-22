import {randomBytes,randomInt} from 'node:crypto';

const kinds=new Set(['party','joinParty','startParty','exitParty','endParty','sendStar','pickStar','lightStar']);
export const partyOperation=kind=>kinds.has(kind);
const fail=(status,code)=>{throw Object.assign(new Error(code),{status,code});};
const conflict=()=>fail(409,'party-changed');
const denied=()=>fail(403,'party-forbidden');

function validLook(look) {
    return !!look && typeof look==='object' && !Array.isArray(look)
        && (look.appearance==='girl' || look.appearance==='boy')
        && Object.keys(look).every(key=>key==='appearance' || (['headId','bodyId'].includes(key)
            && typeof look[key]==='string' && /^[A-Za-z0-9_-]{1,48}$/.test(look[key])));
}

function portrait(look) {
    const result={appearance:look?.appearance||'boy'};
    // Photo heads are local assets, not transferable costume ids.
    for (const key of ['headId','bodyId'])
        if (look?.[key] && !/^photo-/i.test(look[key])) result[key]=look[key];
    return result;
}

export function validPartyOp(op) {
    if (!partyOperation(op.kind)) return false;
    const size=Object.keys(op).length;
    if (op.kind==='party') return size===1 || (size===2 && validLook(op.look));
    if (typeof op.party!=='string' || !/^[a-f0-9]{32}$/.test(op.party)) return false;
    if (op.kind==='joinParty') return size===2 || (size===3 && validLook(op.look));
    if (op.kind!=='sendStar' && op.kind!=='pickStar') return size===2;
    if (op.round!==1 && op.round!==2) return false;
    if (op.kind==='sendStar') return size===3;
    return size===5 && (op.step===0 || (op.round===2 && op.step===1))
        && Number.isInteger(op.value) && op.value>=0 && op.value<=2;
}

function lobby(members,theme) {
    if (!members.length) return null;
    for (const m of members) Object.assign(m,{sent:false,step:0,lit:false,code:[]});
    // A regroup has a fresh id so delayed input from a former round cannot
    // advance a new one, even if the same players immediately rejoin.
    return {id:randomBytes(16).toString('hex'),phase:'lobby',round:0,theme,members};
}

function startRound(party,round) {
    party.phase='play';
    party.round=round;
    for (const member of party.members) {
        const first=randomInt(3);
        const code=round===1?[first]:[first,(first+1+randomInt(2))%3];
        Object.assign(member,{code,sent:false,step:0});
    }
}

function incoming(party,me) {
    const n=party.members.length;
    const from=party.members[(me+n+(party.round===1?-1:1))%n];
    return from.sent?from.code:[];
}

function project(party,id) {
    const {phase,round,theme}=party;
    const me=party.members.findIndex(m=>m.id===id);
    const playing=phase==='play' && me>=0;
    const members=party.members.map(({id,name,owner,sent,step,lit})=>({id,name,owner,sent,step,lit}));
    return {id:party.id,phase,round,theme,me,members,
        out:playing?party.members[me].code:[],incoming:playing?incoming(party,me):[]};
}

// Called inside the same SQLite transaction as admission, leaving and closing
// the island. The temporary round state holds private clues and connection
// ids. Only aggregate wins and the public souvenir fields survive a restart.
export function openIslandParty(db,roles,album) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS island_records(
            site TEXT PRIMARY KEY,wins INTEGER NOT NULL,best INTEGER NOT NULL
        ) WITHOUT ROWID;
        CREATE TEMP TABLE parties(
            site TEXT PRIMARY KEY REFERENCES doors(site) ON DELETE CASCADE,data TEXT NOT NULL
        ) WITHOUT ROWID;
        CREATE TEMP TABLE party_seats(
            account TEXT PRIMARY KEY,member TEXT NOT NULL UNIQUE,
            site TEXT NOT NULL REFERENCES parties(site) ON DELETE CASCADE
        ) WITHOUT ROWID;
    `);
    const read=db.prepare('SELECT data FROM parties WHERE site=?');
    const put=db.prepare('INSERT INTO parties VALUES(?,?) ON CONFLICT(site) DO UPDATE SET data=excluded.data');
    const erase=db.prepare('DELETE FROM parties WHERE site=?');
    const stats=db.prepare('SELECT wins,best FROM island_records WHERE site=?');
    const clear=db.prepare('DELETE FROM island_records WHERE site=?');
    const award=db.prepare(`INSERT INTO island_records VALUES(?,1,?)
        ON CONFLICT(site) DO UPDATE SET wins=wins+1,best=max(best,excluded.best) RETURNING wins,best`);
    const door=db.prepare('SELECT one,two FROM doors WHERE site=? AND yard IS NULL AND one IS NOT NULL AND two IS NOT NULL');
    const card=db.prepare('SELECT role,name FROM island_cards WHERE id=?');
    const away=db.prepare('SELECT site FROM passes WHERE guest=? AND inside=1');
    const roster=db.prepare('SELECT site FROM party_seats WHERE account=?');
    const registered=db.prepare('SELECT site FROM party_seats WHERE member=?');
    const enroll=db.prepare('INSERT INTO party_seats VALUES(?,?,?)');
    const empty=db.prepare('DELETE FROM party_seats WHERE site=?');
    function save(site,p) {
        if (!p) return erase.run(site);
        put.run(site,JSON.stringify(p));
        if (p.phase==='lobby' || p.phase==='won') empty.run(site);
        if (p.phase==='lobby') for (const m of p.members) enroll.run(m.account,m.id,site);
    }

    function present(site,m) {
        const session=roles.get(card.get(m.id)?.role);
        if (!session || session.playerId!==m.connection) return false;
        const visiting=away.get(m.id);
        return m.owner?!visiting:visiting?.site===site;
    }
    function load(site,departed) {
        const row=read.get(site);
        if (!row) return null;
        const p=JSON.parse(row.data);
        if (p.phase==='won') return p;
        const remaining=p.members.filter(m=>m.id!==departed && present(site,m));
        if (remaining.length===p.members.length) return p;
        const next=lobby(remaining,p.theme);
        save(site,next);
        return next;
    }
    function ensureFree(site,account) {
        const existing=roster.get(account);
        if (existing && existing.site!==site) load(existing.site);
        if (roster.get(account)) denied();
    }
    function depart(id) {
        const membership=registered.get(id);
        if (membership) load(membership.site,id);
    }
    function perform(site,id,op,today) {
        const hosts=door.get(site);
        if (!hosts) denied();
        const owner=hosts.one===id || hosts.two===id;
        const person=card.get(id);
        const session=roles.get(person.role);
        if (!session) denied();
        const candidate={id,name:person.name,owner,look:portrait(op.look),connection:session.playerId,account:session.account};
        if (!present(site,candidate)) denied();
        const p=load(site);
        const {kind}=op;
        if (kind==='party') {
            if (!owner) denied();
            if (p && p.phase!=='won') conflict();
            ensureFree(site,candidate.account);
            save(site,lobby([candidate],(stats.get(site)?.wins||0)%3));
            return;
        }
        if (!p || p.id!==op.party) conflict();
        const me=p.members.findIndex(m=>m.id===id);
        const member=p.members[me];
        if (kind==='endParty') {
            if (!owner) denied();
            erase.run(site);
            return;
        }
        if (p.phase==='won') conflict();
        if (kind==='joinParty') {
            if (member || p.phase!=='lobby' || p.members.length>=10) conflict();
            ensureFree(site,candidate.account);
            p.members.push({...candidate,code:[],sent:false,step:0,lit:false});
        } else {
            if (!member) denied();
            if (kind==='exitParty') {
                save(site,lobby(p.members.filter(m=>m.id!==id),p.theme));
                return;
            }
            if (kind==='startParty') {
                if (!owner) denied();
                if (p.phase!=='lobby' || p.members.length<3 || p.members.filter(m=>m.owner).length!==2) conflict();
                startRound(p,1);
            } else if (kind==='lightStar') {
                if (p.phase!=='light' || member.lit) conflict();
                member.lit=true;
                if (p.members.every(m=>m.lit)) {
                    p.phase='won';
                    award.run(site,p.members.length);
                    album.capture(site,p,today);
                }
            } else {
                if (p.phase!=='play' || p.round!==op.round) conflict();
                if (kind==='sendStar') {
                    if (member.sent) conflict();
                    member.sent=true;
                } else if (kind==='pickStar') {
                    if (member.step!==op.step || incoming(p,me)[op.step]!==op.value) conflict();
                    member.step++;
                    if (p.members.every(m=>m.step===p.round)) {
                        if (p.round===1) startRound(p,2);
                        else p.phase='light';
                    }
                } else denied();
            }
        }
        save(site,p);
    }
    function summary(site,id) {
        const record=stats.get(site),party=load(site);
        return {...(record?{record}:{}),...(party?{party:project(party,id)}:{})};
    }
    return {perform,summary,depart,unlink:site=>clear.run(site)};
}
