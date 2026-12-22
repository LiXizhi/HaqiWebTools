// Scene, tracker and travelling companions use the chapter's real progress.
// No timers, inventory payouts or parallel quest log.
import {canClaimOpeningVictory, currentQuest, questProgress, questReady, questState} from './adventure_quests_core.js';
import {openingJourneyActive} from './opening_journey_core.js';

const visitors = [
    {trail:'picnic', wish:'apple', pet:'pixel_orange_cat_pudding', line:'我闻到苹果的香味啦。能帮我找一个吗？', thanks:'苹果够我们分了！我把野餐篮留在灯下。'},
    {trail:'school', wish:'book', pet:'pet_flower_bird', line:'快上课了，我的书落在路上了。', thanks:'书找到了！这下我敢进教室了。'},
    {trail:'beach', wish:'cooked-fish', pet:'pixel_capy_momo', line:'海边小店开张啦，第一桌要烤鱼！', thanks:'第一桌客人吃上热腾腾的鱼了！'},
    {trail:'party', wish:'birthday-cake', pet:'pixel_pomeranian_fluffy', line:'生日会就差蛋糕了。你看见了吗？', thanks:'蛋糕到了！第一块分给你。'},
];

export function campLantern(save) {
    const light = save?.tips?.campLight;
    const visits = save?.tips?.campVisits;
    const count = Number.isSafeInteger(visits) && visits > 0 ? visits : 0;
    const earned = !!save?.quests?.[63004]?.claimed;
    const color = earned && ['gold','blue'].includes(light) ? light : null;
    return {earned, color, count, visitor:visitors[count % visitors.length],
        last:count ? visitors[(count - 1) % visitors.length] : null};
}

export function lampPoint(mentor, second) {
    return {x:mentor.x + (second ? 106 : -92), y:mentor.y + 20};
}

export function campChapterHint(save, quest) {
    if (save?.zone !== 'camp' || !quest || quest.id < 63000 || quest.id > 63005 ||
        openingJourneyActive(save) || questState(save, quest.id).claimed) return null;
    const {accepted} = questState(save, quest.id);
    const ready = canClaimOpeningVictory(save, quest) || questReady(save, quest);
    const row = (line, action) => ({line, action, ready, id:quest.id});
    switch (quest.id) {
        case 63000: return row('青龙在广场等你，一起去打个招呼吧。','找青龙');
        case 63001:
            if (ready) return row('学会照顾伙伴了，回去告诉青龙吧。','回报青龙');
            if (accepted && questProgress(save, quest).find(g => g.value < g.count)?.id === 36201)
                return row('莫尼也有一招要教你。','找莫尼');
            return accepted ? row('找茜茜借张治疗牌，试着给伙伴加血。','试试治疗')
                : row('伙伴受伤怎么办？请青龙带你去学治疗。','去学治疗');
        case 63002:
            return ready ? row('烈火已胜！青龙给你留了顶会魔法的帽子。','去领帽子')
                : row('赢下烈火切磋，戴上帽子就能用新招。',accepted ? '挑战烈火' : '找青龙约战');
        case 63003:
            return ready ? row('寒冰已胜，青龙还给你留了件法袍。','去领法袍')
                : row('寒冰会开盾。用小招破盾，赢取法袍。',accepted ? '挑战寒冰' : '找青龙约战');
        case 63004:
            return ready ? row('风停了！回去找青龙，给迷路的伙伴点灯。','回去点灯')
                : row('风暴挡住了回营的路。趁它蓄力，抢攻还是互助？',accepted ? '挑战风暴' : '商量战术');
        case 63005:
            return ready ? row('生命切磋赢了，莫纳在等你。','找莫纳')
                : row('生命侦察兵会治疗自己。能抢在它之前赢吗？',accepted ? '挑战生命' : '找青龙约战');
        default: return null;
    }
}

export function campGuidance(save, content) {
    if (save?.zone !== 'camp' || !save.quests || !content?.quests?.length || save.pendingEncounter ||
        save.observer || openingJourneyActive(save)) return null;
    const lamp = campLantern(save);
    const hint = campChapterHint(save, currentQuest(save, content));
    if (!hint && !lamp.earned) return null;
    return {...lamp, hint, kind:lamp.earned && !lamp.color ? 'light'
        : lamp.color && lamp.count === (save.tips.campLightAt ?? 0) ? 'visitor' : hint ? 'quest' : 'visit'};
}

// Only cosmetic memories. Star Trail itself owns answers, stickers and practice.
export function applyCampLantern(save, content, action) {
    const scene = campGuidance(save, content);
    if (action.step === 'light' && scene?.kind === 'light' && ['gold','blue'].includes(action.color)) {
        save.tips.campLight = action.color;
        save.tips.campLightAt = scene.count;
        return {notice:'灯亮了！有人跟着灯光走来了。'};
    }
    if (action.step === 'visit' && scene && scene.kind !== 'light' && (scene.color || scene.hint?.id >= 63002) &&
        action.count === scene.count && action.trail === scene.visitor.trail && scene.count < Number.MAX_SAFE_INTEGER) {
        save.tips.campVisits = scene.count + 1;
        return {notice:scene.visitor.thanks};
    }
    throw Error('灯下的故事已经变了，回广场看看吧。');
}
