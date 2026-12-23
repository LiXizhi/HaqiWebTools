import { canCast, isAlive } from './combat_unit_core.js';
import {puppetOffer, puppetSpellTitle} from './puppet_tactics_core.js';
import { validTargets } from './combat_arena_core.js';
import { defaultParams } from './combat_params_core.js';
import {islandLoan,echoStrike} from './firebird_encounter_core.js';
import {phoenixReplyTitle} from './phoenix_trial_core.js';
import {birdTrick} from './firebird_allies_core.js';

// The mentor lends one cast, not a collectible card. The caster spends a
// normal turn. This immutable offer is reconstructed on battle replay.
const lessons = {
    'fire-scout':  { id:36206, quest:63002, key:'Fire_AreaAttackWithDOT_Level4', cue:'火苗追上来了！群攻能同时打到它们。', action:'群攻灭火' },
    'ice-scout':   { id:36207, quest:63003, key:'Ice_GlobalShield', cue:'对手盯上了咕噜噜！先护住它，再反击。', action:'保护咕噜噜' },
    'storm-scout': { id:36208, quest:63004, key:'Storm_SingleAttack_Level1', cue:'后排会给敌人回血。先打掉它！', action:'截击治疗者' },
    'life-scout':  { id:36209, quest:63005, key:'Life_SingleHeal_Level0', cue:'生命条变短了。趁现在给伤员治疗！', action:'治疗伤员' },
    'death-scout': { id:36210, quest:63013, key:'Death_SingleAttackWithLifeTap_Level2', cue:'你受伤了。吸血能边打边恢复生命。', action:'吸血反击' },
};

export function canMeetFieldMentor(save, id) {
    const lesson = lessons[id];
    return !!lesson && save.zone === 'camp' && save.openingJourney?.fieldMentors === 1 &&
        !save.coopRun && !save.quests?.[lesson.quest]?.claimed &&
        (id !== 'death-scout' || !!save.quests?.[63013]?.accepted);
}

// Only a new checkpoint gets the extra opponents. They have no separate
// drops, capture, traits or quest credit. The original scout remains mob0.
export function fieldFormation(templates, checkpoint) {
    if (checkpoint.fieldMentorVersion !== 1 || templates.length !== 1) return templates;
    const fire = checkpoint.encounterId === 'fire-scout';
    if (!fire && checkpoint.encounterId !== 'storm-scout') return templates;
    const [leader] = templates;
    const { fieldSparkHp, fieldHealerHp } = defaultParams('kids').adventure;
    const hp = fire ? fieldSparkHp : fieldHealerHp;
    const card = fire ? 'Fire_SingleAttack_Level0_45' : 'Life_SingleHeal_Level0';
    const helper = {
        ...leader, hp, xp:0, coins:0, attributes:{...leader.attributes, hp, experience_pts:0, joybean_count:0},
        captureDisabled:true, speciesId:undefined,
        name:fire ? '追火星' : '回春小灵', fieldHelper:true, openingLesson:undefined,
        sequences:[[1,2,3,4].map(round=>({
            round:String(round), card:!fire&&round>1?'Life_SingleAttack_Level0_45':card, target_hostile:'threat_highest', target_friendly:'max_max_hp',
            accuracy_boost:'1000',
        }))], genes:[], pool:[{key:fire?card:'Life_SingleAttack_Level0_45', weight:1}],
    };
    return fire ? [leader, helper, {...helper}] : [leader, helper];
}

export function fieldMentorOffer(battle,targetId,key) {
    if (battle?.islandScene === 'puppet') return puppetOffer(battle,targetId,key);
    const bird=birdTrick(battle?.firebirdSupport);
    const help=islandLoan(battle);
    const lesson = bird||help||lessons[battle?.fieldEncounter];
    if (!lesson || (battle.fieldCast?.ok && battle.islandScene!=='shadow') ||
        battle.fieldCast?.turn===battle.turn || battle.finished || battle.localHumans) return null;
    const [hero,...allies] = battle.sides.near;
    if (!isAlive(hero) || hero.stunned || hero.freezeRounds > 0) return null;
    const original = battle.resolved.cards[lesson.key];
    if (!original) return null;
    const card = {...original, pipcost:0};
    if (!canCast(hero, card, battle.resolved)) return null;
    const targets = validTargets(battle, hero, card);
    if(help?.chooseAlly){
        const choices=allies.filter(u=>targets.includes(u));
        const target=choices.find(u=>u.id===targetId);
        if(!choices.length||(!target&&targetId!==undefined))return null;
        return {...help,choices,target,card};
    }
    if(help){
        const target=help.area?targets[0]:allies.find(u=>targets.includes(u)&&u.speciesId==='legacy_gululu')||targets[0];
        return target?{...help,target,card}:null;
    }
    if(bird){
        // Mark the borrowed sequence only. A normal copy can burn the same
        // target on the same turn, even before or after the borrowed spell.
        if(card.params?.dots)card.fieldCastTurn=battle.turn;
        const escaping=battle.islandScene==='tide'&&battle.turn===1;
        const cue=bird.id==='call:rope'&&hero.hp>=hero.maxHp&&!escaping?
            '这根绳能吸血。你满血了，可以等受伤再拉。':bird.cue;
        return targets[0]?{...bird,cue,target:targets[0],card}:null;
    }
    let target;
    switch (battle.fieldEncounter) {
    case 'fire-scout':
        if (battle.sides.far.filter(isAlive).length > 1) target = targets[0];
        break;
    case 'ice-scout':
        if (battle.turn === 2) target = allies.find(u=>targets.includes(u) && u.speciesId === 'legacy_gululu');
        break;
    case 'storm-scout':
        target = targets.find(u=>u.template?.fieldHelper);
        break;
    case 'life-scout':
        target = targets.filter(u=>u.hp<u.maxHp).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
        break;
    case 'death-scout':
        if (hero.hp < hero.maxHp) target = targets[0];
        break;
    }
    return target ? {...lesson, target, card} : null;
}

export function checkedFieldSpell(battle, decision) {
    if (decision.mentorId === undefined) return null;
    const offer = fieldMentorOffer(battle,decision.targetId,decision.key);
    if (!offer || offer.id !== decision.mentorId || decision.key !== offer.key ||
        !offer.target || decision.targetId !== offer.target.id || decision.seq !== undefined ||
        decision.enchantSeq !== undefined || decision.runeId !== undefined || decision.capture || decision.pass) {
        throw Error(battle.firebirdSupport?'小鸟的合击已失效，请重新选择。':'导师借招已失效，请重新选择。');
    }
    return offer.card;
}

function castBird(mentorId) {
    return mentorId === echoStrike.id ? echoStrike : birdTrick(mentorId);
}

function fromFieldCast(battle, event) {
    const cast = battle.fieldCast;
    const turn = event.type === 'dot' ? event.fieldCastTurn : event.turn;
    return turn === cast.turn && event.card === cast.key && event.caster === battle.sides.near[0].id &&
        event.label !== 'reflection' && event.sourceType !== 'reflection';
}

// The same card can be in the player's deck or cast by another actor.
// Match the recorded loan even after the next decision or a replay.
export function fieldSpellTitle(battle, event) {
    if (event?.wordCardText) return event.wordCardText;
    const cast = battle?.fieldCast;
    if (!cast || !event || !fromFieldCast(battle, event)) return null;
    const bird = castBird(cast.mentorId);
    if(battle.islandScene==='puppet')return puppetSpellTitle(cast);
    return bird?.key === cast.key ? bird.action : phoenixReplyTitle(cast);
}

export function fieldMentorResult(battle, translate = source => source) {
    const cast = battle.fieldCast;
    if (!cast || battle.islandScene==='shadow') return null;
    const bird = castBird(cast.mentorId);
    if (!cast.ok) return bird?translate('和{bird}的合击没打中。').replace('{bird}',translate(bird.name)):'这次借招没能命中。下次也可以用自己的牌。';
    const events = battle.events.filter(e=>fromFieldCast(battle,e));
    const hits = events.filter(e=>e.type==='damage' && e.amount>0);
    if(bird){
        const damage=hits.filter(e=>e.target===cast.targetId).reduce((sum,e)=>sum+e.amount,0);
        const burns=events.filter(e=>e.type==='dot' && e.target===cast.targetId && e.amount>0);
        if(burns.length){
            const burned=burns.reduce((sum,e)=>sum+e.amount,0);
            return translate('{bird}和你使出「{spell}」，直击 {damage}，灼烧 {count} 次共 {burn}，合计 {total} 点伤害。')
                .replace('{bird}',translate(bird.name)).replace('{spell}',translate(bird.action))
                .replace('{damage}',String(damage)).replace('{count}',String(burns.length))
                .replace('{burn}',String(burned)).replace('{total}',String(damage+burned));
        }
        const line = damage
            ? cast.healed>0 ? '{bird}和你使出「{spell}」，命中造成 {damage} 点伤害，恢复 {hp} 点生命。'
                : '{bird}和你使出「{spell}」，命中造成 {damage} 点伤害。'
            : cast.healed>0 ? '{bird}和你使出「{spell}」，恢复 {hp} 点生命。' : '{bird}和你使出「{spell}」。';
        return translate(line).replace('{bird}',translate(bird.name)).replace('{spell}',translate(bird.action))
            .replace('{damage}',String(damage)).replace('{hp}',String(cast.healed));
    }
    const healed = cast.healed>0 && events.some(e=>e.type==='heal');
    switch (battle.fieldEncounter) {
    case 'fire-scout': return new Set(hits.map(e=>e.target)).size>1 ? '群攻同时击中了多个对手。' : null;
    case 'ice-scout': return '你给咕噜噜施放了护盾。';
    case 'storm-scout': return hits.length && battle.unitsById[cast.targetId]?.hp<=0 ? '你们打倒了后排的治疗者。' : null;
    case 'life-scout': return healed ? '你的治疗恢复了伤员的生命。' : null;
    case 'death-scout': return healed && hits.length ? '吸血反击既造成了伤害，也恢复了生命。' : null;
    default: return null;
    }
}

// The report reflects completed rescue and scout quests. It neither records
// conversations with absent NPCs nor awards language practice for battles.
export function fieldReportReady(save) {
    return save.openingJourney?.version === 1 && save.openingJourney.phase === 'done' &&
        [63001,63002,63003,63004,63005].every(id=>save.quests?.[id]?.claimed);
}
