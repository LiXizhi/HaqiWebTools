import {addressedTo, compareTrailRounds, nextTrailRoute, suggestedTrail, trailBadge,
    TRAIL_GREETINGS, REQUEST_CARD, RESPONSE_CARD, CHAT_CARD} from '../star_trail_pair_core.js';
import {hashSeed} from '../rng_core.js';

// Both clients wear a short-lived public emblem on the current island. Pairing
// requires a specific invitation and acceptance, with fresh keys on each visit.
export function createTrailPair({server, roomId, language, route, onLobby, onPair, onUpdate, onLeave,
    makeKey = () => crypto.randomUUID().replaceAll('-','').slice(0,12), now = Date.now}) {
    const first = server?.trailRoom(roomId);
    if (!first) return null;
    const {selfId, instanceId} = first;
    let badge, peers = [], last = '', nextSay = 0, active = false, disposed = false, seat = 0;
    const wear = () => !disposed && server.wearTrail(roomId,selfId,badge);
    const other = () => peers.find(p => p.id === badge.to && p.profile.trail.key === badge.other);
    function reopen(message='') {
        active = false;
        badge = {v:1,phase:'open',key:makeKey(),language,route,say:0,seq:0,chat:1};
        wear();
        lobby(message);
    }
    function available() {
        return peers.filter(p => p.profile.trail.phase === 'open'
            || (p.profile.trail.phase === 'ask' && addressedTo(p.profile.trail,selfId,badge.key)));
    }
    function lobby(message='') {
        const rows = available();
        last = JSON.stringify(rows.map(p=>[p.id,p.profile.trail]));
        onLobby({rows, invited:other(), instanceId, message, badge});
    }
    function begin(peer, localSeat, round=0) {
        active = true;
        seat = localSeat;
        nextSay=0;
        const nextRoute=round ? nextTrailRoute(badge.route) : seat ? peer.profile.trail.route : badge.route;
        badge = {v:1,key:badge.key,language,seq:0,say:0, phase:'duo', to:peer.id, other:peer.profile.trail.key,
            route:nextRoute, moves:'', round};
        wear();
        const keys=seat ? badge.other + badge.key : badge.key + badge.other;
        const seed = hashSeed(round ? keys+':'+round : keys);
        onPair({seat, seed, peer, route:badge.route});
    }
    function leave(message) {
        dispose();
        onLeave(message);
    }
    function tick() {
        if (disposed) return;
        const room = server.trailRoom(roomId);
        if (!room || room.selfId !== selfId || room.instanceId !== instanceId) {
            leave('连接已改变。可以重新寻找语伴。');
            return;
        }
        peers = snapshot(room.peers);
        if (badge.phase === 'open') {
            const rows = available();
            if (last !== JSON.stringify(rows.map(p=>[p.id,p.profile.trail]))) lobby();
            return;
        }
        const partner = other(), remote = partner?.profile.trail;
        if (!partner) {
            if (active) leave('语伴已经离开。本次寻宝结束。');
            else reopen('对方已离开或取消邀请。');
            return;
        }
        if (active) {
            if (remote.phase === 'ask' && seat === 1 && addressedTo(remote,selfId,badge.key)) return;
            if (remote.phase !== 'duo' || !addressedTo(remote,selfId,badge.key)) {
                leave('对方结束了寻宝。');
                return;
            }
            const stage=compareTrailRounds(badge,remote);
            if (stage==='wait') return;
            if (stage==='next') {begin(partner,1-seat,badge.round+1);return;}
            if (stage==='end') {leave('本局寻宝已结束。');return;}
            onUpdate(remote, badge.moves);
        } else if (addressedTo(remote,selfId,badge.key)) {
            if (remote.phase === 'duo' && remote.route === badge.route) begin(partner,0);
            // Simultaneous explicit invitations count as two willing players.
            else if (remote.phase === 'ask' && selfId > partner.id) begin(partner,1);
        } else if (remote.phase !== 'open') reopen('对方已与其他人组队。');
    }
    function invite(id,key,{usePeerRoute=false,destination}={}) {
        if (disposed || badge.phase !== 'open') return;
        const peer = peers.find(p=>p.id===id && p.profile.trail.key===key);
        if (!peer) return;
        const remote = peer.profile.trail;
        if (destination!==undefined && suggestedTrail(remote)?.route!==destination) return;
        if (remote.phase === 'ask' && addressedTo(remote,selfId,badge.key)) begin(peer,1);
        else if (remote.phase === 'open') {
            const route=destination??(usePeerRoute?remote.route:badge.route);
            badge={...badge,phase:'ask',route,to:id,other:key,moves:''};
            wear();
            lobby();
        }
    }
    function say(index,reply) {
        if (disposed || !Number.isInteger(index) || now()<nextSay) return false;
        const extended=index>=TRAIL_GREETINGS.length;
        const say=extended ? (index>=CHAT_CARD ? 0 : index>=RESPONSE_CARD ? 6 : index>=REQUEST_CARD ? 3 : 0) : index;
        const next=trailBadge({...badge,say,seq:badge.seq+1,card:extended?index:undefined,reply});
        if (!next || !server.wearTrail(roomId,selfId,next)) return false;
        nextSay=now()+1200;
        badge=next;
        if (!active) lobby();
        return true;
    }
    function append(token, letterStep) {
        if (!active || disposed || badge.moves.length>=9 || !/^[0-5+]$/.test(token)) return;
        badge={...badge,moves:badge.moves+token};
        if (token==='+' && Number.isInteger(letterStep) && letterStep>=0 && letterStep<6) {
            badge.letters=(badge.letters||0) | (1<<letterStep);
        }
        wear();
    }
    function rematch() {
        if (!active || disposed || badge.moves.length!==9) return null;
        const peer=other()?.profile.trail;
        if (peer?.round!==badge.round || peer.moves!==badge.moves) return null;
        return {route:nextTrailRoute(badge.route),ready:!!badge.ready,partnerReady:!!peer.ready};
    }
    function ready() {
        if (!rematch() || badge.ready) return false;
        const next=trailBadge({...badge,ready:true});
        if (!next || !server.wearTrail(roomId,selfId,next)) return false;
        badge=next;
        return true;
    }
    function dispose() {
        if (disposed) return;
        disposed=true;
        server.wearTrail(roomId,selfId,null);
    }
    // A live avatar's appearance is replaced in place by the room. Keep
    // invitations pinned to the key visible when the player tapped.
    function snapshot(rows) {
        return rows.map(peer=>({...peer,profile:{...peer.profile}}));
    }
    function bind(handlers) {
        if (disposed) return false;
        ({onLobby,onPair,onUpdate,onLeave}=handlers);
        if (!active) lobby();
        return true;
    }
    peers=snapshot(first.peers);
    reopen();
    return {tick, invite, say, append, dispose, bind, rematch, ready, cancel:()=>{if (!active && !disposed) reopen();}};
}
