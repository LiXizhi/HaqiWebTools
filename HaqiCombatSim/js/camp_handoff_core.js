// Tracked first journeys only. The normal chapter, inventory and progression
// actions run on one staged save. No substitute credits for feeding or combat.
import {canClaimOpeningVictory, currentQuest, questReady, rewardsFor} from './adventure_quests_core.js';
import {fieldReportReady} from './field_mentor_core.js';
import {canEquip} from './adventure_deck_core.js';
import {equipmentRequirements} from './adventure_item_rules_core.js';

const stops = {
    63002: ['烈火和寒冰都认输了。帽子和法袍里藏着新招，风暴来了，试试吧！','戴上帽子，穿好法袍'],
    63004: ['风停了！穿上这双鞋，帮迷路的小家伙点盏灯吧。','穿上鞋，去点灯'],
    63005: ['咕噜噜一直往草里钻。去找青龙借晶石法杖，照照它在找什么。','去拿法杖'],
    63006: ['草太密，杖尖的光透不过去。装备法杖，强化一件装备给它充能吧！','装备法杖，查看强化'],
    63007: ['咕噜噜在草里闻到了吃的。用法杖照亮草丛！','去找杰西卡'],
    63008: ['咕噜噜追着香味跑来了！这里有五份口粮，饿了就能喂它。','接过口粮，照顾伙伴'],
    63009: ['大家都准备好了。四位侦察兵为你作证！看守者正在观察最后一个对手。','带伙伴去侦察'],
    63011: ['对手靠吸血恢复。你想先放陷阱，还是护住队友？翡翠口袋能多装几张牌。','背上口袋，挑开场牌'],
    63012: ['我会盯住对手。受伤时，磊奥也会借你一招吸血反击。','和伙伴一起应考'],
};
const paired = new Map([[63002,63003],[63009,63010]]);
const pause = new Set([63002,63004]);

export function campHandoff(save, content, q) {
    if (!stops[q?.id] || save.zone !== 'camp' || save.openingJourney?.fieldMentors !== 1 ||
        save.openingJourney.phase !== 'done' || !save.openingJourney.petId || currentQuest(save,content)?.id !== q.id ||
        save.pendingEncounter || save.coopRun || save.trackedQuestIds?.some(id=>id!==q.id && !save.quests[id]?.claimed)) return null;
    const credited = canClaimOpeningVictory(save,q);
    if (!credited && !questReady(save,q)) return null;
    if (q.id===63009 && !fieldReportReady(save)) return null;
    const claims=[q];
    if (paired.has(q.id)) {
        const second=content.quests.find(item=>item.id===paired.get(q.id));
        if (!second || second.endNpc!==q.endNpc || !canClaimOpeningVictory(save,second)) return null;
        claims.push(second);
    }
    const follow=pause.has(q.id)?null:content.quests.find(item=>item.id===claims.at(-1).id+1);
    if (!pause.has(q.id) && (!follow || follow.startNpc!==q.endNpc || save.quests[follow.id])) return null;
    const gear = claims.flatMap(row=>rewardsFor(save,content,row))
        .map(r=>content.items[r.id]).filter(item=>item?.slot>0 && [2,5,7,11,24].includes(item.slot));
    // Never replace someone else's loadout, pick a duplicate, or truncate a deck.
    if (gear.some(item=>{
        const {level,school}=equipmentRequirements(item);
        return save.inventory[item.id] || save.equipment[item.slot] || level>save.level ||
            (school && school!==content.schools[save.school]);
    })) return null;
    const [text,label]=stops[q.id];
    return {text,label,claims,follow,gear,credited};
}

export function completeHandoff(save,content,questId,apply) {
    const q=currentQuest(save,content);
    const stop=q?.id===questId && campHandoff(save,content,q);
    if (!stop) throw Error('营地的任务变了，请重新查看。');
    const run=action=>{
        if(!apply(save,content,action).changed)throw Error('任务已更新，请重新查看。');
    };
    for(const row of stop.claims){
        run({type:'claim',questId:row.id,npcId:q.endNpc,openingCredit:canClaimOpeningVictory(save,row)});
    }
    for (const item of stop.gear) {
        if(!canEquip(save,item,content))throw Error('还不能装备这件物品。');
        run({type:'equip',itemId:item.id});
    }
    if(stop.follow)run({type:'accept',questId:stop.follow.id,npcId:q.endNpc});
    return stop.follow?.id || null;
}

// The last visitor leaves a clue. A declined side trip never blocks this path.
export function campLamp(save) {
    const picnic = save.tips?.campVisits % 4 === 1;
    const school = save.tips?.campVisits % 4 === 2;
    return {
        target:save.tips?.campLight==='blue'?'blue':'gold',
        trace:picnic?'野餐篮旁有几颗果核。':school?'书包上沾着几片草叶。':'草里传来窸窸窣窣的声音。',
        found:picnic?'野餐篮底下有张便条！':school?'书包下压着一张便条！':'小家伙叼着一张便条！',
    };
}
