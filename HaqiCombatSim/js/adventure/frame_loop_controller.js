import * as A from '../adventure_core.js';
import {
    syncCareHud,
    syncInteractPrompt,
    syncRewardGlow,
    syncTeachPointer,
    updateLocationLabel as renderLocationLabel,
} from '../views/adventure/view_hud.js';
import { syncBattleFrame } from '../views/adventure/view_battle_layer.js';
import {syncCampSignal} from '../views/adventure/view_camp_lantern.js';
import {islandEncounter} from '../firebird_encounter_core.js';
import {createFirebirdView} from '../views/adventure/view_firebird_trail.js';
import {createFirebirdTrail,routeKey,routeLength} from '../firebird_trail_core.js';
import { measureWorldSpeechHud, syncLiveHost, syncSpectatorBar, syncCompanionBar, syncWelcomeInviteBar } from '../views/adventure/view_open_ring.js';
import * as W from '../adventure_world_core.js';
import {tickCheckin} from '../adventure_checkin_core.js';
import {regionAt} from '../adventure_island_layout_core.js';
import {tickCare} from '../adventure_pets_core.js';
import {pauseBackgroundScene} from '../adventure_scene_pause_core.js';
import {timeScrollCity} from '../adventure_time_scroll_core.js';
import {envelopeBox} from '../roam_note_core.js';
import {campDetour} from '../camp_detour_core.js';
import {learningParams} from '../language_adventure_core.js';
import {localBuffDay} from '../language_daily_buff_core.js';
import {TELEPORT_EFFECT_MS} from '../views/adventure/view_adventure_teleport.js';
import {hanziAnimationActive} from '../hanzi/view_hanzi_animation.js';
import {createCampDuet} from '../social/camp_duet.js';
import {createPartnerPost} from '../social/partner_post.js';
import {createIslandVisits} from '../social/island_visits.js';
import {createCampDuetView} from '../views/adventure/view_camp_duet.js';

export function updateLocationLabel(world,save,hud,destination=null){
    const regionName = world?.layout ? regionAt(world, save.position)?.name || '' : '';
    renderLocationLabel(hud, world, save, regionName, destination);
}

export function stepWorldMovement(nowCtx,nodes,dt,now,languageAdventure,requestHeroPath,tailwind=1){
    let dx=Number(nowCtx.keys.has('right'))-Number(nowCtx.keys.has('left'));
    let dy=Number(nowCtx.keys.has('down'))-Number(nowCtx.keys.has('up'));
    if(!dx&&!dy){
        dx=nowCtx.joystick.x;
        dy=nowCtx.joystick.y;
    }
    if(nowCtx.heldPointer&&(nowCtx.heldPointer.active||now-nowCtx.heldPointer.since>=180)){
        if(!nowCtx.heldPointer.active){
            languageAdventure.close();
            nowCtx.setTalkApproach(null);
        }
        nowCtx.heldPointer.active=true;
        nowCtx.clearMovementPath();
        const rect=nowCtx.heldPointer.bounds??(nowCtx.heldPointer.bounds=nodes.world.getBoundingClientRect());
        const target=nowCtx.renderer.screenToWorld(nowCtx.heldPointer.x-rect.left,nowCtx.heldPointer.y-rect.top);
        const x=target.x-nowCtx.save.position.x;
        const y=target.y-nowCtx.save.position.y;
        const distance=Math.hypot(x,y);
        const travel=W.WALK_SPEED*(nowCtx.save.mountId?nowCtx.assets.content.balanceParams?.adventure?.mountSpeed||1.35:1)*dt;
        if(!dx&&!dy&&distance>6){
            const scale=Math.min(1,(distance-6)/(travel||1));
            dx=(x/distance)*scale;
            dy=(y/distance)*scale;
        }
    }
    if(!dx&&!dy&&nowCtx.path.length){
        const travel=W.WALK_SPEED*(nowCtx.save.mountId?nowCtx.assets.content.balanceParams?.adventure?.mountSpeed||1.35:1)*dt*tailwind;
        const previous=nowCtx.save.position;
        const next=W.followPath(nowCtx.world,nowCtx.save.position,nowCtx.path,travel);
        nowCtx.save.position=next.position;
        nowCtx.setPath(next.path);
        dx=nowCtx.save.position.x-previous.x;
        dy=nowCtx.save.position.y-previous.y;
        nowCtx.setMoving(Math.hypot(dx,dy)>0.01);
        if(next.blocked&&nowCtx.destination)requestHeroPath(nowCtx.destination);
    }else if(dx||dy){
        const length=Math.max(1,Math.hypot(dx,dy));
        const previous=nowCtx.save.position;
        const travel=W.WALK_SPEED*(nowCtx.save.mountId?nowCtx.assets.content.balanceParams?.adventure?.mountSpeed||1.35:1)*dt;
        nowCtx.save.position=W.movePosition(nowCtx.world,nowCtx.save.position,(dx/length)*travel,(dy/length)*travel);
        nowCtx.setMoving(W.distance(previous,nowCtx.save.position)>0.01);
    }
    if(nowCtx.isMoving?nowCtx.isMoving():nowCtx.moving){
        nowCtx.save.facing=Math.abs(dx)>Math.abs(dy)?(dx<0?1:2):dy<0?3:0;
    }
}

export function createFrameLoopController({
    nodes,
    getContext,
    model,
    services,
    persist=services?.persistence?.persist,
    persistRuntime=services?.persistence?.persistRuntime,
    queueCloudSave=services?.persistence?.queueCloudSave,
    paintHud=services?.navigation?.paintHud,
    paintPanel=services?.navigation?.paintPanel,
    tickAnimation,
    toast=services?.feedback?.toast,
    heroNavigation,
    sceneLoading,
    sceneFishing,
    framePacer=services?.runtime?.framePacer,
    adaptiveGraphics=services?.runtime?.adaptiveGraphics,
    gameSettings=services?.runtime?.gameSettings,
    autoSave,
    earth,
    dungeon,
    wordLearning,
    languageAdventure,
    islandSocial,
    petScene,
    localPlay,
    openRing,
    membership,
    battleIntro,
    rewardFeedback,
    rewardRoot,
    perf,
    interact,
    nearbySceneInteraction,
    requestHeroPath,
    liveEncounterTarget,
    trackedDestinationInteraction,
    startFishing,
    starCourier,
    starStroll,
    gardenCompanion,
    echoSpring,
}){
    const duet=createCampDuet(getContext,toast,()=>{
        persist();
        if(getContext().storageWarning)return false;
        queueCloudSave();
        return true;
    },Date.now,()=>dungeon.travel('camp'));
    const post=createPartnerPost();
    const visits=createIslandVisits();
    const duetView=createCampDuetView(duet,post,visits);
    const trailView=createFirebirdView(nodes.hud);
    let trail=createFirebirdTrail(), trailOwner=null;
    let inDuet=false;
    let plazaSpeechHidden=false;
    function trackMovingEncounter(nowCtx=getContext()){
        const dest=nowCtx?.destination;
        if(dest?.kind!=='encounter'||!dest.explicitChallenge||!liveEncounterTarget)return false;
        const live=liveEncounterTarget(nowCtx.world,dest);
        if(!live){nowCtx.clearMovementPath();return false;}
        const shifted=W.distance(dest,live);
        if(nowCtx.path.length){
            if(shifted>28&&W.clearSegment(nowCtx.world,nowCtx.save.position,live)){
                nowCtx.setDestination(live);
                nowCtx.setPath([{x:live.x,y:live.y}]);
                return true;
            }
            return false;
        }
        if(shifted>8&&!heroNavigation?.stats?.()?.pending){
            nowCtx.setDestination(live);
            requestHeroPath(live,route=>{
                const c=getContext();
                if(c.destination?.id!==live.id)return;
                c.setPath(route);
                if(!route.length)c.setDestination(null);
            });
            return true;
        }
        return false;
    }
    function backgroundScenePaused(){
        const ctx=getContext();
        const ringCtrl=typeof openRing==='function'?openRing():openRing;
        return pauseBackgroundScene({
            stage:ctx.stage,
            hidden:document.hidden,
            panel:ctx.panel,
            dialog:ctx.dialog,
            learning:languageAdventure.active,
            conversation:ctx.characterChat.active||!!ctx.secondCharacterChat?.active,
            fullscreen:!!document.fullscreenElement&&!document.fullscreenElement.contains(nodes.world),
            openRingBattle:!!ringCtrl?.isOpenRingBattle?.(ctx.battle),
        });
    }

    function frame(now){
        requestAnimationFrame(frame);
        const ctx=getContext();
        const pacer=typeof framePacer==='object'?framePacer:null;
        const social=islandSocial();
        const pets=petScene();
        const lp=localPlay();
        const hidden=document.hidden||hanziAnimationActive()||wordLearning.wordPractice.active;
        if(hidden)ctx.roam?.tick(now,{hidden:true});
        if(hidden){
            if(echoSpring?.playing) echoSpring.pause();
            // Freeze all background frame work, including local play and battle.
            // Advance clocks so closing the player never replays the suspended interval.
            pacer?.reset();
            ctx.setLastFrame(now);
            ctx.setLastCare(now);
            social.lastFrame=now;
            pets.lastFrame=now;
            ctx.renderer?.pauseFrameMeter?.();
            adaptiveGraphics.suspend(now);
            perf.frame(now,false);
            return;
        }
        if(ctx.stage!=='world'||document.hidden||ctx.panel||ctx.dialog||ctx.keys.size||ctx.joystick.x||ctx.joystick.y||ctx.heldPointer?.active||lp.paused){
            heroNavigation.cancel();
        }
        if(!ctx.renderer||!ctx.save)return;
        if(sceneLoading.update(ctx.world,ctx.save,now,ctx.stage==='world'&&ctx.panel!=='home')){
            // No world simulation or full-scene drawing competes with initial terrain preparation.
            pacer?.reset();
            ctx.setLastFrame(now);
            ctx.setLastCare(now);
            social.lastFrame=now;
            pets.lastFrame=now;
            ctx.renderer.pauseFrameMeter?.();
            adaptiveGraphics.suspend(now);
            perf.frame(now,false);
            return;
        }
        const ringCtrl=typeof openRing==='function'?openRing():openRing;
        const occupied=ctx.stage!=='world'||lp.paused||ctx.panel||ctx.dialog||ctx.encounterStarting||sceneFishing.active
            ||ctx.characterChat.active||ctx.secondCharacterChat?.active||languageAdventure.active||ctx.teleportEffect
            ||starCourier?.playing||starStroll?.playing||ringCtrl?.live?.focused;
        const signal=nodes.hud?.campSignal?.host;
        const readingCamp=signal&&!signal.hidden&&!signal.classList.contains('folded');
        // An explicit link can open Friends over the first camp offer. Wait
        // for dialogs, local multiplayer and active gameplay to finish.
        const canOpenInvite=!(occupied||lp.active||echoSpring?.playing||duet.active||duetView.reading);
        ctx.roam?.tick(now,{hidden:!canOpenInvite||!!readingCamp,canOpenInvite,fishing:!!sceneFishing.active,harvesting:lp.harvesting});
        // Automatic flower gathering can start at a hiding spot. Leave both
        // choices visible so a solo player can move on or finish gathering.
        ctx.wildlife?.tick(!!(occupied||readingCamp||lp.active||echoSpring?.playing||duet.active||duetView.reading));
        echoSpring?.tick(now,occupied||duet.active||duetView.reading);
        const blocked=occupied||lp.active||echoSpring?.playing;
        const island=ctx.save.zone==='fire' && !ctx.save.coopRun && !lp.active && ctx.stage!=='title';
        const owner=island ? ctx.save.seed+':'+ctx.save.name : null;
        if(owner!==trailOwner){
            trailOwner=owner;
            trail=createFirebirdTrail();
            trailView.clear();
        }
        if(blocked||!island)trailView.clear();
        if(!island || ctx.stage!=='world'||!ctx.destination)trail.close();
        duet.tick(now,!!blocked);
        post.tick(ctx,duet.model,now);
        visits.tick(ctx,post,now);
        duetView.sync(nodes.hud,ctx.assets,ctx.save,now,!!blocked);
        if(duet.active || duetView.reading){
            trailView.clear();
            if(!inDuet){
                heroNavigation.cancel();
                ctx.resetMovementInput();
                ctx.clearMovementInput();
                ctx.setMoving(false);
                ctx.setTalkApproach(null);
                ctx.setFishingApproach(null);
                inDuet=true;
            }
            // The duel or mailbox owns the screen. Keep the session and saves live, but do
            // not advance pathfinding, walk-in encounters or the AI party.
            ctx.setLastFrame(now);
            ctx.setLastCare(now);
            social.lastFrame=now;
            pets.lastFrame=now;
            void autoSave.tick();
            return;
        }
        inDuet=false;
        const openRingActive=Boolean(ringCtrl&&((ctx.stage==='battle'&&ringCtrl.isOpenRingBattle?.(ctx.battle))||ringCtrl.renderRingsForFrame?.().length>0));
        const sceneActive=
            ctx.stage==='battle'
                ?Boolean(battleIntro.active||ctx.animation||openRingActive)
                :ctx.stage==='world'
                  &&!ctx.panel
                  &&!ctx.dialog
                  &&!document.hidden
                  &&Boolean(
                      openRingActive
                          ||echoSpring?.playing||ctx.roam?.actor?.moving
                          ||ctx.moving
                          ||ctx.keys.size
                          ||ctx.joystick.x
                          ||ctx.joystick.y
                          ||ctx.path.length
                          ||ctx.destination
                          ||ctx.heldPointer
                          ||lp.moving?.[0]
                          ||lp.moving?.[1]
                          ||lp.gesture
                          ||social.gesture
                          ||ctx.teleportEffect
                          ||sceneFishing.active
                          ||ctx.world?.memoryGathering
                          ||ctx.fishingApproach
                          ||ctx.talkApproach
                          ||ctx.renderer.isAnimating?.(),
                  );
        if(pacer&&!pacer.shouldRender(now,sceneActive))return;
        ctx.hanziIsland?.tick();
        wordLearning.tick();
        const earthFrameStart=perf.enabled?performance.now():0;
        const phasePrefix=ctx.world?.isEarth?'earth-':'island-';
        perf.frame(now,ctx.stage==='world'&&!document.hidden&&!ctx.panel&&!ctx.dialog&&(!pacer||pacer.isActive(now)));
        if(ctx.panel!=='home')lp.pollInput(now);
        if(lp.paused){
            lp.tick(now,0);
            ctx.setLastFrame(now);
            return;
        }
        if(now-ctx.lastLanguageDayCheck>1000){
            ctx.setLastLanguageDayCheck(now);
            if(ctx.save.dailyLanguageBuff&&ctx.save.dailyLanguageBuff.day!==localBuffDay()){
                delete ctx.save.dailyLanguageBuff;
                persist();
                paintHud();
                if(ctx.panel==='learning-mode')paintPanel();
            }
        }
        void autoSave.tick();
        dungeon.dungeonStory.tick();
        battleIntro.tick(now,{paused:document.hidden});
        let scenePaused=ctx.panel==='home'||backgroundScenePaused();
        languageAdventure.tick(now);
        if(ctx.stage==='world'&&ctx.panel!=='home'&&!document.hidden&&now-ctx.lastCare>1000){
            ctx.setLastCare(now);
            setTimeout(()=>{
                const c=getContext();
                if(c.stage!=='world'||c.panel==='home'||!c.save||document.hidden||hanziAnimationActive())return;
                const started=perf.enabled?performance.now():0;
                if(tickCare(c.save,c.assets.content,A.playerSpec(c.save,c.assets.content),Date.now(),true)){
                    persist();
                    queueCloudSave();
                }
                syncCareHud(nodes.hud,nodes.overlay,c.panel,c.save,lp.second,c.assets.content,model(),c.updatePetStatus);
                if(performance.now()-c.lastRuntimeSave>30000)persistRuntime();
                if(started)perf.record(c.world.isEarth?'earth-care':'island-care',performance.now()-started);
            },0);
        }
        if((ctx.stage==='world'||ctx.stage==='battle')&&!document.hidden&&tickCheckin(ctx.save,Date.now(),Math.min(1000,Math.max(0,now-ctx.lastFrame)))){
            persist();
        }
        const dt=Math.min(0.065,(now-ctx.lastFrame)/1000||0);
        ctx.setLastFrame(now);
        ctx.setMoving(false);
        earth.updateFrame(now,dt);
        if(ctx.stage==='world'&&ctx.world.isEarth&&!ctx.panel&&now-ctx.lastTimeCityCheck>400){
            ctx.setLastTimeCityCheck(now);
            const cityId=timeScrollCity(ctx.world,ctx.save)?.id||null;
            if(cityId!==ctx.lastTimeCityId){
                ctx.setLastTimeCityId(cityId);
                paintHud();
            }
        }
        if(ctx.stage==='world'){
            const outing=campDetour(ctx.save);
            if(outing?.step===2&&!outing.paused)ctx.renderer.campToys.syncCrystalProgress(outing.crystals);
        }
        if(ctx.stage==='world')syncTeachPointer(nodes.hud,!!(ctx.destination||ctx.dialog||ctx.panel));
        const nowCtx=getContext();
        if(
            nowCtx.stage==='world'
            &&!lp.leaderBlocked
            &&!nowCtx.panel
            &&!nowCtx.dialog
            &&!languageAdventure.active
            &&!nowCtx.characterChat.active
            &&!nowCtx.secondCharacterChat?.active
        ){
            const pathKey=island&&!blocked&&!nowCtx.keys.size&&!nowCtx.heldPointer&&!nowCtx.joystick.x&&!nowCtx.joystick.y
                ? routeKey(nowCtx.destination) : null;
            if(trail.current?.key!==pathKey)trail.close();
            if(pathKey&&!trail.current&&nowCtx.path.length){
                const origin=nowCtx.save.position;
                const speed=W.WALK_SPEED*(nowCtx.save.mountId?nowCtx.assets.content.balanceParams?.adventure?.mountSpeed||1.35:1);
                const {save,assets,destination,roleEpoch,roleStorage}=nowCtx;
                const chase=destination.kind==='encounter'&&islandEncounter(save,assets.content,destination.id)==='chase';
                const fork=chase&&!save.quests[62103].progress.clawTrail ? choice=>{
                    const current=getContext();
                    // Pet care can replace the save while walking. Validate the
                    // active character, trip and quest, then stage the latest save.
                    if(current.stage!=='world'||current.panel||current.dialog||current.roleEpoch!==roleEpoch||
                       current.roleStorage!==roleStorage||current.encounterStarting||routeKey(current.destination)!==pathKey)return false;
                    const committed=services.feedback.safely(()=>services.persistence.commitSave(
                        next=>A.applyAction(next,assets.content,{type:'gourd-track',choice,encounterId:destination.id}),
                        {paint:'none',mutateInPlace:true}));
                    return !!committed?.result?.changed;
                }:null;
                const lookout=!!(save.firebirdRescue?.scout&&destination.trackedCatalogId&&!destination.rescueKey);
                trail.start(pathKey,origin,routeLength(origin,nowCtx.path),speed,!!destination.rescueKey,destination.firebirdScout,fork,lookout);
            }
            stepWorldMovement(
                {...nowCtx,isMoving:()=>getContext().moving},
                nodes,
                dt,
                now,
                languageAdventure,
                requestHeroPath,
                trail.pace(),
            );
            trail.advance(nowCtx.save.position);
            const cell=nowCtx.world.zone+':'+Math.floor(nowCtx.save.position.x/512)+','+Math.floor(nowCtx.save.position.y/512);
            if(cell!==nowCtx.warmCell){
                nowCtx.setWarmCell(cell);
                void nowCtx.assets.warmNearby?.(nowCtx.world,nowCtx.save);
            }
            W.updateDungeonExploration(nowCtx.world,nowCtx.save);
            W.updateEncounterVisibility(nowCtx.world,nowCtx.save,Date.now());
            const auto=W.takeAutoInteraction(nowCtx.world,nowCtx.save.position,nowCtx.destination);
            if(auto){trail.close(true);interact(auto);}
            else{
                const arrival=trackedDestinationInteraction(nowCtx.destination,82);
                if(arrival){trail.close(true);interact(arrival);}
                else trackMovingEncounter(nowCtx);
            }
            const near=nearbySceneInteraction();
            const locationCtx=getContext();
            updateLocationLabel(locationCtx.world,locationCtx.save,nodes.hud,
                !locationCtx.dialog&&!locationCtx.panel?locationCtx.destination:null);
            syncInteractPrompt(nodes.hud,near,nowCtx.assets.content);
        }
        const fCtx=getContext();
        wordLearning.hanziMemory.tick(
            dt,
            fCtx.stage==='world'
                &&!document.hidden
                &&!fCtx.panel
                &&!fCtx.dialog
                &&!languageAdventure.active
                &&!fCtx.characterChat.active
                &&!fCtx.secondCharacterChat?.active
                &&!lp.paused,
        );
        const rewardEffect=rewardFeedback.tick(now,fCtx.stage==='world'&&!fCtx.panel&&!fCtx.dialog&&!sceneFishing.active);
        if(fCtx.moving||rewardEffect||lp.moving?.[0]||lp.moving?.[1])pacer?.wake(now);
        syncRewardGlow(nodes.hud,rewardRoot);
        if(fCtx.teleportEffect&&(fCtx.stage!=='world'||now-fCtx.teleportEffect.started>=TELEPORT_EFFECT_MS)){
            fCtx.setTeleportEffect(null);
        }
        // Keep the arrival frame covered while startFishing loads its data.
        const fishingTrip=!!fCtx.fishingApproach||sceneFishing.active;
        if(fCtx.fishingApproach){
            if(fCtx.stage!=='world'||document.hidden||fCtx.panel||fCtx.dialog||fCtx.keys.size||fCtx.joystick.x||fCtx.joystick.y||fCtx.heldPointer){
                fCtx.setFishingApproach(null);
            }else if(!fCtx.path.length){
                const spot=fCtx.fishingApproach;
                fCtx.setFishingApproach(null);
                if(W.distance(fCtx.save.position,spot.shore)<24){
                    fCtx.setMoving(false);
                    void startFishing(spot.water,spot.withCompanion);
                }else{
                    toast('没能走到水边，换个位置再试试。');
                }
            }
        }
        if(fCtx.talkApproach){
            if(!languageAdventure.preparedValid(fCtx.talkApproach)||fCtx.panel||fCtx.dialog||fCtx.keys.size||fCtx.joystick.x||fCtx.joystick.y||fCtx.heldPointer||document.hidden){
                fCtx.setTalkApproach(null);
                languageAdventure.close();
            }else if(W.distance(fCtx.save.position,fCtx.talkApproach.npc)<=learningParams(fCtx.assets.content).interactionRange){
                const prepared=fCtx.talkApproach;
                fCtx.setTalkApproach(null);
                fCtx.setPath([]);
                fCtx.setMoving(false);
                languageAdventure.greet(prepared,now);
            }else if(!fCtx.path.length){
                fCtx.setTalkApproach(null);
                toast('这里暂时走不过去，试试旁边的小路。');
            }
        }
        fCtx.characterChat.tick();
        fCtx.secondCharacterChat?.tick();
        earth.tickPractice();
        scenePaused=fCtx.panel==='home'||backgroundScenePaused();
        let earthPhaseStart=earthFrameStart?performance.now():0;
        if(earthFrameStart)perf.record(phasePrefix+'update',earthPhaseStart-earthFrameStart);
        lp.tick(now,dt);
        if(!scenePaused)social.step(Math.min(0.1,(now-(social.lastFrame||now))/1000),{view:fCtx.renderer.viewRect?.(),fishing:sceneFishing.active});
        social.lastFrame=now;
        const onErrand=starCourier?.playing||starStroll?.playing;
        ringCtrl?.live?.tick(now,!!(scenePaused||lp.active||onErrand||sceneFishing.active));
        const firstTeam=ringCtrl?.guidingFirstTeam;
        const guidingLamp = nodes.hud?.campSignal?.scene?.hint && !nodes.hud.campSignal.host.classList.contains('folded');
        // Crossing a sparring circle on the way to an interaction is not a
        // request to join it. Explicit ring clicks still resolve on arrival.
        const approaching = !!(fCtx.destination || fCtx.talkApproach || fCtx.fishingApproach);
        if(!scenePaused)ringCtrl?.tick?.(now,dt,{deferWalkIn:onErrand||firstTeam||approaching||fishingTrip});
        if(earthFrameStart){
            perf.record(phasePrefix+'social-frame',performance.now()-earthPhaseStart);
            earthPhaseStart=performance.now();
        }
        if(fCtx.stage==='world'&&!scenePaused){
            try{
                pets.step(Math.min(0.065,(now-(pets.lastFrame||now))/1000));
            }catch(error){
                if(pets.error!==error.message){
                    toast(error.message);
                    pets.error=error.message;
                }
            }
        }
        pets.lastFrame=now;
        if(earthFrameStart){
            perf.record(phasePrefix+'pet-frame',performance.now()-earthPhaseStart);
            earthPhaseStart=performance.now();
        }
        // One scene gate for battle, cinematic and every blocking UI; retain the last frame.
        adaptiveGraphics.sample(now,{active:fCtx.stage==='world'&&!scenePaused&&(!pacer||pacer.isActive(now)),scene:fCtx.world.layout});
        if(scenePaused)fCtx.renderer.pauseFrameMeter?.();
        const isOpenRingBattle=fCtx.stage==='battle'&&!battleIntro.active&&!!ringCtrl?.isOpenRingBattle?.(fCtx.battle);
        const openRingSpeechEvent=isOpenRingBattle?fCtx.animation?.events[fCtx.animation.index]:null;
        const openRingPresentation=isOpenRingBattle?tickAnimation(now):null;
        const campFocus = syncCampSignal(nodes.hud,fCtx,scenePaused || fCtx.stage !== 'world' ||
            fCtx.panel || fCtx.dialog || lp.active || onErrand || fCtx.moving || fCtx.destination ||
            languageAdventure.active || sceneFishing.active || fCtx.characterChat?.active ||
            ringCtrl?.live?.ring || rewardFeedback.hasPendingItems || fCtx.encounterStarting);
        // Update the docks before measuring them. Opening or closing the hand
        // also changes the camera on this frame, even during a cheer reply.
        if(ringCtrl&&fCtx.stage==='world'&&!fCtx.panel&&!fCtx.dialog){
            const companion=sceneFishing.active?null:ringCtrl.companionUiModel?.();
            const welcome=firstTeam||companion||sceneFishing.active?null:ringCtrl.welcomeInviteUiModel?.();
            const guest=ringCtrl.live?.guestModel();
            const ai=!campFocus&&!firstTeam&&!ringCtrl.live?.ring&&!sceneFishing.active&&!onErrand&&!companion?.chatOpen?ringCtrl.spectateUiModel?.():null;
            syncSpectatorBar(nodes.hud,guest||ai,{
                act:(model,action)=>ringCtrl.live.act(model,action),
                help:(model,action)=>ringCtrl.helpSpectated(model,action),
                cheer:()=>ringCtrl.cheerNearRing(),
                join:id=>ringCtrl.joinSpectated(id),
            });
            syncCompanionBar(nodes.hud,guest||ai?.helping||(firstTeam&&!companion?.chatOpen)?null:companion,{
                toggleChat:force=>ringCtrl.toggleCompanionChat?.(force),
                sendChat:(text,opts)=>ringCtrl.sendCompanionChat?.(text,opts),
                activity:kind=>ringCtrl.runCompanionActivity?.(kind),
            });
            syncWelcomeInviteBar(nodes.hud,guest||ai?.helping?null:welcome,{
                accept:()=>ringCtrl.acceptWelcomeInvite?.(),
                dismiss:()=>ringCtrl.dismissWelcomeInvite?.(),
            });
        }else if(ringCtrl){
            syncSpectatorBar(nodes.hud,null,{});
            syncCompanionBar(nodes.hud,null,{});
            syncWelcomeInviteBar(nodes.hud,null,{});
        }
        let remotePlayers,socialActors;
        // A dialogue pauses the canvas. Refresh once so the last speech bubble
        // cannot remain frozen behind the lower edge of the conversation.
        const hideSpeech=!!ringCtrl?.dialogueCoversPlaza;
        if(!scenePaused||((nodes.world.sceneViewportDirty||hideSpeech!==plazaSpeechHidden)&&!document.hidden)){
            socialActors=echoSpring?.playing?[]:social.actors;
            remotePlayers=fCtx.gameServerSession?.remoteActors(`haqi:${String(fCtx.save?.zone||'camp').slice(0,48)}`)||[];
            if(fCtx.roam?.actor)remotePlayers=[...remotePlayers,fCtx.roam.actor];
            const openRings=(ringCtrl?.renderRingsForFrame?.(openRingPresentation)||[]).map(r =>
                guidingLamp && fCtx.stage==='world' && !r.isPlayerRing && r.bubbles?.length && r !== ringCtrl?.live?.ring ? {...r,bubbles:[]} : r);
            const spectatedRing=ringCtrl?.spectatedRing?.() || null;
            const openRingBubbles=onErrand||sceneFishing.active?[]:ringCtrl?.worldBubbles||[];
            const roam=fCtx.roam?.scene;
            const worldFocus=roam?.note?envelopeBox(roam):null;
            fCtx.renderer.render(fCtx.world,fCtx.save,now,{
                echoSpring:echoSpring?.scene,
                roam,
                remotePlayers,
                localSecond:lp.second,
                localSecondMoving:lp.moving[1],
                localFollowing:lp.following,
                localSecondFollowing:lp.secondFollowing,
                gatheringPets:lp.gatheringPets,
                graphics:adaptiveGraphics.effects(gameSettings.value),
                petScene:fCtx.save.petInstanceVersion===1&&fCtx.stage==='world'?pets:null,
                socialGesture:lp.gesture||social.gesture,
                socialActors,
                inParty:social.team.length>0,
                moving:!scenePaused&&(fCtx.moving||lp.moving[0]),
                path:fCtx.path,
                title:fCtx.stage==='title',
                rewardEffect,
                courierCharm:!scenePaused&&fCtx.stage==='world'?starCourier?.equipped():null,
                teleportEffect:fCtx.teleportEffect,
                fishingPose:sceneFishing.pose(now),
                membership:membership().state,
                motionHidden:scenePaused||fCtx.stage!=='world'||document.hidden,
                hideLocalActors:fCtx.panel==='companion-wordplay',
                monstersPaused:scenePaused||!!(fCtx.panel||fCtx.dialog||languageAdventure.active||fCtx.characterChat.active||fCtx.secondCharacterChat?.active),
                learningGreeting:languageAdventure.greeting,
                openRings,
                openRingFocus:ringCtrl?.cameraFocusForFrame?.()||null,
                openRingBubbles:echoSpring?.playing?[]:openRingBubbles,
                spectatedRing,
                speechHud:fCtx.stage==='world'&&!sceneFishing.active?measureWorldSpeechHud(nodes.hud,openRingBubbles,openRings,spectatedRing,worldFocus):null,
                hideFps:ringCtrl?.cleanHud===true,
                companionBubble:
                    fCtx.stage==='world'&&!fCtx.panel&&!fCtx.dialog&&!languageAdventure.active&&!fCtx.characterChat.active&&!fCtx.secondCharacterChat?.active&&!sceneFishing.active
                        ?languageAdventure.bubble&&languageAdventure.invitation
                        :null,
            });
            echoSpring?.position();
            fCtx.wildlife?.position(now);
            plazaSpeechHidden=hideSpeech;
            nodes.world.sceneViewportDirty=false;
        }
        // The default compact HUD hides the activity menu, not encounters
        // on the route the player is already walking.
        if(island)trailView.sync(trail,fCtx,blocked||scenePaused||!fCtx.destination||fCtx.dialog||fCtx.panel||
            fCtx.encounterStarting||fCtx.stage!=='world');
        if(ringCtrl?.live)syncLiveHost(nodes.battle,ringCtrl.live);
        starCourier?.tick(fCtx,dt,!scenePaused&&!sceneFishing.active);
        const exploring=!lp.active && !starCourier?.playing && !languageAdventure.greeting;
        starStroll?.tick(fCtx,dt,!scenePaused&&!sceneFishing.active,remotePlayers,exploring);
        gardenCompanion?.tick(fCtx,dt,exploring&&!scenePaused&&!sceneFishing.active&&!starStroll?.playing);
        if(earthFrameStart)perf.record(phasePrefix+'draw',performance.now()-earthPhaseStart);
        if(fCtx.stage==='world'&&!scenePaused){
            perf.end('startup');
            perf.end('world-ready');
            perf.end('combat-return');
        }
        if(sceneFishing.active){
            if(fCtx.stage!=='world'||fCtx.panel||fCtx.dialog||fCtx.moving||fCtx.keys.size||fCtx.joystick.x||fCtx.joystick.y||fCtx.heldPointer?.active||document.hidden){
                sceneFishing.stop(false);
            }else{
                const origin=fCtx.renderer.screenToWorld(0,0);
                const unit=fCtx.renderer.screenToWorld(1,1);
                sceneFishing.update(model(),now,p=>({
                    x:(p.x-origin.x)/(unit.x-origin.x),
                    y:(p.y-origin.y)/(unit.y-origin.y),
                }),socialActors?.find(actor=>actor.inParty)?.position);
            }
        }
        if(fCtx.stage==='battle'&&!battleIntro.active){
            const speechEvent=isOpenRingBattle?openRingSpeechEvent:fCtx.animation?.events[fCtx.animation.index];
            const presentation=isOpenRingBattle?openRingPresentation:tickAnimation(now);
            syncBattleFrame({
                battleRoot:nodes.battle,
                renderer:fCtx.renderer,
                battle:fCtx.battle,
                save:fCtx.save,
                content:fCtx.assets.content,
                now,
                presentation,
                speechEvent,
                localActive:lp.active,
                openRingOverlay:ringCtrl?.battleCanvasOverlay?.()||null,
            });
        }
        if(earthFrameStart)perf.record(phasePrefix+'frame-work',performance.now()-earthFrameStart);
    }

    return {
        backgroundScenePaused,
        frame,
        trackMovingEncounter,
    };
}
