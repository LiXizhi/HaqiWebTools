import {actDuet,duetBadge,duetModel,duetPlayerId,inviteDuet,projectDuet,receiveDuet} from '../camp_duet_core.js';
import {tr} from '../locale_runtime.js';
import {createCampPartner} from './camp_partner.js';
import {islandFor} from '../adventure_world_map_core.js';

const ROOM='haqi:camp', RADIUS=480, INVITE_MS=35000, LEAVE_MS=2500;
const nameOf=profile=>String(profile.name||'').replace(/[\u0000-\u001f\u202a-\u202e]/g,'').trim().slice(0,16)||tr('伙伴');

function player(id,profile) {
    const {appearance,school,headId,bodyId}=profile;
    return {id,name:nameOf(profile),appearance,school,headId,bodyId};
}

function nearby(room,position,partner) {
    if (!position) return [];
    const peers=[];
    for (const peer of room.peers) {
        const {id,profile,position:at}=peer;
        if (!duetPlayerId(id) || id===room.selfId || !at || !profile || profile.trail || profile.ring) continue;
        const distance=Math.hypot(position.x-at.x,position.y-at.y);
        if (distance<=RADIUS || partner.matches(id)) peers.push({id,distance,profile,badge:duetBadge(profile.duet)});
    }
    return peers.sort((a,b)=>a.distance-b.distance);
}

function candidates(peers) {
    const rows=peers.filter(p=>!p.badge || p.badge.phase==='leave').map(p=>({id:p.id,name:nameOf(p.profile)}));
    const counts=new Map();
    for (const row of rows) counts.set(row.name,(counts.get(row.name)||0)+1);
    const seen=new Map();
    for (const row of rows) {
        if (counts.get(row.name)>1) {
            const ordinal=(seen.get(row.name)||0)+1;
            seen.set(row.name,ordinal);
            row.name+=' '+ordinal;
        }
    }
    return rows.length?{phase:'nearby',candidates:rows}:null;
}

// Each visit has a new invitation key. Never resume a session from an
// appearance alone, even when reconnecting with the same character id.
export function createCampDuet(getContext,toast,saveChange,clock,goCamp) {
    const partner=createCampPartner(getContext,saveChange,clock);
    let presentation=null;
    let session=null,state=null,model=null,peers=[],deadline=0,paired=false;
    let now=0,nextCheck=0,leaving=null;
    const retired=new Set();
    const wear=badge=>session.server.wearDuet(ROOM,session.selfId,badge);
    const active=()=>!!state && state.phase!=='invited' && state.phase!=='inviting';

    function retire() {
        if (!state) return;
        retired.add(state.key);
        if (retired.size>128) retired.delete(retired.values().next().value);
        state=model=null;
        paired=false;
    }
    function reset() {
        partner.reset();
        presentation=null;
        if (session && (state || leaving)) wear(null);
        retire();
        session=model=leaving=null;
        peers=[];
        nextCheck=0;
    }
    function leave(message='',notify=false) {
        if (notify) {
            const {key,players,me}=state;
            leaving={badge:{v:1,key,to:players[1-me].id,phase:'leave'},until:now+LEAVE_MS};
        }
        retire();
        if (message) toast?.(message);
    }
    function update(next) {
        if (next===state) return;
        state=next;
        model=duetModel(next);
    }
    function invite(ctx,peer,me,key) {
        const players=[player(session.selfId,ctx.save),player(peer.id,peer.profile)];
        if (me===1) players.reverse();
        if (players[0].name===players[1].name) {
            players[0].name+='①';
            players[1].name+='②';
        }
        deadline=now+INVITE_MS;
        leaving=null;
        update(inviteDuet(key,players,me,me===0 ? partner.reunion(peer.id) : !!peer.badge?.reunion));
    }
    function publish() {
        if (leaving && now>=leaving.until) leaving=null;
        const badge=state?projectDuet(state):leaving?.badge || null;
        if (wear(badge)===false) {reset();return false;}
        return true;
    }

    function receive(ctx) {
        const peer=peers.find(p=>p.id===state.players[1-state.me].id);
        if (!peer) return leave('伙伴已离开附近，回营地再约吧。');
        const badge=peer.badge;
        if (!paired && now>=deadline) return leave('邀请已过期，可以重新邀请。',true);
        if (state.phase==='inviting' && badge?.key!==state.key) {
            if (!badge || badge.phase==='leave') return;
            if (badge.phase==='ask' && badge.to===session.selfId) {
                // Crossed requests: keep one offer, still require acceptance.
                if (session.selfId>peer.id && !retired.has(badge.key)) {
                    retire();
                    invite(ctx,peer,1,badge.key);
                }
                return;
            }
            return leave('伙伴正在另一支队伍中。');
        }
        if (!badge || badge.to!==session.selfId || badge.key!==state.key || badge.phase==='leave') {
            return leave(active()?'伙伴已离开，双人破阵结束。'
                :state.phase==='inviting'?'伙伴这次没有加入。':'对方已取消邀请。');
        }
        if (badge.phase==='play' && state.phase!=='invited') {
            update(receiveDuet(state,badge));
            if (active()) paired=true;
        } else if (state.phase==='invited' && badge.phase!=='ask') {
            leave('邀请已失效。');
        }
    }

    function poll(ctx) {
        const server=ctx.gameServerSession;
        const room=ctx.stage==='world' && ctx.save?.zone==='camp' && server?.duetRoom?.(ROOM);
        if (!room || !duetPlayerId(room.selfId) || room.inputExpired) {
            if (active()) toast?.('连接已中断，请重新邀请伙伴。');
            reset();
            if (ctx.stage==='world' && ctx.save?.campPartner && !ctx.save.pendingEncounter
                && ((ctx.save.zone==='camp' && server?.state?.connected===false)
                    || (goCamp && ctx.save.zone!=='camp' && islandFor(ctx.save.zone)))) {
                const preview=partner.decorate(null);
                presentation=model=preview;
            }
            return;
        }
        const {selfId,instanceId}=room;
        if (!session || server!==session.server || selfId!==session.selfId || instanceId!==session.instanceId) {
            reset();
            session={server,selfId,instanceId};
        }
        partner.observe(session,room,now);
        peers=nearby(room,ctx.save.position,partner);
        if (state) receive(ctx);
        else {
            const offer=peers.find(({id,badge})=>badge?.phase==='ask' && badge.to===selfId && !retired.has(badge.key)
                && (!badge.reunion || partner.matches(id)));
            if (offer) invite(ctx,offer,1,offer.badge.key);
        }
        if (!state) model=candidates(peers);
        else if (!model) model=duetModel(state);
        refresh();
    }
    function refresh() {
        partner.sync(state,peers);
        presentation=partner.decorate(model);
        if (presentation && !state) model=presentation;
        return publish();
    }

    function tick(at,blocked=false) {
        now=at;
        const ctx=getContext();
        if (blocked) {
            // A menu may hide an incoming invitation. Do not silently decline
            // it or extend its deadline. Recheck the room on the first frame back.
            if (state?.phase==='invited' && ctx.stage==='world' && ctx.save?.zone==='camp'
                && session.server===ctx.gameServerSession) {
                model=presentation=null;
                nextCheck=0;
            } else reset();
            return;
        }
        if ((session && (ctx.stage!=='world' || ctx.save?.zone!=='camp' || ctx.gameServerSession!==session.server))
            || at>=nextCheck) {
            poll(ctx);
            nextCheck=at+100;
        } else if (state || leaving) publish();
    }
    function act(action,value) {
        if (!model) return false;
        // Recheck expiry and the intended recipient before handling a click
        // queued while drawing was suspended or the room changed.
        const before=model,previous=session,ctx=getContext();
        poll(ctx);
        if (!model || previous!==session || before.key!==model.key || before.game!==model.game || before.turn!==model.turn) return false;
        if (action==='camp' && model.partner?.away && goCamp) {void goCamp();return true;}
        if (['forget','meet'].includes(action)) {
            if (state || !partner.act(action,value)) return false;
            if (action==='forget') {model=candidates(peers);if(session)refresh();else presentation=null;}
            return true;
        }
        if (action==='invite' && model.phase==='nearby') {
            if (!model.candidates.some(p=>p.id===value)) return false;
            const peer=peers.find(p=>p.id===value);
            const key=Array.from(crypto.getRandomValues(new Uint8Array(8)),byte=>byte.toString(16).padStart(2,'0')).join('');
            invite(ctx,peer,0,key);
        } else if (!state) return false;
        else if (action==='leave') {
            leave('',true);
            model=candidates(peers);
        } else if (['plan','slot','back','agree','pass'].includes(action)) {
            if (!partner.act(action,value)) return false;
        } else {
            if (action==='next' && partner.busy) return false;
            if (action==='pick' && (value==='0' || value==='1')) value=Number(value);
            const next=actDuet(state,action,value);
            if (next===state) return false;
            update(next);
        }
        const published=refresh();
        // A player can tap "play again" before the next one-second heartbeat.
        // Send this optional reaction while it still belongs to the finished game.
        if (published && action==='cheer') session.server.tick?.();
        return published;
    }
    return {tick,act,get model(){return presentation;},get active(){return active();},reset};
}
