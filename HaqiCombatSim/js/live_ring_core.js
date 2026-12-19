// Public, short-lived projections. Never accept a deck, stats or arbitrary actions from a peer.
import {OPEN_RING_COMMANDS} from './open_ring_dialogue_core.js';
import {selectableCards, canCast} from './combat_unit_core.js';
import {validTargets} from './combat_arena_core.js';

export const LIVE_RECAP_MS=45000;
const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const outfit = s => typeof s==='string' && /^[a-z0-9_-]{1,32}$/i.test(s) ? s : '';
const token = s => typeof s === 'string' && /^[a-zA-Z0-9_.:-]{1,80}$/.test(s);
const schools = ['fire','ice','storm','life','death','balance'];
const health = ([hp,max]) => integer(hp, max) && max > 0 && integer(max, 100000000);
const label = value => String(value || '伙伴').replace(/[\u0000-\u001f\u202a-\u202e]/g,'').slice(0,10);

// Only the two public actions from the last resolved round. No private hand,
// replay, free-form log or client-supplied card names travel with the badge.
function readResult(row, turn, phase, count) {
    if (!row || !integer(row.turn,10000) || row.turn!==(phase==='pick'?turn-1:turn)
        || !token(row.helper) || !integer(row.seat,count-1) || !row.seat
        || !integer(row.pick,6) || typeof row.auto!=='boolean' || typeof row.name!=='string') return null;
    function readAction(action) {
        if (!Array.isArray(action)) return null;
        const [type,key,target]=action;
        if (['pass','idle','capture'].includes(type)) return [type];
        return ['cast','fizzle'].includes(type) && token(key) && integer(target,count) ? [type,key,target] : null;
    }
    const hero=readAction(row.hero), ally=readAction(row.ally);
    return hero && ally ? {turn:row.turn,helper:row.helper,name:label(row.name),seat:row.seat,
        pick:row.pick,auto:row.auto,hero,ally,...(row.away===true && !row.pick?{away:true}:{})} : null;
}

export function liveRoundResult(battle, turn, events, helper, seat, assist) {
    const {near,far}=battle.sides;
    const units=[...near,...far];
    function action(unit) {
        const event=events.find(e=>e.caster===unit.id && e.sourceType!=='reflection'
            && ['cast','fizzle','pass','capture'].includes(e.type));
        if (!event) return ['idle'];
        if (event.type==='pass') return [event.reason==='pass'?'pass':'idle'];
        if (event.type==='capture') return ['capture'];
        return [event.type,event.card,units.findIndex(u=>u.id===event.target)];
    }
    const actual=battle.lastDecision?.aiPicks?.[near[seat].id];
    const requested=assist?.pick;
    const auto=!!actual && (!requested || actual.seq!==requested.seq
        || actual.key!==requested.key || actual.targetId!==requested.targetId);
    return {turn,helper:helper.id,name:label(helper.profile.name),seat,pick:assist?.index||0,auto,
        hero:action(near[0]),ally:action(near[seat]),...(helper.profile.ring?.away && !assist?{away:true}:{})};
}

export function liveCasterName(result) {
    return result.auto?'AI代选·'+result.name:result.name;
}

export function liveRingBadge(b) {
    if (!b || !token(b.key) || !integer(b.turn, 10000)) return null;
    const {key, turn} = b;
    if (b.host) {
        if (!token(b.host) || !integer(b.pick,6) || (b.rev!==undefined && !integer(b.rev,0x7fffffff))) return null;
        if (b.away===true) return {key,turn,host:b.host,pick:0,away:true};
        return {key,turn,host:b.host,pick:b.pick,...(b.rev?{rev:b.rev}:{}),
            ...(!b.pick && token(b.again)?{again:b.again}:{})};
    }
    const {x,y,enc,near,foe,seat,phase,helper,choices,ack,fx} = b;
    if (!integer(x,100000) || !integer(y,100000) || !token(enc) || !Array.isArray(near)
        || !near.length || near.length>4 || !Array.isArray(foe) || !health(foe)
        || !integer(seat,near.length-1) || !['pick','play','won','lost'].includes(phase)
        || !(helper==='' || token(helper)) || !Array.isArray(choices) || choices.length>6
        || !integer(ack,choices.length)) return null;
    const rows = [];
    for (const row of near) {
        if (!Array.isArray(row) || !health(row) || !integer(row[2],3) || rows.some(r=>r[2]===row[2])
            || typeof row[3]!=='string' || !schools.includes(row[4])) return null;
        rows.push([row[0],row[1],row[2],label(row[3]),row[4],row[5]==='girl'?'girl':'boy',outfit(row[6]),outfit(row[7]),outfit(row[8])]);
    }
    const cards=[];
    for (const row of choices) {
        if (!Array.isArray(row) || !token(row[0]) || !integer(row[1],near.length)) return null;
        cards.push([row[0],row[1]]);
    }
    const cast = Array.isArray(fx) && token(fx[0]) && integer(fx[1],near.length)
        && integer(fx[2],near.length) && integer(fx[3],1000) ? fx.slice(0,4) : null;
    const signal=OPEN_RING_COMMANDS.some(c=>c.id===b.signal)?b.signal:null;
    const ackRev=ack && integer(b.ackRev,0x7fffffff)?b.ackRev:0;
    const result=readResult(b.result,turn,phase,rows.length);
    const badge={key,turn,signal,x,y,enc,near:rows,foe:foe.slice(0,2),seat,phase,helper,choices:cards,ack,ackRev,fx:cast,result};
    // Only the final pair may arrange another fight. The host selects the next
    // encounter locally. An invitation never carries battle specs or rewards.
    if (['won','lost'].includes(phase) && result?.helper===helper && b.after) {
        const id=token(b.after.enc)?b.after.enc:'';
        badge.after={enc:id,ready:!!id && b.after.ready===true};
    }
    if (helper && (phase==='pick' || phase==='play') && token(b.from) && b.from!==key) badge.from=b.from;
    return badge;
}

// One borrowed seat, with the host's actual hand. Offer distinct spells before alternate targets.
export function assistOptions(battle, seat) {
    const ally = battle.sides.near[seat];
    if (!battle.openWorldRing || battle.finished || !seat || !ally?.arenaProfile || ally.hp<=0) return [];
    return ringHandOptions(battle,ally);
}

export function ringHandOptions(battle,ally) {
    if (battle.finished || !ally || ally.hp<=0) return [];
    const first=[], rest=[], seen=new Set();
    for (const {seq,key} of selectableCards(ally)) {
        const card=battle.resolved.cards[key];
        if (!card || !token(key) || seen.has(key) || !canCast(ally,card,battle.resolved)) continue;
        seen.add(key);
        const targets=validTargets(battle,ally,card);
        for (const [i,target] of targets.entries()) (i ? rest : first).push({seq,key,targetId:target.id});
    }
    return [...first,...rest].slice(0,6);
}

export function projectLiveBattle(battle, animation, key, helper='', ack=0, signal=null, {ackRev,result}={}) {
    const ring=battle.openWorldRing, {near,far}=battle.sides;
    const units=[...near,...far];
    const index=id=>units.findIndex(u=>u.id===id);
    const hp=u=>[Math.max(0,Math.round(animation?.hp?.[u.id]??u.hp)),Math.round(u.maxHp)];
    const seats=near.map((u,i)=>i>0 && u.arenaProfile && u.hp>0 ? i : 0).filter(Boolean);
    const seat=(animation && result?.turn===animation.turn && result.seat) || seats[0] || 0;
    const phase=animation?'play':battle.finished?(battle.winner==='near'?'won':'lost'):'pick';
    const choices=phase==='pick' ? assistOptions(battle,seat).map(p=>[p.key,index(p.targetId)]) : [];
    const event=animation?.events?.[animation.index];
    const fx=event?.type==='cast' ? [event.card,index(event.caster),index(event.target||event.caster),animation.index] : null;
    return liveRingBadge({
        key,signal,turn:animation?.turn??battle.turn,x:Math.round(ring.x),y:Math.round(ring.y),enc:ring.encounterId,
        near:near.map((u,i)=>[...hp(u),u.slot??i,label(u.name),u.school,u.arenaProfile?.appearance,u.speciesId,u.arenaProfile?.headId,u.arenaProfile?.bodyId]),
        foe:hp(far[0]),seat,phase,helper,choices,ack:ack<=choices.length?ack:0,ackRev,fx,result,
    });
}

// Rebuild view data only. Resolve monster, spell and pet art from the receiver's own catalog.
export function spectatorRing(host, badge, ctx, helper) {
    const {world,assets}=ctx;
    const encounter=world.encounters.find(e=>e.id===badge.enc);
    const template=encounter && (encounter.monster||assets.content.monsters?.[encounter.monsterId]);
    if (!template || badge.x>world.width || badge.y>world.height) return null;
    const near=badge.near.map(([hp,maxHp,slot,name,school,appearance,speciesId,headId,bodyId],i)=>{
        const player=i===0?host.profile:i===badge.seat?helper:null;
        const pet=speciesId && Object.hasOwn(assets.content.pets||{},speciesId);
        const casting=badge.phase==='play' && i===badge.result?.seat && !badge.result.away;
        return {id:'n'+i,side:'near',slot,hp,maxHp,school,name:casting?liveCasterName(badge.result):player?label(player.name):name,
            arenaProfile:player || (pet?null:{appearance,school,headId,bodyId}),speciesId:pet?speciesId:null};
    });
    const mob={id:'mob',side:'far',slot:0,isMob:true,template,name:template.name,school:template.school,
        hp:badge.foe[0],maxHp:badge.foe[1]};
    const units=[...near,mob];
    const battle={turn:badge.turn,finished:['won','lost'].includes(badge.phase),sides:{near,far:[mob]},
        unitsById:Object.fromEntries(units.map(u=>[u.id,u])),resolved:assets.dataset,monsterTemplates:[template]};
    return {id:'live:'+host.id,live:true,hostId:host.id,helperId:helper && badge.seat ? badge.helper : '',encounterId:encounter.id,
        x:badge.x,y:badge.y,battle,joinable:false,badge,units};
}
