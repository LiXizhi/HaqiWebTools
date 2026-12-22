import {duetPlayerId} from '../camp_duet_core.js';
import {partyReady,partyRoute} from '../island_party_core.js';
import {
    visitId as roleId,visitNumber as number,displayName,visitError as invalid,
    visitCard as card,visitCards as cards,visitHome,
} from '../island_visits_core.js';
import {albumLook,albumOperation,basicLook,visitAlbum} from '../island_album_core.js';
import {squadOperation,visitSquad} from '../island_squad_core.js';

const ROOM='haqi:camp';
const links=['none','sent','received','yes'];
const targetOps=['invite','accept','decline','friend','remove','buddy','unbuddy'];

function operation(op,owner) {
    if (!op || typeof op!=='object' || Array.isArray(op)) throw invalid(400);
    const {kind,target,value}=op;
    if (kind==='poll' && op.photo!==undefined) return albumOperation(op);
    if (['poll','close','leave'].includes(kind)) return {kind};
    if (kind==='open' && owner && value===undefined) return {kind};
    if ((kind==='cheer' || (kind==='open' && !owner)) && number(value,0,2)) return {kind,value};
    if (targetOps.includes(kind) && roleId(target)) return {kind,target};
    const {party,round,step}=op;
    if ((kind==='party' && owner) || (kind==='joinParty' && roleId(party))) {
        const look=op.look===undefined?{}:{look:albumLook(op.look,400)};
        return kind==='party'?{kind,...look}:{kind,party,...look};
    }
    if (roleId(party)) {
        if (['exitParty','lightStar'].includes(kind)
            || (owner && ['startParty','endParty'].includes(kind))) return {kind,party};
        if (number(round,1,2)) {
            if (kind==='sendStar') return {kind,party,round};
            if (kind==='pickStar' && number(step,0,round-1) && number(value,0,2))
                return {kind,party,round,step,value};
        }
    }
    return squadOperation(op)??albumOperation(op);
}

export function visitFields({channel,name,nearby,op}) {
    const owner=channel!==undefined;
    if ((owner && (typeof channel!=='string' || !/^[A-Za-z0-9_-]{43}$/.test(channel)))
        || !displayName(name) || !Array.isArray(nearby) || nearby.length>16
        || !Array.from(nearby).every(duetPlayerId)) throw invalid(400);
    return {action:'visit',...(owner?{channel}:{}),name,nearby:[...new Set(nearby)],op:operation(op,owner)};
}

function flower(row) {
    if (row.yard===undefined) return {};
    if (!number(row.yard,0,2)) throw invalid(502);
    return {yard:row.yard};
}

function guest(row) {
    const entry=card(row);
    if (!number(row.cheer,-1,2)) throw invalid(502);
    return {...entry,cheer:row.cheer};
}

function member(row) {
    const entry=card(row);
    const {owner,sent,step,lit}=row;
    if (![owner,sent,lit].every(v=>typeof v==='boolean') || !number(step,0,2)) throw invalid(502);
    return {...entry,owner,sent,step,lit};
}

function stars(values,length) {
    if (!Array.isArray(values) || values.length!==length || new Set(values).size!==length
        || !Array.from(values).every(v=>number(v,0,2))) throw invalid(502);
    return values.slice();
}

function partyData(raw) {
    if (!raw || Array.isArray(raw)) throw invalid(502);
    const {id,phase,round,theme,me}=raw;
    const members=cards(raw.members,10,member);
    const validRound=phase==='lobby' ? round===0 : phase==='play' ? number(round,1,2) : round===2;
    if (!roleId(id) || !members.length || !number(me,-1,members.length-1) || !number(theme,0,2)
        || !['lobby','play','light','won'].includes(phase)
        || !validRound || members.some(m=>m.step>round)
        || (phase!=='lobby' && !partyReady({members}))) throw invalid(502);
    const party={id,phase,round,theme,me,members};
    const {from}=partyRoute(party);
    return {...party,out:stars(raw.out,from?round:0),incoming:stars(raw.incoming,from?.sent?round:0)};
}

// Public card ids persist across visits. A duel needs the current connection
// id from this room's roster, never a guessed id or a display-name match.
export function visitData(raw,nearby) {
    if (!raw || Array.isArray(raw)) throw invalid(502);
    const people=cards(raw.people,64,row=>{
        const entry=card(row);
        const {friend,buddy,invited,playerId}=row;
        if (!links.includes(friend) || !links.includes(buddy) || typeof row.near!=='boolean'
            || typeof invited!=='boolean' || (row.near && !duetPlayerId(playerId))
            || (row.here!==undefined && typeof row.here!=='boolean')) throw invalid(502);
        const near=row.near && nearby.includes(playerId);
        return {...entry,playerId:near?playerId:'',friend,buddy,near,invited,...(row.here===true?{here:true}:{})};
    });
    const live=people.filter(p=>p.near);
    if (new Set(live.map(p=>p.playerId)).size!==live.length) throw invalid(502);
    const inbox=cards(raw.inbox,8,card);
    let host=null,away=null;
    if (raw.host!==null) {
        const {mine,other,open,lights,guests}=raw.host||{};
        if (![mine,other,open].every(v=>typeof v==='boolean') || !number(lights)) throw invalid(502);
        const {coowner}=raw.host;
        if (coowner!==undefined && (!open || !roleId(coowner))) throw invalid(502);
        host={mine,other,open,lights,guests:cards(guests,8,guest),...flower(raw.host),...(coowner?{coowner}:{})};
    }
    if (raw.away!==null) {
        const {coowner}=raw.away||{};
        if (coowner!==undefined && (!roleId(coowner) || coowner===raw.away.id || raw.away.yard!==undefined)) throw invalid(502);
        away={...guest(raw.away),...visitHome(raw.away),...flower(raw.away),...(coowner?{coowner}:{})};
    }
    const result={people,inbox,host,away};
    if (raw.record!==undefined) {
        const {wins,best}=raw.record||{};
        if (!number(wins,1) || !number(best,3,10)) throw invalid(502);
        result.record={wins,best};
    }
    if (raw.party!==undefined) result.party=partyData(raw.party);
    if (raw.album!==undefined) result.album=visitAlbum(raw.album);
    if (raw.squad!==undefined) result.squad=visitSquad(raw.squad);
    return result;
}

function neighbors(room,position) {
    const distance=p=>position && p.position?Math.hypot(position.x-p.position.x,position.y-p.position.y):Infinity;
    const rows=room.peers.filter(p=>p.id!==room.selfId && duetPlayerId(p.id));
    if (rows.length>16) rows.sort((a,b)=>distance(a)-distance(b));
    return [...new Set(rows.map(p=>p.id))].slice(0,16).sort();
}

export function createIslandVisits() {
    let session=null,data=null,signature='',status='idle',visible=false,busy=false;
    function reset() {
        session=data=null;
        signature='';
        status='idle';
        busy=false;
    }
    function publish(next) {
        const key=JSON.stringify(next);
        if (key!==signature) {signature=key;data=next;}
    }
    function interval(s) {
        const {raid,next}=data?.squad?.harbor??{};
        if ((visible && raid && raid.phase!=='won') || (next?.yes && next.seconds)) return 800;
        if (next?.yes) return 1600;
        const voyage=data?.squad?.voyage;
        if (visible && voyage && (voyage.ready.length || voyage.run && voyage.phase!=='won')) return 800;
        if (data?.party) return visible?1000:8000;
        if (visible) return data?.squad?1250:2500;
        return s.nearby.length || data?.people.length || data?.inbox.length || data?.away
            || data?.host?.open || data?.album || data?.squad?8000:30000;
    }
    async function perform(s,op) {
        const serial=++s.serial;
        function stale() {
            if (session!==s || s.serial!==serial || !s.server.connected
                || s.roles.owner!==s.owner || s.roles.catalog?.activeId!==s.role) return true;
            const room=s.server.duetRoom(ROOM);
            return room?.selfId!==s.selfId || room.instanceId!==s.instanceId;
        }
        try {
            if (stale()) return 'stale';
            const {name,nearby,client}=s;
            if (op.kind==='party' || op.kind==='joinParty') op={...op,look:s.look};
            const fields={name,nearby,op};
            const raw=client ? await client.visit(fields)
                : (await s.server.partnerMail(visitFields(fields))).visits;
            if (stale()) return 'stale';
            const next=visitData(raw,nearby.filter(id=>s.nearby.includes(id)));
            // Unrelated island actions return the newest photograph. Preserve
            // the open page until its next scheduled, photo-specific poll.
            if (s.photo && next.album?.photo.id!==s.photo) {
                const open=data?.album?.photo;
                if (op.kind!=='poll' && next.album && open?.id===s.photo && (open.unread??0)<=next.album.unread)
                    next.album.photo=open;
                else s.photo='';
            }
            publish(next);
            status='ready';
            return 'saved';
        } catch (error) {
            if (stale()) return 'stale';
            if (op?.kind==='poll' && op.photo && [400,403,404,409,410].includes(error?.status)) {
                // This page is no longer available. A stale pointer must not
                // disable visits, or keep requesting the same photo forever.
                s.photo='';
                s.next=0;
                status=data?'ready':'error';
                return 'conflict';
            }
            if (error?.status===409) {
                if (data) status='ready';
                else status='error';
                if (op?.kind!=='poll') s.next=0;
                return 'conflict';
            }
            const unsupported=[404,405,501].includes(error?.status) || (error?.status===400 && op?.kind==='poll');
            status=unsupported?'unavailable':'error';
            if (unsupported || [401,403,410].includes(error?.status)) {data=null;signature='';}
            return 'error';
        } finally {
            if (session===s && s.serial===serial) {
                s.loading=busy=false;
                if (s.next!==0) s.next=s.now+interval(s);
            }
        }
    }
    function poll(s) {
        s.loading=true;
        s.next=Infinity;
        if (!data) status='loading';
        return perform(s,s.photo?{kind:'poll',photo:s.photo}:{kind:'poll'});
    }
    function refresh() {
        const s=session;
        if (!s || busy || s.loading) return;
        return poll(s);
    }
    async function selectPhoto(id) {
        const s=session;
        if (!s) return 'stale';
        if (busy || (id!=='' && !roleId(id))) return 'error';
        s.photo=id;
        // Supersede any earlier poll. A late page cannot steal the selection.
        const result=await poll(s);
        if (session===s && result==='conflict' && !s.photo) await refresh();
        return session===s?result:'stale';
    }
    function clearPhoto(s) {
        if (!s.photo) return;
        s.photo='';
        if (s.loading && !busy) {
            s.serial++;
            s.loading=false;
        }
        s.next=0;
    }
    async function change(op) {
        const s=session;
        if (!s) return 'stale';
        if (busy || !op || op.kind==='poll') return 'error';
        busy=true;
        s.next=Infinity;
        const result=await perform(s,op);
        if (session===s && s.dismissed) {
            s.dismissed=false;
            if (result!=='stale' && op.kind!=='leave') await exit(op.kind);
        }
        return result;
    }
    async function exit(last) {
        const team=data?.squad;
        if (team?.harbor?.visiting) {
            const s=session;
            await change({kind:'homeHarbor',squad:team.id});
            if (!s || s!==session || visible) return;
        }
        if (team?.voyage?.ready.includes(team.members[team.me].id)) {
            const s=session;
            await change({kind:'readySquad',squad:team.id,week:team.week,value:0});
            if (!s || s!==session || visible) return;
        }
        if (data?.away || last==='accept') return change({kind:'leave'});
        const s=session,party=data?.party;
        if (last==='exitParty' || !party || party.me<0 || party.phase==='won') return;
        const result=await change({kind:'exitParty',party:party.id});
        // A simultaneous departure creates a new lobby id. Retry once only
        // if this same owner is still seated there and the panel stayed shut.
        if (result!=='conflict' || session!==s || visible || await refresh()!=='saved') return result;
        const next=data?.party;
        if (session===s && !visible && !data?.away && next?.phase==='lobby' && next.id!==party.id
            && next.members[next.me]?.id===party.members[party.me].id)
            return change({kind:'exitParty',party:next.id});
        return result;
    }
    function dismiss() {
        if (!session) return;
        clearPhoto(session);
        // Admission or joining a celebration can complete after the panel
        // closes. Queue the exit only on the same player and connection.
        if (busy) session.dismissed=true;
        else return exit();
    }
    function tick(ctx,office,now) {
        const server=ctx.gameServerSession,roles=ctx.roleStore;
        const owner=roles?.owner,role=roles?.catalog?.activeId;
        if (ctx.stage!=='world' || ctx.save?.zone!=='camp' || !server?.connected || !server.partnerMail
            || !owner || !role || role==='lobby') {
            if (session) reset();
            return;
        }
        const client=office?.client?.model?.status==='ready'?office.client:null;
        const name=ctx.save.name;
        if (!session || server!==session.server || owner!==session.owner || role!==session.role
            || client!==session.client || name!==session.name) reset();
        if (session) {
            // The world loop sleeps in the background. On return, refresh
            // this signup even if the previous poll only just settled.
            if (data?.squad?.harbor?.next?.yes && now-session.now>1000) session.next=0;
            session.now=now;
            if (now<session.scan && (now<session.next || status==='unavailable')) return;
        }
        const room=server.duetRoom?.(ROOM);
        if (!room || !duetPlayerId(room.selfId) || !displayName(name)) {reset();return;}
        const {selfId,instanceId}=room;
        if (!session || selfId!==session.selfId || instanceId!==session.instanceId) {
            reset();
            session={server,owner,role,roles,name,client,selfId,instanceId,serial:0,next:0,nearby:[],photo:''};
        }
        const s=session;
        s.now=now;
        s.scan=now+250;
        s.look=basicLook(ctx.save);
        const nearby=neighbors(room,ctx.save.position);
        if (nearby.join()!==s.nearby.join()) {
            s.nearby=nearby;
            if (data?.people.some(p=>p.near && !nearby.includes(p.playerId))) publish(visitData(data,nearby));
            // Roster movement must not increase the in-game poll frequency.
            if (!data?.party && !(visible && data?.squad)) s.next=0;
        }
        if (now>=s.next && status!=='unavailable') return refresh();
    }
    return {tick,refresh,selectPhoto,change,dismiss,setVisible(value) {
        if (value && !visible && session) session.next=0;
        const closing=!value && visible;
        visible=!!value;
        if (closing && session && (data?.party || data?.album || data?.squad)) session.next=session.now+interval(session);
        if (!visible && session) clearPhoto(session);
    },get data(){return data;},get status(){return status;},get busy(){return busy;}};
}
