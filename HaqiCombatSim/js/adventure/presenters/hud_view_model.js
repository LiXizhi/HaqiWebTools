// adventure/presenters/hud_view_model.js — HUD 视图模型派生（剥离规则计算，保持 view_hud.js 专注 DOM 渲染）。
import {birdCourier} from '../../firebird_story_core.js';
import {birdForQuest,birdPlans,hasGourdPrint} from '../../firebird_allies_core.js';
import {
    catalogVisibleGoalRows,
    catalogQuestReady,
    catalogQuestStatus,
    trackedQuestIds,
} from '../../adventure_catalog_quests_core.js';
import { checkinStatus } from '../../adventure_checkin_core.js';
import {campChapterHint,campGuidance} from '../../camp_lantern_core.js';
import {rewardsFor} from '../../adventure_quests_core.js';
import {fieldReportReady} from '../../field_mentor_core.js';
import {firstJourneyPresentation} from '../../first_journey_core.js';
import {rescueId,rescueInvitation} from '../../firebird_rescue_core.js';
import { dungeonProgress } from '../../adventure_coop_core.js';
import {
    playerSpec,
    currentQuest,
    questState,
    questReady,
    questProgress,
    catalogStatSnapshot,
    teachingMode,
    beginnerTeaching,
} from '../../adventure_core.js';
import { dungeonFor } from '../../adventure_dungeons_core.js';
import { earthCityChapterProgress, earthCityQuestTarget } from '../../adventure_earth_city_config_core.js';
import { specMaxHp } from '../../adventure_pets_core.js';
import { campDetourGoal, campDetour } from '../../camp_detour_core.js';
import { forestCommissionAvailable, forestCommissionPhase, forestCommissionGoal } from '../../forest_commission_core.js';
import { dailyBuffs, dailyBuffDescription } from '../../language_daily_buff_core.js';
import { recommendedLanguageQuest, withLanguageQuest } from '../../language_quest_core.js';
import {
    openingJourney,
    openingJourneyActive,
    openingJourneyTarget,
    openingJourneyMilestones,
} from '../../opening_journey_core.js';
import { tacticsNextGoal } from '../../tactics_progress_core.js';
import { islandPuzzleProgress } from '../../island_puzzles_core.js';
import { HANZI_STELE_SCROLLS, steleRubbingCount } from '../../hanzi_stele_scroll_core.js';
import { HANZI_FORGE_RECIPES, hanziForgeCount } from '../../hanzi_forge_core.js';
import { equippedHanziSeal } from '../../hanzi_seal_core.js';
import { campfireBuffDetail } from '../../campfire_cooking_core.js';
import { fishingAlbumSummary } from '../../fishing_bounties_core.js';
import { dailyBountySummary } from '../../daily_bounties_core.js';
import { earthTimeMilestoneSummary } from '../../earth_time_rewards_core.js';
import { TRILOGY_ISLAND_IDS, TRILOGY_ISLANDS, trilogyDailyRemaining } from '../../trilogy_curios_core.js';
import { wordLanguage } from '../../word_lexicon_core.js';
import { activeTowerBlessingRows, towerBlessingPendingOffer } from '../../tower_blessings_core.js';
import { dungeonWatchStory } from '../../dungeon_watch_story_core.js';

export function computeHeroHealth(save, content) {
    const maxHp = specMaxHp(playerSpec(save, content));
    const hp = Math.max(0, Math.min(maxHp, Math.floor(save.heroHp ?? maxHp)));
    const ratio = maxHp > 0 ? (hp / maxHp) * 100 : 0;
    return { hp, maxHp, ratio };
}

export function computeHeroXpRatio(save, content) {
    const levels = content.progression.xpThresholds;
    const previous = levels[save.level - 1] ?? save.xp;
    const next = levels[save.level] ?? save.xp;
    const band = next - previous;
    return band > 0 ? Math.max(0, Math.min(1, (save.xp - previous) / band)) : 1;
}

export function buildCheckinViewModel(model) {
    return checkinStatus(model.save, model.assets.content, model.now ?? Date.now(), model.membership);
}

// Only ordinary, unclaimed gourds that actually supply a usable net.
export function nextFishingGourd(model) {
    const content = model.assets.content;
    if (!content.checkinConfig) return null;
    for (const gourd of buildCheckinViewModel(model).gourds) {
        if (gourd.claimed) continue;
        const net = gourd.rewards.find(item => content.fishing.nets.some(n => n.id === item.id));
        if (net) return {...gourd, name:content.items[net.id].name, count:net.count};
    }
    return null;
}

export function isOpeningQuiet(save) {
    return firstJourneyPresentation(save).quiet;
}

export function buildCampScene(save, assets) {
    const c = assets.content;
    const scene = campGuidance(save,c);
    if (![63002,63003].includes(scene?.hint?.id) || !c.cardItems || !assets.dataset?.cards) return scene;
    const quest = currentQuest(save,c);
    const gear = rewardsFor(save,c,quest).map(r=>c.items[r.id]).find(item=>item?.slot);
    const spell = [139,140,141].map(id=>assets.dataset.cards[c.cardItems[gear?.stats?.[id]]]?.name).find(Boolean);
    return {...scene,spell};
}

// After the lamp arc the journal takes over. State the immediate errand before
// acceptance, then use live goals (including old equipment tutorial versions).
const campErrands = {
    63006:['问莫纳，去哪儿领第一把法杖。','找莫纳'],
    63007:['请青龙教你怎么强化装备。','找青龙'],
    63008:['带伙伴去见杰西卡，先问青龙怎么走。','找青龙'],
    63009:['伙伴饿了，请杰西卡教你喂食。','找杰西卡'],
    63010:['五位导师各有一招，向青龙申请实操。','找青龙'],
    63011:['考核对手会什么招？请青龙引见看守者。','找青龙'],
    63012:['找青龙为考核做准备，配一套自己的牌。','找青龙'],
    63013:['向青龙报名，和伙伴一起通过最后的考核。','找青龙'],
};

function chapterHint(save,quest) {
    const errand = campErrands[quest.id];
    if(save.zone==='camp'&&save.openingJourney?.fieldMentors===1&&questState(save,quest.id).accepted&&!save.quests[quest.id].claimed){
        if(quest.id===63006)return {line:'向青龙借法杖，看看咕噜噜在找什么。',action:'找青龙',ready:true};
        if(quest.id===63007&&questReady(save,quest)&&save.equipment[11]===1912)return {line:'杖尖亮了！跟咕噜噜去照草丛。',action:'照草丛',ready:true};
        if(quest.id===63008&&questReady(save,quest))return {line:'带咕噜噜找杰西卡拿口粮。',action:'找杰西卡',ready:true};
        if(quest.id===63012&&questReady(save,quest))return {line:'卡包准备好了，向青龙报名。',action:'去应考',ready:true};
    }
    if (errand && save.zone === 'camp' && !questState(save,quest.id).accepted && !questState(save,quest.id).claimed) {
        if (quest.id === 63010 && fieldReportReady(save)) return {line:'带上四场胜利的消息，找青龙准备应考。',action:'找青龙',ready:false};
        return {line:errand[0], action:errand[1], ready:false};
    }
    return campChapterHint(save,quest);
}

export function buildChapterTrackLines(save, c, quest, withName, objectiveLabel) {
    const hint = chapterHint(save, quest);
    if (hint) return [{text:hint.line}];
    const state = questState(save, quest.id);
    if (!state.accepted) return [{ text: withName('去找{name}，接取新的任务。', c.npcs[quest.startNpc].name) }];
    if (questReady(save, quest)) return [{ text: withName('任务已完成，向{name}回报。', c.npcs[quest.endNpc].name) }];
    return questProgress(save, quest).map(goal => ({
        text: objectiveLabel(goal, c, quest.id),
        done: goal.value >= goal.count,
    }));
}

// Show the actual next stop, including the seemingly unrelated errands
// (Mona before the lake, Woody before the firebird) in the original quest.
const firebirdLegs = {
    63014:['和青龙道别，准备去火鸟岛。','去渡口找法斯特船长，搭船去见伍迪。','找船长'],
    62101:['伍迪喝不到凉水，问问他怎么了。','先向莫纳打听去沸腾湖的路。','找莫纳'],
    62102:['问斯诺曼，玄冰葫芦去哪了。','打败铁壳怪，取回玄冰葫芦。','找铁壳怪'],
    62103:['问斯诺曼，要怎样才肯借葫芦。','从噬灵鼠手里拿回冰糖葫芦。','找噬灵鼠'],
    62104:['向斯诺曼借玄冰葫芦。','把玄冰葫芦带给口渴的伍迪。','找伍迪'],
    62105:['听火百灵讲讲火焰果的事。','熄灭控心火种，救出火鸟战士。','找战士'],
    62106:['找火百灵，追查是谁在背后指使。','打败烈火蟹，追查线索。','找烈火蟹'],
    62107:['问暗黑魔牛，幕后主使是谁。','击败烈火蟹首领，让它说出真相。','找首领'],
    62108:['找斯诺曼问个明白。','打败深蓝噬巫鼠，换回真正的葫芦。','找噬巫鼠'],
    62109:['向斯诺曼拿回真正的玄冰葫芦。'],
    62126:['火百灵在等你，首领出事了！','熄灭控心火种，救下火鸟战士首领。','救首领'],
};

function firebirdHint(save,quest,state,ready){
    if(!state.claimed&&save.zone==='fire'&&save.firebirdRescue?.phase==='done'){
        if(quest.id===62112&&birdPlans(save).length)return {line:'已打退守卫，选只鸟带路。',action:'选同伴'};
        if(quest.id===62120&&birdPlans(save).length)return {line:'查清树后的动静，再告诉伍迪。',action:'查动静'};
        if(quest.id===62129&&!state.accepted)return {line:'想再试一场？菲尼克斯在等你。',action:'问问考验'};
        if(quest.id===62130&&!state.accepted)return {line:'去寒冰岛看看吗？先和菲尼克斯道别。',action:'问问航线'};
        const courier=state.accepted&&birdCourier(save,quest.id,ready?quest.endNpc:quest.talks?.[0]?.npcId);
        if(courier)return {line:courier.name+'带来了回信。',action:'听回信'};
        const bird=birdForQuest(save,quest.id);
        if(bird&&state.accepted&&!ready)return {line:bird.name+'的合击「'+bird.action+'」',action:'一起去'};
        if(quest.id===62118&&!state.accepted)return {line:'暗黑魔牛的戒指不见了！',action:'去看一眼'};
    }
    if(!state.claimed&&quest.id===62108&&hasGourdPrint(save)&&save.quests[62107]?.claimed){
        return {line:'用钳印揭穿斯诺曼的把戏。',action:'对照裂纹'};
    }
    if(quest.id===62126){
        if(save.openingJourney?.version!==1)return null;
        if(!state.claimed&&ready&&state.progress?.chiefFreed===1)return {line:'首领醒了，快告诉火百灵！',action:'报平安'};
    }
    const leg=firebirdLegs[quest.id];
    if(!leg||state.claimed||!['camp','fire'].includes(save.zone))return null;
    if(!state.accepted)return {line:leg[0],action:quest.id===63014?'找青龙':'去问问'};
    if(ready){
        if(quest.id===62101)return {line:'沿路去沸腾湖，向斯诺曼借葫芦。',action:'找雪人'};
        if(quest.id===62109)return {line:'把真正的玄冰葫芦交给伍迪。',action:'找伍迪'};
        return null;
    }
    return leg[1]?{line:leg[1],action:leg[2]}:null;
}

export function buildCatalogTrackLines(save, c, quest, withName, translatedGoal) {
    const snap = catalogStatSnapshot(save, c);
    const state = questState(save, quest.id);
    const ready = catalogQuestReady(save, c, quest, snap);
    const hint = firebirdHint(save,quest,state,ready);
    if (hint) return [{text:hint.line}];
    if (!state.accepted) {
        const name = c.npcs[quest.startNpc]?.name;
        return [{ text: name ? withName('去找{name}，接取新的任务。', name) : '接取这个任务。' }];
    }
    if (ready) {
        const name = c.npcs[quest.endNpc]?.name;
        return [{ text: name ? withName('任务已完成，向{name}回报。', name) : '任务已完成，可以交付。' }];
    }
    const goals = catalogVisibleGoalRows(save, c, quest, snap);
    if (!goals.length) return [{ text: '与居民交谈后即可交付。' }];
    return goals.map(goal => ({ text: translatedGoal(goal), done: goal.value >= goal.count }));
}

export function buildTrackerEntryState(save, c, entry, teach) {
    const chapter = c.quests.find(quest => quest.id === entry.id);
    const quest = chapter || c.catalogQuests.byId[entry.id];
    let hint = chapter && chapterHint(save, quest);
    const ready = chapter ? hint?.ready ?? questReady(save, quest) : catalogQuestReady(save, c, quest, catalogStatSnapshot(save, c));
    const state = questState(save, quest.id);
    if(!chapter)hint=firebirdHint(save,quest,state,ready);
    const campQuest = chapter ? c.npcs[quest.startNpc]?.zone === 'camp' : quest.region === 'camp';
    const teachNow = teach.allow && (beginnerTeaching(save) || campQuest) && !state.claimed;
    if (teachNow) teach.allow = false;
    const statusLabel = chapter
        ? ready
            ? '可以交付'
            : state.accepted
                ? '进行中'
                : '可接取'
        : catalogQuestStatus(save, c, quest, catalogStatSnapshot(save, c));
    const goals = chapter && campQuest && state.accepted ? questProgress(save, quest) : null;
    return { chapter, quest, ready, state, campQuest, teachNow, statusLabel, goals, hint };
}

export function buildHudTrackerViewModel(model, presentation=firstJourneyPresentation(model.save,model.assets.content)) {
    const { assets, save } = model;
    const c = assets.content;
    const chapterDone = c.quests.filter(quest => save.quests[quest.id]?.claimed).length;
    const catalogClaimed = c.catalogQuests?.quests.filter(quest => save.quests[quest.id]?.claimed).length || 0;
    const dungeon = dungeonFor(c, save.zone);

    let mode = 'quests';
    let payload = {};
    if (save.zone === 'camp' && (!model.localSecond || model.localOpeningTarget) && openingJourneyActive(save)) {
        mode = 'opening';
        const state = openingJourney(save);
        const goal = model.localOpeningTarget || openingJourneyTarget(save);
        const milestones = openingJourneyMilestones(save).filter(row => row.complete).length;
        payload = { state, goal, milestones };
    // Closing the paired victory dialogue must leave the main quest reachable,
    // even if the player chose to equip later or removed the blade again.
    } else if (presentation.cardLesson && !save.openingJourney?.celebrated && !model.localSecond) {
        mode = 'opening-card';
        payload = { key: presentation.cardLesson };
    } else if (campDetourGoal(save)) {
        mode = 'camp-detour';
        payload = { goal: campDetourGoal(save), step: campDetour(save).step };
    } else if (save.zone === 'earth') {
        mode = 'earth';
        const chapter = model.earthChapter;
        const city = c.earthWorld?.city;
        const step = chapter?.steps[earthCityChapterProgress(save, chapter).step];
        const side = earthCityQuestTarget(save, city);
        payload = { chapter, step, side };
    } else if (dungeon) {
        mode = 'dungeon';
        const clearedList = dungeonProgress(save)?.[save.zone]?.cleared || [];
        const clearedIds = new Set(clearedList);
        const cleared = dungeon.arenas.filter(a => clearedIds.has(a.id)).length;
        const nextIndex = dungeon.arenas.findIndex(a => !a.blocked?.length && !clearedIds.has(a.id));
        const remaining = dungeon.arenas.filter(a => !a.blocked?.length && !clearedIds.has(a.id)).length;
        const towerBlessings = dungeon.kind === 'tower' ? activeTowerBlessingRows(save, dungeon.id) : [];
        const towerBlessingPending = dungeon.kind === 'tower' ? towerBlessingPendingOffer(save, dungeon.id) : null;
        payload = { dungeon, cleared, remaining, nextIndex, towerBlessings, towerBlessingPending, watchStory:dungeonWatchStory(save,dungeon,clearedList) };
    } else {
        const ids = trackedQuestIds(save, c).filter(
            id => c.quests.some(quest => quest.id === id) || c.catalogQuests?.byId[id],
        );
        const primary=presentation.departureId?c.catalogQuests.byId[presentation.departureId]:currentQuest(save,c);
        const visibleIds=presentation.quiet||presentation.departureId?(primary?[primary.id]:[]):ids;
        const tracked = visibleIds.map(id => ({ id, pinned: true }));
        const languageQuest =
            presentation.quiet || save.zone === 'camp' && openingJourney(save)
                ? null
                : recommendedLanguageQuest(save, c, model.languageTasks?.rows || [], catalogStatSnapshot(save, c));
        const rescue=!model.localSecond&&rescueInvitation(save,model.languageTasks?.rows);
        const entries = rescue?[{id:rescueId,rescue},...tracked].slice(0,3):withLanguageQuest(tracked, languageQuest);
        payload = { entries, teachAllow: !!teachingMode(save, c) };
    }

    const tacticsGoal =
        !model.localSecond && !dungeon
            ? {...tacticsNextGoal(save),challengeDone:['normal','elite','boss'].filter(id=>save.tacticsChallenges?.completed?.[id]?.wins).length}
            : null;
    const forestAvailable =
        save.zone === 'camp'
        && !model.localSecond
        && forestCommissionAvailable(save)
        && !campDetourGoal(save)
        && (forestCommissionPhase(save) !== 'done' || save.forestCommission?.mystery?.status !== 'solved');
    const forestGoal = forestAvailable
        ? { phase: forestCommissionPhase(save), goal: forestCommissionGoal(save) }
        : null;
    const dailyBuffLayers = Object.values(dailyBuffs(save)).reduce((a, b) => a + b, 0);
    const dailyBuffText = dailyBuffDescription(save);
    let islandExplore = null;
    if (!model.localSecond && !dungeon && save.zone !== 'camp') {
        const prog = islandPuzzleProgress(save, save.zone);
        if (prog) {
            const isHanzi = save.zone === 'hanzi';
            const steleDone = isHanzi ? steleRubbingCount(save) : 0;
            const steleTotal = isHanzi ? HANZI_STELE_SCROLLS.length : 0;
            const forgeDone = isHanzi ? hanziForgeCount(save) : 0;
            const forgeTotal = isHanzi ? HANZI_FORGE_RECIPES.length : 0;
            const hanziSeal = isHanzi ? equippedHanziSeal(save) : null;
            const canToggleHanziStories = isHanzi && wordLanguage(save.languageLearning?.target) !== 'zh';
            const hanziStoryExplore = !!save.hanziStoryExplore;
            if (prog.next || (isHanzi && (steleDone < steleTotal || forgeDone < forgeTotal || canToggleHanziStories)) || prog.done > 0) {
                islandExplore = { ...prog, steleDone, steleTotal, forgeDone, forgeTotal, hanziSeal, canToggleHanziStories, hanziStoryExplore };
            }
        }
    }

    const campfireSummary = !model.localSecond && !dungeon && save.zone !== 'camp'
        ? {
            activeBuff: campfireBuffDetail(save.campfireBuff),
            fishingClaimable: fishingAlbumSummary(save, c).claimableCount,
        }
        : null;

    let chronicleSummary = null;
    if (!model.localSecond && !dungeon && save.zone !== 'camp') {
        const now = model.now ?? Date.now();
        const daily = dailyBountySummary(save, c, now);
        const earth = earthTimeMilestoneSummary(save, c);
        const isTrilogy = TRILOGY_ISLAND_IDS.includes(save.zone);
        chronicleSummary = {
            claimableCount: daily.claimableCount + earth.claimableCount,
            dailyClaimable: daily.claimableCount,
            earthClaimable: earth.claimableCount,
            isTrilogy,
            stallName: isTrilogy ? TRILOGY_ISLANDS[save.zone].stallName : '',
            trilogyDailyLeft: isTrilogy ? trilogyDailyRemaining(save, save.zone, now) : 0,
        };
    }

    return {
        chapterDone,
        catalogClaimed,
        mode,
        payload,
        tacticsGoal,
        forestGoal,
        islandExplore,
        campfireSummary,
        chronicleSummary,
        dailyBuffLayers,
        dailyBuffText,
    };
}
