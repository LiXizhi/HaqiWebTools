import {createHash,randomBytes} from 'node:crypto';
import {openIslandParty,partyOperation,validPartyOp} from './island_party.mjs';
import {openIslandAlbum,validAlbumOp} from './island_album.mjs';
import {openIslandSquad,squadOperation,validSquadOp} from './island_squad.mjs';

const HALF_HOUR=30*60000;
const dayOf=at=>Math.floor((at+8*3600000)/86400000);
const fail=(status,code)=>{throw Object.assign(new Error(code),{status,code});};
const roleKey=({username,roleId})=>createHash('sha256').update(JSON.stringify(['island',username,roleId])).digest('hex');
const publicId=value=>typeof value==='string' && /^[a-f0-9]{32}$/.test(value);
const choice=value=>Number.isInteger(value) && value>=0 && value<=2;
const exact=(op,keys)=>Object.keys(op).length===keys.length && keys.every(key=>Object.hasOwn(op,key));
const flags=['none','sent','received','yes'];
// Each side owns one consent bit. Swapping the bits converts between the
// stored pair order and the viewer's own outgoing/incoming perspective.
const side=(mask,first)=>first?mask:((mask&1)<<1)|(mask>>1);

export function validVisit({name,nearby,op,channel}) {
    if (typeof name!=='string' || !name.trim() || [...name].length>24
        || /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(name)
        || !Array.isArray(nearby) || nearby.length>16
        || !nearby.every(id=>typeof id==='string' && /^[a-zA-Z0-9_.:-]{1,96}$/.test(id))
        || !op || typeof op!=='object' || Array.isArray(op)) return false;
    if (partyOperation(op.kind)) return validPartyOp(op);
    if (squadOperation(op.kind)) return validSquadOp(op);
    if (Object.hasOwn(op,'photo')) return validAlbumOp(op);
    if (op.kind==='cheer' || (op.kind==='open' && !channel))
        return exact(op,['kind','value']) && choice(op.value);
    if (['poll','open','close','leave'].includes(op.kind)) return exact(op,['kind']);
    return ['friend','remove','buddy','unbuddy','invite','accept','decline'].includes(op.kind)
        && exact(op,['kind','target']) && publicId(op.target);
}

// A ticket being issued does not mean the role entered a world. Only publish
// its current mapping after the native admission hook fires at welcome.
function trackSessions(auth) {
    const {consume,openSession}=auth;
    const claims=new WeakSet(),roles=new Map(),online=new Map();
    if (consume && openSession) {
        auth.consume=function(...args) {
            const identity=consume.apply(this,args);
            if (identity.project==='haqi' && identity.roleId!=='lobby' && !identity.roomType)
                claims.add(identity);
            return identity;
        };
        auth.openSession=function(identity,replace) {
            if (!claims.delete(identity)) return openSession.call(this,identity,replace);
            const role=roleKey(identity), {playerId,instanceId}=identity;
            const account=createHash('sha256').update(JSON.stringify(['party',identity.username])).digest('hex');
            const entry={role,playerId,instanceId,account};
            const forget=()=>{
                if (roles.get(role)===entry) roles.delete(role);
                if (online.get(playerId)===entry) online.delete(playerId);
            };
            const release=openSession.call(this,identity,()=>{forget();replace?.();});
            const done=()=>{forget();release();};
            done.activate=()=>{
                release.activate?.();
                roles.set(role,entry);
                online.set(playerId,entry);
            };
            return done;
        };
    }
    return {roles,online,close(){
        if (consume) auth.consume=consume;
        if (openSession) auth.openSession=openSession;
        online.clear();roles.clear();
    }};
}

export function openIslandVisits(db,auth) {
    // Admission and the individual reactions are temporary. Only the total
    // and a short-lived de-duplication stamp survive from a guest's visit.
    db.exec(`
        PRAGMA foreign_keys=ON;
        CREATE TABLE IF NOT EXISTS island_cards (
            role TEXT PRIMARY KEY,id TEXT NOT NULL UNIQUE,name TEXT NOT NULL
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS island_links (
            a TEXT,b TEXT,friend INTEGER NOT NULL,buddy INTEGER NOT NULL,PRIMARY KEY(a,b)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS island_links_b ON island_links(b);
        CREATE TABLE IF NOT EXISTS island_owners (
            role TEXT,channel TEXT,PRIMARY KEY(role,channel)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS island_owners_channel ON island_owners(channel);
        CREATE TABLE IF NOT EXISTS island_lights (
            site TEXT PRIMARY KEY,lights INTEGER NOT NULL
        ) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS island_today (
            day INTEGER,site TEXT,mark TEXT,PRIMARY KEY(day,site,mark)
        ) WITHOUT ROWID;
        CREATE TEMP TABLE doors (
            site TEXT PRIMARY KEY,one TEXT,two TEXT,yard INTEGER,expires INTEGER NOT NULL
        ) WITHOUT ROWID;
        CREATE TEMP TABLE passes (
            site TEXT REFERENCES doors(site) ON DELETE CASCADE,guest TEXT,inviter TEXT NOT NULL,
            inside INTEGER NOT NULL DEFAULT 0,cheer INTEGER NOT NULL DEFAULT -1,PRIMARY KEY(site,guest)
        ) WITHOUT ROWID;
        CREATE INDEX guest_pass ON passes(guest,inside);
        CREATE INDEX door_expiry ON doors(expires);
    `);
    const sql=text=>db.prepare(text);
    const byRole=sql('SELECT id,name FROM island_cards WHERE role=?');
    const byId=sql('SELECT id,name FROM island_cards WHERE id=?');
    const putCard=sql(`INSERT INTO island_cards(role,id,name) VALUES(?,?,?)
        ON CONFLICT(role) DO UPDATE SET name=excluded.name`);
    const remember=sql('INSERT OR IGNORE INTO island_owners VALUES(?,?)');
    const forget=sql('DELETE FROM island_owners WHERE channel=?');
    const owns=sql(`SELECT 1 FROM island_owners i JOIN pairs p ON p.channel=i.channel
        WHERE i.role=? AND p.closed=0 AND p.second IS NOT NULL LIMIT 1`);
    const retireYards=sql(`DELETE FROM doors WHERE yard IS NOT NULL AND one IN (
        SELECT c.id FROM island_owners o JOIN island_cards c ON c.role=o.role
        JOIN pairs p ON p.channel=o.channel WHERE p.second IS NOT NULL AND o.channel=?
    )`);
    const expire=sql('DELETE FROM doors WHERE expires<=?');
    const shut=sql('DELETE FROM doors WHERE site=?');
    const door=sql('SELECT * FROM doors WHERE site=?');
    const unlock=sql(`INSERT INTO doors(site,one,two,yard,expires) VALUES(?,?,?,?,?)
        ON CONFLICT(site) DO UPDATE SET one=excluded.one,two=excluded.two`);
    const allLinks=sql('SELECT * FROM island_links WHERE a=? OR b=?');
    const saveLink=sql('INSERT OR REPLACE INTO island_links(a,b,friend,buddy) VALUES(?,?,?,?)');
    const eraseLink=sql('DELETE FROM island_links WHERE a=? AND b=?');
    const otherCount=sql('SELECT count(*) AS n FROM island_links WHERE a=? OR b=?');
    const invited=sql('SELECT * FROM passes WHERE site=?');
    const incoming=sql('SELECT * FROM passes WHERE guest=? AND inside=0');
    const active=sql('SELECT * FROM passes WHERE guest=? AND inside=1');
    const invite=sql('INSERT INTO passes(site,guest,inviter) VALUES(?,?,?)');
    const accept=sql('UPDATE passes SET inside=1 WHERE site=? AND guest=?');
    const decline=sql('DELETE FROM passes WHERE site=? AND guest=?');
    const withdraw=sql('DELETE FROM passes WHERE inviter=? AND guest=?');
    const leave=sql('DELETE FROM passes WHERE guest=? AND inside=1');
    const cheer=sql('UPDATE passes SET cheer=? WHERE guest=? AND inside=1 AND cheer=-1');
    const lights=sql('SELECT lights FROM island_lights WHERE site=?');
    const light=sql(`INSERT INTO island_lights VALUES(?,1)
        ON CONFLICT(site) DO UPDATE SET lights=lights+1`);
    const once=sql('INSERT OR IGNORE INTO island_today VALUES(?,?,?)');
    const reset=sql('DELETE FROM island_today WHERE day<?');
    const clearToday=sql('DELETE FROM island_today WHERE site=?');
    const clearLights=sql('DELETE FROM island_lights WHERE site=?');
    const snapshot=sql('SELECT day,days,done,decor FROM homes WHERE channel=?');
    const sessions=trackSessions(auth);
    const ownerRole=sql('SELECT role FROM island_cards WHERE id=?');
    const album=openIslandAlbum(db,{
        snapshot:homeSnapshot,open:openDoor,admit:admitGuest,
        present:id=>!active.get(id) && sessions.roles.get(ownerRole.get(id)?.role)?.playerId,
    });
    const party=openIslandParty(db,sessions.roles,album);
    const squad=openIslandSquad(db,sessions.roles);

    function openDoor(site,id,seat,at,value) {
        const d=door.get(site);
        if (!d || (seat && ![d.one,d.two].includes(id))) {
            unlock.run(site,seat===2?d?.one||null:id,seat===2?id:d?.two||null,
                seat?null:value,d?.expires??at+HALF_HOUR);
        }
    }
    function admitGuest(site,id) {
        const d=door.get(site);
        if (!d?.one || !d.two || d.yard!==null || d.one===id || d.two===id) fail(403,'not-invited');
        if (active.get(id)?.site===site) return;
        const passes=invited.all(site);
        if (!passes.some(p=>p.guest===id)) {
            if (passes.length>=8) fail(429,'visits-full');
            invite.run(site,id,d.one);
        }
        enter(site,id);
    }
    function enter(site,id) {
        party.depart(id);
        leave.run(id);
        accept.run(site,id);
    }

    function relations(id) {
        const links=new Map();
        for (const row of allLinks.all(id,id)) {
            const forward=id===row.a;
            links.set(forward?row.b:row.a,{friend:side(row.friend,forward),buddy:side(row.buddy,forward)});
        }
        return links;
    }
    function changeLink(id,target,links,kind,met) {
        const [a,b]=[id,target].sort();
        let {friend,buddy}=links.get(target)||{friend:0,buddy:0};
        if (kind==='friend') {
            if (!friend && !met) fail(403,'not-present');
            if (!friend && (links.size>=32 || otherCount.get(target,target).n>=32)) fail(429,'contacts-full');
            friend|=1;
        } else if (kind==='remove') {
            if (!friend) fail(403,'not-connected');
            eraseLink.run(a,b);
            if (active.get(a)?.inviter===b) party.depart(a);
            if (active.get(b)?.inviter===a) party.depart(b);
            withdraw.run(a,b);
            withdraw.run(b,a);
            return;
        } else {
            if (friend!==3) fail(403,'friends-only');
            buddy=kind==='buddy'?buddy|1:0;
        }
        saveLink.run(a,b,side(friend,id===a),side(buddy,id===a));
    }

    function homeSnapshot(site,today) {
        const home=snapshot.get(site);
        return {days:home?.days||0,done:home?.day===today?home.done:0,
            decor:home?JSON.parse(home.decor):[-1,-1,-1,-1]};
    }
    function readAway(pass,today) {
        if (!pass) return null;
        const d=door.get(pass.site);
        const common={...byId.get(pass.inviter),cheer:pass.cheer};
        if (d.yard!==null)
            return {...common,days:0,done:0,decor:[-1,d.yard,-1,-1],yard:d.yard};
        return {...common,coowner:d.one===pass.inviter?d.two:d.one,...homeSnapshot(pass.site,today)};
    }
    function company(id) {
        const people=new Set();
        const here=active.get(id);
        if (here) {
            const d=door.get(here.site);
            people.add(d.one);
            if (d.two) people.add(d.two);
            for (const p of invited.all(here.site)) if (p.inside) people.add(p.guest);
        }
        people.delete(id);
        return people;
    }
    function summary(id,site,seat,near,today,photo,at) {
        const d=door.get(site),passes=invited.all(site);
        const ready=!!(d && (d.yard!==null || (d.one && d.two)));
        const host=seat || d?{
            mine:!!d && (d.one===id || d.two===id),open:ready,
            ...(ready && seat?{coowner:seat===1?d.two:d.one}:{}),
            other:!!d && d.yard===null && !!(seat===1?d.two:d.one),
            lights:seat?(lights.get(site)?.lights??0):0,
            guests:passes.filter(p=>p.inside).map(p=>({...byId.get(p.guest),cheer:p.cheer})),
            ...(d && d.yard!==null?{yard:d.yard}:{}),
        }:null;
        const links=relations(id);
        const here=company(id);
        const targets=new Set([...here,...links.keys(),...passes.map(p=>p.guest),...near.keys()]);
        const people=[...targets].slice(0,64).map(target=>{
            const link=links.get(target);
            return {...byId.get(target),near:near.has(target),playerId:near.get(target)||'',
                ...(here.has(target)?{here:true}:{}),
                friend:flags[link?.friend||0],buddy:flags[link?.buddy||0],
                invited:passes.some(p=>p.guest===target && !p.inside)};
        });
        const visiting=active.get(id);
        return {messages:[],visits:{people,inbox:incoming.all(id).map(p=>byId.get(p.inviter)),
            host,away:readAway(visiting,today),...party.summary(visiting?.site||site,id),
            ...album.summary(id,today,photo),...squad.summary(id,today,at)}};
    }
    function visit(request,identity,at,channel,seat,limit) {
        const role=roleKey(identity),online=sessions.roles.get(role);
        if (!online) fail(401,'not-entered');
        const {name,nearby,op}=request;
        const card=byRole.get(role);
        const id=card?.id || randomBytes(16).toString('hex');
        if (name.trim()!==card?.name) putCard.run(role,id,name.trim());
        const site=seat?channel:'yard-'+id;
        const near=new Map();
        for (const playerId of nearby) {
            const peer=sessions.online.get(playerId);
            if (!peer || peer===online || peer.instanceId!==online.instanceId) continue;
            const known=byRole.get(peer.role);
            if (known) near.set(known.id,playerId);
        }
        const {kind,target,value}=op;
        const today=dayOf(at);
        if (target===id) fail(403,'self');
        if (kind!=='poll') limit('visit',60);
        const d=door.get(site);
        if (partyOperation(kind)) {
            party.perform(active.get(id)?.site||site,id,op,today);
        } else if (squadOperation(kind)) {
            squad.perform(id,online.account,op,today,at);
        } else if (op.photo && kind!=='poll') {
            album.perform(id,op,today,site,seat,at);
        } else if (kind==='open') {
            if (!seat && owns.get(role)) fail(403,'shared-owner');
            openDoor(site,id,seat,at,value);
        } else if (kind==='close') shut.run(site);
        else if (kind==='invite') {
            if (!d || (d.yard===null && !(d.one && d.two))) fail(409,'not-open');
            if (target===d.one || target===d.two) fail(403,'owner');
            const friend=relations(id).get(target)?.friend===3;
            if (!friend && (!seat || !near.has(target))) fail(403,'not-present');
            const passes=invited.all(site);
            if (!passes.some(p=>p.guest===target)) {
                const pending=incoming.all(target);
                if (pending.some(p=>p.inviter===id)) fail(409,'already-invited');
                if (passes.length>=8 || pending.length>=8) fail(429,'visits-full');
                invite.run(site,target,id);
            }
        } else if (kind==='accept' || kind==='decline') {
            const ticket=incoming.all(id).find(p=>p.inviter===target);
            if (!ticket) fail(409,'no-invitation');
            if (kind==='accept') enter(ticket.site,id);
            else decline.run(ticket.site,id);
        } else if (kind==='leave') {
            if (active.get(id)) party.depart(id);
            leave.run(id);
        }
        else if (kind==='cheer') {
            const visit=active.get(id);
            if (!visit) fail(409,'not-visiting');
            if (cheer.run(value,id).changes && door.get(visit.site).yard===null) {
                const day=dayOf(at);
                const mark=createHash('sha256').update(JSON.stringify([day,visit.site,id])).digest('hex');
                if (once.run(day,visit.site,mark).changes) light.run(visit.site);
            }
        } else if (kind!=='poll') {
            const met=near.has(target) || company(id).has(target) || invited.all(site).some(p=>p.inside && p.guest===target);
            changeLink(id,target,relations(id),kind,met);
        }
        return summary(id,site,seat,near,today,op.photo,at);
    }
    return {visit,cleanup(at){
        const today=dayOf(at);
        expire.run(at);
        reset.run(today);
        squad.cleanup(at,today);
    },close:sessions.close,
        remember(identity,channel) {
            if (remember.run(roleKey(identity),channel).changes) retireYards.run(channel);
        },
        unlink(channel) {
            shut.run(channel);
            forget.run(channel);
            clearToday.run(channel);
            clearLights.run(channel);
            party.unlink(channel);
        },
    };
}
