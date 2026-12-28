import {distance,walkable} from '../adventure_world_core.js';
import {trailLanguages} from '../star_trail_core.js';
import {beginEcho,echoBeat,echoScope,echoSign,echoTarget,stepEcho,stepEchoTouches,ECHO_PLACES,ECHO_TIMES} from '../echo_spring_core.js';
import {createEchoVoice} from './echo_spring_phrases.js';
import {isLetter,letterScene} from '../echo_letter_core.js';
import {openSides} from '../echo_side_core.js';
import {currentOffer,localDay,meetingChoice,readBook,saveDiscovery,springMemory,samePromise,sameSign,souvenir} from '../echo_day_core.js';
import {createEchoSpringView} from '../views/adventure/view_echo_spring.js';
import {finishTrail,leaveTrail,readTrails,sameTrail} from '../echo_gift_core.js';

import {afterPaper,letterReady,mailbox,readPaper,samePaper} from '../echo_pocket_core.js';
import {wishIds} from '../echo_wish_core.js';
import {starBeatMs,starCount} from '../echo_pace_core.js';
import {leafSaying} from '../echo_leaf_core.js';
import {crossTouches,crossStop} from '../echo_cross_core.js';
import {teamTouchIds,teamStops} from '../echo_team_core.js';
import {answerMail,afterAnswer,answerPhase} from '../echo_answer_core.js';
import {readMoments,memoryAlbum,momentFrom} from '../echo_memory_core.js';

function frameToys(rows) {
    const left=Math.min(...rows.map(r=>r.x)), right=Math.max(...rows.map(r=>r.x));
    const top=Math.min(...rows.map(r=>r.y-r.size)), bottom=Math.max(...rows.map(r=>r.y));
    return {x:(left+right)/2,y:(top+bottom)/2,width:right-left+302,height:bottom-top+88};
}

export function createEchoSpring({nodes,getContext,services,localPlay,heroNavigation,walkTo,languageAdventure,sceneFishing}) {
    let view;
    const {toast,spellSound}=services?.feedback||{};
    const voice=createEchoVoice({sound:spellSound,toast,current:()=>live()&&playing});
    let scope=null,epoch,world,points,focus,sign,previous=null,s=null,playing=false,visible=false;
    // A casual plan ends with the visit. Saving tomorrow is a separate
    // decision. Only a completed bridge consumes a due appointment.
    let date=null,appointment=null,book=readBook(),memory,calendar='',checkAt=0;
    let paper=readPaper();
    let moments=[];
    const album=()=>memoryAlbum(moments,paper.keepsakes);
    let history=readTrails(),savedTrails=history;
    function keepTrails(next){
        history=next;
        if(memory.storeTrails(next))savedTrails=next;
        else toast('这条小路只能留到离开营地。');
    }
    function syncTrails(){
        const fresh=readTrails(memory.trails());
        if(fresh.guide===savedTrails.guide&&fresh.sun===savedTrails.sun&&fresh.drop===savedTrails.drop&&
            sameTrail(fresh.waiting,savedTrails.waiting))return false;
        history=savedTrails=fresh;
        last='';
        return true;
    }
    const schedule=()=>({...answerMail(paper,calendar),...meetingChoice(date,appointment,calendar),pendingTrail:history.waiting,mail:mailbox(paper,calendar),hasAlbum:!!(moments.length||paper.keepsakes?.length)});
    function ownSign(){
        try{return echoSign(JSON.parse(localStorage.getItem(scope)));}catch{return null;}
    }
    function changedElsewhere(){
        const fresh=ownSign(),pending=dual?null:memory.promise(fresh);
        const letters=readPaper(memory.paper());
        moments=readMoments(memory.moments());
        if(!syncTrails()&&samePaper(letters,paper)&&sameSign(sign,fresh)&&samePromise(appointment,pending))return false;
        if(!sameSign(sign,fresh))date=null;
        sign=fresh;appointment=pending;paper=letters;
        book=memory.book();
        last='';
        return true;
    }
    let dual=false,since=0,stepAt=-Infinity,visiting=false,visitAt=-Infinity,walking=null,walkAt=0,stored=false;
    let last='',ticket=0,lock=0,driver=null,scene=null,entryHidden=false,canOpen=false;
    const pos=(owner=0)=>owner===1&&dual?localPlay().second?.position:getContext().save?.position;
    const nearby=(target,seat=s?.seat||0)=>!target || (!!points?.[target] && !!pos(seat) &&
        distance(pos(seat),points[target])<85 && !(dual&&localPlay().echoFollowing(seat)));
    const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    const waitFor=s=>s.phase==='answerCross'?({open:s.cross.starter!=null?360+starBeatMs*starCount(s.cross.pace)+(s.cross.leaf?1600:0):2100,won:1650,both:1650}[s.stage]||0):ECHO_TIMES[s.phase]||0;
    const ready=now=>!s||s.hand||reduced?.matches||now-since>=waitFor(s);
    const key=(ctx,lp)=>echoScope(lp.active?lp.roleIds:[ctx.roleStore?.catalog.activeId]);
    function live() {
        const ctx=getContext(),lp=localPlay();
        return visible && !document.hidden && ctx.stage==='world' && ctx.world===world && ctx.roleEpoch===epoch &&
            !ctx.panel && !ctx.dialog && !ctx.encounterStarting && !ctx.characterChat?.active && !ctx.secondCharacterChat?.active &&
            !sceneFishing.active && !languageAdventure.active && !lp.paused && !lp.hasPersonal &&
            (!lp.active || (lp.echoHuman&&!lp.echoTeam)) && key(ctx,lp)===scope &&
            ECHO_PLACES.every(id=>ctx.renderer.campToys.rows.includes(points[id]));
    }
    function stop() {
        heroNavigation.cancel();
        const ctx=getContext();
        ctx.resetMovementInput();
        ctx.clearMovementPath();
        ctx.setMoving(false);
        if(dual) localPlay().clearKeys();
        walking=null;
    }
    function hide(pause=true) {
        if(playing) {
            if(world===getContext().world && epoch===getContext().roleEpoch) stop();
            if(pause && s) s={...s,hand:true,covered:true,openBank:false};
        }
        if(!pause) s=null;
        if(visible) {ticket++;voice.stop();view.clear();}
        playing=false;
        scene=null;
        visible=false;
        last='';
    }
    function startWalk(id) {
        const seat=s.seat, point=points[id];
        // Stay on the bank, out of the way of the leaf and the reflection.
        const side=dual&&seat===1?-1:1;
        // The bell flowers stand just in front of the right bank of the
        // stump. Stand below the stump so neither face ends up behind them.
        const banks=id==='fireflies'?(side===1?[[16,78],[7,80],[25,70]]:[[5,-76],[-15,-74],[-49,56]]):
            [[65*side,40]];
        const choices=[...banks,[58*side,0],[0,0]].map(([x,y])=>({x:point.x+x,y:point.y+y}))
            .filter(p=>walkable(world,p.x,p.y));
        // Keep the keyboard shortcut available after returning to camp.
        // When an NPC is nearby the same key belongs to that conversation.
        const goal=id==='fireflies'
            ?choices.find(p=>!world.npcs.some(n=>!n.hidden && distance(p,n)<96))||choices[0]
            :choices[0];
        if(!goal) {toast('这里暂时走不过去。');return;}
        stop();
        if(dual) {
            if(!localPlay().echoWalk(seat,goal)){toast('两个人先在泉边靠拢吧。');return;}
        }else walkTo({x:goal.x,y:goal.y},false);
        walking=id;
        walkAt=performance.now();
        last='';
    }
    function dispatch(action,serial,side) {
        if(ticket!==serial || !live()) return;
        const now=performance.now(),lp=localPlay(),owner=dual?(driver??lp.mouseOwner):(side??s?.seat);
        if(action==='pause'||action==='quit') {hide(action==='pause');return;}
        const seat=playing?s.seat:0;
        if(dual && owner!==seat){toast('轮到另一位了。'+lp.echoKeys(seat));return;}
        // An explicit pause can be followed immediately by tapping resume.
        // The old guard is for turn actions. The fresh entry has its own
        // ticket and can only open the privacy cover, never take the turn.
        const partners=playing&&openSides(s)&&side!==undefined&&side!==s.seat&&
            ['boat','light','warm','cool','readSite','readTrick','traceSide','countTrail','guessFlower','guessWheel','addPower','aimLeft','aimRight','peekPaper','peekMemory','knock','fan','water','shine','seeMark','countRipples','lookTool','lookObject',...teamTouchIds,...crossTouches,'waitHelp','steady','untie','lift','pop','push'].includes(action);
        // A partner can call Wait! as soon as the other hand puts down
        // the boat or lights the path. Never debounce a current veto.
        const stopHelp=(id,i)=>teamStops.includes(id)||s.votes&&s.readyPair.some(Boolean)&&
            wishIds.includes(id)&&wishIds.indexOf(id)!==s.votes[i];
        const stopCross=(id,i)=>crossStop(id)||s.readyPair?.some(Boolean)&&(
            id.startsWith('crossPick-')&&Number(id.at(-1))!==s.votes[i]||
            id.startsWith('crossGuess-')&&Number(id.at(-1))!==s.guesses[i]);
        const veto=playing&&openSides(s)&&(s.phase==='shore'&&action==='say:wait'||
            s.phase==='answerCross'&&(stopCross(action,owner)||action==='touchBoth'&&side.some(stopCross))||
            s.phase==='answerBuild'&&(stopHelp(action,owner)||action==='touchBoth'&&side.some(stopHelp)));
        if(now<lock && !partners && !veto && !(action==='open' && !playing && s?.covered)) return;
        if(action==='open' && !playing) {
            stop();
            if(!s)changedElsewhere();
            s??=beginEcho(Date.now(),previous?1-previous.keeper:sign?1:0,previous,sign);
            if(!dual&&s.phase==='invite')s={...s,...schedule()};
            since=now;
            playing=true;
            last='';
            entryHidden=false;
            ticket++;
            if(!s.hand&&!nearby(echoTarget(s))) startWalk(echoTarget(s));
            return;
        }
        if(!playing||!s) return;
        if(action==='walk' && !walking && echoTarget(s)){startWalk(echoTarget(s));return;}
        if(action==='stop'){stop();last='';return;}
        if(walking) return;
        if(action.startsWith('listen:')){voice.listen(action.slice(7),languages().language);return;}
        if(['giftPath','enterTrail','openBud','roam','another'].includes(action)){
            syncTrails();
            const prior=s.phase==='bridge'&&s.guest?{...s.guest,place:s.place,shape:s.shape,count:s.count}:
                ['invite','noteOpen'].includes(s.phase)?s.pendingTrail:s.returning?s.source:null;
            if(['giftPath','enterTrail','openBud'].includes(action)&&prior&&!sameTrail(prior,history.waiting)){
                hide(false);toast('这份礼物有变化，回营地看看吧。');return;
            }
        }
        const options={near:nearby(echoTarget(s)),ready:ready(now),dual,book,history,seed:Date.now(),paper};
        if(action==='quickHelp'||action==='answers'||action==='writeAnswer'||answerPhase(s)){
            options.today=localDay();
            options.tomorrow=localDay(new Date(),1);
            if(!samePaper(paper,readPaper(memory.paper()))||
                (s.phase==='answerWrite'&&s.writingDay!==options.today&&['sendAnswer','delayAnswer'].includes(action))){
                hide(false);toast('回信或日期变了，回泉边重新看看。');return;
            }
        }
        if(action==='memories'||['crossStart','crossSwap','crossThread','touchBoth'].includes(action))options.album=album();
        if(action==='writeNote')options.moments=readMoments(memory.moments());
        if(['checkNotes','findNote','writeNote','sealNote','stopNote','tearPaper','followPaper'].includes(action)){
            options.today=localDay();
            options.tomorrow=localDay(new Date(),1);
            const writing=action==='writeNote'||action==='sealNote';
            if(!samePaper(paper,readPaper(memory.paper()))||
                (writing&&(s.sendDay!==options.tomorrow||appointment?.day!==s.sendDay||appointment.place!==s.place||
                    !samePromise(appointment,memory.promise(ownSign()))))||
                (action==='findNote'&&paper.notes[owner]?.day>options.today)){
                hide(false);toast('纸包或日期变了，回泉边重新看看。');return;
            }
        }
        if(action==='askDay')options.day=localDay(new Date(),1);
        if(['askDay','keepDay','seal','forget','link','meet','attend'].includes(action)&&changedElsewhere()){
            hide(false);toast('暗号或约定变了，和同伴重新看看吧。');return;
        }
        if(action==='keepDay'&&s.phase==='saveDay'&&!currentOffer(s.day)){
            s={...stepEcho(s,owner,'noDay',options),rolledOver:true};
            ticket++;last='';view.silence();voice.stop();return;
        }
        const next=action==='touchBoth'?stepEchoTouches(s,side,options):stepEcho(s,owner,action,options);
        if(next===s) return;
        ticket++;
        last='';
        const crossing=s.phase==='answerCross'&&next?.phase==='answerCross'&&s.stage!==next.stage&&['won','both'].includes(next.stage);
        const agreed=crossing||s.phase==='answerBuild'&&next?.phase==='answerHelped';
        if(next&&(agreed||['sendAnswer','delayAnswer','unveil'].includes(action)||action==='launchAnswer'&&!s.again)){
            const update=readPaper(afterAnswer(paper,s,next));
            if(!memory.storePaper(update)){toast(agreed?'没能记下这次帮忙，请再试一次。':action==='unveil'?'脚印没能保存，请再试一次。':'回信没能保存，请再试一次。');return;}
            paper=update;
        }
        if(action==='sealNote'||action==='tearPaper'){
            const update=afterPaper(paper,s,next);
            if(memory.storePaper(update))paper=update;
            else if(next.phase!=='pocketOpen'){
                toast('本机没能更新纸包，请再试一次。');return;
            }
        }
        if(action==='forget'){
            if(!memory.change(sign,s.promise,null)){toast('约定没有改动，请重新看看。');return;}
            appointment=null;
            toast(date?'已取消跨日约定，这次仍可赴约。':'已取消这次约定，暗号还在。');
        }
        if(!next) {hide(false);entryHidden=true;return;}
        if(action==='agreeMeet')date=next.date;
        if(action==='askDay')next.replacing=appointment;
        if(action==='keepDay'){
            const goal={place:s.place,day:s.day,shape:s.kept.shape,count:s.kept.count};
            const friend=souvenir(s.nextGuest)||souvenir(book.last);
            if(friend)goal.guest=friend;
            if(!memory.change(sign,s.replacing,goal)){
                toast('没能保存。检查本机存储，或重新打开约定。');return;
            }
            appointment=goal;
        }
        if(action==='link'){
            if(s.arrived&&s.promise){
                next.mail=mailbox(paper,localDay());
                Object.assign(next,answerMail(paper,localDay()));
                if(memory.change(sign,s.promise,null)){
                    appointment=null;
                    if(s.promise.guest)keepTrails(leaveTrail(history,s.promise));
                    next.pendingTrail=history.waiting;
                }
                else toast('本机约定未更新，仍可一起看星桥。');
            }
            date=null;
        }
        if(action==='openBud')keepTrails(finishTrail(history,s.trail));
        const completed=!dual&&momentFrom(s,action);
        if(completed){
            const recent=readMoments(memory.moments());
            moments=[completed,...recent.filter(m=>m.type!==completed.type)];
            if(!memory.storeMoments(moments))toast('本机没有保存这段回忆。');
        }
        if(action==='sun'||action==='drop'){
            book=saveDiscovery(book,next);
            if(!memory.writeBook(book))toast('这页足迹只能留到离开营地。');
        }
        if(action==='seal') {
            const agreed=echoSign({...next,complete:true});
            stored=false;
            try {
                localStorage.setItem(scope,JSON.stringify(agreed));
                if(appointment&&(agreed.shape!==appointment.shape||agreed.count!==appointment.count)){
                    memory.change(sign,appointment,null);
                    appointment=null;
                }
                sign=agreed;stored=true;date=null;
            }catch{ /* The memory is optional. Never block returning to camp. */ }
        }
        if(action==='home') previous={scope,clue:s.clue,flashes:s.flashes,keeper:s.keeper};
        if(action.startsWith('say:')||action==='crossReport'||leafSaying(action)||action==='answer'||action==='touchBoth'&&next.sent&&['answerBuild','answerCross'].includes(s.phase)){
            // Keep the note inside the writer's panel. Only a spoken clue
            // belongs on the map where both players can see it.
            if(next.phase==='compose')view.silence();
            else view.speak(next.sent,languages().language);
        }else{
            view.silence();
            voice.stop();
            if(action==='cancelHelp'&&next.phase==='answerThanks')since=now-ECHO_TIMES.answerThanks;
            else if((s.phase==='answerBuild'||action==='backVisit')&&next.phase==='answerFind')since=now-ECHO_TIMES.answerFind;
            else if(!['seeMemory','closeMemory','compareVisit'].includes(action)&&!(s.phase==='answerReunion'&&next.phase===s.phase&&action==='callChild')&&(s.phase!=='shore'||next.phase!=='shore'||['boat','join','touchBoth'].includes(action))) since=now;
            lock=now+(next.hand||s.hand?450:next.paired&&s.seat!==next.seat?320:180);
            if(['touch','confirm','boat'].includes(action)||(action==='join'&&s.seat!==s.keeper)) spellSound.play('splash',{gain:.55});
            if(['search','light','seal','warm','link','sun','keepDay'].includes(action)||next.phase==='surprise'||(action==='join'&&s.seat===s.keeper)||next.phase==='letter'&&s.phase!=='letter'&&!next.hand) spellSound.play(next.phase==='miss'?'click':'heal',{gain:.45});
            if(['readSite','readTrick','drop'].includes(action))spellSound.play('splash',{gain:.4});
            if(action==='addPower'||action==='openBud'||action==='countTrail')
                spellSound.play(action==='openBud'?'heal':s.trail.gift==='sun'?'click':'splash',{gain:.5});
            if(action==='cool'||action==='touchBoth')spellSound.play('splash',{gain:.55});
        }
        const seekSpring=action==='take'&&s.paired&&!s.covered&&['watch','reeds','compose'].includes(s.phase);
        s=next;
        if((seekSpring||['bells','fireflies','follow','home','attend','joinTour','makeSign','checkClues','enterTrail','takeGift','findNote','visitMemory','readAnswer','againAnswer','go-bells','go-fireflies','go-spring','backGift','readOn','seek-bells','seek-fireflies','seek-spring','backEnding','visitChild','olderChild','earlierPlan','bringChild','backVisit'].includes(action))&&!nearby(echoTarget(s))) startWalk(echoTarget(s));
    }
    function languages() {
        const prefs=(dual&&s?.seat===1?localPlay().second:getContext().save)?.languageLearning;
        return trailLanguages(prefs?.native,prefs?.target);
    }
    function control(owner,action,repeat) {
        if(!playing&&!dual || !live()) return false;
        if(!dual){
            if(!repeat && (action==='back'||action==='settings'))hide();
            else if(!repeat)view.navigate(action);
            return true;
        }
        if(!playing){
            if(action!=='confirm'||owner!==0||repeat||!canOpen)return false;
            driver=owner;
            try{dispatch('open',ticket);}finally{driver=null;}
            return true;
        }
        if(action==='back'||action==='settings'){hide();return true;}
        if(repeat||owner!==s.seat) return true;
        driver=owner;
        try{view.navigate(action);}finally{driver=null;}
        return true;
    }
    function tick(now,blocked) {
        const ctx=getContext(),lp=localPlay();
        const inCamp=ctx.world?.zone==='camp' && ctx.stage==='world' && ctx.assets.dataset?.version!=='teen';
        const id=inCamp && (!lp.active||lp.echoHuman) ? key(ctx,lp) : null;
        if(epoch!==ctx.roleEpoch || scope!==id || world!==ctx.world) {
            hide(false);
            // A detour through a quest should not roll the same two clues
            // again. Remember only a completed route for this role or pair,
            // in memory. Private drafts and unsaved plans end with the visit.
            if(previous&&(epoch!==ctx.roleEpoch||previous.scope!==key(ctx,lp))) previous=null;
            epoch=ctx.roleEpoch;scope=id;world=ctx.world;
            points=null;sign=null;date=null;entryHidden=false;stored=false;visiting=false;visitAt=-Infinity;
            dual=lp.active;
            if(scope)sign=ownSign();
            memory=scope?springMemory(scope,()=>localStorage):null;
            appointment=dual?null:memory?.promise(sign)??null;
            book=memory?.book()??readBook();
            history=savedTrails=readTrails(memory?.trails());
            paper=readPaper(memory?.paper());
            moments=readMoments(memory?.moments());
            calendar=localDay();checkAt=now+1500;
        }
        if(!scope || blocked || lp.paused || lp.hasPersonal || (dual&&lp.echoTeam) || !ctx.assets.campToyArt?.images?.toys) {
            hide();return;
        }
        const rows=ctx.renderer.campToys.rows;
        if(!points || !ECHO_PLACES.every(id=>rows.includes(points[id]))) {
            const toys=ECHO_PLACES.map(id=>rows.find(r=>r.id===id));
            if(toys.some(row=>!row)){hide();return;}
            points=Object.fromEntries(toys.map(r=>[r.id,r]));
            focus=frameToys(toys);
        }
        view??=createEchoSpringView(nodes.world);
        const d=distance(pos(),points.spring);
        if(ctx.moving||lp.moving[0]) stepAt=now;
        if(!visiting && (d<180||distance(pos(),points.fireflies)<126)){
            visiting=true;visitAt=now;
        }else if(visiting&&d>285&&distance(pos(),points.fireflies)>205){
            visiting=false;entryHidden=false;
        }
        visible=true;
        if(!dual&&now>=checkAt){
            checkAt=now+1500;
            const day=localDay(),refresh=(!s||s.phase==='invite'||s.phase==='noteDesk'||s.phase==='answerDesk')&&changedElsewhere();
            if(day!==calendar||refresh){
                calendar=day;
                if(s?.phase==='invite')s={...s,kept:sign,...schedule()};
                if(s?.phase==='answerDesk')s={...s,crossCount:0,crossPending:0,...answerMail(paper,day),sent:null,speaker:null};
                if(s?.phase==='noteDesk'){
                    const sendDay=appointment&&appointment.place===s.place&&appointment.day===s.sendDay&&currentOffer(s.sendDay)?s.sendDay:null;
                    s={...s,sendDay,mail:mailbox(paper,day),sent:null,speaker:null};
                    view.silence();voice.stop();
                }
                last='';
            }
        }
        const near=nearby('spring',0);
        if(!playing) {
            const beacon=nodes.hud.campSignal;
            const folded=!beacon || beacon.host.classList.contains('folded');
            // A return visit can end at either hiding spot, outside the
            // spring radius. Keep the old sign reachable there as well.
            const bySign=!!sign && ['fireflies','bells'].some(place=>distance(pos(),points[place])<108);
            const invite=!!s || bySign || d<230 || (folded && d<610 && (date||appointment||history.waiting||schedule().answerDue||letterReady(schedule())||!entryHidden) && !ctx.destination && !ctx.moving && !ctx.path.length);
            canOpen=invite && (near || !ctx.world.npcs.some(n=>!n.hidden && distance(pos(),n)<90));
            const stamp=['entry',invite,near,!!s,!!sign,canOpen,date].join('/');
            if(stamp!==last) {
                last=stamp;
                const current=++ticket;
                if(invite) view.entry({resume:!!s,returning:!!sign,near,dual,...schedule(),keys:dual&&canOpen?lp.echoKeys(0):''},action=>dispatch(action,current));
                else view.clear();
            }
            scene={beat:sign?(visiting&&now-visitAt<4200?'revisit':'memory'):'idle',...sign,near,stepAt,since:visitAt};
            return;
        }
        if(walking) {
            const dt=now-walkAt;
            if((dt>350 && !ctx.moving&&!ctx.path.length&&!lp.moving[s.seat]&&!heroNavigation.stats().pending) || dt>9000){
                const reached=nearby(walking);
                stop();since=now;
                if(!reached) toast('再走近一点试试。');
            }
        }
        const target=echoTarget(s),close=nearby(target),played=ready(now),{language,native}=languages();
        const stamp=['play',close,played,language,native,walking].join('/');
        if(last!==stamp) {
            last=stamp;
            const current=++ticket;
            const names=dual?[ctx.save.name,lp.second.name]:['一号','二号'];
            view.render({s,names,dual,keys:dual?lp.echoKeys(s.seat):'',near:close,target,arriving:!!walking,lang:language,native,sign,played,stored,book,appointment},(action,side)=>dispatch(action,current,side));
        }
        const beat=walking||!close?'seek':echoBeat(s);
        scene={...((s.hand&&s.paired)||['noteDesk','noteFold','noteSign','noteStamp','answerWrite','answerPin','answerSent','answerDesk'].includes(s.phase)?{}:isLetter(s)?letterScene(s):s),landmark:s.hand?null:target,beat,near,stepAt,since,focus:d<265?focus:null};
        if(scene.focus&&openSides(s)&&played&&close&&!walking)scene.focus={...focus,together:true};
        if(sign && s.phase==='invite' && !s.hand && !walking && close){
            Object.assign(scene,sign,{beat:'revisit'});
        }
    }
    function position() {
        if(!scene || !visible) return;
        const {renderer}=getContext();
        const screen=(id,x,y)=>renderer.worldToScreen({x:points[id].x+x,y:points[id].y+y});
        if(!playing){
            const p=screen('spring',0,-112);
            view.position(p.y>83&&p.y<nodes.world.clientHeight-106&&p.x>106&&p.x<nodes.world.clientWidth-106?p:null);
        }else if(!s.hand){
            if(s.sent) view.aimSpeech(renderer.worldToScreen({...pos(s.seat),y:pos(s.seat).y-115}),s.speaker);
            if(['seek','miss','plan','route'].includes(s.phase))view.moveMarks({fireflies:screen('fireflies',-78,-42),bells:screen('bells',76,-35)});
            if(['compose','find'].includes(s.phase))view.moveMarks({fireflies:screen('fireflies',-78,-75),bells:screen('bells',78,-74)});
            if(['hide','peek','empty'].includes(s.phase))view.moveMarks({left:screen(s.place,-100,-24),right:screen(s.place,100,-24)});
        }
    }
    return {tick,position,control,pause:()=>hide(),get playing(){return playing;},get scene(){return scene;}};
}
