import {OPEN_RING_COMMANDS,resolveOpenRingLanguage,ringCommandHint} from '../open_ring_dialogue_core.js';
import {fill,tr} from '../locale_runtime.js';
import {LIVE_RECAP_MS,assistOptions,liveCasterName,liveRoundResult,projectLiveBattle,spectatorRing} from '../live_ring_core.js';
import {openRingParams,openRingSupportsWorld} from '../open_ring_core.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const shortName=profile=>String(profile?.name||'伙伴').slice(0,8);
const phaseLabel={play:'施法中',pick:'选牌中',won:'胜利！',lost:'战斗结束'};

function roundSummary(result, units, cards, notice='') {
    if (!result) return null;
    const name=i=>i===result.seat?(result.away?tr('AI 伙伴'):result.name)
        :i===units.length-1?tr(shortName(units[i])):shortName(units[i]);
    function action([type,key,target]) {
        if (type==='idle') return tr('未出手');
        if (type==='pass') return tr('跳过');
        if (type==='capture') return tr('尝试捕获');
        const spell=Object.hasOwn(cards,key)?cards[key].name:null;
        return tr(spell||'法术')+' → '+name(target)+(type==='fizzle'?tr('（失误）'):'');
    }
    const who=result.away?fill('{name}暂离 · AI 伙伴',{name:result.name}).text
        :result.auto?result.name+tr('（AI 代选）'):result.name;
    const ally=result.pick && result.ally[0]==='idle'?tr('选牌已收到，未出手'):action(result.ally);
    return {
        hero:fill('第 {turn} 回合',{turn:result.turn}).text+' · '+name(0)+' · '+action(result.hero),
        ally:who+' · '+ally,
        notice:notice || (result.auto && result.pick?tr('选牌已失效，AI 接手'):''),
    };
}

function missedChoice(result, input, choice) {
    return !result.away && input.pick!==result.pick && choice ? tr(result.pick?'换牌没赶上':'选牌没赶上')+' · '+choice : '';
}

function nextEnemy(ctx,id) {
    const enc=ctx.world.encounters.find(e=>e.id===id);
    return enc && (enc.monster||ctx.assets.content.monsters?.[enc.monsterId])?.name;
}

function recapModel(ctx,b,summary,name,id,ready,invited) {
    const enemy=nextEnemy(ctx,id);
    const title=fill(b.phase==='won'?'和{name}一起赢得胜利！':'和{name}的战斗结束了',{name}).text;
    const hint=!enemy?'本次助战结束，下次再约！'
        :ready?fill('等{name}回应 · {enemy}',{name,enemy}).text
        :invited?fill('{name}邀你一起挑战{enemy}',{name,enemy}).text
        :fill('下一场 · {enemy}',{enemy}).text;
    const {lang}=resolveOpenRingLanguage(ctx.save);
    const invite={en:'One more game?',ja:'もう一回やろう？',ko:'한 판 더 할까?'};
    const signal=enemy && invited && !ready?invite[lang]||null:null;
    return {key:b.key,turn:b.turn,title,hint,signal,summary,options:[],
        recap:true,again:enemy && !ready?(invited?'接受邀请':'再约一局'):'',
        leave:!enemy?'回到岛上':ready?'取消邀请':invited?'婉拒':'回到岛上'};
}

const RESERVE_MS=12000;

export function createLiveRing(getContext, toast, {planNext,startNext}={}) {
    let session=null, host=null, request=null, ring=null, next=0, collapsed='', cast=null;
    let revision=0;
    const roomId=ctx=>'haqi:'+String(ctx.save?.zone||'camp').slice(0,48);
    function send(badge) {
        if (session) session.server.wearRing(session.room,session.id,badge);
    }
    function reset() {
        if (host || request) send(null);
        session=host=request=ring=cast=null;
        collapsed='';
        next=0;
    }
    // A newer reversal can undo an earlier late change, including after
    // playback. Never let a stale revision reintroduce the old warning.
    function updateNotice(input) {
        const result=host.result;
        if (!result || result.away || !input?.pick || input.turn!==result.turn || (input.rev||0)<host.lastRev) return;
        const choice=host.choices[input.pick-1];
        if (!choice) return;
        host.lastRev=input.rev||0;
        host.notice=missedChoice(result,input,choice);
    }
    function publish(ctx, room, radius, locking=false) {
        const {battle,animation}=ctx;
        if (!animation) host.caster=null;
        const anchor=battle.openWorldRing;
        const nearby=room.peers.filter(p=>{
            const b=p.profile.ring;
            return b.host===room.selfId && b.key===host.key && dist(anchor,p.position)<=radius
                && (!host.reserved || p.id===host.reserved.id);
        });
        const applicants=nearby.filter(p=>!p.profile.ring.away);
        // A mid-cast arrival can spectate now and take the next decision.
        // Never credit them with a spell that was already resolved by the AI.
        const incumbent=applicants.find(p=>p.id===host.helper?.id);
        // Only the returning teammate or reserved player can rejoin
        // between the last visual tick and the host locking this turn.
        const entrant=locking && !host.reserved?applicants.find(p=>p.id===host.away?.id):applicants[0];
        const helper=incumbent || (!animation && !battle.finished ? entrant : undefined);
        // The previous occupant may still receive the result, but has no
        // seat, card or priority over a new arrival. Never adopt a spectator.
        const previousId=host.helper?.id || host.away?.id;
        host.away=helper?null:nearby.find(p=>p.id===previousId && p.profile.ring.away);
        if (helper?.id!==host.helper?.id) {
            if (helper) toast?.(shortName(helper.profile)+' 加入了法阵，等队友选牌或直接行动。');
            else if (host.away && !battle.finished) toast?.(fill('{name}暂离，AI 先帮忙出牌。',{name:shortName(host.away.profile)}).text);
            else if (!battle.finished) toast?.('队友已离阵，AI 继续出牌。');
        }
        if (helper) host.reserved=null;
        host.helper=helper;
        const input=helper?.profile.ring;
        const ack=input?.turn===battle.turn && !animation && !battle.finished?input.pick:0;
        const signal=host.signal?.turn===(animation?.turn??battle.turn)?host.signal.id:null;
        const result=host.result;
        if (result && result.helper===helper?.id) updateNotice(input);
        publishFrame(battle,animation,ack,signal,input?.rev);
    }
    function publishFrame(battle,animation,ack=0,signal=null,ackRev=0) {
        const helper=host.helper?.id || host.reserved?.id;
        host.badge=projectLiveBattle(battle,animation,host.key,helper,ack,signal,{ackRev,result:host.result});
        if (host.reserved && host.badge) host.badge.from=host.reserved.from;
        send(host.badge);
    }
    // Return through the usual settlement first. Re-project even if the host
    // collected before the last animation frame could publish a victory.
    function afterBattle(ctx,room,radius,now) {
        const {battle,key,result}=host;
        const peer=room.peers.find(p=>p.id===result?.helper);
        const input=peer?.profile.ring;
        const anchor=battle.openWorldRing;
        if (!battle.finished || !result || input?.host!==room.selfId || input.key!==key
            || dist(anchor,peer.position)>radius || dist(anchor,ctx.save.position)>radius
            || (host.post && now>=host.post.until)) {
            if (host.post && !host.post.hidden) toast?.('本次助战已结束，下次再约！');
            host=null;
            send(null);
            return;
        }
        if (!host.post) {
            host.caster=null;
            host.badge=projectLiveBattle(battle,null,key,peer.id,0,null,{result});
            host.post={until:now+LIVE_RECAP_MS,enc:planNext?.(battle)||'',ready:false};
        }
        const post=host.post;
        updateNotice(input);
        post.invited=!!post.enc && input.again===post.enc && input.turn===host.badge.turn;
        if (post.ready && post.invited && !ctx.panel && !ctx.dialog && !ctx.encounterStarting) {
            const started=startNext?.(battle,post.enc);
            if (started?.openWorldRing && started!==battle && started.openWorldRing.encounterId===post.enc) {
                host={battle:started,key:crypto.randomUUID(),reserved:{id:peer.id,name:result.name,from:key,until:now+RESERVE_MS}};
                publish(getContext(),room,radius);
                return;
            }
            post.enc='';
            post.ready=post.invited=false;
            toast?.('没能开启下一场，先回岛休息吧。');
        }
        send({...host.badge,after:{enc:post.enc,ready:post.ready}});
    }
    function watch(ctx,room,radius,now) {
        const nearby=room.peers.filter(p=>!p.profile.ring.host
            && (!p.profile.ring.after || (p.id===request?.host && p.profile.ring.helper===room.selfId))
            && dist(p.profile.ring,ctx.save.position)<=radius
            && dist(p.profile.ring,p.position)<=radius)
            .sort((a,b)=>dist(a.profile.ring,ctx.save.position)-dist(b.profile.ring,ctx.save.position));
        const leader=nearby.find(p=>p.id===request?.host || p.id===ring?.hostId)||nearby[0];
        const b=leader?.profile.ring;
        if (request?.again && leader?.id===request.host && b.from===request.key
            && b.helper===room.selfId && b.enc===request.again) {
            request={host:leader.id,key:b.key,turn:b.turn,pick:0};
            toast?.('已为你留好助战席。');
        }
        if (request && (leader?.id!==request.host || b.key!==request.key || (b.helper && b.helper!==room.selfId))) {
            toast?.(b?.helper && b.key===request.key?'这席已有队友，你可以继续观战。':'本次助战已结束。');
            request=null;
            send(null);
        }
        if (!leader) {ring=null;collapsed='';return;}
        // During the handoff, the host may already have played the first
        // turn with the AI. Do not put the returning player on that cast.
        const waiting=b.from && b.phase==='play';
        const mine=!!request && b.helper===room.selfId && !waiting;
        const helper=waiting?null:mine?ctx.save:room.peers.find(p=>p.id===b.helper && p.profile.ring.host===leader.id && p.profile.ring.key===b.key)?.profile;
        const previous=ring;
        ring=spectatorRing(leader,b,ctx,helper);
        if (!ring) {reset();return;}
        const params=openRingParams(ctx.assets.content);
        Object.assign(ring,{rx:params.ringRx,ry:params.ringRy,mine:mine && !!b.seat});
        if (b.signal && b.phase==='pick') {
            const cmd=OPEN_RING_COMMANDS.find(c=>c.id===b.signal);
            const {lang}=resolveOpenRingLanguage(ctx.save);
            ring.bubbles=[{unitId:'n0',school:ring.units[0].school,text:cmd[lang],hint:ringCommandHint(cmd,lang,tr),until:now+900}];
        }
        if (request) {
            // Keep the last intent until a result arrives, even if the presence
            // update skips the entire animation and goes straight to next turn.
            const result=b.result;
            if (mine && result?.helper===room.selfId) {
                if (previous?.badge.key===b.key && previous.badge.result?.turn===result.turn) ring.notice=previous.notice;
                if (request.turn===result.turn && request.pick) ring.notice=missedChoice(result,request,request.choice);
            }
            if (request.turn!==b.turn || (request.again && b.after?.enc!==request.again)) request={host:leader.id,key:b.key,turn:b.turn,pick:0};
            // Heartbeats may have released this seat while rendering was
            // suspended. Resuming must not silently replay a card or a vote.
            const missedTurn=result?.away && result.helper===room.selfId && result.turn===request.turn;
            if ((request.pick && missedTurn) || (room.inputExpired && (request.pick || request.again))) {
                request={host:leader.id,key:b.key,turn:b.turn,pick:0,reselect:!!request.pick};
            }
            send(request);
        }
        const fx=b.fx;
        if (fx && Object.hasOwn(ctx.assets.dataset.cards,fx[0])) {
            const id=[b.key,b.turn,fx[3]].join(':');
            if (cast?.id!==id) cast={id,start:now,event:{type:'cast',card:fx[0],caster:ring.units[fx[1]].id,target:ring.units[fx[2]].id}};
        } else if (cast && !cast.id.startsWith(b.key+':')) cast=null;
    }
    function tick(now,blocked=false) {
        if (cast && ring) {
            const progress=(now-cast.start)/1050;
            ring.presentation=progress<1?{event:cast.event,progress}:null;
        }
        if (now<next && !blocked) return;
        const ctx=getContext(), server=ctx.gameServerSession;
        const room=blocked?null:server?.ringRoom?.(roomId(ctx));
        if (!room || !ctx.save || !openRingSupportsWorld(ctx.world) || ctx.save.coopRun
            || (ctx.stage!=='world' && !(ctx.stage==='battle' && ctx.battle?.openWorldRing))) {
            if (session) reset();
            return;
        }
        if (session?.id!==room.selfId || session.instance!==room.instanceId || session.room!==roomId(ctx)) {
            reset();
            session={id:room.selfId,instance:room.instanceId,room:roomId(ctx),server};
        }
        next=now+180;
        const params=openRingParams(ctx.assets.content);
        if (!params.enabled) {reset();return;}
        const radius=params.spectateRadius*1.6;
        if (ctx.stage==='battle') {
            if (request || (host && host.battle!==ctx.battle)) {send(null);request=host=null;}
            ring=null;
            if (host?.reserved && (host.reserved.until<=now || (ctx.battle.finished && !ctx.animation))) host.reserved=null;
            if (host) publish(ctx,room,radius);
        } else if (host) {
            afterBattle(ctx,room,radius,now);
            if (host?.post?.hidden) watch(ctx,room,radius,now);
        } else {
            watch(ctx,room,radius,now);
        }
    }
    function toggle() {
        const {stage,battle}=getContext();
        if (!session || stage!=='battle' || !battle?.openWorldRing || battle.sides.far.length!==1 || battle.finished) return;
        if (host) {send(null);host=null;}
        else {
            host={key:crypto.randomUUID(),battle};
            toast?.('同岛玩家可以观战，一人可接手 AI 席位。再次点击收起。');
        }
        next=0;
    }
    function assist(battle) {
        if ((!host?.helper && !host?.away && !host?.reserved) || host.battle!==battle) return null;
        // Consume arrivals since the last visual tick. Never wait on the network.
        const ctx=getContext(),room=session.server.ringRoom(session.room);
        if (!room || room.selfId!==session.id || room.instanceId!==session.instance || roomId(ctx)!==session.room) {
            reset();
            return null;
        }
        publish(ctx,room,openRingParams(ctx.assets.content).spectateRadius*1.6,true);
        const b=host.badge;
        if (!b?.ack || b.phase!=='pick' || b.turn!==battle.turn) return null;
        const pick=assistOptions(battle,b.seat)[b.ack-1];
        return pick?{id:battle.sides.near[b.seat].id,turn:b.turn,index:b.ack,pick}:null;
    }
    function hostChoice([key,i],cards) {
        const {near,far}=host.battle.sides;
        const target=i===host.badge.seat?host.helper.profile:i===host.badge.near.length?far[0]:near[i];
        return tr(cards[key]?.name||key)+' → '+(target===far[0]?tr(shortName(target)):shortName(target));
    }
    function resolved(battle, turn, events, assist) {
        if (!host || host.battle!==battle) return;
        const seat=host.badge?.seat;
        const teammate=host.helper || host.away;
        host.result=seat && teammate?liveRoundResult(battle,turn,events,teammate,seat,assist):null;
        host.notice='';
        host.lastRev=host.helper?.profile.ring.rev||0;
        host.caster=null;
        if (host.result && host.helper) {
            const cards=getContext().assets.dataset.cards;
            const {profile,id}=host.helper;
            // Keep the original caster through playback, even after a departure.
            host.caster={id:battle.sides.near[seat].id,peerId:id,profile:{...profile,name:liveCasterName(host.result)}};
            host.choices=host.badge.choices.map(choice=>hostChoice(choice,cards));
        }
        // A frame can be the last one before the tab is suspended. Replace
        // the live hand at resolution, then the cast when rewards appear.
        if (host.result) publishFrame(battle,getContext().animation);
        next=0;
    }
    function playbackEnded(battle) {
        if (host?.battle!==battle || !battle.finished || !host.result || host.post) return;
        host.caster=null;
        publishFrame(battle,null);
    }
    function hostModel() {
        const {stage,battle,animation,assets}=getContext();
        if (!session || stage!=='battle' || !battle?.openWorldRing) return null;
        if (battle.sides.far.length!==1) return null;
        const summary=host?.battle===battle && host.result
            ?roundSummary(host.result,[...battle.sides.near,...battle.sides.far],assets.dataset.cards,host.notice):null;
        if (battle.finished || animation) return summary?{summary,finished:battle.finished && !animation}:null;
        if (!host) return {label:'开放助战'};
        if (host.reserved) return {active:true,label:'收起',status:fill('等{name}入阵 · 现在行动由 AI 代选',{name:host.reserved.name}).text};
        if (!host.helper) return {active:true,label:'同岛可加入 · 收起',summary};
        const b=host.badge,name=shortName(host.helper.profile);
        const choice=b?.turn===battle.turn && b.choices[b.ack-1];
        const status=choice?'已收到 '+name+' · '+hostChoice(choice,assets.dataset.cards)
            :name+(b?.choices.length?' 选牌中 · 现在行动由 AI 代选':' 暂无可用牌');
        return {active:true,label:'收起',status,summary};
    }
    function guestModel() {
        const ctx=getContext();
        if (host?.post && !host.post.hidden && ctx.stage==='world') {
            const {post,badge,result,battle}=host;
            const summary=roundSummary(result,[...battle.sides.near,...battle.sides.far],ctx.assets.dataset.cards,host.notice);
            return recapModel(ctx,badge,summary,result.name,post.enc,post.ready,post.invited);
        }
        if (!ring || collapsed===ring.badge.key) return null;
        const b=ring.badge, {assets}=getContext();
        const opts=b.choices.map(([key,i])=>{
            const card=Object.hasOwn(assets.dataset.cards,key)?assets.dataset.cards[key]:null;
            const target=ring.units[i];
            return card ? tr(card.name||key)+' → '+(target.isMob?tr(target.name):target.name) : '';
        });
        const me=request && b.helper===session?.id;
        if (me && b.after) {
            const summary=roundSummary(b.result,ring.units,assets.dataset.cards,ring.notice);
            return recapModel(ctx,b,summary,ring.units[0].name,b.after.enc,!!request.again,b.after.ready);
        }
        const pick=me && b.phase==='pick'?request.pick:0;
        const pending=!!pick && (b.ack!==pick || b.ackRev!==request.rev);
        let hint='接手一个 AI 席位 · 奖励归阵主';
        if (ring.battle.finished) {
            const waiting=request && b.result?.helper===session.id && b.phase==='won' && ctx.world.zone==='camp';
            hint=waiting?fill('想再约？等{name}收奖回岛。',{name:ring.units[0].name}).text:'本场已结束';
        } else if (request && !me) hint=b.phase==='play'?'已申请，施法结束后入阵':'正在踏入法阵…';
        else if (me) {
            if (b.phase==='play' && b.from) hint='本回合由 AI 出牌，等待入阵';
            else if (b.phase==='play') hint=b.result?'':'阵主已行动';
            else if (!b.seat) hint='等待伙伴入阵';
            else if (!opts.length) hint='暂无可用牌，AI 会协助过牌';
            else if (!pick && request.reselect) hint='刚才的选择已过期，请重新选牌。';
            else if (!pick) hint='阵主随时可行动，出手前收到才算';
            else if (!pending) hint='阵主已收到 · '+opts[pick-1];
            else if (b.ack) hint='换牌待确认 · 上次收到 '+opts[b.ack-1];
            else hint='等待确认 · 以阵主行动前收到的牌为准';
        }
        else if (b.helper) hint='助战席已有队友';
        else if (!b.seat) hint='暂无可接手的 AI 席位';
        return {key:b.key,turn:b.turn,title:ring.units[0].name+' · '+fill('第 {turn} 回合',{turn:b.turn}).text+' · '+tr(phaseLabel[b.phase]),
            hint,signal:ring.bubbles?.[0]?.text,options:me?opts:[],pick,pending,
            summary:roundSummary(b.result,ring.units,assets.dataset.cards,ring.notice),
            joined:!!request,joinable:!!b.seat && !request && !b.helper && !ring.battle.finished};
    }
    function act(model,action) {
        if (!model) return;
        if (model.recap && host?.post && host.key===model.key && !host.post.hidden) {
            const post=host.post;
            if (action==='again' && post.enc) post.ready=true;
            else if (action==='leave') {
                // Keep the result available for a briefly suspended teammate.
                post.enc='';
                post.ready=false;
                post.hidden=true;
            }
            next=0;
            return;
        }
        const b=ring?.badge;
        if (!b || b.key!==model.key || b.turn!==model.turn) return;
        if (model.recap && b.after && request && action==='again' && b.after.enc) {
            request={host:ring.hostId,key:b.key,turn:b.turn,pick:0,again:b.after.enc};
        } else if (action==='close' || (model.recap && action==='leave')) {collapsed=b.key;request=null;}
        else if (action==='leave') request=null;
        else if (action==='join' && b.seat && !b.helper && !ring.battle.finished) {
            if (host?.post?.hidden) host=null;
            getContext().clearMovementInput?.();
            request={host:ring.hostId,key:b.key,turn:b.turn,pick:0};
        } else if (request && b.helper===session.id && b.phase==='pick' && b.choices[action-1] && action!==request.pick) {
            request={...request,pick:action,rev:++revision,choice:model.options[action-1]};
        }
        send(request);
    }
    return {tick,toggle,reset,assist,resolved,playbackEnded,hostModel,guestModel,act,
        signal(battle,id){
            if (host && host.battle===battle) {
                host.signal={id,turn:battle.turn};
                next=0;
            }
        },
        hasResult(battle){return host?.battle===battle && !!host?.result;},
        reveal(){collapsed='';},
        get ring(){return ring?.badge.after?null:ring;},
        get focused(){return !!request || !!(host?.post && !host.post.hidden);},
        get pilot(){
            if (host?.post) return null;
            if (host?.caster) return host.caster;
            const seat=host?.badge?.seat;
            if (!seat || !host.helper) return null;
            return {id:host.battle.sides.near[seat].id,peerId:host.helper.id,profile:host.helper.profile};
        },
    };
}
