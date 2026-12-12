import { isLanguageCourseId, languageSceneTarget } from '../language_quest_core.js';
import { MENTOR_PRACTICES } from '../mentor_practice_core.js';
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
    toast = services?.feedback?.toast,
    safely = services?.feedback?.safely,
    renderDialogue = defaultRenderDialogue,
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
        return 'reward';
    }

    function paintDialogue() {
        const ctx = getContext();
        if (!ctx.dialog) return;
        renderDialogue(nodes.overlay, model(), ctx.dialog, {
            close,
            chat: npc => {
                close();
                const nowSave = getContext().save;
                if (nowSave.zone === 'camp' && nowSave.languageLearning?.enabled) void languageAdventure.open(npc);
                else openFreeTalk(npc);
            },
            mapDialogue,
            readDialogue: (text, locale, signal, speaker) => dialogueVoice.speak(text, locale, signal, speaker),
            next: nextDialogue,
            startQuest: q => {
                const { lines, label, credited } = questStartPresentation(q);
                return startLines(lines, label, () => {
                    if (credited) return claimQuest(q, true);
                    const { result } = saveCommitter.commitReward({ type: 'accept', questId: q.id, npcId: q.startNpc }, {}, { paint: 'none', cloud: false });
                    toast(result.full ? '已接取：{title}。追踪已满3个，请先取消一条。' : '已接取：{title}', { title: q.title });
                    if (!result.full && [63002, 63003, 63004, 63005].includes(q.id)) return 'follow';
                    if (q.id === 63001 || A.questReady(getContext().save, q)) return true;
                });
            },
            finishQuest: q => startLines(q.endDialog, '领取奖励', () => claimQuest(q)),
            startCatalog: q =>
                startLines(
                    q.startDialog || [],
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
                    q.endDialog || [],
                    '领取奖励',
                    () => {
                        const nowCtx = getContext();
                        const before = rewardSnapshot(nowCtx.save);
                        saveCommitter.commitReward({ type: 'claim-catalog', questId: q.id, npcId: q.endNpc }, {}, { paint: 'none', cloud: false });
                        islandSocial().activity('quest');
                        showRewards(before, 'claim-catalog');
                        toast('已完成：{title}', { title: q.title });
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
        (onStartLines || startLines)(talk.dialog, mentor ? '开始实操' : talk.dialog.at(-1)?.buttons?.[0]?.label || '谢谢你', () => {
            const nowCtx = getContext();
            if (!catalog && talk.npcId === 36200 && currentQuestFn(nowCtx.save, nowCtx.assets.content)?.id === 63001) {
                opening.openCompanionPractice();
                return 'practice';
            }
            if (!catalog && currentQuestFn(nowCtx.save, nowCtx.assets.content)?.id === 63010 && MENTOR_PRACTICES[talk.npcId]) {
                opening.openMentorPractice(talk.npcId);
                return 'practice';
            }
            saveCommitter.commitReward({ type: 'talk', npcId: talk.npcId }, {}, { paint: 'none', cloud: false });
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

    async function nextDialogue() {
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
                const advance = nowCtx.dialogDone?.();
                if (advance === 'practice') return;
                petScene().dialogue(`resident:${npcId}`);
                nowCtx.setDialogDone(null);
                persist();
                queueCloudSave();
                paintHud();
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

    function tryLanguageScene(target) {
        const ctx = getContext();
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
            const placed = getContext().world.npcs.find(n => n.id === npcId);
            if (placed) {
                walkTo({ ...placed, kind: 'npc', questDialogue: true }, true);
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
                walkTo({ ...placed, kind: 'encounter' }, true);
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
