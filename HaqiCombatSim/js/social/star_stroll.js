import {distance} from '../adventure_world_core.js';
import {trailLine,TRAIL_LANGUAGES} from '../star_trail_core.js';
import {REQUEST_CARD,RESPONSE_CARD,CHAT_CARD,CARD_LIMIT} from '../star_trail_pair_core.js';
import {answeredStrollRequest,matchesStrollReply,nearbyPartner,strollLine,strollMeetingPoint,strollRequest} from '../star_stroll_core.js';
import {recordWordPractice} from '../learning/language_course.js';
import {languageTreeContext,watchTreeText} from '../learning/language_tree_capture.js';
import {cancelBrowserSpeech,speakBrowserText} from '../learning/browser_speech.js';
import {createStrollView} from '../learning/view_star_stroll.js';
import {createNearbyBubble} from '../learning/view_star_nearby.js';

// An opt-in, walkable presentation of the same island session. Only one
// controller at a time owns its polling, subscriptions and appearance.
export function createStarStroll({canvas,getContext,requestPath,join,preview,toast,sound,makeView=createStrollView}) {
    let game,transfer,island;
    const bubble=preview && createNearbyBubble(canvas,preview);
    const hidden=new Set();

    function valid(g,ctx=getContext()) {
        const learner=languageTreeContext();
        return !!g && game===g && ctx.world===g.world && ctx.roleEpoch===g.roleEpoch
            && learner?.key===g.key && learner?.epoch===g.epoch && ctx.stage==='world';
    }
    function active(g) {
        const ctx=getContext();
        return valid(g,ctx) && !ctx.dialog && !ctx.panel && !g.paused;
    }
    function stop(keep=false) {
        if (!game) return;
        const g=game;
        game=null;
        g.view.dispose();
        if (!keep) g.pair.dispose();
        if (g.path && getContext().path===g.path) getContext().clearMovementPath();
        cancelBrowserSpeech();
    }
    function transferToHunt(g,match) {
        if (!active(g) || g.muted.has(match.peer.id)) {stop();return;}
        transfer={...g.session,match};
        stop(true);
        try {join();}
        finally {
            // If another scene interrupted the handoff, don't keep advertising.
            transfer?.pair.dispose();
            transfer=null;
        }
    }
    function take() {
        const handoff=transfer;
        transfer=null;
        if (!handoff) stop();
        return handoff;
    }
    function start(session) {
        stop();
        const {assets,world,roleEpoch,save}=getContext();
        const learner=languageTreeContext();
        const {resources,language,native,pair,selected}=session;
        const g=game={
            session,pair,world,roleEpoch,language,native,key:learner?.key,epoch:learner?.epoch,selected:session.partner,
            data:resources.data,muted:new Set(),answered:new Map(),stars:0,lastPoll:0,receipt:crypto.randomUUID(),attempt:0,
        };
        const line=(card,locale=language)=>strollLine(g.data,card,locale);
        g.view=makeView(canvas,assets,{...resources,language,native,save,selected,line,
            word:id=>trailLine(g.data,id,language).word},{
            exit:()=>stop(),
            select:id=>{
                if (!active(g) || g.muted.has(id)) return;
                g.selected=id;
                update(g,g.lobby);
            },
            mute:id=>{
                if (!active(g)) return;
                if (g.muted.has(id)) g.muted.delete(id);
                else g.muted.add(id);
                if (g.lobby.invited?.id===id || g.lobby.rows.some(p=>p.id===id && p.profile.trail.phase==='ask')) pair.cancel();
                else update(g,g.lobby);
            },
            invite:(id,key,destination)=>{
                if (!active(g) || g.muted.has(id)) return;
                pair.tick();
                if (active(g)) pair.invite(id,key,{destination});
            },
            cancel:()=>{if (active(g)) pair.cancel();},
            decline:()=>{if (active(g)) pair.cancel();},
            walk:()=>walk(g),
            say:card=>{
                if (!active(g) || !Number.isInteger(card) || card<0 || card>=CARD_LIMIT ||
                    (card>=RESPONSE_CARD && card<CHAT_CARD)) return;
                if (!pair.say(card)) toast('等一下再说吧。');
                else g.view.closeSheet();
            },
            answer:(receipt,id,text)=>answer(g,receipt,id,text),
            listen:card=>{
                if (!active(g)) return;
                if (!speakBrowserText(line(card).text,TRAIL_LANGUAGES[language].voice)) toast('设备暂时无法朗读，可以看文字线索。');
            },
            watch:(node,card)=>watchTreeText(node,{source:'star-stroll',label:'语伴散步',
                text:line(card).text,zh:line(card,'zh').text,locale:language}),
        });
        if (!pair.bind({
            onLobby:lobby=>update(g,lobby),
            onPair:match=>transferToHunt(g,match),
            onLeave:message=>{if (game===g) {stop();toast(message);}},
        })) {stop();return;}
        // Two arrivals often stand on exactly the same spawn tile. Only
        // the player who just opted to walk takes a short step to the side.
        if (session.greeted && g.selected===session.partner) {
            const other=partner(g,getContext());
            if (other && distance(save.position,other.position)<70) walk(g);
        }
    }
    function celebrate(g) {
        g.stars++;
        sound.play('petJoin');
        g.view.celebrate(g.stars);
    }
    function update(g,lobby) {
        if (!valid(g)) return;
        const {rows,invited,badge}=lobby;
        g.lobby=lobby;
        const available=rows.filter(p=>!g.muted.has(p.id));
        const offered=available.find(p=>p.profile.trail.phase==='ask');
        const focus=invited || offered || available.find(p=>p.id===g.selected) || available[0];
        g.selected=focus?.id;
        const remote=focus?.profile.trail;
        const ask=strollRequest(g.data,remote,g.language);
        const request=ask && (g.answered.get(ask.reply.key)||0)<ask.reply.seq ? ask : null;
        if (request?.receipt!==g.request?.receipt) g.mistakes=0;
        g.request=request;
        const token=badge.key+':'+badge.seq;
        if (badge.card>=REQUEST_CARD && badge.card<RESPONSE_CARD && token!==g.lastAsked) {
            g.asked=strollRequest(g.data,badge,g.language);
            g.lastAsked=token;
        }
        if (g.asked?.reply.key!==badge.key) g.asked=null;
        const response=available.find(peer=>answeredStrollRequest(g.asked,peer.profile.trail));
        if (response) {
            g.asked=null;
            celebrate(g);
        }
        g.view.update({...lobby,focus,request,muted:g.muted,stars:g.stars});
    }

    function answer(g,receipt,id,text) {
        if (!active(g)) return;
        g.pair.tick();
        if (!active(g) || !g.request || g.request.receipt!==receipt) return;
        const request=g.request, typed=typeof text==='string';
        if (typed && !text.trim()) return;
        if (typed ? !matchesStrollReply(request,text,g.language) : id!==request.question.id) {
            g.mistakes++;
            g.view.tryAgain(typed ? '再读一次请求，试着写出物品名。' :
                (request.choices.includes(id) ? trailLine(g.data,id,g.language).word+' · '+trailLine(g.data,id,g.native).word+'　再试试！' : '再试试！'));
            return;
        }
        const attempts=g.mistakes+1;
        if (!g.pair.say(request.answer.card,request.reply)) {toast('等一下再说吧。');return;}
        g.answered.set(request.reply.key,request.reply.seq);
        g.view.closeSheet();
        celebrate(g);
        update(g,g.lobby);
        if (!g.key) return;
        void recordWordPractice({
            id:'stroll:'+g.receipt+':'+(++g.attempt),words:[request.answer.word],language:g.language,
            source:'star-stroll',input:typed?'text':'read',attempts,assisted:true,
        },()=>valid(g)).catch(()=>{if(valid(g)) toast('回话已发出，本次练习未能保存。');});
    }
    function partner(g,ctx) {
        if (!g.selected) return null;
        return ctx.gameServerSession?.remoteActors(g.session.zone).find(peer=>peer.id===g.selected);
    }
    function walk(g) {
        if (!active(g)) return;
        const ctx=getContext(),who=partner(g,ctx);
        if (!who) return;
        const origin=ctx.save.position;
        const gap=distance(origin,who.position);
        if (gap>=70 && gap<=165) {toast('已经走到语伴身边啦。');return;}
        const point=strollMeetingPoint(g.world,origin,who.position);
        if (!point) {toast('路被挡住了，试试从旁边绕过去。');return;}
        ctx.setDestination(null);
        ctx.setTalkApproach(null);
        ctx.setFishingApproach(null);
        canvas.focus({preventScroll:true});
        requestPath(point,route=>{
            if (!active(g) || g.selected!==who.id) return;
            if (route.length) {
                g.path=route;
                getContext().setPath(route);
            } else toast('路被挡住了，试试从旁边绕过去。');
        });
    }
    function tick(ctx,dt,visible,actors,allowPreview) {
        const g=game;
        if (island!==ctx.world) {
            island=ctx.world;
            hidden.clear();
        }
        if (bubble && !g && allowPreview && visible && ctx.stage==='world' && !ctx.panel && !ctx.dialog &&
            !ctx.world.isDungeon && !ctx.world.isEarth && actors?.length) {
            bubble.show(nearbyPartner(actors,ctx.save.position,ctx.renderer.worldToScreen,
                canvas.clientWidth,canvas.clientHeight,hidden,bubble.selected));
        } else if (bubble?.selected) bubble.show(null);
        if (!g) return;
        if (!valid(g,ctx) || ctx.panel || ctx.dialog) {stop();return;}
        g.paused=!visible;
        g.view.visible(visible);
        if (!visible) return;
        g.lastPoll-=dt;
        if (g.lastPoll<=0) {
            g.lastPoll=.25;
            g.pair.tick();
            if (game!==g) return;
        }
        const other=actors?.find(p=>p.id===g.selected);
        const screen=p=>ctx.renderer.worldToScreen(p);
        g.view.position(screen(ctx.save.position),other && screen(other.position),canvas.clientWidth,canvas.clientHeight);
    }
    function key(value) {
        if (value!=='escape' || !active(game)) return false;
        if (!game.view.closeSheet()) stop();
        return true;
    }
    return {start,stop,take,tick,key,hideBubble:id=>hidden.add(id),get playing(){return !!game;}};
}
