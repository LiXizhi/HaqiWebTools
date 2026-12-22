import { isLanguageCourseId, languageSceneTarget } from '../language_quest_core.js';
import { MENTOR_PRACTICES } from '../mentor_practice_core.js';
import {journeyHudPresentation} from '../first_journey_core.js';
import {campHandoff,completeHandoff,campLamp} from '../camp_handoff_core.js';
import {openLampSearch} from '../views/adventure/view_camp_lamp_search.js';
import {rescueId,rescueGoal,rescueTarget,advanceRescue,reunionXp} from '../firebird_rescue_core.js';
import {openFirebirdRescue} from '../views/adventure/view_firebird_rescue.js';
import {firebirdLines,nextFirebirdQuest,birdCourier} from '../firebird_story_core.js';
import {birdForQuest,birdPlans} from '../firebird_allies_core.js';
import { createLanguageSceneIntro } from '../learning/view_language_scene_intro.js';
import { openIslandLanguageCourse } from '../learning/island_language_course.js';
import { npcCharacter } from '../adventure_city_people_core.js';
import { heroPortrait } from '../hero_renderer.js';
import { learningParams } from '../language_adventure_core.js';
import { mapDialogue } from '../learning/dialogue_mapping.js';
import { catalogGoalEncounter } from '../adventure_island_encounters_core.js';
import {
    catalogAcceptBlock,
    catalogGoalRows,
    catalogQuestReady,
    catalogTalksForNpc,
    trackedQuestIds,
} from '../adventure_catalog_quests_core.js';
import { dungeonFor } from '../adventure_dungeons_core.js';
import { islandPuzzleById } from '../island_puzzles_core.js';
import { dungeonProgress } from '../adventure_coop_core.js';
import { rewardSnapshot } from '../adventure_reward_feedback_core.js';
import { createSaveCommitter } from '../adventure_reward_persistence.js';
import * as A from '../adventure_core.js';
import * as W from '../adventure_world_core.js';
import { createArtCanvas } from '../ui/dom.js';
import { renderDialogue as defaultRenderDialogue } from '../views/adventure/view_npc_dialogue.js';

export function createQuestDialogueController({
    nodes,
    getContext,
    model,
    services,
    close = services?.navigation?.close,
    openPanel = services?.navigation?.openPanel,
    persist = services?.persistence?.persist,
    commitReward = services?.persistence?.commitReward,
    commitSave = services?.persistence?.commitSave,
    queueCloudSave = services?.persistence?.queueCloudSave,
    paintHud = services?.navigation?.paintHud,
    loadPet,
    missingRewardPets,
    showRewards,
    openFreeTalk,
    performAction,
    walkTo,
    travel,
    opening,
    wordLearning,
    rewardFeedback,
    languageTasks,
    languageAdventure,
    islandSocial,
    petScene,
    dialogueVoice,
    birdNote,
    toast = services?.feedback?.toast,
    safely = services?.feedback?.safely,
    renderDialogue = defaultRenderDialogue,
    renderRescue = openFirebirdRescue,
    currentQuestFn = A.currentQuest,
    trackedQuestIdsFn = trackedQuestIds,
    onTrack,
    onStartLines,
}) {
    const saveCommitter = createSaveCommitter({ getContext, queueCloudSave, paintHud });
    if (commitReward) saveCommitter.commitReward = commitReward;
    if (commitSave) saveCommitter.commitSave = commitSave;
    const commitTracking = action => saveCommitter.commitSave(
        next => A.applyAction(next, getContext().assets.content, action),
        { paint: 'none', shouldSave: result => result?.changed !== false },
    );
    let cancelPendingFollow = () => {};
    const pendingDialogues = new WeakSet();

    function cancelRewardFollow() {
        cancelPendingFollow();
        cancelPendingFollow = () => {};
    }

    function trackedIds(ctx) {
        const content = ctx.assets.content;
        // Dialogue continuation and the compact tracker should never send a
        // graduate in different directions after the same hand-in.
        if(ctx.save?.zone==='fire'&&ctx.save.openingJourney?.version===1&&!ctx.localSecond){
            if(ctx.save.firebirdRescue?.phase==='done'&&languageTasks?.snapshot().rows.some(
                row=>row.region==='fire'&&row.status==='进行中'))return [];
            const lead=journeyHudPresentation(ctx.save,content).departureId;
            if(lead)return [lead];
        }
        return trackedQuestIdsFn(ctx.save, content).filter(
            id => content.quests.some(quest => quest.id === id) || content.catalogQuests?.byId[id],
        );
    }

    function finishTrackedDialogue() {
        const ctx = getContext();
        if (!ctx.dialog?.fromQuestTracking) return false;
        cancelRewardFollow();
        close();
        const ids = trackedIds(ctx);
        if (ids.length !== 1) return true;
        if (!rewardFeedback.hasPendingItems) {
            (onTrack || track)(ids[0], { pin: false });
            return true;
        }
        const { save, roleEpoch } = ctx;
        const zone = save.zone;
        const position = save.position && { ...save.position };
        cancelPendingFollow = rewardFeedback.afterItemsHandled?.(() => {
            cancelPendingFollow = () => {};
            const latest = getContext();
            if (latest.save !== save || latest.roleEpoch !== roleEpoch || latest.stage !== 'world'
                || latest.panel || latest.dialog || save.zone !== zone || latest.destination || latest.path?.length
                || (position && (save.position?.x !== position.x || save.position?.y !== position.y))) return;
            const currentIds = trackedIds(latest);
            if (currentIds.length === 1 && currentIds[0] === ids[0]) (onTrack || track)(ids[0], { pin: false });
        }) || (() => {});
        return true;
    }

    function questStartPresentation(q) {
        const { save } = getContext();
        if(q.id===63010 && A.canClaimOpeningVictory(save,q)){
            return {lines:[{npcId:q.startNpc,text:'咕噜噜回来了，四名侦察兵也认可了你。去问问看守者，最后一场怎么对付吸血魔法吧！'}], label:'带伙伴去应考', credited:true};
        }
        if(q.id===63013 && save.openingJourney?.fieldMentors===1){
            return {lines:[{npcId:q.startNpc,text:'对手会偷袭。受伤后，磊奥会借你一招吸血反击。也可以用你自己配的牌。'}],label:'和伙伴一起应考'};
        }
        if(save.openingJourney?.petId&&q.id===63008){
            return {lines:[{npcId:q.startNpc,text:'带咕噜噜去找杰西卡吧。它一路跟着你打了这么多场，该吃点东西了。'}],label:'去找杰西卡'};
        }
        if (save.openingJourney?.phase === 'done' && [63001,63004].includes(q.id)) {
            const text = q.id === 63001
                ? '路口的灯被风吹灭了。先和茜茜练一次治疗，伙伴受伤时就靠你了。'
                : '风暴挡住了路。第二回合它要蓄力，你们可以一起抢攻，也能留人支援。等风停了，回来点灯吧！';
            return {lines:[{npcId:q.startNpc,text}], label:q.id === 63001 ? '接下任务，带我去' : '接下挑战，带我去'};
        }
        return A.canClaimOpeningVictory(save, q)
            ? { lines: [{ npcId: q.startNpc, text: q.id === 63002
                ? '你已经战胜了烈火侦察兵！戴上这顶帽子，试试它带来的新魔法。'
                : '你和咕噜噜打赢了寒冰侦察兵！穿上这件法袍，试试把陷阱和强化一起用。' }],
                label: '领取奖励', credited: true }
            : {
                  lines: q.startDialog,
                  label: q.id === 63001 ? '接下任务，带我去' : [63002, 63003, 63004, 63005].includes(q.id) ? '接下挑战，带我去' : '接取任务',
              };
    }

    function claimQuest(q, credited = false) {
        const before = rewardSnapshot(getContext().save);
        saveCommitter.commitReward({ type: 'claim', questId: q.id, npcId: q.endNpc, ...(credited ? {openingCredit: true} : {}) }, {}, { paint: 'none', cloud: false });
        islandSocial().activity('quest');
        showRewards(before, 'claim');
        return [63001,63004].includes(q.id) ? 'pause' : 'reward';
    }

    function chapterLines(q, accept) {
        const ctx=getContext();
        const stop=ctx.dialog.fromQuestTracking && !ctx.localSecond && campHandoff(ctx.save,ctx.assets.content,q);
        if(stop){
            const line={npcId:q.endNpc,text:stop.text,gear:stop.gear};
            if(q.id===63005){
                ctx.dialog.trackerPreview={id:q.id,line:'咕噜噜钻进草里了，向青龙借法杖。',action:'去拿法杖'};
                paintHud();
            }
            if(q.id===63007 && ctx.save.equipment[11]===1912)line.lamp=campLamp(ctx.save);
            return startLines([line],stop.label,()=>{
                const {save,assets}=getContext();
                const before=rewardSnapshot(save);
                const {result}=saveCommitter.commitSave(
                    next=>completeHandoff(next,assets.content,q.id,A.applyAction),
                    {paint:'none',cloud:false},
                );
                islandSocial().activity('quest');
                showRewards(before,'camp-handoff');
                return result?'follow':'pause';
            });
        }
        if(!accept)return startLines(q.id===63007&&ctx.save.openingJourney?.petId
            ?[{npcId:q.endNpc,text:'法杖强化好了！咕噜噜也有功劳，带它去吃点东西吧。'}]
            :q.endDialog, '领取奖励', () => claimQuest(q));
        const {lines,label,credited}=questStartPresentation(q);
        return startLines(lines,label,()=>{
            if(credited)return claimQuest(q,true);
            const { result } = saveCommitter.commitReward({ type: 'accept', questId: q.id, npcId: q.startNpc }, {}, { paint: 'none', cloud: false });
            toast(result.full ? '已接取：{title}。追踪已满3个，请先取消一条。' : '已接取：{title}', { title: q.title });
            if (!result.full && [63002, 63003, 63004, 63005].includes(q.id)) return 'follow';
            if (q.id === 63001 || A.questReady(getContext().save, q)) return true;
        });
    }

    function handInCatalog(ctx,q,route,courier){
        const claim={type:'claim-catalog',questId:q.id,npcId:q.endNpc};
        const content=ctx.assets.content;
        const follow=ctx.dialog.fromQuestTracking&&!ctx.localSecond&&nextFirebirdQuest(ctx.save,content,q);
        const gate=ctx.dialog.lines[ctx.dialog.index]?.scouts;
        const options={paint:'none',cloud:false};
        if(!follow&&!gate)return saveCommitter.commitReward(claim,{},options);
        // One storage transaction. Closing the gate or failing to save cannot
        // leave a half-chosen scout, an extra payout, or an accepted sequel.
        const {result}=saveCommitter.commitSave(next=>{
            if(gate&&!birdPlans(next).some(p=>p.route===route))throw Error('请重新选择带路的小鸟。');
            if(courier&&(!gate||q.id!==62120||follow?.id!==62121||!ctx.dialog.lines[ctx.dialog.index]?.investigate))throw Error('请重新选择传话的伙伴。');
            const reward=A.applyAction(next,content,claim);
            if(!reward.changed)return false;
            if(gate)next.firebirdRescue[q.id===62120?'signal':'scout']=route;
            if(courier)next.quests[62120].progress.courier=1;
            if(!follow||catalogAcceptBlock(next,content,follow,A.catalogStatSnapshot(next,content)))return false;
            A.applyAction(next,content,{type:'accept-catalog',questId:follow.id,npcId:q.endNpc});
            return true;
        },options);
        if(result)wordLearning.refreshWordGoals();
    }

    function paintDialogue() {
        const ctx = getContext();
        if (!ctx.dialog) return;
        const lamp=ctx.dialog.lines?.[ctx.dialog.index]?.lamp;
        if(lamp){
            nodes.overlay.disposeDialogue?.();
            const dispose=openLampSearch(nodes.overlay,ctx.assets,lamp,{
                close,birdNote,report:()=>{
                    if(getContext().dialog===ctx.dialog && nodes.overlay.disposeDialogue===dispose)void nextDialogue();
                },
            });
            nodes.overlay.disposeDialogue=dispose;
            return;
        }
        const scouts=ctx.dialog.lines?.[ctx.dialog.index]?.scouts;
        if(scouts){
            nodes.overlay.disposeDialogue?.();
            const phase=ctx.dialog.lines[ctx.dialog.index].investigate?'investigate':'gate';
            const courier=phase==='investigate'&&ctx.dialog.fromQuestTracking&&!ctx.localSecond&&!ctx.save.coopRun&&
                nextFirebirdQuest(ctx.save,ctx.assets.content,ctx.assets.content.catalogQuests.byId[62120])?.id===62121;
            const view=renderRescue(nodes.overlay,{phase,scouts,courier},ctx.save,{
                close,birdNote,preview:bird=>{
                    if(getContext().dialog!==ctx.dialog)return;
                    ctx.dialog.trackerPreview=bird?{id:62120,line:bird.name+'发现了铁翅飞虫，去告诉伍迪。',action:'报告发现'}:null;
                    paintHud();
                },choose:(route,send)=>{
                    if(getContext().dialog===ctx.dialog&&nodes.overlay.disposeDialogue===dispose)void nextDialogue(route,send);
                },
            });
            nodes.overlay.disposeDialogue=dispose;
            function dispose(){
                view.dispose();
                if(nodes.overlay.disposeDialogue===dispose)nodes.overlay.disposeDialogue=null;
            }
            return;
        }
        renderDialogue(nodes.overlay, model(), ctx.dialog, {
            close,
            chat: ctx.dialog.courier?null:npc => {
                close();
                const nowSave = getContext().save;
                if (nowSave.zone === 'camp' && nowSave.languageLearning?.enabled) void languageAdventure.open(npc);
                else openFreeTalk(npc);
            },
            mapDialogue,
            readDialogue: (text, locale, signal, speaker) => dialogueVoice.speak(text, locale, signal, speaker),
            next: nextDialogue,
            startQuest:q=>chapterLines(q,true),
            finishQuest:q=>chapterLines(q,false),
            startCatalog: q =>
                startLines(
                    q.id===62101 ? [{npcId:q.startNpc,text:'沸腾湖的水太烫了。能借来斯诺曼的玄冰葫芦吗？先找莫纳问路，她认识那个雪人。'}] : firebirdLines(ctx.save,q),
                    '接取任务',
                    () => {
                        const { result } = saveCommitter.commitReward({ type: 'accept-catalog', questId: q.id, npcId: q.startNpc }, {}, { paint: 'none', cloud: false });
                        wordLearning.refreshWordGoals();
                        toast(result.full ? '已接取：{title}。追踪已满3个，请先取消一条。' : '已接取：{title}', { title: q.title });
                    },
                    true,
                ),
            finishCatalog: q =>
                startLines(
                    firebirdLines(ctx.save,q,true),
                    '领取奖励',
                    (route,courier) => {
                        const nowCtx = getContext();
                        const before = rewardSnapshot(nowCtx.save);
                        handInCatalog(nowCtx,q,route,courier);
                        islandSocial().activity('quest');
                        showRewards(before, 'claim-catalog');
                        toast('已完成：{title}', { title: q.title });
                        // Allow the player to choose how to respond to the new call.
                        if (q.id === 62109 && nowCtx.save.openingJourney?.version === 1) return 'pause';
                        if ((q.id === 62115||q.id===62127) && nowCtx.save.firebirdRescue?.phase==='done') return 'pause';
                        return 'reward';
                    },
                    true,
                ),
            questTalk: (q, talk) => startQuestTalk(talk, !!getContext().assets.content.catalogQuests?.byId[q.id]),
            tactics: opening.openTacticsTraining,
            panel: openPanel,
            travel,
            track,
        });
    }

    function startQuestTalk(talk, catalog = false) {
        const ctx = getContext();
        const mentor = !catalog && currentQuestFn(ctx.save, ctx.assets.content)?.id === 63010 && MENTOR_PRACTICES[talk.npcId];
        const directions=catalog&&talk.npcId===30519&&ctx.save.quests?.[62101]?.accepted&&!ctx.save.quests[62101].claimed;
        const thirsty=catalog&&ctx.save.openingJourney?.version===1&&talk.npcId===30510&&
            ctx.save.quests?.[62104]?.accepted&&!ctx.save.quests[62104].claimed&&
            ctx.assets.content.catalogQuests?.byId[62104]?.talks?.includes(talk);
        const messenger=catalog&&talk.npcId===30510&&ctx.save.firebirdRescue?.signal&&
            ctx.assets.content.catalogQuests?.byId[62121]?.talks?.includes(talk);
        const boarding=catalog&&ctx.save.zone==='camp'&&ctx.save.openingJourney?.version===1&&
            ctx.assets.content.catalogQuests?.byId[63014]?.talks?.includes(talk);
        const returned=catalog&&talk.npcId===30510&&ctx.dialog?.courier&&ctx.assets.content.catalogQuests?.byId[62127]?.talks?.includes(talk);
        const lines=returned?[{npcId:talk.npcId,text:'报平安的信收到了！菲尼克斯在等你，带小鸟一起回来吧。'}]:boarding?[{npcId:talk.npcId,text:'上船吧，伍迪在火鸟岛等你。以后打开世界地图，点岛名就能过去。'}]:messenger?[{npcId:talk.npcId,text:'铁翅膀？岛上的守护者菲尼克斯一定认得，快去问他！'}]:
            directions?[{npcId:talk.npcId,text:'顺着路去沸腾湖就能找到斯诺曼。路上有铁壳怪，记得带上伙伴。'}]:
            thirsty?[{npcId:talk.npcId,text:'终于有水喝了！可湖边的火鸟都不对劲。快去问问火百灵！'}]:talk.dialog;
        (onStartLines || startLines)(lines, returned?'去见菲尼克斯':boarding?'上船，去火鸟岛':messenger?(ctx.dialog?.courier?'请小鸟问菲尼克斯':'去找菲尼克斯'):directions?'去找斯诺曼':thirsty?'去湖边找火百灵':mentor ? '开始实操' : talk.dialog.at(-1)?.buttons?.[0]?.label || '谢谢你', () => {
            const nowCtx = getContext();
            if (!catalog && talk.npcId === 36200 && currentQuestFn(nowCtx.save, nowCtx.assets.content)?.id === 63001) {
                opening.openCompanionPractice();
                return 'practice';
            }
            if (!catalog && currentQuestFn(nowCtx.save, nowCtx.assets.content)?.id === 63010 && MENTOR_PRACTICES[talk.npcId]) {
                opening.openMentorPractice(talk.npcId);
                return 'practice';
            }
            const via=nowCtx.dialog?.courier?{courierQuest:nowCtx.dialog.npc.trackedCatalogId}:{};
            saveCommitter.commitReward({ type: 'talk', npcId: talk.npcId, ...via }, {}, { paint: 'none', cloud: false });
            return catalog ? 'catalog-talk' : true;
        });
    }

    function startLines(lines, finishLabel, done, preserveReply = false) {
        cancelRewardFollow();
        const ctx = getContext();
        ctx.dialog.lines = lines;
        ctx.dialog.index = 0;
        ctx.dialog.finishLabel = finishLabel;
        ctx.setDialogDone(done);
        ctx.dialog.questDialogue = false;
        ctx.dialog.preserveReply = preserveReply;
        if (!lines.length) void nextDialogue();
        else paintDialogue();
    }

    async function nextDialogue(route,courier) {
        const ctx = getContext();
        if (!ctx.dialog || ctx.stage !== 'world') return;
        if (ctx.dialog.index + 1 < ctx.dialog.lines.length) {
            ctx.dialog.index++;
            paintDialogue();
            return;
        }
        const current = ctx.dialog;
        if (pendingDialogues.has(current)) return;
        const expected = { save: ctx.save, epoch: ctx.roleEpoch, storage: ctx.roleStorage,
            owner: ctx.roleStore?.owner, role: ctx.roleStore?.catalog.activeId,
            panel: ctx.panel, world: ctx.world, zone: ctx.save?.zone, lines: current.lines, done: ctx.dialogDone };
        const isCurrent = () => {
            const latest = getContext();
            return latest.stage === 'world' && latest.dialog === current && current.lines === expected.lines
                && latest.dialogDone === expected.done && latest.save === expected.save && latest.roleEpoch === expected.epoch
                && latest.roleStorage === expected.storage && latest.roleStore?.owner === expected.owner
                && latest.roleStore?.catalog.activeId === expected.role && latest.panel === expected.panel
                && latest.world === expected.world && latest.save?.zone === expected.zone;
        };
        pendingDialogues.add(current);
        try {
            try {
                await Promise.all(missingRewardPets(currentQuestFn(ctx.save, ctx.assets.content)).map(loadPet));
            } catch (error) {
                if (isCurrent()) toast(error.message);
                return;
            }
            if (!isCurrent()) return;
            return safely(() => {
                const nowCtx = getContext();
                const npcId = nowCtx.dialog.npcId;
                const advance = nowCtx.dialogDone?.(current.lines[current.index]?.scouts?route:undefined,courier);
                if (advance === 'practice') return;
                petScene().dialogue(`resident:${npcId}`);
                nowCtx.setDialogDone(null);
                persist();
                queueCloudSave();
                paintHud();
                if (advance === 'pause') {
                    cancelRewardFollow();
                    close();
                    return;
                }
                if (finishTrackedDialogue()) return;
                if (advance) {
                    close();
                    if (advance === 'reward' || advance === 'catalog-talk') return;
                    const latest = getContext();
                    const q = currentQuestFn(latest.save, latest.assets.content);
                    const goal = q && A.questProgress(latest.save, q).find(g => g.value < g.count);
                    if (q && (advance === 'follow' || A.questReady(latest.save, q) || goal?.kind === 'talk')) (onTrack || track)();
                    return;
                }
                nowCtx.setDialog({ npcId });
                paintDialogue();
            });
        } finally {
            pendingDialogues.delete(current);
        }
    }

    async function startLanguageTask(row) {
        close();
        const ctx = getContext();
        const { save, roleEpoch } = ctx;
        if (ctx.save.zone !== row.region) {
            if (!(await travel(row.region))) return;
        }
        const latest = getContext();
        if (latest.save !== save || latest.roleEpoch !== roleEpoch || latest.stage !== 'world' || latest.save.zone !== row.region) return;
        const target = languageSceneTarget(row, latest.world);
        if (!target) {
            toast('这个任务的场景尚未准备好，请稍后重试。');
            return;
        }
        walkTo(target, true);
    }

    function startRescue(arrival){
        const ctx=getContext();
        const goal=rescueGoal(ctx.save);
        if(!goal||ctx.stage!=='world'||ctx.localSecond)return;
        const target=rescueTarget(goal,ctx.world);
        if(arrival){
            if(!target?.rescueKey||target.rescueKey!==arrival.rescueKey||arrival.kind!=='npc'||
                arrival.id!==target.id||W.distance(ctx.save.position,target)>learningParams(ctx.assets.content).interactionRange)return;
        }else if(target){
            walkTo(target,true);
            return;
        }else if(!['offer','nest'].includes(goal.phase)){
            toast('伙伴还没找到落脚点，请稍后再试。');
            return;
        }
        close();
        ctx.setPanel('language-scene');
        ctx.resetMovementInput();
        const {save,roleEpoch,world,roleStorage}=ctx;
        const owner=ctx.roleStore?.owner,role=ctx.roleStore?.catalog.activeId;
        const language=save.languageLearning?.target;
        // Keep the celebration open after persisting the final puzzle move.
        // “Later” and Esc are now safe even before the player chooses to travel.
        let rescuedWith=null;
        const view=renderRescue(nodes.overlay,goal,save,{
            close,birdNote,xp:reunionXp(ctx.assets.content),
            choose:(action,{celebrate=false}={})=>safely(()=>{
                const now=getContext();
                if(now.roleEpoch!==roleEpoch||now.world!==world||now.stage!=='world'||now.roleStorage!==roleStorage||
                    now.roleStore?.owner!==owner||now.roleStore?.catalog.activeId!==role||language!==now.save.languageLearning?.target||
                    now.panel!=='language-scene'||now.courseView!==view||now.localSecond)return;
                if(rescuedWith){
                    if(celebrate||action!==rescuedWith)return;
                    close();
                    paintHud();
                    startRescue();
                    return;
                }
                if(celebrate&&(goal.phase!=='nest'||!['guide','rope'].includes(action)))return;
                const before=action==='reunite'?rewardSnapshot(now.save):null;
                const result=saveCommitter.commitSave(next=>advanceRescue(next,goal.key,action,now.assets.content),
                    {shouldSave:ok=>ok,paint:'none'});
                if(!result?.result)return;
                if(celebrate){
                    rescuedWith=action;
                    paintHud();
                    return true;
                }
                close();
                paintHud();
                if(before)showRewards(before,'claim-catalog');
                if(action==='skip'||action==='reunite')return;
                startRescue();
            }),
        });
        ctx.setCourseView(view);
    }

    function tryLanguageScene(target) {
        const ctx = getContext();
        if(!ctx.localSecond&&ctx.save.firebirdRescue&&target.kind==='npc'&&!target.questDialogue&&!target.languageCourseId){
            const goal=rescueGoal(ctx.save);
            if(goal&&['search','home'].includes(goal.phase)&&goal.npc===target.id){
                const here=rescueTarget(goal,ctx.world);
                if(here&&W.distance(ctx.save.position,here)<=learningParams(ctx.assets.content).interactionRange){
                    startRescue(here);
                    return true;
                }
            }
        }
        if(target.kind==='npc'&&target.rescueKey){startRescue(target);return true;}
        if (target.questDialogue && !target.languageCourseId) return false;
        const rows = languageTasks.snapshot().rows;
        const row = rows.find(
            r =>
                r.region === ctx.save.zone
                && r.status !== '已完成'
                && (!target.languageCourseId || r.id === target.languageCourseId)
                && (ctx.save.languageLearning.enabled || target.languageCourseId)
                && (() => {
                    const expected = languageSceneTarget(r, ctx.world);
                    return expected?.kind === target.kind && String(expected.id) === String(target.id);
                })(),
        );
        if (!row || target.kind === 'encounter' || W.distance(ctx.save.position, target) > learningParams(ctx.assets.content).interactionRange) {
            return false;
        }
        close();
        ctx.setPanel('language-scene');
        ctx.resetMovementInput();
        const interaction = {
            ...row.interaction,
            zone: ctx.save.zone,
            distance: W.distance(ctx.save.position, target),
            ...(row.battleWon ? { won: true } : {}),
        };
        const character = target.kind === 'npc' ? npcCharacter(target, ctx.assets.hero?.manifest) : null;
        let portraitNode = character ? heroPortrait(ctx.assets, character, 180, 240) : null;
        if (!portraitNode && target.portrait) {
            portraitNode = createArtCanvas(ctx.assets, target.portrait, 180, 240, true, false);
        }
        ctx.setCourseView(
            openIslandLanguageCourse({
                introFactory: options => createLanguageSceneIntro(nodes.overlay, model(), options),
                getState: () => {
                    const nowCtx = getContext();
                    return { save: nowCtx.save, content: nowCtx.assets.content, active: nowCtx.stage === 'world' && nowCtx.panel === 'language-scene' };
                },
                courseId: row.courseId,
                interaction,
                actor: target,
                portraitNode,
                onClose: close,
                onComplete: () => {
                    close();
                    paintHud();
                    const next = languageTasks.snapshot().rows.find(q => q.id === row.id);
                    if (next && next.status !== '已完成') startLanguageTask(next);
                },
            }),
        );
        return true;
    }

    function untrack(questId) {
        cancelRewardFollow();
        safely(() => {
            const committed = commitTracking({ type: 'track-catalog', questId: questId ?? null, remove: questId != null });
            if (committed && !committed.skipped) paintHud();
        });
    }

    async function loadCatalogDungeon(id, goal) {
        const ctx = getContext(), { save, roleEpoch } = ctx;
        const zone = save.zone, position = JSON.stringify(save.position), ids = JSON.stringify(trackedQuestIdsFn(save));
        const progressIdentity = row => row && [row.kind, row.id, row.groupIndex, row.count, row.value];
        let cancelled = false;
        const cancel = () => { cancelled = true; };
        cancelPendingFollow = cancel;
        const current = () => {
            const latest = getContext();
            if (cancelled || latest.save !== save || latest.roleEpoch !== roleEpoch || latest.stage !== 'world'
                || latest.panel || latest.dialog || latest.destination || latest.path?.length || save.zone !== zone
                || JSON.stringify(save.position) !== position || JSON.stringify(trackedQuestIdsFn(save)) !== ids) return false;
            const content = latest.assets.content, quest = content.catalogQuests.byId[id];
            const next = catalogGoalRows(save, content, quest, A.catalogStatSnapshot(save, content)).find(g => g.value < g.count);
            return A.questState(save, id).accepted && !A.questState(save, id).claimed && JSON.stringify(progressIdentity(next)) === JSON.stringify(progressIdentity(goal));
        };
        try {
            await ctx.assets.dungeons.preload();
        } catch (error) {
            if (current()) toast('副本加载失败：{message}，请重试。', { message: error.message });
            return;
        } finally {
            if (cancelPendingFollow === cancel) cancelPendingFollow = () => {};
        }
        if (current()) return trackCatalog(id, true);
    }

    async function followAfterTravel(ctx, zone, follow) {
        const { save, roleEpoch } = ctx;
        if (!(await travel(zone))) return;
        const latest = getContext();
        if (latest.save !== save || latest.roleEpoch !== roleEpoch
            || latest.stage !== 'world' || latest.save.zone !== zone) return;
        return follow();
    }

    function commitCatalogAction(quest, type) {
        const claim = type === 'claim-catalog';
        const before = claim ? rewardSnapshot(getContext().save) : null;
        const committed = safely(() => saveCommitter.commitReward(
            { type, questId: quest.id, npcId: claim ? quest.endNpc : quest.startNpc },
            {},
            { paint: 'none' },
        ));
        if (!committed) return;
        if (claim) showRewards(before, type);
        toast(claim ? '已完成：{title}' : '已接取：{title}', { title: quest.title });
        paintHud();
    }

    function trackCatalog(id, loaded = false) {
        const ctx = getContext();
        const { save, assets, world } = ctx;
        const c = assets.content;
        const quest = c.catalogQuests.byId[id];
        const snap = A.catalogStatSnapshot(save, c);
        const state = A.questState(save, id);
        const ready = catalogQuestReady(save, c, quest, snap);
        const goal = catalogGoalRows(save, c, quest, snap).find(g => g.value < g.count);
        const npcId = !state.accepted ? quest.startNpc : ready ? quest.endNpc : goal?.kind === 'talk' ? goal.id : 0;
        if (!state.accepted && catalogAcceptBlock(save, c, quest, snap)) {
            toast(catalogAcceptBlock(save, c, quest, snap));
            return;
        }
        if (!state.accepted && (!c.npcs[quest.startNpc] || quest.startNpc === -1)) {
            commitCatalogAction(quest, 'accept-catalog');
            return;
        }
        if (ready && (!c.npcs[quest.endNpc] || quest.endNpc === -1)) {
            commitCatalogAction(quest, 'claim-catalog');
            return;
        }
        if (npcId && c.npcs[npcId]) {
            if (save.zone !== c.npcs[npcId].zone) {
                return followAfterTravel(ctx, c.npcs[npcId].zone, () => trackCatalog(id, loaded));
            }
            // A bird brings only the tracked conversation. No walking, remote
            // shop or global NPC click, and closing it leaves the goal pending.
            const courier=!ctx.localSecond&&state.accepted&&!state.claimed&&birdCourier(save,id,npcId);
            if(courier&&(ready||goal?.kind==='talk')){
                const talk=!ready&&catalogTalksForNpc(save,c,npcId,snap).find(row=>row.quest.id===id)?.talk;
                if(talk||ready){
                    ctx.setDialog({npcId,npc:{...c.npcs[npcId],trackedCatalogId:id},fromQuestTracking:true,
                        locationLabel:courier.name+'捎来的回信',courier:true,questDialogue:true});
                    if(talk)startQuestTalk(talk,true);
                    else paintDialogue();
                    return;
                }
            }
            const placed = getContext().world.npcs.find(n => n.id === npcId);
            if (placed) {
                walkTo({ ...placed, kind: 'npc', questDialogue: true, trackedCatalogId:id }, true);
                return;
            }
            const hiddenTalk = c.npcs[npcId].hidden && goal?.kind === 'talk'
                && catalogTalksForNpc(save, c, npcId, snap).find(row => row.quest.id === id && row.talk.dialog?.length);
            if (hiddenTalk) {
                close();
                getContext().setDialog({ npcId, npc: c.npcs[npcId], fromQuestTracking: true });
                startQuestTalk(hiddenTalk.talk, true);
                return;
            }
            if (!state.accepted) {
                commitCatalogAction(quest, 'accept-catalog');
                return;
            }
            if (ready) {
                commitCatalogAction(quest, 'claim-catalog');
                return;
            }
        }
        if (goal?.kind === 'hanzi') {
            if (save.zone !== quest.region) {
                return followAfterTravel(ctx, quest.region, () => trackCatalog(id, loaded));
            }
            const target = wordLearning.hanziMemory.target();
            if (target) walkTo(target, false);
            return;
        }
        if (goal && (goal.kind === 'kill' || goal.kind === 'loot')) {
            const encounter = catalogGoalEncounter(c, goal, save.zone, quest.region);
            if (!encounter && !loaded && assets.dungeons?.preload && c.dungeons?.some(d => d.kind !== 'city' && d.loaded === false)) {
                return loadCatalogDungeon(id, goal);
            }
            if (encounter && !dungeonFor(c, encounter.zone) && save.zone !== encounter.zone) {
                return followAfterTravel(ctx, encounter.zone, () => trackCatalog(id, loaded));
            }
            const placed = encounter && getContext().world.encounters.find(e => e.id === encounter.id);
            if (placed) {
                const scout=birdForQuest(save,id);
                walkTo({ ...placed, kind: 'encounter', trackedCatalogId:id, ...(scout?{firebirdScout:scout}:{}) }, true);
                return;
            }
            if (encounter) {
                toast('前往副本挑战{name}', { name: goal.name });
                openPanel('dungeons', { dungeonId: dungeonFor(c, encounter.zone)?.id });
                return;
            }
            const blocked = catalogGoalEncounter(c, goal, save.zone, quest.region, true);
            if (blocked?.blocked?.length) {
                toast('目前还无法挑战这个目标。可以保留任务，先做其他任务。');
                return;
            }
            toast('{name}不在当前已开放的遭遇里。', { name: goal.name });
            return;
        }
        if (goal?.kind === 'custom' && [79016, 79025].includes(goal.id)) {
            openPanel('upgrade');
            return;
        }
        if (goal?.kind === 'custom' && [79017, 79026].includes(goal.id)) {
            openPanel('inventory');
            return;
        }
        if (goal?.kind === 'custom' && goal.id === 79019) {
            openPanel('pet');
            return;
        }
        if (goal?.kind === 'custom' && goal.id === 79037) {
            openPanel('deck');
            return;
        }
        toast(goal ? '{name}需要在冒险中继续完成。' : '任务已记录在手记中。', goal ? { name: goal.name } : undefined);
        paintHud();
    }

    function track(questId, options = {}) {
        cancelRewardFollow();
        const ctx = getContext();
        if (ctx.stage !== 'world') return;
        if (questId === 'dungeon-exit') {
            if (!dungeonFor(ctx.assets.content, ctx.save.zone) || ctx.world?.zone !== ctx.save.zone || !ctx.world.portal) return;
            walkTo({ ...ctx.world.portal, kind: 'portal' }, true);
            return;
        }
        if (questId === 'dungeon-next') {
            if (!dungeonFor(ctx.assets.content, ctx.save.zone) || ctx.world?.zone !== ctx.save.zone) return;
            const cleared = dungeonProgress(ctx.save)?.[ctx.save.zone]?.cleared || [];
            const next = ctx.world.encounters?.find(encounter => !encounter.hidden && !encounter.blocked?.length && !cleared.includes(encounter.id));
            if (next) walkTo({ ...next, kind: 'encounter' }, true);
            return;
        }
        if (questId === 'camp-detour') {
            opening.trackCampDetour();
            return;
        }
        if (questId === 'camp-detour-start') {
            if (performAction({ type: 'camp-detour', step: 'start' }) !== false) opening.trackCampDetour();
            return;
        }
        if (questId === 'camp-detour-pause') {
            performAction({ type: 'camp-detour', step: 'pause' });
            return;
        }
        if (questId === 'companion-wordplay') {
            opening.startCompanionWordplay();
            return;
        }
        if (questId === 'opening-journey') {
            opening.trackOpeningJourney();
            return;
        }
        if (questId === 'opening-journey-plan') {
            opening.trackOpeningJourney(true);
            return;
        }
        if (typeof questId === 'string' && questId.startsWith('island-puzzle:')) {
            const puzzle = islandPuzzleById(questId.slice('island-puzzle:'.length));
            if (!puzzle) return;
            if (ctx.save.zone !== puzzle.zone) {
                return followAfterTravel(ctx, puzzle.zone, () => track(questId, options));
            }
            const latest = getContext();
            const mark = latest.world?.landmarks?.find(l => l.name === puzzle.landmark);
            if (mark) {
                walkTo({ ...mark, kind: 'landmark' }, true);
            } else {
                openPanel('island-puzzle', { puzzleId: puzzle.id });
            }
            return;
        }
        if (questId===rescueId)return startRescue();
        if (isLanguageCourseId(questId)) {
            const row = languageTasks.snapshot().rows.find(q => q.id === questId);
            if (row && row.status !== '已完成') startLanguageTask(row);
            else openPanel('quests', { questId });
            return;
        }
        close();
        let latest = getContext();
        const c = latest.assets.content;
        const id = Number(questId);
        const quest = id && (c.catalogQuests?.byId[id] || c.quests.find(item => item.id === id));
        if (quest && options.pin !== false) {
            const committed = safely(() => commitTracking({ type: 'track-catalog', questId: id }));
            if (!committed) return;
            if (committed.result?.full) toast('最多同时追踪3个任务，请先取消一条。');
            if (!committed.skipped) paintHud();
            latest = getContext();
        }
        if (c.catalogQuests?.byId[id]) {
            return trackCatalog(id);
        }
        if (dungeonFor(c, latest.save.zone) && !quest) return;
        const chapter = c.quests.find(item => item.id === id) || (!quest && A.currentQuest(latest.save, c));
        if (!chapter) {
            walkTo({ ...latest.world.portal, kind: 'portal' }, true);
            return;
        }
        if (latest.save.zone !== c.npcs[chapter.startNpc].zone) {
            return followAfterTravel(latest, c.npcs[chapter.startNpc].zone, () => track(questId, options));
        }
        const nowWorld = getContext().world;
        const nowSave = getContext().save;
        const npc = nid => ({ ...nowWorld.npcs.find(n => n.id === nid), kind: 'npc', questDialogue: true });
        const state = A.questState(nowSave, chapter.id);
        if (!state.accepted) {
            walkTo(npc(chapter.startNpc), true);
            return;
        }
        if (A.questReady(nowSave, chapter)) {
            walkTo(npc(chapter.endNpc), true);
            return;
        }
        const goal = A.questProgress(nowSave, chapter).find(g => g.value < g.count);
        if (!goal) return;
        if (goal.kind === 'talk') walkTo(npc(goal.id), true);
        if (goal.kind === 'defeat') {
            const monster = Object.values(c.monsters).find(m => m.goalId === goal.id);
            walkTo({ ...nowWorld.encounters.find(e => e.monsterId === monster.id), kind: 'encounter' }, true);
        }
        if (goal.kind === 'action') {
            openPanel(
                goal.id === 79016
                    ? 'upgrade'
                    : goal.id === 'hatch-pet' || goal.id === 79019
                      ? 'pet'
                      : goal.id === 79037 && nowSave.equipment[24] === 24003
                        ? 'deck'
                        : 'inventory',
            );
        }
    }

    return {
        cancelRewardFollow,
        finishTrackedDialogue,
        questStartPresentation,
        paintDialogue,
        startQuestTalk,
        startLines,
        nextDialogue,
        startLanguageTask,
        tryLanguageScene,
        untrack,
        trackCatalog,
        track,
    };
}
