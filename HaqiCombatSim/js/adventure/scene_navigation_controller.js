import * as A from '../adventure_core.js';
import * as P from '../combat_pve_core.js';
import {captureCompanionGuide} from '../views/adventure/view_companion_guide.js';
import { showCompanionPlayReply } from '../views/adventure/view_hud.js';
import * as W from '../adventure_world_core.js';
import {catalogQuestsForNpc,catalogTalksForNpc} from '../adventure_catalog_quests_core.js';
import {dungeonFor} from '../adventure_dungeons_core.js';
import {isOcean} from '../adventure_fishing_core.js';
import {fishingSpot} from '../adventure_fishing_spot_core.js';
import {monsterInteractionTargets,monsterScenePositions} from '../adventure_monster_motion_core.js';
import {campDetour,campDetourGoal} from '../camp_detour_core.js';
import {forestCommissionAvailable} from '../forest_commission_core.js';
import {islandPuzzleForLandmark,islandPuzzleStatus} from '../island_puzzles_core.js';
import {learningParams} from '../language_adventure_core.js';
import {openingJourneyActive,openingJourneyScene,openingJourneyTarget} from '../opening_journey_core.js';
import {createSaveCommitter} from '../adventure_reward_persistence.js';

export function createSceneNavigationController({
    nodes,
    getContext,
    model,
    services,
    close=services?.navigation?.close,
    openPanel=services?.navigation?.openPanel,
    persist=services?.persistence?.persist,
    commitSave=services?.persistence?.commitSave,
    queueCloudSave=services?.persistence?.queueCloudSave,
    saveLocal=services?.persistence?.saveLocal,
    paintHud=services?.navigation?.paintHud,
    paintDialogue=services?.navigation?.paintDialogue,
    paintBattle=services?.navigation?.paintBattle,
    startQuestTalk,
    tryLanguageScene,
    performAction,
    toast=services?.feedback?.toast,
    safely=services?.feedback?.safely,
    heroNavigation,
    sceneFishing,
    framePacer=services?.runtime?.framePacer,
    adaptiveGraphics=services?.runtime?.adaptiveGraphics,
    gameSettings=services?.runtime?.gameSettings,
    spellSound=services?.feedback?.spellSound,
    earth,
    dungeon,
    opening,
    wordLearning,
    languageTasks,
    languageAdventure,
    islandSocial,
    petScene,
    localPlay,
    openRing,
    membership,
    battleIntro,
    perf,
    onInteract,
    onMovementIntent=()=>{},
    beginEncounter=A.beginEncounter,
    restorePveBattle=P.restorePveBattle,
}){
    const saveCommitter=commitSave?{commitSave}:createSaveCommitter({getContext,saveLocal,queueCloudSave});
    let encounterEntryTicket=0,invitationTicket=0;
    function interact(target){
        const ctx=getContext();
        const lp=localPlay();
        if(ctx.stage!=='world'||!target||lp.paused||ctx.encounterStarting)return;
        heroNavigation.cancel();
        ctx.clearMovementPath();
        ctx.keys.clear();
        if(target.kind==='wildlife'){
            if(!lp.active)ctx.wildlife?.arrive(target);
            return;
        }
        if(target.kind==='camp-toy'){
            const outing=campDetour(ctx.save);
            if(outing?.step===2&&!outing.paused)ctx.renderer.campToys.syncCrystalProgress(outing.crystals);
            const planned=ctx.renderer.campToys.planInteraction(target,performance.now());
            const response=planned?.response;
            if(response){
                if(campDetourGoal(ctx.save)?.id===target.id){
                    const result=performAction({type:'camp-detour',step:'touch',id:target.id},{campToy:target});
                    if(result===false)return;
                    nodes.hud.guideOpen=false;
                    paintHud();
                    response.line=campDetour(ctx.save)?.step===3?'抓宠符文到手！':campDetourGoal(ctx.save)?.text||response.line;
                }
                planned.commit();
                spellSound.play(response.sound,{rate:response.rate,gain:response.gain??1});
                if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&adaptiveGraphics.effects(gameSettings.value).particles){
                    ctx.renderer.interactionFeedback.particles.emit(response.point.x,response.point.y,performance.now(),{count:response.count});
                }
                showCompanionPlayReply(nodes.hud,response.line);
            }
            return;
        }
        if(target.kind!=='encounter')persist();
        if(
            !lp.active
            &&ctx.save.zone==='camp'
            &&openingJourneyActive(ctx.save)
            &&target.kind==='npc'
            &&(target.id===openingJourneyTarget(ctx.save)?.id||target.id===36201)
        ){
            opening.openOpeningJourney();
            return;
        }
        if(!lp.active&&forestCommissionAvailable(ctx.save)&&(target.forestSite||target.forestCommission)){
            openPanel('forest-commission');
            return;
        }
        if(!lp.active&&target.forgeSite){
            openPanel('equipment',{tab:'hunt'});
            return;
        }
        if(lp.interceptNpc(target))return;
        if(!(ctx.save.zone==='camp'&&openingJourneyActive(ctx.save))&&tryLanguageScene(target))return;
        if(ctx.world.isCityDungeon&&target.cityHotspot){
            dungeon.openCityHotspot(target);
            return;
        }
        if(target.kind==='landmark'&&target.cityDungeon){
            void dungeon.loadAndEnterCityDungeon(target.dungeonId,target.cityFallback);
            return;
        }
        if(target.kind==='npc'&&target.earthNpc){
            void earth.openEarthNpc(target);
            return;
        }
        if(target.kind==='npc'){
            if((target.id===36205||target.name==='法斯特船长')&&!target.questDialogue&&!(ctx.save.zone==='camp'&&ctx.save.languageLearning?.enabled)){
                const here=catalogQuestsForNpc(ctx.save,ctx.assets.content,target.id,A.catalogStatSnapshot(ctx.save,ctx.assets.content));
                if(!here.accept.length&&!here.claim.length&&!catalogTalksForNpc(ctx.save,ctx.assets.content,target.id).length){
                    openPanel('worldmap');
                    return;
                }
            }
            close();
            ctx.setDialog({
                npcId:target.id,
                npc:target,
                questDialogue:target.questDialogue===true,
                fromQuestTracking:target.questDialogue===true,
            });
            const talk=target.questDialogue&&A.pendingQuestTalk(ctx.save,A.currentQuest(ctx.save,ctx.assets.content),target.id);
            if(talk)startQuestTalk(talk);
            else paintDialogue();
        }
        if(target.kind==='portal'&&(target.id===ctx.world.entrancePortal?.id||!ctx.world.portal.hidden)){
            if(target.id===ctx.world.portal.id&&dungeon.openSparkRescue?.())return;
            if(dungeonFor(ctx.assets.content,ctx.save.zone))dungeon.exitDungeon();
            else openPanel('worldmap');
        }
        if(target.kind==='landmark'&&target.dungeonId){
            dungeon.openJourney(target.dungeonId);
            return;
        }
        if(target.kind==='landmark'){
            const puzzle=islandPuzzleForLandmark(ctx.save.zone,target.name);
            if(puzzle&&!lp.active){
                const st=islandPuzzleStatus(ctx.save,puzzle);
                if(st?.unlocked){
                    openPanel('island-puzzle',{puzzleId:puzzle.id});
                    return;
                }
                if(st?.lockReason){
                    toast('{name}：{reason}',{name:target.name,reason:st.lockReason});
                    return;
                }
            }
            toast('{name}：{description}',{name:target.name,description:target.description});
        }
        if(target.kind==='encounter'){
            const ticket=++encounterEntryTicket;
            const startStorage=ctx.roleStorage,startEpoch=ctx.roleEpoch;
            const startRole=ctx.roleStore.catalog.activeId,startOwner=ctx.roleStore.owner;
            const identityLive=()=>{
                const c=getContext();
                return ticket===encounterEntryTicket&&c.roleStorage===startStorage&&c.roleEpoch===startEpoch
                    &&c.roleStore.catalog.activeId===startRole&&c.roleStore.owner===startOwner;
            };
            if(target.ambientRing){
                ctx.clearMovementInput?.();
                ctx.resetMovementInput?.();
                ctx.setDestination?.(null);
            }
            safely(async()=>{
                if(!identityLive())return;
                ctx.setEncounterStarting(true);
                try{
                    perf.start('combat-entry');
                    const nowCtx=getContext();
                    const startWorld=nowCtx.world;
                    const startPosition={...nowCtx.save.position};
                    const startLanguage=nowCtx.save.languageLearning?.target;
                    const startLocal=localPlay().active;
                    let learned=null;
                    // Background saves replace the save object; only real lifecycle/input changes cancel entry.
                    const entryLive=(pendingId=null)=>{
                        const c=getContext();
                        const loc=localPlay();
                        return (
                            identityLive()
                            &&c.world===startWorld
                            &&c.save.languageLearning?.target===startLanguage
                            &&c.roleStore.catalog.activeId===startRole
                            &&c.roleStore.owner===startOwner
                            &&c.stage==='world'
                            &&(pendingId?c.save.pendingEncounter?.id===pendingId:!c.save.pendingEncounter)
                            &&!c.panel
                            &&!c.dialog
                            &&!languageAdventure.active
                            &&!c.characterChat.active
                            &&!c.secondCharacterChat?.active
                            &&!loc.paused
                            &&loc.active===startLocal
                            &&!globalThis.document?.hidden
                            &&!c.keys.size
                            &&!c.joystick.x
                            &&!c.joystick.y
                            &&!c.heldPointer?.active
                            &&!c.path.length
                            &&!c.destination
                            &&W.distance(startPosition,c.save.position)<1
                        );
                    };
                    if(!target.ambientRing&&nowCtx.save.languageLearning?.enabled&&!localPlay().active&&!nowCtx.save.coopRun){
                        try{
                            learned=await wordLearning.prepareBattleWordCards(startLanguage,entryLive);
                            if(!entryLive())return;
                        }catch{
                            learned=null;
                            if(entryLive())toast('字典暂时无法读取，本场使用普通卡牌。');
                        }
                    }
                    if(!entryLive())return;
                    const readyCtx=getContext();
                    const m=membership().state;
                    const ringController=typeof openRing==='function'?openRing():openRing;
                    const ringOptions=ringController?.prepareEncounterOptions?.(target,{ambientRing:target.ambientRing||null})||{};
                    let nextBattle;
                    const committed=saveCommitter.commitSave(next=>{
                        beginEncounter(next,readyCtx.assets.content,target.id,{
                            keepworkVip:m.isVip,expiresAt:m.expiresAt,now:Date.now(),...ringOptions,
                        });
                        const languageTicket=languageTasks.battleTicket(target.id);
                        if(languageTicket)next.pendingEncounter.languageTask=languageTicket;
                        if(!ringOptions.openRingAnchor){
                            wordLearning.attachBattleWordCards(next.pendingEncounter,learned,
                                readyCtx.assets.content.balanceParams,next.languageLearning.target);
                        }
                        if(!startLocal)nextBattle=restorePveBattle(readyCtx.assets.dataset,readyCtx.assets.content,next.pendingEncounter);
                    },{expected:{save:readyCtx.save,epoch:startEpoch,owner:startOwner,roleId:startRole},mutateInPlace:true,paint:'none'});
                    if(!committed||committed.skipped||committed.rejected)return;
                    const pendingId=readyCtx.save.pendingEncounter.id;
                    if(startLocal)nextBattle=await localPlay().beginBattle();
                    if(!nextBattle||!entryLive(pendingId))return;
                    readyCtx.setBattle(nextBattle);
                    readyCtx.setStage('battle');
                    close();
                    nodes.hud.hidden=true;
                    readyCtx.setSelected(null);
                    readyCtx.setDiscarded([]);
                    readyCtx.setAnimation(null);
                    readyCtx.setPetCardsOpen(false);
                    readyCtx.setRuneCardsOpen(false);
                    nodes.battle.disposeHandGesture?.();
                    nodes.battle.replaceChildren();
                    readyCtx.renderer.prepareScene(readyCtx.world,readyCtx.save);
                    if(nextBattle?.openWorldRing){
                        ringController?.onBattleEntered?.(nextBattle,{joinedFromAmbient:!!target.ambientRing});
                        paintBattle();
                    }else if(localPlay().active){
                        paintBattle();
                    }else{
                        battleIntro.open(nextBattle,readyCtx.assets);
                    }
                }finally{
                    if(identityLive())getContext().setEncounterStarting(false);
                }
            });
        }
    }

    function nearbySceneInteraction(){
        const {save,world,renderer}=getContext();
        const goal=campDetourGoal(save);
        const toy=goal&&renderer.campToys?.rows.find(row=>row.id===goal.id);
        if(toy&&W.distance(save.position,toy)<85)return toy;
        return W.nearestInteraction(world,save.position)||renderer.campToys?.nearest(save.position);
    }

    function interactNearest(){
        const ctx=getContext();
        if(localPlay().tryGather())return;
        if(!ctx.panel&&!ctx.dialog&&!ctx.characterChat.active&&!ctx.secondCharacterChat?.active){
            interact(nearbySceneInteraction());
        }
    }

    function requestHeroPath(target,onResult=route=>getContext().setPath(route)){
        const ctx=getContext();
        heroNavigation.cancel();
        ctx.setPath([]);
        if(ctx.world.zone!=='camp'){
            onResult(W.findPath(ctx.world,ctx.save.position,target));
            return;
        }
        const currentWorld=ctx.world;
        const role=ctx.roleStore?.catalog.activeId;
        const epoch=ctx.roleEpoch;
        const owner=ctx.roleStore?.owner;
        const storage=ctx.roleStorage;
        const from={...ctx.save.position};
        heroNavigation.request(ctx.world,from,target,{
            roleId:role,
            isLive:()=>{
                const c=getContext();
                return (
                    c.roleEpoch===epoch
                    &&c.roleStorage===storage
                    &&c.roleStore?.owner===owner
                    &&c.world===currentWorld
                    &&c.roleStore?.catalog.activeId===role
                    &&c.stage==='world'
                    &&!c.panel
                    &&!c.dialog
                    &&!c.encounterStarting
                    &&!languageAdventure.active
                    &&!c.characterChat.active
                    &&!c.secondCharacterChat?.active
                    &&!localPlay().paused
                    &&!document.hidden
                    &&!c.keys.size
                    &&!c.joystick.x
                    &&!c.joystick.y
                    &&!c.heldPointer?.active
                    &&W.distance(from,c.save.position)<1
                );
            },
            onResult,
        });
    }

    function liveEncounterTarget(world,target){
        if(!world||target?.kind!=='encounter'||!target.explicitChallenge)return target;
        // Plaza rings can be far from the original roaming encounter.
        if(target.ambientRing){
            const ringController=typeof openRing==='function'?openRing():openRing;
            const ring=ringController?.pickRingAt?.(target)?.ring;
            return ring===target.ambientRing&&ring.joinable?target:null;
        }
        const live=world.encounters?.find(row=>row.id===target.id);
        if(!live||live.hidden||live.blocked?.length)return null;
        const poses=monsterScenePositions(world,live);
        const anchor=Number.isFinite(target.x)&&Number.isFinite(target.y)?target:live;
        const closest=poses.reduce((best,pose)=>!best||W.distance(anchor,pose)<W.distance(anchor,best)?pose:best,null);
        // Refresh the moving target, but keep the story cue for this walk.
        // The battle still derives its support from the saved quest and ring.
        return {...live,x:closest?.x??live.x,y:closest?.y??live.y,kind:'encounter',explicitChallenge:true,
            ...(target.rescueKey?{rescueKey:target.rescueKey}:{}),
            ...(target.trackedCatalogId?{trackedCatalogId:target.trackedCatalogId}:{}),
            ...(target.firebirdScout?{firebirdScout:target.firebirdScout}:{})};
    }

    function trackedDestinationInteraction(target,radius){
        const {world,save}=getContext();
        if(target?.kind==='encounter'&&target.explicitChallenge){
            if(target.ambientRing)return W.distance(save.position,target)<radius?liveEncounterTarget(world,target):null;
            const live=world.encounters.find(row=>row.id===target.id);
            if(live&&!live.hidden&&!live.blocked?.length){
                const nearAnchor=W.distance(save.position,live)<radius;
                const nearSprite=monsterScenePositions(world,live).some(p=>W.distance(save.position,p)<radius);
                if(nearAnchor||nearSprite)return {...live,kind:'encounter'};
            }
            return null;
        }
        return W.destinationInteraction(world,save.position,target,radius);
    }

    function walkTo(target,autoInteract=false){
        onMovementIntent();
        if(autoInteract&&target.kind==='encounter'){
            target={...target,explicitChallenge:true};
            target=liveEncounterTarget(getContext().world,target)||target;
        }
        close();
        getContext().setDestination(autoInteract?target:null);
        const arrival=autoInteract&&trackedDestinationInteraction(target,85);
        if(arrival){
            (onInteract||interact)(arrival);
            return;
        }
        requestHeroPath(target,route=>{
            const ctx=getContext();
            if(autoInteract&&ctx.destination!==target)return;
            ctx.setPath(route);
            if(!route.length){
                if(autoInteract)ctx.setDestination(null);
                toast('这里暂时走不过去，试试旁边的小路。');
            }
        });
    }

    // Walk to the resident named by the NPC bubble, then enter that conversation.
    function approachInvite(){
        const ctx=getContext();
        const invite=languageAdventure.invitation;
        if(!invite||ctx.stage!=='world')return false;
        const npc=ctx.world.npcs.find(n=>(invite.instanceId?n.instanceId===invite.instanceId:String(n.id)===String(invite.npcId)));
        if(!npc)return false;
        const target={...npc,kind:'npc'};
        close();
        heroNavigation.cancel();
        ctx.clearMovementPath();
        const ticket=++invitationTicket,storage=ctx.roleStorage,epoch=ctx.roleEpoch,owner=ctx.roleStore?.owner,roleId=ctx.roleStore?.catalog.activeId,world=ctx.world,zone=ctx.save.zone;
        const settings={...ctx.save.languageLearning},from={...ctx.save.position},intent=heroNavigation.intentVersion;
        const live=()=>{
            const now=getContext();
            return ticket===invitationTicket&&now.roleStorage===storage&&now.roleEpoch===epoch&&now.roleStore?.owner===owner&&now.roleStore?.catalog.activeId===roleId&&now.world===world&&now.stage==='world'&&now.save.zone===zone
                &&now.save.languageLearning?.enabled&&now.save.languageLearning.target===settings.target&&now.save.languageLearning.native===settings.native
                &&heroNavigation.intentVersion===intent&&!now.panel&&!now.dialog&&!now.encounterStarting&&!languageAdventure.active&&!now.characterChat?.active&&!now.secondCharacterChat?.active&&!localPlay().paused&&!document.hidden
                &&!now.keys.size&&!now.joystick.x&&!now.joystick.y&&!now.heldPointer?.active&&W.distance(from,now.save.position)<1;
        };
        void (async()=>{
                let prepared;
                try{prepared=await languageAdventure.prepare(target);}
                catch(error){if(live())toast(error.message);return;}
                if(!live()||!prepared||!languageAdventure.preparedValid(prepared))return;
                const nowCtx=getContext();
                if(W.distance(nowCtx.save.position,target)<=learningParams(nowCtx.assets.content).interactionRange){
                    languageAdventure.greet(prepared,performance.now());
                    return;
                }
                requestHeroPath(target,route=>{
                    if(!languageAdventure.preparedValid(prepared))return;
                    getContext().setPath(route);
                    if(!route.length){
                        toast('这里暂时走不过去，试试旁边的小路。');
                        return;
                    }
                    getContext().setTalkApproach(prepared);
                });
        })().catch(error=>{if(live())toast(error.message);});
        return true;
    }

    async function startFishing(water,withCompanion){
        const ctx=getContext();
        if(!ctx.world||dungeonFor(ctx.assets.content,ctx.world.zone)||!isOcean(ctx.world,water.x,water.y))return;
        const epoch=ctx.bumpFishingLoadEpoch();
        const currentSave=ctx.save;
        const currentWorld=ctx.world;
        const position={...ctx.save.position};
        const storage=ctx.roleStorage,roleEpoch=ctx.roleEpoch;
        const owner=ctx.roleStore?.owner,roleId=ctx.roleStore?.catalog?.activeId;
        const live=()=>{
            const c=getContext();
            return (!withCompanion||withCompanion())&&epoch===c.fishingLoadEpoch&&c.save===currentSave&&c.world===currentWorld
                &&c.roleStorage===storage&&c.roleEpoch===roleEpoch
                &&c.roleStore?.owner===owner&&c.roleStore?.catalog?.activeId===roleId
                &&c.stage==='world'&&!c.panel&&!c.dialog&&!document.hidden
                &&!c.keys.size&&!c.path.length&&!c.destination
                &&!c.joystick?.x&&!c.joystick?.y&&!c.heldPointer?.active
                &&W.distance(c.save.position,position)<=1;
        };
        try{
            if(!live())return;
            if(!ctx.assets.content.fishing)toast('正在准备钓鱼…');
            await ctx.assets.loadFishing();
            if(!live())return;
            sceneFishing.start(water,model());
        }catch{
            if(live())toast('钓鱼数据加载失败，请再次点击海面重试。');
        }
    }

    function pickWorldTarget(clientX,clientY){
        const {world,renderer,save}=getContext();
        const rect=nodes.world.getBoundingClientRect();
        const p=renderer.screenToWorld(clientX-rect.left,clientY-rect.top);
        const targets=[
            ...world.npcs.map(n=>({...n,kind:'npc'})),
            ...world.encounters.flatMap(n=>monsterInteractionTargets(world,n)),
            ...(world.landmarks||[]).map(n=>({...n,kind:'landmark'})),
            ...(world.entrancePortal?[{...world.entrancePortal,kind:'portal'}]:[]),
            {...world.portal,kind:'portal'},
        ];
        const lp=localPlay();
        const companion=!lp.active&&openingJourneyScene(save,world.npcs.find(n=>n.id===36201));
        if(companion)targets.push({...companion,id:36201,kind:'npc',name:'咕噜噜'});
        const follower=!lp.active&&renderer.companionTarget();
        // The introductory HUD shows the pet but has no guide to open.
        // Its invisible hit area must not steal a tap on the plaza ring.
        if(follower&&captureCompanionGuide(nodes.hud))targets.push({...follower,kind:'companion-guide',name:'同行伙伴'});
        const portal=targets.find(n=>n.cityDungeon&&!n.hidden&&Math.abs(n.x-p.x)<35&&Math.abs(n.y-p.y)<24);
        const target=
            portal
            ||targets
                .filter(n=>!n.hidden&&Math.abs(n.x-p.x)<62&&p.y>n.y-104&&p.y<n.y+42)
                .sort((a,b)=>W.distance(a,p)-W.distance(b,p))[0]
            ||renderer.campToys?.pick(p);
        return {p,target};
    }

    function clickWorld(clientX,clientY){
        const ctx=getContext();
        framePacer.wake();
        const lp=localPlay();
        if(lp.paused)return false;
        const {p,target}=pickWorldTarget(clientX,clientY);
        ctx.renderer.interactionFeedback?.click(p,target,performance.now());
        if(lp.active&&lp.mouseOwner!==0){
            if(!lp.interceptSocial(p))lp.routePointer(p,target);
            return false;
        }
        heroNavigation.cancel();
        ctx.bumpFishingLoadEpoch();
        if(ctx.fishingApproach){
            ctx.setFishingApproach(null);
            ctx.clearMovementPath();
        }
        if(!lp.active&&ctx.roam?.pick(p))return false;
        if(target?.kind==='companion-guide'){
            ctx.clearMovementPath();
            nodes.hud.guideOpen=true;
            paintHud();
            return false;
        }
        const memoryNode=ctx.world.memoryNodes?.find(n=>Math.hypot(n.x-p.x,n.y-p.y)<38);
        if(memoryNode){
            walkTo(memoryNode,false);
            return false;
        }
        if(lp.interceptSocial(p)){
            ctx.clearMovementPath();
            return false;
        }
        if(lp.routePointer(p,target))return false;
        if(lp.collectClick(p))return false;
        const babyId=ctx.stage==='world'&&petScene().pick(p);
        if(babyId){
            safely(()=>petScene().adopt(babyId));
            return false;
        }
        const ringController=typeof openRing==='function'?openRing():openRing;
        const ringHit=!lp.active&&ctx.stage==='world'?ringController?.pickRingAt?.(p):null;
        if(ringHit?.ring.live){
            ctx.clearMovementPath();
            ringController.live.reveal();
            return false;
        }
        if(ringHit){
            if(ringHit.ring.joinable){
                const dist=W.distance(ctx.save.position,ringHit.ring);
                if(dist<=290){
                    interact({...ringHit.ring.encounter,kind:'encounter',ambientRing:ringHit.ring});
                }else{
                    walkTo({...ringHit.ring.encounter,x:ringHit.ring.x,y:ringHit.ring.y,kind:'encounter',ambientRing:ringHit.ring},true);
                }
            }else{
                toast('这座开放法阵 4 席已满，你可以在旁边围观！');
            }
            return false;
        }
        const social=islandSocial();
        const socialTarget=lp.active?null:social.pick(p);
        if(socialTarget){
            ctx.clearMovementPath();
            social.select(socialTarget,'social-actions');
            return false;
        }
        if(languageAdventure.greeting){
            const rect=ctx.renderer.greetingTarget();
            if(rect&&p.x>=rect.x&&p.x<=rect.x+rect.w&&p.y>=rect.y&&p.y<=rect.y+rect.h){
                languageAdventure.enterGreeting();
                return false;
            }
            languageAdventure.close();
        }
        const bubble=ctx.renderer.bubbleTarget();
        if(bubble&&p.x>=bubble.x&&p.x<=bubble.x+bubble.w&&p.y>=bubble.y&&p.y<=bubble.y+bubble.h){
            approachInvite();
            return false;
        }
        if(!target&&!dungeonFor(ctx.assets.content,ctx.world.zone)&&isOcean(ctx.world,p.x,p.y)){
            if(sceneFishing.active)sceneFishing.aim(p);
            else{
                const spot=fishingSpot(ctx.world,ctx.save.position,p);
                if(!spot){
                    toast('这里离水边太远，换一处海岸试试。');
                    return false;
                }
                close();
                ctx.clearMovementPath();
                if(W.distance(ctx.save.position,spot.shore)>8){
                    requestHeroPath(spot.shore,route=>{
                        ctx.setPath(route);
                        if(!route.length){
                            toast('这处岸边暂时走不到，换个位置吧。');
                            return;
                        }
                        ctx.setFishingApproach(spot);
                    });
                }else{
                    void startFishing(spot.water);
                }
            }
            return false;
        }
        if(sceneFishing.active)sceneFishing.stop();
        walkTo(target||p,!!target);
        return !target;
    }

    return {
        interact,
        nearbySceneInteraction,
        interactNearest,
        requestHeroPath,
        liveEncounterTarget,
        trackedDestinationInteraction,
        walkTo,
        approachInvite,
        startFishing,
        pickWorldTarget,
        clickWorld,
    };
}
