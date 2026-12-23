import {installWordCards,activateWordCard,applyWordCardLevelScaling} from './word_cards_core.js';
import {configureTacticalEncounter,applyTacticalBalance,lockTacticalIntents,tacticalMonsterPick,recordTacticalResolution,recordTacticalStatus,recordTacticalResources} from './tactical_encounter_core.js';
import {applyPetTraitStats,validatePetTraits} from './adventure_pet_traits_core.js';
import {monsterCombatStats} from './combat_power_core.js';
import {chatSupportPick,BATTLE_CHAT} from './battle_chat_core.js';
import {earthEncounter} from './adventure_earth_core.js';
import {dailyBuffParams} from './language_daily_buff_core.js';
import {applyDungeonLanguageBuff,dungeonLanguageParams} from './adventure_dungeon_language_core.js';
import {applyTowerBlessingsToParty} from './tower_blessings_core.js';
import {applyHanziSealToHero} from './hanzi_seal_core.js';
import {applyCampfireBuffToParty} from './campfire_cooking_core.js';
import {applyPetSynergiesToParty} from './pet_synergy_core.js';
import { SimpleBot } from './combat_policy_core.js';
import { avoidBlockedAttack, pickOpenRingAllyAction } from './open_ring_ai_core.js';
import { openRingBonusCards, applyGoldenEnchantToCard } from './open_ring_cards_core.js';
import {dungeonTacticsMonsters,dungeonTacticPick} from './dungeon_tactics_core.js';
import {openingTrainingMonsters} from './opening_training_core.js';
import {lockPhoenixTarget,phoenixPick,resolvePhoenixHit} from './phoenix_trial_core.js';
import {islandFormation,startIslandScene,islandObjective,afterIslandSpell,prepareIslandAction} from './firebird_encounter_core.js';
import {dealExamOpening} from './camp_deck_coach_core.js';
import {checkedFieldSpell,fieldFormation} from './field_mentor_core.js';
import {stormLesson} from './storm_lesson_core.js';
import {followSpark} from './firebird_orders_core.js';
import {ReasoningBot} from './battle_ai/policy_core.js';
import {appendThreat,advanceThreat,threatTarget} from './combat_threat_core.js';
// Kids PvE port for the exported opening encounters. See docs/lua-mapping.md.
// arena_server.lua StartCombat L4208; AdvanceOneTurn L4520; PlayOneTurn L5100–5270.
import { createArena, validTargets } from './combat_arena_core.js';
import { defaultParams, resolveParams } from './combat_params_core.js';
import { generatePip,applyHpStats } from './combat_formulas_core.js';
import { useCard, tickDots, tickHots, cardTargetKind, isSupportedType, reviveGuardians } from './combat_cards_core.js';
import { catchChanceMilli, catchProbability, isCatchRuneCard } from './adventure_runes_core.js';
import { stampBattleMonsters } from './adventure_monster_pets_core.js';
import * as U from './combat_unit_core.js';

const emit = (a,e) => { const event={turn:a.turn,...e};a.events.push(event);a.onEvent?.(event); };
function runeCardReady(battle, row) {
    const card = battle.resolved.cards[row.key];
    return isSupportedType(card?.type) || isCatchRuneCard(card);
}
export function runeCardsInHand(battle,unitId=null) {
    if(unitId&&battle.localHumans?.[unitId])return runeCardsInHand({...battle,...battle.localHumans[unitId],localHumans:null});
    return (battle.runes||[]).filter(row=>row.count>(battle.runeUsed[row.itemId]||0)&&runeCardReady(battle,row)).map(row=>({key:row.key,runeId:row.itemId,seq:-row.itemId,count:row.count-(battle.runeUsed[row.itemId]||0)}));
}
export function createPveBattle({ dataset, player, monsters, monsterSlots = null, seed = 1, firstSide = 'near', party = null, captureStock = 0, heroLevel = 1, adventureParams = null, runes = [], ownedPets = [], threatRulesVersion = 0, reflectionRulesVersion = 0, standingWardRulesVersion = 0, webHpBuffRulesVersion = 0, magicStarHpRulesVersion = 0, stealthRulesVersion = 0, dispelRulesVersion = 0, specialCardRulesVersion = 0, captureRulesVersion = 0, petTraitRulesVersion = 0, monsterTraits = [], petTraitParams = null, monsterVitalityCap = null, monsterStatsVersion = 1, languageBuff = null, languageBuffLimits = null, localHumans = null, wordCards = null, wordCardScalingVersion = 0, tacticalEncounter = null, towerBlessings = null, hanziSeal = null, campfireBuff = null, petSynergies = null, openRingAnchor = null }) {
    if(![0,1].includes(petTraitRulesVersion))throw Error('宠物标签规则版本无效');
    if(petTraitRulesVersion===1){
        if(monsterTraits.length!==monsters.length)throw Error('怪物标签记录无效');
        monsterTraits.forEach(validatePetTraits);
        monsters=monsters.map((m,i)=>({...m,passiveTraits:{...monsterTraits[i]}}));
    }
    if(![0,1].includes(captureRulesVersion))throw Error('捕捉规则版本无效');
    if(monsterSlots&&(!Array.isArray(monsterSlots)||monsterSlots.length!==monsters.length||new Set(monsterSlots).size!==monsterSlots.length||monsterSlots.some(n=>!Number.isInteger(n)||n<0||n>3)))throw Error('怪物卡位无效');
    if(![0,1].includes(specialCardRulesVersion))throw Error('特殊卡牌规则版本无效');
    if(![0,1].includes(dispelRulesVersion))throw Error('之敌规则版本无效');
    if(![0,1].includes(stealthRulesVersion))throw Error('隐身规则版本无效');
    if(![0,1].includes(reflectionRulesVersion))throw Error('反射规则版本无效');
    if(![0,1].includes(standingWardRulesVersion))throw Error('常驻效果规则版本无效');
    if(![0,1].includes(webHpBuffRulesVersion))throw Error('网页生命加成规则版本无效');
    if(![0,1].includes(magicStarHpRulesVersion))throw Error('魔法星生命规则版本无效');
    if(![0,1,2,3,4,5].includes(threatRulesVersion))throw Error('仇恨规则版本无效');
    if(!Array.isArray(runes)||runes.some(row=>!row||!Number.isSafeInteger(row.itemId)||row.itemId<=0||!Number.isSafeInteger(row.count)||row.count<=0||typeof row.key!=='string'||!row.key)||new Set(runes.map(row=>row.itemId)).size!==runes.length)throw Error('符文检查点无效');
    if(!Array.isArray(ownedPets)||ownedPets.some(id=>typeof id!=='string'))throw Error('已拥有宠物记录无效');
    if(party){
        if(!Array.isArray(party)||party.length<1||party.length>4||party[0].id!==player.id||new Set(party.map(u=>u.id)).size!==party.length||new Set(party.map(u=>u.slot)).size!==party.length||party.some(u=>!Number.isInteger(u.slot)||u.slot<0||u.slot>3))throw Error('我方阵容必须使用四个不同卡位');
    }
    const params = defaultParams('kids');
    if(tacticalEncounter?.handSize!==undefined){
        if(![5,6,8].includes(tacticalEncounter.handSize))throw Error('战术手牌上限无效');
        params.global.handSize=tacticalEncounter.handSize;
    }
    if(petTraitParams)params.petTraits=structuredClone(petTraitParams);
    if(adventureParams)params.adventure={...params.adventure,...adventureParams};
    // PvE has neither the PvP escalating damage clock nor simulator balance overrides.
    params.global.arenaDamageBoostPerRound = 0;
    params.global.stormChargingWardIds = dataset.pve?.stormChargingWardIds || [];
    params.global.deckCapacity = player.deckCapacity;
    params.global.deckEachCapacity = player.deckEachCapacity;
    const combatDataset = specialCardRulesVersion === 1 && dataset.pve?.enrage
        ? {...dataset,cards:{...dataset.pve.enrage.cards,...dataset.cards}} : dataset;
    const resolved = resolveParams(combatDataset,params);
    applyTacticalBalance(resolved,tacticalEncounter,params.tacticalEncounter);
    const far = monsters.map((m,i) => {
        const stats = monsterCombatStats(m,{absolute:monsterStatsVersion===1,traitParams:resolved.petTraits});
        return { id:`mob${i}`, name:m.name, school:m.school, level:m.level, stats, deck:[], deckCapacity:0, deckEachCapacity:0 };
    });
    const arena = createArena({ resolved, near:party||[player], far, seed, firstSide });
    arena.mode = 'pve'; arena.currentSide = 'near'; arena.firstActingSide = firstSide;
    arena.specialCardRulesVersion=specialCardRulesVersion;arena.captureRulesVersion=captureRulesVersion;arena.petTraitRulesVersion=petTraitRulesVersion;arena.capturedTraits=[];
    arena.threatRulesVersion=threatRulesVersion;
    arena.reflectionRulesVersion=reflectionRulesVersion;
    arena.standingWardRulesVersion=standingWardRulesVersion;arena.webHpBuffRulesVersion=webHpBuffRulesVersion;arena.magicStarHpRulesVersion=magicStarHpRulesVersion;
    arena.stealthRulesVersion=stealthRulesVersion;arena.dispelRulesVersion=dispelRulesVersion;
    if(threatRulesVersion>=4)arena.advanceCasterThreat=caster=>{
        if(caster.isMob)advanceThreat(caster,arena.sides.near);
    };
    const threatWeight=caster=>threatRulesVersion<4?1:caster.stance?.name==='defensive'?resolved.adventure.defensiveThreatWeight:caster.stance?.name==='taunt'?resolved.adventure.tauntThreatWeight:1;
    if(threatRulesVersion>=4)arena.onDotThreat=(caster,target,ticks,area=false,absolute=true)=>{
        if(caster.isMob||!arena.sides.far.includes(target))return;
        const direct=ticks.map(damage=>Math.ceil((absolute?Math.abs(damage):damage)*arena.resolved.adventure.damageThreatRatio)).reverse();
        const splash=direct.map(value=>Math.ceil(value*arena.resolved.adventure.splashDamageThreatRatio));
        for(const mob of arena.sides.far)if(U.isAlive(mob)&&(!area||mob===target))appendThreat(mob,caster,0,mob===target?direct:splash);
    };
    if(threatRulesVersion>=4)arena.onHotThreat=(caster,ticks,area=false)=>{
        if(caster.isMob)return;
        const pending=ticks.map(heal=>Math.ceil((area?Math.ceil(heal*arena.resolved.adventure.areaHealThreatRatio):heal)*arena.resolved.adventure.singleHealThreatRatio)).reverse();
        for(const mob of arena.sides.far)if(U.isAlive(mob))appendThreat(mob,caster,0,pending);
    };
    if(threatRulesVersion>=3)arena.onAreaHealThreat=(caster,total)=>{
        if(caster.isMob)return;
        const amount=Math.ceil(total*arena.resolved.adventure.areaHealThreatRatio);
        for(const mob of arena.sides.far)if(U.isAlive(mob))appendThreat(mob,caster,amount,[],threatWeight(caster));
    };
    if(threatRulesVersion>=3)arena.onEffectThreat=(caster,target,key,area=false,targetOnly=false)=>{
        if(caster.isMob)return;
        if(threatRulesVersion<4&&['Stun','RemovePositiveWard','StealWard','SymmetryWards','ReflectionShield','AreaPowerPipBoost','AreaCleanse'].includes(key))return;
        const count=['AreaPowerPipBoost','AreaCleanse'].includes(key)?arena.sides.near.filter(U.isAlive).length:1;
        const amount=arena.resolved.adventure[`effectThreat${key}`]*count;
        if(!Number.isFinite(amount))return;
        for(const mob of arena.sides.far)if(U.isAlive(mob)&&(!targetOnly||mob===target))appendThreat(mob,caster,area||mob===target?amount:Math.ceil(amount*arena.resolved.adventure.splashManipulationThreatRatio),[],threatWeight(caster));
    };
    if(threatRulesVersion>=1)arena.onDamageThreat=(caster,target,damage,area=false,ratio=1)=>{
        if(caster.isMob)return;
        if(threatRulesVersion>=2&&!arena.sides.far.includes(target))return;
        const base=Math.ceil(Math.ceil(damage*arena.resolved.adventure.damageThreatRatio)*ratio);
        for(const mob of arena.sides.far)if(U.isAlive(mob)&&(!area||mob===target))appendThreat(mob,caster,mob===target?base:Math.ceil(base*arena.resolved.adventure.splashDamageThreatRatio),[],threatWeight(caster));
    };
    if(localHumans){
        const ids=Object.keys(localHumans);
        if(ids.length!==2||ids.some(id=>!arena.sides.near.some(u=>u.id===id)))throw Error('双人操控位无效');
        for(const id of ids){
            const r=localHumans[id];
            if(!r||!Number.isInteger(r.heroLevel)||r.heroLevel<1||!Number.isSafeInteger(r.captureStock)||r.captureStock<0||!Array.isArray(r.ownedPets)||r.ownedPets.some(p=>typeof p!=='string')||!Array.isArray(r.runes)||r.runes.some(row=>!row||!Number.isSafeInteger(row.itemId)||row.itemId<=0||!Number.isSafeInteger(row.count)||row.count<=0||typeof row.key!=='string'||!row.key)||new Set(r.runes.map(row=>row.itemId)).size!==r.runes.length)throw Error('双人资源检查点无效');
        }
        arena.localHumans=Object.fromEntries(ids.map(id=>[id,{...structuredClone(localHumans[id]),runeUsed:{},captureUsed:0,captured:[],capturedTraits:[]}]));
    }
    arena.runes=structuredClone(runes);arena.runeUsed={};arena.completedDecisions=0;
    if(threatRulesVersion>=2)arena.onSingleHealThreat=(caster,heal)=>{
        if(caster.isMob)return;
        const amount=Math.ceil(heal*arena.resolved.adventure.singleHealThreatRatio);
        for(const mob of arena.sides.far)if(U.isAlive(mob))appendThreat(mob,caster,amount,[],threatWeight(caster));
    };
    arena.monsterTemplates = monsters;arena.captureStock=captureStock;arena.captureUsed=0;arena.captured=[];arena.ownedPets=[...ownedPets];arena.heroLevel=heroLevel;arena.wordCardScalingVersion=wordCardScalingVersion;
    arena.openWorldRing=openRingAnchor?structuredClone(openRingAnchor):null;
    for(const [i,spec] of (party||[player]).entries()){const unit=arena.sides.near[i];unit.slot=spec.slot??i;unit.speciesId=spec.speciesId;if(spec.arenaProfile)unit.arenaProfile=structuredClone(spec.arenaProfile);else if(localHumans&&!spec.speciesId)unit.arenaProfile={name:spec.name,appearance:spec.appearance,bodyId:spec.bodyId,headId:spec.headId,customHead:spec.customHead,school:spec.school,mountId:spec.mountId};if(spec.passiveTraits)unit.passiveTraits={...spec.passiveTraits};if(spec.supportPetTraits)unit.supportPetTraits={...spec.supportPetTraits};if(Number.isFinite(spec.hp))unit.hp=Math.max(0,Math.min(unit.maxHp,Math.floor(spec.hp)));}
    const magicStarBaseMaxHp=new Map();
    if(magicStarHpRulesVersion===1)for(const unit of arena.sides.near){
        if(!unit.stats.magicStarHpPct)continue;
        // Adventure HP is stored without time-limited membership bonuses. Convert
        // once at entry; the shared base also strips meal/language/synergy HP at exit.
        const base=U.computeMaxHp({...unit,stats:{...unit.stats,magicStarHpPct:0}},resolved);
        magicStarBaseMaxHp.set(unit,base);
    }
    applyDungeonLanguageBuff(arena.sides.near[0],languageBuff,languageBuffLimits||resolved.dungeonLanguage);
    applyTowerBlessingsToParty(arena,towerBlessings);
    applyHanziSealToHero(arena,hanziSeal);
    applyCampfireBuffToParty(arena,campfireBuff);
    applyPetSynergiesToParty(arena,petSynergies);
    // Finish all temporary bonuses before converting from stored HP. Tower
    // blessings use the star-boosted max, while storage uses the non-member max.
    for(const [i,spec] of (party||[player]).entries()){
        const unit=arena.sides.near[i];
        const base=magicStarBaseMaxHp.get(unit)||(webHpBuffRulesVersion===1?unit.languageBaseMaxHp:0);
        if(!base)continue;
        unit.languageBaseMaxHp=base;
        // Exit rounds up to a stored HP point. Round down once, after all HP
        // bonuses, so entering and leaving cannot manufacture extra health.
        if(Number.isFinite(spec.hp))unit.hp=Math.floor(Math.max(0,Math.min(base,Math.floor(spec.hp)))*unit.maxHp/base);
    }
    monsters.forEach((m,i) => {
        const u = arena.sides.far[i]; if(monsterSlots)u.slot=monsterSlots[i]; u.isMob = true; u.maxHp = Number(m.maxHp||m.hp); u.hp = Math.min(u.maxHp, Number(m.hp));
        if(petTraitRulesVersion===1){
            // Only new story checkpoints carry this limit. Leave the trait
            // table, captured ranks, party and all legacy encounter HP intact.
            const vitality=applyPetTraitStats({},m.passiveTraits,resolved.petTraits).hpPct;
            const hpPct=Number.isFinite(monsterVitalityCap)&&monsterVitalityCap>=0?Math.min(vitality,monsterVitalityCap):vitality;
            u.hp=applyHpStats(u.hp,hpPct,0,'kids');
            u.maxHp=applyHpStats(u.maxHp,hpPct,0,'kids');
            u.passiveTraits={...m.passiveTraits};
        }
        u.template = m; u.aiMemory = { round:0, lastHp:petTraitRulesVersion===1?u.hp:m.hp };
        if(petTraitRulesVersion!==1)u.stats.powerPipPct = Number(m.attributes.power_pip_percent || 0);
        for (const key of [...m.pool.map(x=>x.key),...m.sequences.flat().map(x=>x.card),...m.genes.map(x=>x.card)].filter(Boolean)) {
            if (!resolved.cards[key] || !isSupportedType(resolved.cards[key].type)) throw new Error(`未支持的怪物卡牌：${key}`);
        }
    });
    for(const [i,spec] of (party||[player]).entries()){const unit=arena.sides.near[i];U.shuffleDeck(unit,arena.rng);for(const row of [...(spec.fixedCards||[])].reverse())for(let n=0;n<(row.count||1);n++){unit.deckSeq.unshift(row.key);unit.deckMap.unshift(0);}}
    // Encounter aid uses the native card without changing learned cards or the saved deck.
    for(let n=0;n<(resolved.tacticalEncounter?.loanShields||0);n++){
        arena.sides.near[0].deckSeq.unshift('Ice_GlobalShield');arena.sides.near[0].deckMap.unshift(0);
    }
    // First-30-min open-ring bonus combo pack: loans iconic school combo & summon spells cleanly without mutating saved decks.
    if(arena.openWorldRing&&!tacticalEncounter&&!localHumans&&resolved.openRing?.enabled!==false){
        const bonus=openRingBonusCards(arena.sides.near[0].school,resolved.cards,{heroLevel,maxBonusLevel:resolved.openRing?.bonusPackMaxLevel??5});
        for(const row of [...bonus].reverse())for(let n=0;n<(row.count||1);n++){
            arena.sides.near[0].deckSeq.unshift(row.key);arena.sides.near[0].deckMap.unshift(0);
        }
    }
    for(const [i,spec] of (party||[player]).entries())if(spec.petCards)U.preparePetCards(arena.sides.near[i],spec.petCards,arena.rng);
    if(wordCards){if(localHumans)throw Error('双人战斗暂不支持文字卡');installWordCards(arena.sides.near[0],wordCards,resolved.cards);}
    emit(arena,{type:'combat_start',firstSide,mode:'pve'});
    configureTacticalEncounter(arena,tacticalEncounter);
    advancePveRound(arena); return arena;
}
function advancePveRound(a) {
    a.turn++; a.phase='pick';
    if(a.threatRulesVersion>=1&&a.threatRulesVersion<4)for(const mob of a.sides.far)advanceThreat(mob,a.sides.near);
    for (const u of [...a.sides.near,...a.sides.far]) {
        if (!U.isAlive(u)) continue;
        if (!u.hasStartupPips) {
            if (u.isMob) {
                u.pips={normal:Number(u.template.attributes.startup_pips_normal || 0),power:Number(u.template.attributes.startup_pips_power || 0)};
                u.hasStartupPips=true;
            } else U.setStartupPips(u,a.resolved);
        }
        const kind = u.isMob ? generatePip(a.rng,u.pips,u.stats.powerPipPct,a.resolved.global.maxPips,'kids') : U.generateUnitPip(u,a,a.resolved,a.rng);
        U.validateCooldown(u); U.validateRounds(u);
        if (!u.isMob) { U.validateDiscardedCards(u); U.prepareCard(u,a.resolved.global.handSize); }
        emit(a,{type:'pip',unit:u.id,kind,pips:{...u.pips}});
    }
    lockTacticalIntents(a);
    lockPhoenixTarget(a);
    emit(a,{type:'turn_begin',side:'near'});
}
// mob_server.lua PickFromCards L4474: inclusive [0,total] weighted draw.
function weighted(a, rows) {
    if (!rows.length) return null;
    let value=a.rng.int(0,rows.reduce((n,x)=>n+x.weight,0));
    for (const row of rows) { value-=row.weight; if(value<=0)return row.key; }
    return null;
}
function fromPool(a,u,pool) {
    const nonzero=pool.filter(x=>a.resolved.cards[x.key].pipcost !== 0), zero=pool.filter(x=>a.resolved.cards[x.key].pipcost === 0);
    const key=weighted(a,nonzero), fallback=weighted(a,zero);
    return key && U.canCast(u,a.resolved.cards[key],a.resolved) ? key : fallback;
}
// mob_server.lua L4759–5040: independent before/normal/after sequences, then HP genes, then pool.
export function pickMonsterCard(a,u,phase='normal') {
    if(a.islandScene==='tide'&&a.turn===1&&phase==='after'&&u===a.sides.far[0]&&!a.tideEscaped){
        return {key:'Ice_Rune_AreaAttack_Level2',force_pip_cost:0,scripted:true,speak:'潮水来了！',target_hostile:'threat_highest'};
    }
    const shadow=phoenixPick(a,u,phase);if(shadow!==undefined)return shadow;
    const tactical=tacticalMonsterPick(a,u,phase);if(tactical!==undefined)return tactical;
    const memory=u.aiMemory,m=u.template,round=phase==='normal'?++memory.round:(phase==='before'?memory.round+1:memory.round);
    if(m.dungeonTactic){if(phase!=='normal')return null;memory.lastHp=u.hp;return dungeonTacticPick(m,round,a.resolved.cards);}
    const suffix=phase==='before'?'-':phase==='after'?'+':'';
    const candidates=m.sequences.filter(rows=>rows.some(r=>String(r.round).endsWith(suffix) && (suffix || !/[+-]$/.test(r.round))));
    const indexKey=`sequence_${phase}`;
    if (candidates.length) {
        if (memory[indexKey] === undefined) memory[indexKey]=a.rng.int(0,candidates.length-1);
        // mob_server.lua L4797 / L4883 guards a missing retained sequence after enrage.
        const entry=candidates[memory[indexKey]]?.find(r=>r.round===String(round)+suffix);
        if (entry) { memory.lastHp=u.hp; return { ...entry, key:entry.card, scripted:true }; }
    }
    if (phase!=='normal')return null;
    const priorities=[...new Set(m.genes.map(g=>Number(g.priority)))].sort((x,y)=>x-y);
    for (const priority of priorities) {
        let roll=a.rng.int(0,100);
        for (const gene of m.genes.filter(g=>Number(g.priority)===priority)) {
            const weight=Number(gene.priority_weight_percent ?? 100);
            const pct=u.hp*100/u.maxHp, previous=memory.lastHp*100/u.maxHp;
            const range=gene.hp_range?.split(',').map(Number);
            const matches=gene.hp_drop !== undefined ? previous>=Number(gene.hp_drop) && pct<=Number(gene.hp_drop) : range && pct>=range[0] && pct<=range[1];
            if(roll<=weight && matches) {
                const key=gene.card || fromPool(a,u,m.cardsets[gene.card_set] || []);
                memory.lastHp=u.hp;return { ...gene,key,scripted:!!gene.card };
            }
            roll-=weight;
        }
    }
    memory.lastHp=u.hp;
    return {key:fromPool(a,u,m.pool),target_hostile:'threat_highest',target_friendly:'self'};
}
function targetFor(a,u,card,pick) {
    const targets=validTargets(a,u,card); if(!targets.length)return null;
    const friendly=cardTargetKind(card)!=='hostile';
    const tag=friendly?pick.target_friendly:pick.target_hostile;
    if (!friendly && ((a.turn===2 && a.fieldEncounter==='ice-scout') || (a.turn===1 && a.fieldEncounter==='life-scout'))) {
        const partner=targets.find(t=>t.speciesId==='legacy_gululu');
        if(partner)return partner;
    }
    if(tag==='self')return targets.find(t=>t.id===u.id)||targets[0];
    if(tag==='max_max_hp')return [...targets].sort((x,y)=>y.maxHp-x.maxHp)[0];
    if(tag==='lowest_hp')return [...targets].sort((x,y)=>x.hp-y.hp)[0];
    if(tag==='random_friendly'||tag==='random_hostile')return a.rng.pick(targets);
    if(a.threatRulesVersion>=1&&(tag==='threat_highest'||tag==='threat_lowest'))return threatTarget(u,targets,tag==='threat_lowest');
    return targets[0]; // One solo player means threat_highest has exactly one hostile candidate.
}
export function applyLearningSpeech(a, progress) {
    const value = Math.max(0, Math.min(100, Number(progress) || 0));
    a.learningProgress = Math.max(a.learningProgress || 0, value);
    if (a.tacticalEncounter) return a.learningProgress;
    if (a.learningProgress >= 100) {
        for (const unit of a.sides.far) unit.hp = 0;
        finished(a);
        return a.learningProgress;
    }
    if (a.learningProgress >= 50 && !a.learningWeakened) {
        a.learningWeakened = true;
        for (const unit of a.sides.far) {
            if (!U.isAlive(unit)) continue;
            unit.hp = Math.max(1, unit.hp - Math.max(1, Math.floor(unit.maxHp * 0.25)));
        }
        emit(a, { type: 'learning_weaken' });
    }
    return a.learningProgress;
}
function finished(a) {
    if(a.finished)return true;
    reviveGuardians(a);
    if(!a.sides.near.some(U.isAlive))a.winner='far';
    else if((a.islandScene&&islandObjective(a))||!a.sides.far.some(U.isAlive))a.winner='near';
    else if(a.remainingRounds<=0)a.winner=null;
    else return false;
    a.finished=true;a.phase='done';emit(a,{type:'combat_end',winner:a.winner});return true;
}
function beforeAct(a,u) {
    tickDots(a,u);
    const diedFromDot = !U.isAlive(u);
    if(finished(a)||diedFromDot)return false;
    tickHots(a,u);
    if(u.stunned) {u.stunned=false;emit(a,{type:'pass',caster:u.id,reason:'stunned'});return false;}
    if(u.freezeRounds>0){emit(a,{type:'pass',caster:u.id,reason:'frozen'});return false;}
    return U.isAlive(u);
}
function monstersAct(a,phase) {
    for(const u of a.sides.far) {
        if(finished(a))return;
        if(!U.isAlive(u)){
            if(phase==='normal')recordTacticalResolution(a,u,tacticalMonsterPick(a,u,phase),'defeated');
            continue;
        }
        const pick=pickMonsterCard(a,u,phase);
        if(!pick?.key){if(phase==='normal'&&beforeAct(a,u)){emit(a,{type:'pass',caster:u.id,reason:'no_spell'});recordTacticalResolution(a,u,pick,'waiting');}continue;}
        if(!beforeAct(a,u)){recordTacticalResolution(a,u,pick,U.isAlive(u)?'controlled':'defeated');continue;}
        const base=a.resolved.cards[pick.key];
        if(!base)throw new Error(`未支持的怪物技能：${pick.key}`);
        const card={...base,accuracy:Number(base.accuracy)+Number(pick.accuracy_boost||0)};
        if(pick.force_pip_cost!==undefined)card.pipcost=Number(pick.force_pip_cost);
        if(pick.speak)emit(a,{type:'speak',caster:u.id,text:pick.speak});
        const locked=pick.lockedTactic||pick.phoenix;
        const target=locked?validTargets(a,u,card).find(t=>pick.scope==='all'?pick.affectedTargetIds.includes(t.id):t.id===pick.targetId):targetFor(a,u,card,pick);
        if(locked&&!target){emit(a,{type:'pass',caster:u.id,reason:'locked_target_unavailable'});recordTacticalResolution(a,u,pick,'target_unavailable');continue;}
        const eventStart=a.events.length;
        const statusEvents=[],statusSink=a.onStatusEffect;
        if(pick.lockedTactic)a.onStatusEffect=e=>{statusEvents.push(e);statusSink?.(e);};
        let result;
        try{result=useCard(a,u,card,target);}finally{if(pick.lockedTactic)a.onStatusEffect=statusSink;}
        if(pick.phoenix)resolvePhoenixHit(a,target,eventStart);
        recordTacticalResolution(a,u,pick,result.ok?'resolved':result.fizzled?'fizzled':'unavailable',[...a.events.slice(eventStart).filter(e=>e.type!=='effect_used'&&e.sourceType!=='effect_used'),...statusEvents]);
        finished(a);
    }
}
export function playPveRound(a,decision,assist=null) {
    if(!a.tacticalEncounter)return playPveRoundInternal(a,decision,assist);
    const statusSink=a.onStatusEffect;
    a.onStatusEffect=e=>{recordTacticalStatus(a,e);statusSink?.(e);};
    try{return playPveRoundInternal(a,decision);}finally{a.onStatusEffect=statusSink;}
}
/** Deterministically add an AI/player ally into an open near-side slot (0..3) mid-battle. */
export function joinPveAlly(arena, spec) {
    if (!arena || arena.finished) throw Error('战斗已经结束');
    if (!spec || typeof spec !== 'object') throw Error('入阵伙伴数据无效');
    if (arena.sides.near.length >= 4) throw Error('法阵友方席位已满');
    const usedSlots = new Set(arena.sides.near.map(u => u.slot));
    let slot = Number.isInteger(spec.slot) && spec.slot >= 0 && spec.slot <= 3 && !usedSlots.has(spec.slot) ? spec.slot : -1;
    if (slot < 0) {
        for (let s = 0; s < 4; s++) if (!usedSlots.has(s)) { slot = s; break; }
    }
    if (slot < 0) throw Error('法阵没有空闲卡位');
    const id = typeof spec.id === 'string' && spec.id && !arena.unitsById[spec.id] ? spec.id : `ally_join_${slot}_${arena.sides.near.length}`;
    const unit = U.createUnit({ ...spec, id, side: 'near', slot }, arena.resolved);
    Object.defineProperty(unit, '_arena', { value: arena, enumerable: false, writable: true });
    unit.slot = slot;
    if (spec.arenaProfile) unit.arenaProfile = structuredClone(spec.arenaProfile);
    if (Number.isFinite(spec.hp)) unit.hp = Math.max(1, Math.min(unit.maxHp, Math.floor(spec.hp)));
    arena.sides.near.push(unit);
    arena.unitsById[unit.id] = unit;
    U.shuffleDeck(unit, arena.rng);
    for (const row of [...(spec.fixedCards || [])].reverse()) {
        for (let n = 0; n < (row.count || 1); n++) { unit.deckSeq.unshift(row.key); unit.deckMap.unshift(0); }
    }
    U.setStartupPips(unit, arena.resolved);
    const kind = U.generateUnitPip(unit, arena, arena.resolved, arena.rng);
    U.prepareCard(unit, arena.resolved.global.handSize);
    emit(arena, {
        type: 'ally_join',
        unit: unit.id,
        slot: unit.slot,
        name: unit.name,
        school: unit.school,
        profile: unit.arenaProfile ? structuredClone(unit.arenaProfile) : null,
        hp: unit.hp,
        maxHp: unit.maxHp,
        pips: { ...unit.pips },
        pipKind: kind,
    });
    return unit;
}
// Only this turn's player choices authorize automatic follow-up attacks. A
// single self-buff, discard or stale target on a pass cannot carry later turns.
function openingSupportOnly(arena, decision, picks, unit) {
    if (arena.openingCooperationVersion !== 1) return false;
    if (decision.squadIntent?.intent === 'cover' && stormLesson(arena)) return true;
    for (const [id, pick] of picks) {
        if (!pick.pass && !pick.capture && U.isAlive(arena.unitsById[id]) &&
            arena.unitsById[pick.targetId]?.side === 'far') return false;
    }
    if (decision.chatRequest === 'attack') return false;
    const command = decision.squadIntent;
    if (command?.allyId && command.allyId !== unit.id) return true;
    const intent = typeof command === 'string' ? command : command?.intent;
    return intent !== 'focus' && intent !== 'combo';
}

function playPveRoundInternal(a,decision,assist=null) {
    decision=structuredClone(decision);
    if(decision?.joiningAllies!==undefined){
        if(!Array.isArray(decision.joiningAllies)||decision.joiningAllies.length+a.sides.near.length>4)throw Error('入阵伙伴列表无效');
    }
    const joiningIds=new Set((decision?.joiningAllies||[]).map(s=>s?.id).filter(Boolean));
    if(decision?.aiVersion!==undefined&&decision.aiVersion!==1)throw Error('战斗 AI 版本不兼容');
    if(decision?.aiVersion===1){
        if(decision.aiPicks!==undefined&&(!decision.aiPicks||typeof decision.aiPicks!=='object'||Array.isArray(decision.aiPicks)||Object.keys(decision.aiPicks).some(id=>!joiningIds.has(id)&&!a.sides.near.some(u=>u.id===id&&(a.localHumans?!a.localHumans[id]:u!==a.sides.near[0])))))throw Error('伙伴 AI 记录无效');
        decision.aiPicks={...(decision.aiPicks||{})};
    }
    if(a.finished)throw new Error('战斗已经结束');
    if(decision?.chatRequest!==undefined&&!BATTLE_CHAT.some(row=>row.id===decision.chatRequest&&row.intent))throw Error('战斗对白请求无效');
    if(!decision||typeof decision!=='object'||Array.isArray(decision)||decision.discardSeqs!==undefined&&!Array.isArray(decision.discardSeqs))throw Error('战斗决定无效');
    const ids=a.localHumans?Object.keys(a.localHumans):[a.sides.near[0].id];
    if(a.localHumans&&(!decision.humanDecisions||Object.keys(decision.humanDecisions).length!==ids.length||ids.some(id=>!decision.humanDecisions[id])))throw Error('请等待两位玩家选择完毕');
    const actions=new Map(),picks=new Map();
    function prepareHuman(u,decision,resources){
    const discarded=decision.discardSeqs || [];
    const loan=checkedFieldSpell(a,decision);
    if(!decision||typeof decision!=='object'||Array.isArray(decision)||!Array.isArray(discarded))throw Error('战斗决定无效');
    const rune=decision.runeId===undefined?null:resources.runes.find(row=>row.itemId===decision.runeId);
    const runeCard=rune?a.resolved.cards[rune.key]:null;
    if(decision.runeId!==undefined&&(!rune||rune.key!==decision.key||decision.pass||decision.capture||!U.isAlive(u)||(resources.runeUsed[rune.itemId]||0)>=rune.count||!(isSupportedType(runeCard?.type)||isCatchRuneCard(runeCard))))throw Error('符文不可用或数量不足');
    for(const seq of discarded) if(!Number.isInteger(seq)||u.deckMap[seq]!==1)throw new Error('无法弃掉这张牌');
    if(decision.capture){
        const target=a.unitsById[decision.targetId];
        if(!U.isAlive(u)||!target?.isMob||!U.isAlive(target)||!target.template.speciesId||target.template.unlockLevel>resources.heroLevel||resources.captureUsed>=resources.captureStock)throw Error('无法捕获：需要晶球、存活的野生宠物和解锁等级');
    }
    if(!decision.pass&&!decision.capture&&U.isAlive(u)) {
        if(!loan&&!rune&&(!Number.isInteger(decision.seq)||!U.selectableCards(u).some(h=>h.seq===decision.seq&&h.key===decision.key)||discarded.includes(decision.seq)))throw new Error('请选择手中的卡牌');
        const word=u.wordCards?.[decision.seq];
        if(word&&!word.activated){if(a.replaying&&decision.wordCardId===word.id)activateWordCard(u,decision.seq);else throw Error('请先激活文字卡');}
        if(word)decision.wordCardId=word.id;
        const card=loan||a.resolved.cards[decision.key];
        if(!U.canCast(u,card,a.resolved))throw new Error('魔力不足或技能尚在冷却');
        if(!validTargets(a,u,card).some(t=>t.id===decision.targetId))throw new Error('请选择有效目标');
    }
    return ()=>{
        if(finished(a)||!U.isAlive(u)||!beforeAct(a,u))return;
        recordTacticalResources(a,u,decision);
        u.turnsPlayed++;
        if(decision.capture){
            resources.captureUsed++;const target=a.unitsById[decision.targetId],p=a.resolved.adventure;
            const success=U.isAlive(target)&&a.rng.float()<p.captureBase+p.captureWounded*(1-target.hp/target.maxHp);
            if(success){resources.captured.push(target.template.speciesId);resources.capturedTraits.push({...target.passiveTraits});target.hp=0;}
            emit(a,{type:'capture',caster:u.id,target:target.id,success});
        }
        else if(decision.pass)emit(a,{type:'pass',caster:u.id,reason:'pass'});
        else if(rune&&isCatchRuneCard(a.resolved.cards[decision.key])){
            const target=a.unitsById[decision.targetId];
            // card_server.lua L2298 returns before CatchPet when the mob is already dead, so the rune stays.
            if(!U.isAlive(target)||(a.captureRulesVersion!==1&&target.enragedBy))emit(a,{type:'pass',caster:u.id,reason:target.enragedBy?'enraged_target':'dead_target'});
            else {
                const card=a.resolved.cards[decision.key];
                const force=target.template.attributes?.catch_pet_force_chance_percent;
                const milli=catchChanceMilli(card.params.base_weight,target.hp,target.maxHp,resources.heroLevel,target.level,force??null);
                // player_server.lua L1125: math.random(0,1000) <= chance_multi_1000. Both results still cast.
                const success=a.captureRulesVersion===1?a.rng.float()<catchProbability({...a,heroLevel:resources.heroLevel,ownedPets:resources.ownedPets},card,target):a.rng.int(0,1000)<=milli;
                resources.runeUsed[rune.itemId]=(resources.runeUsed[rune.itemId]||0)+1;
                if(success){resources.captured.push(target.template.speciesId);resources.capturedTraits.push({...target.passiveTraits});target.hp=0;}
                emit(a,{type:'capture',caster:u.id,target:target.id,success,runeId:rune.itemId});
            }
        }
        else {
            const card=a.resolved.cards[decision.key],target=a.unitsById[decision.targetId];
            if(U.isAlive(target)){
                const start=a.events.length;
                const originalStats=u.stats;
                const enchanted=!!(a.openWorldRing&&!rune&&Number.isInteger(decision.enchantSeq)&&decision.enchantSeq===decision.seq);
                const castCard=enchanted?applyGoldenEnchantToCard(card,a.resolved.openRing?.enchantBoostPct??12):card;
                try{
                    if(decision.seq>=U.PET_CARD_SEQ_BASE&&u.supportPetTraits)u.stats=applyPetTraitStats(u.stats,Object.fromEntries(Object.entries(u.supportPetTraits).filter(([key])=>['attack','critical','accuracy','healing'].includes(key))),a.resolved.petTraits);
                    a.wordCardCast=u.wordCards?.[decision.seq]?{...u.wordCards[decision.seq],seq:decision.seq,caster:u.id}:null;
                    if(a.wordCardCast&&a.wordCardScalingVersion===1&&a.heroLevel>1)u.stats=applyWordCardLevelScaling(u.stats,a.heroLevel);
                    const healedBefore=u.totals.healDone;
                    const outcome=useCard(a,u,loan||castCard,target,rune?undefined:decision.seq);
                    if(loan)a.fieldCast={turn:a.turn,mentorId:decision.mentorId,key:decision.key,targetId:target.id,
                        healed:u.totals.healDone-healedBefore,ok:!!outcome.ok};
                    if(a.islandScene)afterIslandSpell(a,loan||castCard,target,start,outcome.ok);
                }finally{u.stats=originalStats;a.wordCardCast=null;}
                if(enchanted){
                    for(let idx=start;idx<a.events.length;idx++)if(a.events[idx].type==='cast'&&a.events[idx].caster===u.id)a.events[idx].enchanted=true;
                }
                if(rune&&a.events.slice(start).some(event=>event.type==='cast'&&event.caster===u.id&&event.card===rune.key))resources.runeUsed[rune.itemId]=(resources.runeUsed[rune.itemId]||0)+1;
            }
        }
        finished(a);
    };
    }
    for(const id of ids){
        const pick=a.localHumans?decision.humanDecisions[id]:decision;
        picks.set(id,pick);actions.set(id,prepareHuman(a.unitsById[id],pick,a.localHumans?.[id]||a));
    }
    a.phase='play';
    for(const spec of decision.joiningAllies||[])joinPveAlly(a,spec);
    for(const [id,pick] of picks)for(const seq of pick.discardSeqs||[])U.discardCard(a.unitsById[id],seq);
    if(a.islandScene)prepareIslandAction(a,decision);
    monstersAct(a,'before');
    const partyAct=()=>{
        const caught=new Set();
        for(const unit of [...a.sides.near].sort((x,y)=>(x.slot??0)-(y.slot??0))){
            const pick=picks.get(unit.id);
            if(pick&&(pick.capture||pick.runeId!==undefined&&isCatchRuneCard(a.resolved.cards[pick.key]))){actions.get(unit.id)();caught.add(unit.id);}
        }
        for(const unit of [...a.sides.near].sort((x,y)=>(x.slot??0)-(y.slot??0))){
            if(finished(a))return;
            if(actions.has(unit.id)){if(!caught.has(unit.id))actions.get(unit.id)();continue;}
            if(!U.isAlive(unit)||!beforeAct(a,unit))continue;
            if(a.replaying&&decision.aiVersion===1&&!decision.aiPicks[unit.id])throw Error('战报缺少伙伴行动');
            const useRingAi=decision.squadIntent||(a.openWorldRing&&!decision.chatRequest);
            // A live teammate may borrow one ally. Recheck after earlier casts, then
            // record only the resolved pick in aiPicks so replay needs no connection.
            const requested=!a.replaying && a.openWorldRing && unit.arenaProfile && assist?.id===unit.id && assist.turn===a.turn ? assist.pick : null;
            const borrowed=requested && U.selectableCards(unit).some(h=>h.seq===requested.seq && h.key===requested.key
                && U.canCast(unit,a.resolved.cards[h.key],a.resolved)
                && validTargets(a,unit,a.resolved.cards[h.key]).some(t=>t.id===requested.targetId))
                ? {seq:requested.seq,key:requested.key,targetId:requested.targetId} : null;
            // A replay or a valid live guest already chose a legal move. The
            // support-only rule applies strictly to autonomous allies and pets.
            let pick=decision.aiVersion===1 ? decision.aiPicks[unit.id]||borrowed : null;
            if(!pick&&a.islandScene==='chief'&&U.isAlive(a.sides.near[0]))pick=followSpark(a,unit,decision);
            if(!pick && openingSupportOnly(a,decision,picks,unit)){
                const request=decision.squadIntent?.intent==='cover' && stormLesson(a) ? 'help' : decision.chatRequest;
                pick=chatSupportPick(a,unit,request,decision.targetId)
                    ||pickOpenRingAllyAction(a,unit,decision.squadIntent,{supportOnly:true});
            }
            if(!pick){
                if(decision.aiVersion!==1)pick=new SimpleBot().pick(a,unit);
                else if(useRingAi)pick=pickOpenRingAllyAction(a,unit,decision.squadIntent);
                else {
                    pick=chatSupportPick(a,unit,decision.chatRequest,decision.targetId)||new ReasoningBot().pick(a,unit,{periodicsApplied:true});
                    if(a.openWorldRing||a.islandScene==='claw')pick=avoidBlockedAttack(a,unit,pick);
                }
            }
            if(decision.aiVersion===1){
                if(!pick||typeof pick!=='object'||(pick.discardSeqs!==undefined&&(!Array.isArray(pick.discardSeqs)||pick.discardSeqs.some(seq=>!Number.isInteger(seq)||unit.deckMap[seq]!==1||seq===pick.seq))))throw Error('伙伴弃牌无效');
                if(!pick.pass&&!U.selectableCards(unit).some(h=>h.seq===pick.seq&&h.key===pick.key&&U.canCast(unit,a.resolved.cards[h.key],a.resolved)&&validTargets(a,unit,a.resolved.cards[h.key]).some(t=>t.id===pick.targetId)))throw Error('伙伴 AI 决定无效');
                decision.aiPicks[unit.id]=structuredClone(pick);
                for(const seq of pick.discardSeqs||[])U.discardCard(unit,seq);
            }
            unit.turnsPlayed++;
            if(pick.pass)emit(a,{type:'pass',caster:unit.id,reason:'pass'});
            else {
                const card=a.resolved.cards[pick.key],target=a.unitsById[pick.targetId],start=a.events.length;
                const outcome=useCard(a,unit,card,target,pick.seq);
                if(a.islandGuardVersion===1)afterIslandSpell(a,card,target,start,outcome.ok);
            }
        }
    };
    if(a.firstActingSide==='far') {monstersAct(a,'normal');partyAct();}
    else {partyAct();monstersAct(a,'normal');}
    monstersAct(a,'after');
    if(!a.finished) {
        a.remainingRounds--;emit(a,{type:'turn_end'});
        if(!finished(a))advancePveRound(a);
    }
    a.completedDecisions++;
    a.lastDecision=decision;
    return a;
}
export function restorePveBattle(dataset,content,checkpoint) {
    const encounter=content.encounters.find(e=>e.id===checkpoint.encounterId)||earthEncounter(content,checkpoint.encounterId);
    if(!encounter&&!checkpoint.monster)throw new Error('存档中的战斗地点不存在');
    const monsters=checkpoint.dungeonMonsterIds?checkpoint.dungeonMonsterIds.map(id=>content.monsters[id]):[checkpoint.monster||content.monsters[encounter.monsterId]];
    const replayMonsters=checkpoint.towerHpGrowthVersion===1?monsters:monsters.map(monster=>
        monster?.legacyTowerHp===undefined?monster:{...monster,hp:monster.legacyTowerHp});
    const base=dungeonTacticsMonsters(openingTrainingMonsters(replayMonsters,checkpoint),checkpoint);
    const templates=islandFormation(fieldFormation(base,checkpoint),checkpoint);
    const monsterTraits=templates===base?checkpoint.monsterTraits:
        [...(checkpoint.monsterTraits||[]),...templates.slice(1).map(()=>({}))];
    // Extra story targets occupy free seats only in this battle. The ring
    // and its saved monster slots still describe the original wild group.
    let monsterSlots=checkpoint.dungeonMonsterSlots;
    if(monsterSlots&&templates.length>base.length){
        const free=[0,1,2,3].filter(slot=>!monsterSlots.includes(slot));
        monsterSlots=[...monsterSlots,...free.slice(0,templates.length-base.length)];
    }
    const a=createPveBattle({dataset,openRingAnchor:checkpoint.openRingAnchor||null,tacticalEncounter:checkpoint.tacticalEncounter,towerBlessings:checkpoint.towerBlessings,hanziSeal:checkpoint.hanziSeal,campfireBuff:checkpoint.campfireBuff,petSynergies:checkpoint.petSynergies,wordCards:checkpoint.wordCards,wordCardScalingVersion:checkpoint.wordCardScalingVersion||0,localHumans:checkpoint.localHumans,player:checkpoint.player,monsters:stampBattleMonsters(templates,content,dataset),monsterSlots,seed:checkpoint.seed,party:checkpoint.party,captureStock:checkpoint.captureStock,heroLevel:checkpoint.heroLevel,adventureParams:checkpoint.adventureParams,runes:checkpoint.runes,ownedPets:checkpoint.ownedPets||[],threatRulesVersion:checkpoint.threatRulesVersion,reflectionRulesVersion:checkpoint.reflectionRulesVersion,standingWardRulesVersion:checkpoint.standingWardRulesVersion,webHpBuffRulesVersion:checkpoint.webHpBuffRulesVersion,magicStarHpRulesVersion:checkpoint.magicStarHpRulesVersion,stealthRulesVersion:checkpoint.stealthRulesVersion,dispelRulesVersion:checkpoint.dispelRulesVersion,specialCardRulesVersion:checkpoint.specialCardRulesVersion,captureRulesVersion:checkpoint.captureRulesVersion,petTraitRulesVersion:checkpoint.petTraitRulesVersion,monsterTraits,petTraitParams:checkpoint.petTraitParams,
        monsterVitalityCap:checkpoint.islandScene&&!checkpoint.localHumans?checkpoint.adventureParams?.islandVitalityCap:null,
        monsterStatsVersion:checkpoint.equipmentStatsVersion>=2?1:0,languageBuff:checkpoint.languageBuff,languageBuffLimits:checkpoint.dailyLanguageVersion===1?dailyBuffParams(content):dungeonLanguageParams(content)});
    if(checkpoint.fieldMentorVersion===1&&!checkpoint.localHumans)a.fieldEncounter=checkpoint.encounterId;
    startIslandScene(a,checkpoint.islandScene,checkpoint.islandGuardVersion);
    if(a.islandScene==='puppet'&&[1,2].includes(checkpoint.angusHelpVersion))a.angusHelpVersion=checkpoint.angusHelpVersion;
    if(checkpoint.examOpening===1&&a.fieldEncounter==='death-scout'){
        a.examOpening=true;
        a.examPlan=checkpoint.examPlan;
        dealExamOpening(a.sides.near[0],content,a.resolved);
    }
    if(checkpoint.firebirdSupport&&!checkpoint.localHumans)a.firebirdSupport=checkpoint.firebirdSupport;
    if(checkpoint.openingCooperationVersion===1)a.openingCooperationVersion=1;
    a.replaying=true;for(const decision of checkpoint.decisions)playPveRound(a,decision);a.replaying=false;
    for(const [seq,row] of Object.entries(a.sides.near[0].wordCards||{}))if(a.sides.near[0].deckMap[seq]===1&&checkpoint.wordCards.activated.includes(row.id))activateWordCard(a.sides.near[0],Number(seq));
    return a;
}
