// adventure/open_ring_controller.js — Orchestrates live ambient open battle rings, outside spectating/drop-in, mid-battle AI joins, bilingual squad banter & post-battle follow.
import {ringHandOptions} from '../live_ring_core.js';
import {openingJourneyActive} from '../opening_journey_core.js';
import {campGuidance} from '../camp_lantern_core.js';
import {stormChoices} from '../storm_lesson_core.js';
import {openingRoundPlans} from '../opening_round_plan_core.js';
import {rescueOrders} from '../firebird_orders_core.js';
import {islandSquad,islandTurnSpeech,islandImpactSpeech,orderSpeech} from '../island_squad_speech_core.js';
import {createLiveRing} from '../social/live_ring.js';
import * as P from '../combat_pve_core.js';
import { ReasoningBot } from '../battle_ai/policy_core.js';
import { createRng, hashSeed } from '../rng_core.js';
import { encounterCoolingDown } from '../adventure_encounter_cooldown_core.js';
import { withBattlePointer, nextBattlePointer } from '../battle_pointer_core.js';
import { presentationEventDurationMs, presentationEventProgress } from '../battle_presentation_core.js';
import { castHitReactions } from '../actor_animation_core.js';
import { presentedEnvironment } from '../spell_environment_core.js';
import { captureBattlePresentation, battleStatusChanges } from '../views/adventure/view_battle_presentation.js';
import {
    OPEN_RING_DEFAULTS,
    buildRingAllySpec,
    isPointOnRingDisk,
    isRingSpotCoolingDown,
    nextFreeRingSlot,
    openRingParams,
    openRingProximity,
    openRingSlotPoint,
    openRingSupportsWorld,
    pickOpenRingSeat,
    spectatorFacingToward,
    spectatorSpotOutsideRing,
} from '../open_ring_core.js';
import {
    assignPeerQuestPace,
    assignPeerVibe,
    buildQuestAwarePeerLine,
    monsterEnglishLabel,
    pickCampPlazaQuestEncounter,
    resolvePlayerQuestContext,
    selectQuestAlignedRingAnchors,
} from '../open_ring_quest_core.js';
import { ambientCastTag, selectComplementaryAlly, shouldTriggerMidBattleJoin, diagnoseAllyPlay, isRingShield, isSingleTargetShield, requestedShieldIndex } from '../open_ring_ai_core.js';
import { wordLanguage } from '../word_lexicon_core.js';
import { textFor } from '../locale.js';
import { fill, tr } from '../locale_runtime.js';
import { OPEN_RING_COMMANDS, parseOpenRingCommand, pickRingLine, translateAmbientCast, resolveOpenRingLanguage, ringCommandHint, spokenCommandWord } from '../open_ring_dialogue_core.js';
import {
    buildSquadGreeting,
    companionPersona,
    companionGreetings,
    companionLine,
    typedCompanionWord,
    companionQuickReplies,
    findNearestWorldActivity,
    generateCompanionReply,
    pickAmbientStrollLine,
} from '../open_ring_companion_core.js';
import { OPEN_RING_SHOWCASE_CARDS, cardChantFor, ringPartnerOpening } from '../open_ring_cards_core.js';
import { plazaQuestReply, buildPlazaWelcomeInvite, pickPlazaDuoBanter, pickPlazaSoloLine } from '../open_ring_playground_core.js';
import {
    assignWorldPlayerRole,
    computeSafeDispersalSpots,
    isClearOfRings,
    pathAvoidsRings,
    pickNextHumanRoutine,
} from '../open_ring_world_life_core.js';
import { distance, findPath, nearestWalkable, walkable } from '../adventure_world_core.js';
import { socialFacing } from '../adventure_social_motion_core.js';
import { createLearningVoice } from '../audio/language_adventure_voice.js';

export function createOpenRingController({
    getContext,
    islandSocial,
    localPlay,
    spellSound,
    toast,
    onEnterAmbientRing,
    visitHome,
    onStateChange,
    onPracticeWords,
    walkTo = null,
    goFishing = null,
    openDeepChat = null,
}) {
    const live = createLiveRing(getContext, toast, {planNext, startNext});
    const behindLiveRing = r => live.ring && (live.ring.encounterId===r.encounterId || distance(live.ring,r)<r.rx*1.8);
    let dialogueBank = null;
    let dialogueLoading = null;
    let currentWorldRef = null;
    let plazaTarget, plazaNative;
    let plazaCrowdSeededWorld = null;
    let ambientRings = [];
    let clearedSpots = [];
    let recentAmbientEncounterIds = [];
    let worldBubbles = [];
    let recentLineIds = [];
    let spectatedRingId = null;
    let cheerReplyTimer = null;
    let pendingHelpReply = null;
    let walkInCooldownUntil = 0;
    const crossedDuringActivity = new WeakSet();
    let pendingSquadIntent = null;
    let commandReplyTimer = null;
    let pendingJoinSpecs = [];
    let incomingAlly = null;
    let playerRingBubbles = [];
    let islandReactionTurn = null;
    let lastAutoJoinTurn = new WeakMap();
    let lastTurnHintKey = '';
    let battleTurnEnteredAt = 0;
    let lastBattleTurnKey = '';
    let lastSmartCastKey = '';
    let lastStrollBanterAt = 0;
    let lastPlazaBanterAt = 0;
    let nextPlazaBanterAt = 0;
    let lastSpectatorReactAt = 0;
    let worldEnteredAt = 0;
    let welcomeInvite = null;
    let welcomeDismissed = false;
    let plazaRecentIds = [];
    let delayedPlazaBubbles = [];
    let companionChatOpen = false;
    let companionTyping = null;
    let companionReplyTimer = null;
    let messageSeq = 0;
    let voiceRecognizer = null;
    let voiceListening = false;
    let cleanHud = true;
    const enchantedSeqs = new Set();
    const squadProfiles = new Map();
    let homePlan = null;
    let openingPlan = null;
    let squadRole = null;
    const peerRoutines = new Map();
    const squadMemory = {
        winsTogether: 0,
        battlesTogether: 0,
        lastMonsterName: '',
        lastPartnerId: null,
        messages: [],
    };
    const voice = createLearningVoice({ getSettings: () => getContext().save?.languageLearning || {} });
    let voiceAbort = null;

    function ensureDialogueBank() {
        if (dialogueBank) return Promise.resolve(dialogueBank);
        if (!dialogueLoading && typeof fetch === 'function') {
            dialogueLoading = fetch(new URL('../../data/adventure/open-ring-dialogue.json', import.meta.url))
                .then(res => (res.ok ? res.json() : null))
                .then(data => {
                    dialogueBank = data;
                    return data;
                })
                .catch(() => null);
        }
        return dialogueLoading || Promise.resolve(null);
    }

    function params() {
        return openRingParams(getContext().assets?.content);
    }

    function langInfo() {
        return resolveOpenRingLanguage(getContext().save);
    }

    function nativeLanguage() {
        return wordLanguage(String(getContext().save?.languageLearning?.native || '').toLowerCase());
    }

    function islandLanguages() {
        return {lang:langInfo().lang,native:nativeLanguage()};
    }

    function questLine(options) {
        return buildQuestAwarePeerLine({...options, native:nativeLanguage(), translate:textFor});
    }

    function currentQuestCtx() {
        const ctx = getContext();
        if (!ctx.world || !ctx.save) return null;
        return resolvePlayerQuestContext(ctx.save, ctx.assets?.content, ctx.world);
    }

    function firstTeam(save) {
        return cleanHud && save?.zone === 'camp' && openingJourneyActive(save) && !localPlay?.()?.active;
    }

    function lanternGuide(save) {
        if (!cleanHud || save?.zone !== 'camp' || localPlay?.()?.active) return false;
        // After the Life victory, let Mona explain the wand before the next
        // automatic rematch invitation. Human invites remain available.
        if (save.quests?.[63005]?.claimed && !save.quests?.[63006]?.accepted && !save.quests?.[63006]?.claimed) return true;
        const scene = campGuidance(save,getContext().assets?.content);
        return !!scene?.hint && scene.hint.id !== 63000;
    }

    function teamLine(zh, en) {
        return langInfo().lang === 'zh'
            ? {text: zh, hint: en, voiceLocale:'zh-CN'}
            : {text: en, hint: zh, voiceLocale:'en-US'};
    }

    function recordRecentEncounter(encId) {
        if (!encId) return;
        recentAmbientEncounterIds.push(encId);
        while (recentAmbientEncounterIds.length > 6) recentAmbientEncounterIds.shift();
    }

    function peerPoolByPace(pool, preferredPaces, seed) {
        if (!pool?.length || !preferredPaces?.length) return pool || [];
        const wanted = new Set(preferredPaces);
        const filtered = pool.filter(p => wanted.has(assignPeerQuestPace(p, seed)));
        return filtered.length ? filtered : pool;
    }

    function speakLine(line) {
        if (!line?.text || !spellSound?.enabled) return;
        const { save } = getContext();
        voiceAbort?.abort();
        voiceAbort = new AbortController();
        void voice.speak(line.text, line.voiceLocale || 'en-US', voiceAbort.signal, save).catch(() => {});
    }

    function stopVoice() {
        voiceAbort?.abort();
        voiceAbort = null;
        void voice.cancel?.();
        if (voiceRecognizer) {
            try { voiceRecognizer.abort(); } catch { /* ignore */ }
            voiceRecognizer = null;
        }
        voiceListening = false;
    }

    function socialPool() {
        const social = islandSocial?.();
        if (!social) return [];
        const fromActors = (social.actors || []).map(a => a.profile).filter(Boolean);
        const fromRoster = (social.state?.()?.roster || []).filter(Boolean);
        const byId = new Map();
        for (const p of [...fromActors, ...fromRoster]) {
            if (p?.id && p.snapshot?.unit && !byId.has(p.id)) byId.set(p.id, p);
        }
        return [...byId.values()];
    }

    /** Separate pool for ambient open battle rings so all camp plaza strollers stay visible & bustling. */
    function ambientRingPool(squadIds = new Set()) {
        const social = islandSocial?.();
        if (!social) return [];
        const usedIds = new Set([...squadIds, ...ambientRings.flatMap(r => r.socialIds || [])]);
        const plazaNames = new Set((social.actors || []).map(a => a.profile?.name).filter(Boolean));
        const ringNames = new Set(ambientRings.flatMap(r => (r.profiles || []).map(p => p.name)).filter(Boolean));
        const extras = (social.extraCompanions?.() || []).filter(p =>
            p?.id && p.snapshot?.unit && !usedIds.has(p.id) && !plazaNames.has(p.name) && !ringNames.has(p.name),
        );
        const byName = new Map();
        for (const p of extras) if (!byName.has(p.name)) byName.set(p.name, p);
        if (byName.size >= 2) return [...byName.values()];
        return socialPool().filter(p => !usedIds.has(p.id));
    }

    function activeFollowingProfiles() {
        const social = islandSocial?.();
        const combined = [...(social?.team || []), ...squadProfiles.values()];
        const seen = new Set();
        const out = [];
        for (const prof of combined) {
            if (!prof?.id || seen.has(prof.id)) continue;
            seen.add(prof.id);
            out.push(prof);
        }
        return out;
    }

    function primaryCompanion() {
        const list = activeFollowingProfiles();
        if (!list.length) return null;
        const profile = (squadMemory.lastPartnerId && list.find(p => p.id === squadMemory.lastPartnerId)) || list[0];
        const actor = (islandSocial?.()?.actors || []).find(a => a.profile.id === profile.id) || null;
        return { profile, actor, list };
    }

    function pushWorldBubbleForPartner(partner, line, durationMs = 4400, {
        stroll = false, companionCue, now = performance.now(),
    } = {}) {
        if (!partner || !line?.text) return;
        const ctx = getContext();
        const actor = (islandSocial?.()?.actors || []).find(a => a.profile.id === partner.id);
        const x = actor ? actor.position.x : (ctx.save?.position?.x || 0) + 52;
        const y = actor ? actor.position.y : (ctx.save?.position?.y || 0) - 6;
        worldBubbles = worldBubbles.filter(b => (b.actorId || b.partnerId) !== partner.id);
        delayedPlazaBubbles = delayedPlazaBubbles.filter(item => item.actorId !== partner.id);
        worldBubbles.push({
            speakerName: stroll || companionCue ? partner.name : undefined,
            plazaChatter: stroll,
            companionCue,
            pairedJump: line.action === 'jump',
            farewell: line.action === 'leave',
            actorId: partner.id,
            partnerId: partner.id,
            x,
            y,
            school: partner.school,
            text: line.text,
            hint: line.hint,
            until: now + durationMs,
        });
    }

    function appendCompanionMessage(entry) {
        squadMemory.messages.push({ id: ++messageSeq, at: Date.now(), lang: langInfo().lang, ...entry });
        while (squadMemory.messages.length > 16) squadMemory.messages.shift();
    }

    function ringEligibleEncounter(save, enc, now) {
        if (!enc || enc.hidden || enc.blocked?.length || enc.legacyOnly) return false;
        if (enc.id === 'death-scout' && !save?.quests?.[63012]?.claimed) return false;
        if (encounterCoolingDown(save, enc.id, now)) return false;
        return true;
    }

    // Follow the same quest order and respawn rules as the camp plaza.
    // Only a local encounter can enter the normal checkpoint/settlement path.
    function planNext(battle) {
        const {save,world}=getContext();
        if (world.zone!=='camp' || battle.winner!=='near') return null;
        const available=world.encounters.filter(e=>ringEligibleEncounter(save,e,Date.now()));
        return pickCampPlazaQuestEncounter(available,currentQuestCtx(),[battle.openWorldRing.encounterId])?.id;
    }

    function startNext(battle,id) {
        const {world,save}=getContext();
        const encounter=world.encounters.find(e=>e.id===id);
        if (world.zone!=='camp' || !ringEligibleEncounter(save,encounter,Date.now())) return null;
        const {x,y}=battle.openWorldRing;
        const ids=new Set(battle.sides.near.map(u=>u.arenaProfile?.id).filter(Boolean));
        const pool=[...squadProfiles.values(),...socialPool(),...(islandSocial?.()?.extraCompanions?.()||[])];
        const profiles=pool.filter(p=>ids.has(p.id) && p.snapshot?.unit);
        if (!profiles.length) return null;
        onEnterAmbientRing?.({id:'plaza:'+id,encounter,x,y,profiles});
        const ctx=getContext();
        return ctx.stage==='battle'?ctx.battle:null;
    }

    function buildAmbientRing(world, save, enc, pool, now, index, { questCtx = null, role = 'current' } = {}) {
        const { assets } = getContext();
        if (!assets?.dataset || !assets?.content) return null;
        const p = params();
        const monster = enc.monster || assets.content.monsters?.[enc.monsterId];
        if (!monster) return null;
        const rng = createRng(hashSeed(`${save.seed}:${world.zone}:${enc.id}:ambient:${index}:${Math.floor(now / 10000)}`));
        const desiredPaces = (role === 'ahead' || role === 'boss') ? ['ahead', 'same'] : ['same', 'ahead'];
        const pacedPool = peerPoolByPace(pool, desiredPaces, save.seed || 1);
        const firstProfile = selectComplementaryAlly(pacedPool, [], save.school || 'fire', rng)
            || selectComplementaryAlly(pool, [], save.school || 'fire', rng);
        if (!firstProfile) return null;
        const secondProfile = pool.length > 1
            ? selectComplementaryAlly(pool, [firstProfile.id], firstProfile.school || 'ice', rng)
            : null;
        const chosenProfiles = [firstProfile, ...(secondProfile ? [secondProfile] : [])].slice(0, 2);
        const partySpecs = chosenProfiles
            .map((prof, idx) => {
                const spec = buildRingAllySpec(prof, assets.dataset, { id: `amb_${index}_${idx}`, slot: idx });
                if (!spec) return null;
                const showcase = (OPEN_RING_SHOWCASE_CARDS[prof.school] || [])
                    .filter(k => assets.dataset.cards?.[k])
                    .map(key => ({ key, count: 1 }));
                spec.fixedCards = [...showcase.slice(0,3), ...ringPartnerOpening(prof.school,assets.dataset.cards), ...showcase.slice(3), ...(spec.fixedCards || [])];
                return spec;
            })
            .filter(Boolean);
        if (!partySpecs.length) return null;

        let battle;
        try {
            battle = P.createPveBattle({
                dataset: assets.dataset,
                player: partySpecs[0],
                party: partySpecs,
                monsters: [monster],
                seed: rng.int(1, 0x7fffffff),
                firstSide: 'near',
                heroLevel: partySpecs[0].level || 1,
                monsterStatsVersion: 1,
                threatRulesVersion: 5,
            });
            for (const u of battle.sides.near) {
                u.pips.normal = Math.max(u.pips.normal || 0, 2);
            }
            // Give outside ambient showcase rings enough sparring HP to stay lively & joinable for ~30-45s;
            // when the player joins, beginEncounter spawns the real authentic encounter with exact original stats.
            for (const foe of battle.sides.far) {
                const sparringHp = Math.max(foe.maxHp || 380, 1100);
                foe.maxHp = sparringHp;
                foe.hp = sparringHp;
            }
        } catch {
            return null;
        }

        const ring = {
            id: `ambient:${world.zone}:${enc.id}`,
            encounterId: enc.id,
            encounter: enc,
            questRole: role,
            x: enc.x,
            y: enc.y,
            rx: p.ringRx,
            ry: p.ringRy,
            isPlayerRing: false,
            joinable: battle.sides.near.length < 4,
            profiles: chosenProfiles,
            socialIds: chosenProfiles.map(prof => prof.id),
            battle,
            animation: null,
            picking: null,
            presentation: null,
            nextStepAt: now + 500 + index * 450,
            finishedAt: null,
            bubbles: [],
            rng,
        };
        recordRecentEncounter(enc.id);
        const ringEnName = monsterEnglishLabel(monster, enc.id);
        const ringQuestCtx = {
            ...(questCtx || {}),
            currentMonsterName: monster.name,
            currentMonsterEn: ringEnName,
            aheadMonsterName: monster.name,
            aheadMonsterEn: ringEnName,
        };
        const opening = questLine({
            slot: 'early_ring',
            pace: role === 'ahead' || role === 'boss' ? 'ahead' : 'same',
            vibe: assignPeerVibe(chosenProfiles[0], save.seed || 1),
            questCtx: ringQuestCtx,
            lang: langInfo().lang,
            rng,
        });
        if (opening) {
            ring.bubbles.push({
                unitId: partySpecs[0].id,
                school: chosenProfiles[0].school,
                ambientOpening: true,
                text: opening.text,
                hint: opening.hint,
                until: now + 4600,
            });
        }
        return ring;
    }

    function syncPlazaLanguage(learning) {
        if (plazaTarget === learning?.target && plazaNative === learning?.native) return;
        plazaTarget = learning?.target;
        plazaNative = learning?.native;
        // Discard old incidental chatter as a pair. Preserve the action
        // currently on screen, including its speaker and original deadline.
        delayedPlazaBubbles = [];
        worldBubbles = worldBubbles.filter(b => !b.plazaChatter);
        const {lang} = langInfo();
        const native = nativeLanguage();
        const refreshCompanion = bubble => {
            if (!bubble.companionCue) return;
            const {text, hint} = companionLine(bubble.companionCue, lang, native);
            Object.assign(bubble, {text, hint});
        };
        worldBubbles.forEach(refreshCompanion);
        for (const ring of ambientRings) {
            ring.bubbles = ring.bubbles.filter(b => !b.ambientOpening);
            for (const bubble of ring.bubbles) {
                if (!bubble.ambientCast) { refreshCompanion(bubble); continue; }
                const line = translateAmbientCast(dialogueBank, bubble.cue, lang, native)
                    || companionLine('ambient_cast', lang, native);
                bubble.text = line.text;
                bubble.hint = line.hint;
            }
        }
    }

    function syncAmbientRings(now) {
        const ctx = getContext();
        const { world, save, stage } = ctx;
        const p = params();
        if (!p.enabled || !world || !save || !openRingSupportsWorld(world, { localDuo: localPlay?.()?.active })) {
            ambientRings = [];
            setSpectatedRingId(null);
            return;
        }
        const role = JSON.stringify([ctx.roleStore?.owner, ctx.roleStore?.catalog?.activeId, save.seed]);
        if (role !== squadRole) {
            squadRole = role;
            squadProfiles.clear();
            homePlan = null;
            openingPlan = null;
            companionChatOpen = false;
            cancelCompanionReply();
            Object.assign(squadMemory,{lastPartnerId:null,messages:[],winsTogether:0,battlesTogether:0,lastMonsterName:''});
        }
        if (currentWorldRef !== world) {
            currentWorldRef = world;
            openingPlan = null;
            ambientRings = [];
            recentAmbientEncounterIds = [];
            peerRoutines.clear();
            worldBubbles = [];
            delayedPlazaBubbles = [];
            setSpectatedRingId(null);
            welcomeInvite = null;
            welcomeDismissed = false;
            worldEnteredAt = now;
            lastPlazaBanterAt = now;
            nextPlazaBanterAt = now + 1800;
        }
        syncPlazaLanguage(save.languageLearning);
        void ensureDialogueBank();

        const squadIds = new Set(activeFollowingProfiles().map(prof => prof.id));
        clearedSpots = clearedSpots.filter(c => now < c.until);
        const fadeMs = p.ambientFinishFadeMs ?? 1400;
        const respawnMs = p.ambientRespawnMs ?? 12000;
        // Remove rings whose encounter disappeared, cooled down, finished, or drafted an active following buddy.
        // Finished ambient rings disappear cleanly after a brief settle and enter cooldown before respawning.
        const activeEncId = stage === 'battle' ? ctx.battle?.openWorldRing?.encounterId : null;
        ambientRings = ambientRings.filter(ring => {
            if (ring.encounterId === activeEncId) return false;
            if ((ring.socialIds || []).some(id => squadIds.has(id))) return false;
            const liveEnc = world.encounters?.find(e => e.id === ring.encounterId);
            if (!ringEligibleEncounter(save, liveEnc, Date.now())) return false;
            ring.bubbles = ring.bubbles.filter(b => now < b.until);
            if (!ring.finishedAt) return true;

            // A winning play can finish before the thank-you even starts.
            // Keep the selected play, its close button and camera together
            // until that reply expires. Leaving still clears the exchange.
            if (ring.help?.choice) {
                const queued = pendingHelpReply?.ring === ring && now < pendingHelpReply.bubble.until;
                if (!queued && !ring.bubbles.some(b => b.helpReply)) ring.help = null;
            }
            if (now - ring.finishedAt < fadeMs) return true;
            // Start the usual cooldown even while the spectator is reading.
            if (!ring.coolingDown) {
                ring.coolingDown = true;
                if (ring.plaza) recordRecentEncounter(ring.encounterId);
                clearedSpots.push({
                    zone: world.zone,
                    x: ring.x,
                    y: ring.y,
                    encounterId: ring.encounterId,
                    radius: 360,
                    until: now + respawnMs,
                });
            }
            return !!ring.help?.choice;
        });

        const maxRings = p.ambientMaxPerZone || OPEN_RING_DEFAULTS.ambientMaxPerZone;
        if (ambientRings.length >= maxRings) return;
        let pool = ambientRingPool(squadIds);
        if (!pool.length) return;
        // Several rings can spawn in one tick. A second ring must not draft
        // the same pair and keep them busy after the plaza match finishes.
        function addAmbientRing(ring) {
            // Spawning under a player (including a battle exit) isn't a walk-in.
            // Keep explicit joins available and require a fresh crossing for auto-join.
            if (openRingProximity(ring, save.position, p) === 'inside') crossedDuringActivity.add(ring);
            ambientRings.push(ring);
            pool = pool.filter(profile => !ring.socialIds.includes(profile.id));
        }

        const eligibleEncounters = (world.encounters || []).filter(e =>
            ringEligibleEncounter(save, e, Date.now())
            && e.id !== activeEncId
            && !isRingSpotCoolingDown(clearedSpots, { zone: world.zone, x: e.x, y: e.y, encounterId: e.id }, now),
        );
        const questCtx = resolvePlayerQuestContext(save, ctx.assets?.content, world);
        // On Magic Camp, when a brand-new player arrives at Mentor Plaza (1000px+ from outer scout spawns),
        // stage one live open battle ring on the sunny south meadow that advances along the player's questline
        // instead of mindlessly repeating one monster — while respecting post-battle cooldown.
        if (
            world.zone === 'camp'
            && ambientRings.length < maxRings
            && eligibleEncounters.length
            && save.position
            && eligibleEncounters.every(e => distance(e, save.position) > 680)
            && !ambientRings.some(r => distance(r, save.position) <= 680)
        ) {
            const rawSpot = { x: 1740, y: 1965 };
            const spot = walkable(world, rawSpot.x, rawSpot.y) ? rawSpot : (nearestWalkable(world, rawSpot.x, rawSpot.y) || rawSpot);
            if (isRingSpotCoolingDown(clearedSpots, { zone: world.zone, x: spot.x, y: spot.y }, now)) {
                // While the spectator waits here, don't give the last slot to
                // a distant encounter that won't advance outside the view.
                if (distance(spot, save.position) <= p.spectateRadius) return;
            } else {
                const available = eligibleEncounters.filter(e => !ambientRings.some(r => r.encounterId === e.id));
                const baseEnc = pickCampPlazaQuestEncounter(available, questCtx, recentAmbientEncounterIds);
                if (baseEnc) {
                    const plazaEnc = { ...baseEnc, x: spot.x, y: spot.y };
                    const role = baseEnc.id === questCtx?.bossEncounter?.id
                        ? 'boss'
                        : (baseEnc.id === questCtx?.aheadEncounter?.id ? 'ahead' : 'current');
                    const plazaRing = buildAmbientRing(world, save, plazaEnc, pool, now, ambientRings.length, { questCtx, role });
                    if (plazaRing) {
                        plazaRing.plaza = true;
                        addAmbientRing(plazaRing);
                    }
                }
            }
        }

        const eligibleIds = new Set(eligibleEncounters.map(e => e.id));
        const anchors = selectQuestAlignedRingAnchors(
            world,
            questCtx,
            {
                heroPos: save.position,
                params: p,
                seed: save.seed || 1,
                recentEncounterIds: recentAmbientEncounterIds,
                eligibleIds,
            },
        );
        for (const { enc, role } of anchors) {
            if (!pool.length || ambientRings.length >= maxRings) break;
            if (ambientRings.some(r => r.encounterId === enc.id)) continue;
            const ring = buildAmbientRing(world, save, enc, pool, now, ambientRings.length, { questCtx, role });
            if (ring) addAmbientRing(ring);
        }
    }

    function stepAmbientAnimation(ring, now) {
        const a = ring.animation;
        if (!a) return null;
        // The player can close this result and choose the next hand during playback.
        const assisted = a.help && a.help === ring.help;
        const e = a.events[a.index];
        if (!e) {
            ring.animation = null;
            if (assisted && !ring.battle.finished) ring.help = null;
            ring.nextStepAt = now + 1100;
            if (ring.battle.finished && !ring.finishedAt) ring.finishedAt = now;
            return null;
        }
        if (a.entered !== a.index) {
            a.entered = a.index;
            if (e.status) {
                a.statusFeedback.push(...battleStatusChanges(a.status, e.status, e).map(ch => ({ ...ch, start: now })));
                a.status = e.status;
            }
            if (e.pips) a.pips = e.pips;
            if (e.type === 'damage') {
                a.hp[e.target] = Math.max(0, (a.hp[e.target] ?? 0) - e.amount);
                // Organic human reaction: a nearby outside spectator turns & gasps on a big hit!
                if (e.amount >= 85 && now - lastSpectatorReactAt >= 7500 && worldBubbles.length < 2) {
                    const bystanders = (islandSocial?.()?.actors || []).filter(actor =>
                        actor?.profile?.id
                        && !(ring.socialIds || []).includes(actor.profile.id)
                        && !actor.inParty
                        && !peerRoutines.get(actor.profile.id)?.atAfkSpot
                        && distance(actor.position, ring) <= 420,
                    );
                    if (bystanders.length && ring.rng.float() < 0.45) {
                        const watcher = bystanders[Math.floor(ring.rng.float() * bystanders.length) % bystanders.length];
                        if (!watcher.moving) watcher.facing = spectatorFacingToward(watcher.position, ring);
                        lastSpectatorReactAt = now;
                        const cheer = pickPlazaSoloLine({
                            crowd: true,
                            lang: langInfo().lang, native: nativeLanguage(),
                            recentIds: plazaRecentIds,
                            rng: ring.rng,
                        });
                        if (cheer) {
                            worldBubbles = worldBubbles.filter(b => (b.actorId || b.partnerId) !== watcher.profile.id);
                            worldBubbles.push({
                                plazaChatter: true, actorId: watcher.profile.id,
                                speakerName: watcher.profile.name,
                                x: watcher.position.x,
                                y: watcher.position.y,
                                school: watcher.profile.school,
                                text: cheer.text,
                                hint: cheer.hint,
                                until: now + 3600,
                            });
                        }
                    }
                }
            }
            if (e.type === 'heal') {
                const u = ring.battle.unitsById[e.target];
                if (u) a.hp[e.target] = Math.min(u.maxHp, Number.isFinite(e.hp) ? e.hp : (a.hp[e.target] ?? 0) + e.amount);
            }
            if (assisted && e.caster===ring.battle.sides.near[0].id && e.sourceType!=='reflection' && ['cast','fizzle'].includes(e.type)) {
                const { lang } = langInfo();
                const { speaker, text, hint } = helpResponse(ring, e, lang);
                // Even a second speaker waits for the leader's answer.
                const cheer = ring.bubbles.find(b => b.cheerReply && b.unitId === e.caster);
                const bubble = {
                    unitId: speaker.id, school: speaker.school,
                    helpReply: true, text, hint, until: (cheer?.until ?? now) + 3200,
                };
                if (cheer) pendingHelpReply = { ring, lang, native: nativeLanguage(), bubble, showAt: cheer.until };
                else ring.bubbles = [bubble];
            } else if (e.type === 'cast' && ring.battle.unitsById[e.caster]?.side === 'near') {
                const caster = ring.battle.unitsById[e.caster];
                const { lang } = langInfo();
                const native = nativeLanguage();
                const line = pickRingLine(dialogueBank, {
                    slot: 'ambient_cast',
                    tag: ambientCastTag(ring.battle, e.card),
                    school: ring.battle.resolved.cards[e.card]?.spellSchool || caster.school,
                    lang, native,
                    recentIds: recentLineIds,
                    antiRepeatWindow: params().antiRepeatWindow,
                    rng: ring.rng,
                }) || companionLine('ambient_cast', lang, native);
                // A cast can land just after a spectator receives an answer.
                // Keep that reply until its regular expiry in tick().
                if (!ring.bubbles.some(b => b.cheerReply || b.helpReply)) {
                    ring.bubbles = [{
                        unitId: caster.id, school: caster.school, ambientCast: true, cue: line.cue,
                        text: line.text, hint: line.hint, until: now + 3400,
                    }];
                }
            }
        }
        a.statusFeedback = a.statusFeedback.filter(ch => now - ch.start < 700);
        const { assets } = getContext();
        const card = ring.battle.resolved.cards[e.card];
        const duration = Math.min(1850, presentationEventDurationMs(e, {
            effects: assets.effects,
            card,
            hp: a.hp[e.target],
            reducedMotion: false,
            briskTraining: true,
        }));
        const linear = duration > 0 ? Math.min(1, (now - a.start) / duration) : 1;
        const progress = presentationEventProgress(e, linear, { effects: assets.effects, card });
        const spec = card && assets.effects.bases[assets.effects.cards[card.key]?.base];
        const impact = spec?.kind === 'summon' ? assets.effects.timeline.summonImpact : assets.effects.timeline.impact;
        a.aura = presentedEnvironment(a.aura, a.events, a.index, progress, impact);
        const reactions = castHitReactions(a.events, a.index, progress, duration, impact);
        const pointer = e.type === 'movearrow' ? { from: e.from, to: e.caster, progress } : { from: a.pointer, to: a.pointer, progress: 1 };
        if (progress >= 1) {
            if (e.type === 'movearrow') a.pointer = e.caster;
            a.index++;
            a.start = now;
        }
        return {
            event: { ...e, school: e.school || card?.spellSchool },
            progress,
            hp: a.hp,
            aura: a.aura,
            status: a.status,
            pips: a.pips,
            statusFeedback: a.statusFeedback,
            reactions,
            pointer,
        };
    }

    function previewAmbientMobCardKey(ring, mob) {
        const tmpl = mob?.template;
        if (!tmpl) return null;
        const nextRound = String((mob.aiMemory?.round || 0) + 1);
        for (const seq of tmpl.sequences || []) {
            const hit = seq.find(r => r.round === nextRound && r.card);
            if (hit?.card) return hit.card;
        }
        const pool = (tmpl.pool || []).filter(row => row?.key && ring.battle.resolved?.cards?.[row.key]);
        if (!pool.length) return null;
        const affordable = pool.filter(row => Number(ring.battle.resolved.cards[row.key].pipcost || 0) <= ((mob.pips?.normal || 0) + (mob.pips?.power || 0) * 2));
        const list = affordable.length ? affordable : pool;
        return list[Math.floor(ring.rng.float() * list.length)]?.key || null;
    }

    function prepareAmbientPicking(ring, now) {
        if (ring.battle.finished) {
            if (!ring.finishedAt) ring.finishedAt = now;
            return;
        }
        const { assets } = getContext();
        const bot = new ReasoningBot();
        const lead = ring.battle.sides.near[0];
        const leadPick = lead && lead.hp > 0 ? bot.pick(ring.battle, lead, { periodicsApplied: true }) : { pass: true };
        const cards = [];
        let order = 0;

        for (const u of ring.battle.sides.near) {
            if (u.hp <= 0) continue;
            const pick = u === lead ? leadPick : bot.pick(ring.battle, u, { periodicsApplied: true });
            if (pick?.key) {
                cards.push({ unitId: u.id, key: pick.key, revealAt: now + 120 + order * 240 });
                const base = assets?.effects?.cards?.[pick.key]?.base;
                if (base) assets?.skillArt?.ensure?.(base).catch(() => {});
                order++;
            }
        }
        for (const mob of ring.battle.sides.far) {
            if (mob.hp <= 0) continue;
            const key = previewAmbientMobCardKey(ring, mob);
            if (key) {
                cards.push({ unitId: mob.id, key, revealAt: now + 180 + order * 240 });
                const base = assets?.effects?.cards?.[key]?.base;
                if (base) assets?.skillArt?.ensure?.(base).catch(() => {});
                order++;
            }
        }
        ring.picking = {
            startedAt: now,
            resolveAt: now + 2300,
            leadPick,
            cards,
        };
        if (ring.help?.choice) confirmLeadPick(ring,now);
        else if (ring.help) offerLeadHand(ring,now);
    }

    function helpResponse(ring, event, lang) {
        const { battle, animation } = ring;
        const { choice } = animation.help;
        // The round has already resolved. Check its actual ward application,
        // not the original suggestion or the target's end-of-round inventory.
        const recipient = battle.unitsById[event.target];
        if (event.type === 'cast' && event.card === choice.key && event.target === choice.targetId
            && recipient?.side === 'near' && isSingleTargetShield(battle, event.card)
            && animation.events.some(e => e.sourceType === 'ward' && e.caster === event.caster
                && e.target === event.target && e.card === event.card)) {
            return {speaker:recipient, ...companionLine('shieldThanks', lang, nativeLanguage())};
        }
        const line = companionLine(event.type === 'fizzle' ? 'helpMiss' : 'helpPick', lang, nativeLanguage());
        const name = getContext().assets.dataset.cards[event.card]?.name || '出手';
        return {
            speaker:battle.sides.near[0],
            text:line.text.replace('{card}', name),
            hint:line.hint.replace('{card}', name),
        };
    }

    // One play in the ongoing AI exhibition. Keep its HP, RNG, turn and AI fallback.
    function offerLeadHand(ring,now) {
        const lead=ring.battle.sides.near[0];
        const options=ringHandOptions(ring.battle,lead);
        if (!options.length) {
            toast?.('这回合没有可用的牌，伙伴先过牌。');
            ring.help=null;
            return;
        }
        ring.help={options,turn:ring.battle.turn,shieldIndex:requestedShieldIndex(ring.battle,options)};
        if (ring.picking) {
            ring.picking.resolveAt=now+14000;
            ring.picking.cards=ring.picking.cards.filter(c=>c.unitId!==lead.id);
        }
    }

    function confirmLeadPick(ring,now) {
        const {choice}=ring.help;
        const unitId=ring.battle.sides.near[0].id;
        ring.picking.leadPick=choice;
        ring.picking.cards=ring.picking.cards.filter(c=>c.unitId!==unitId);
        ring.picking.cards.push({unitId,key:choice.key,revealAt:now});
        ring.picking.resolveAt=now+750;
    }

    function helpSpectated(model,action) {
        const ring=spectatedRing();
        if (!ring || ring.id!==model.ringId || ring.battle.turn!==model.turn || live.ring) return;
        const now=performance.now();
        if (action==='ask') {
            getContext().clearMovementInput?.();
            offerLeadHand(ring,now);
            return;
        }
        if (action==='leave') {
            ring.help=null;
            if (ring.picking) ring.picking.resolveAt=now+400;
            return;
        }
        const choice=ring.help?.options?.[action-1];
        if (!choice || ring.help.turn!==ring.battle.turn) return;
        ring.help={choice};
        if (ring.picking) confirmLeadPick(ring,now);
    }

    function stepAmbientRound(ring, now, plannedLeadPick = null) {
        if (ring.battle.finished) {
            if (!ring.finishedAt) ring.finishedAt = now;
            return;
        }
        const lead = ring.battle.sides.near[0];
        if (!lead) return;
        const hp = Object.fromEntries(Object.values(ring.battle.unitsById).map(u => [u.id, u.hp]));
        const aura = ring.battle.aura ? { ...ring.battle.aura } : null;
        const previous = nextBattlePointer(ring.battle);
        const bot = new ReasoningBot();
        const leadPick = plannedLeadPick || (lead.hp > 0 ? bot.pick(ring.battle, lead, { periodicsApplied: true }) : { pass: true });
        let playback;
        try {
            playback = captureBattlePresentation(ring.battle, () => {
                P.playPveRound(ring.battle, { ...leadPick, aiVersion: 1 });
            });
        } catch {
            ring.finishedAt = now;
            return;
        }
        if (ring.battle.finished) ring.joinable = false;
        ring.animation = {
            help: ring.help?.choice ? ring.help : null,
            events: withBattlePointer(
                playback.events.map(e => ({
                    ...e,
                    periodic: e.type === 'dot' || e.type === 'hot',
                    type: e.type === 'dot' ? 'damage' : e.type === 'hot' ? 'heal' : e.type,
                })),
                previous,
                nextBattlePointer(ring.battle),
            ),
            pointer: previous,
            index: 0,
            start: now,
            hp,
            aura,
            status: playback.initial,
            pips: playback.initialPips,
            statusFeedback: [],
            entered: -1,
        };
    }

    function tick(now, dt, {deferWalkIn = false} = {}) {
        syncAmbientRings(now);
        const ctx = getContext();
        const p = params();
        const view = ctx.renderer?.viewRect?.();

        // Update active ambient rings when visible or nearby
        for (const ring of ambientRings) {
            const nearView = !view || (
                ring.x + ring.rx + 200 >= view.x
                && ring.x - ring.rx - 200 <= view.x + view.w
                && ring.y + ring.ry + 200 >= view.y
                && ring.y - ring.ry - 200 <= view.y + view.h
            );
            if (ring.help && (live.ring || spectatedRingId!==ring.id)) {
                ring.help=null;
                if (ring.picking) ring.picking.resolveAt=now;
            }
            if (!nearView) continue;
            if (ring.animation) {
                ring.presentation = stepAmbientAnimation(ring, now);
            } else if (ring.picking) {
                ring.presentation = null;
                if (now >= ring.picking.resolveAt) {
                    if (ring.help?.options) {
                        ring.help=null;
                        toast?.('伙伴先出手了，下回合还能帮忙。');
                    }
                    const planned = ring.picking.leadPick;
                    ring.picking = null;
                    stepAmbientRound(ring, now, planned);
                    ring.presentation = stepAmbientAnimation(ring, now);
                }
            } else if (!ring.battle.finished && now >= ring.nextStepAt) {
                prepareAmbientPicking(ring, now);
                ring.presentation = null;
            } else {
                ring.presentation = null;
            }
        }

        // Update incoming ally dash animation in player's open battle ring
        if (incomingAlly) {
            const elapsed = Math.max(0, now - incomingAlly.startedAt);
            const t = Math.min(1, elapsed / incomingAlly.durationMs);
            const ease = 1 - (1 - t) ** 3;
            incomingAlly.x = incomingAlly.fromX + (incomingAlly.toX - incomingAlly.fromX) * ease;
            incomingAlly.y = incomingAlly.fromY + (incomingAlly.toY - incomingAlly.fromY) * ease;
            if (!incomingAlly.arrived && t >= 1) {
                incomingAlly.arrived = true;
                onStateChange?.();
            }
        }

        // Organic human world life: non-party AI players either do real island errands (visiting NPCs,
        // porches, plaza, shore) or AFK calmly at reasonable MMO landmarks — NEVER frozen beside battle rings!
        const liveSocialActors = islandSocial?.()?.actors || [];
        const activeAmbient = ambientRings.filter(r => !r.battle?.finished);
        const inRingIds = new Set(activeAmbient.flatMap(r => r.socialIds || []));

        // On first arrival in Magic Camp, start 2-3 nearby players in authentic living states:
        // 1 naturally AFK at Mentor Plaza/cabin/NPC & 1-2 actively walking errands (never symmetric door guards).
        if (
            ctx.stage === 'world'
            && ctx.world?.zone === 'camp'
            && ctx.save?.position
            && liveSocialActors.length >= 2
            && plazaCrowdSeededWorld !== ctx.world
        ) {
            plazaCrowdSeededWorld = ctx.world;
            const questCtx = currentQuestCtx();
            const freeActors = liveSocialActors.filter(a => a?.profile?.id && !inRingIds.has(a.profile.id) && !a.inParty);
            const occupied = [ctx.save.position];
            let seededActive = 0;
            let seededAfk = 0;
            for (const actor of freeActors) {
                const role = assignWorldPlayerRole(actor.profile, ctx.save.seed || 1);
                const rng = createRng(hashSeed(`${ctx.save.seed || 1}:init-life:${actor.profile.id}`));
                const needsClear = !isClearOfRings(actor.position, activeAmbient);
                const wantNearHero = (role === 'afk' && seededAfk < 1) || (role === 'active' && seededActive < 2);
                if (!needsClear && !wantNearHero) continue;

                const startSpot = pickNextHumanRoutine({
                    actor,
                    world: ctx.world,
                    rings: activeAmbient,
                    questCtx,
                    occupied,
                    heroPos: ctx.save.position,
                    preferNearHero: wantNearHero,
                    rng,
                    role,
                });
                if (!startSpot) continue;
                actor.position.x = startSpot.x;
                actor.position.y = startSpot.y;
                occupied.push({ x: startSpot.x, y: startSpot.y });

                if (role === 'afk') {
                    actor.path = [];
                    actor.moving = false;
                    actor.wait = Math.max(22, startSpot.dwellSec);
                    actor.facing = startSpot.facePoint
                        ? socialFacing(startSpot.facePoint.x - startSpot.x, startSpot.facePoint.y - startSpot.y, false)
                        : 0;
                    peerRoutines.set(actor.profile.id, {
                        role: 'afk',
                        dest: startSpot,
                        dwellLeft: startSpot.dwellSec,
                        atAfkSpot: true,
                        wasMoving: false,
                    });
                    seededAfk++;
                } else {
                    // Immediately send active players walking along a real errand path so they are alive from frame 1
                    const nextErrand = pickNextHumanRoutine({
                        actor,
                        world: ctx.world,
                        rings: activeAmbient,
                        questCtx,
                        occupied,
                        heroPos: ctx.save.position,
                        preferNearHero: true,
                        rng,
                        role: 'active',
                    });
                    const route = nextErrand ? findPath(ctx.world, actor.position, nextErrand) : [];
                    if (route.length && pathAvoidsRings(route, activeAmbient)) {
                        actor.path = route;
                        actor.moving = true;
                        actor.wait = 10;
                        peerRoutines.set(actor.profile.id, {
                            role: 'active',
                            dest: nextErrand,
                            dwellLeft: nextErrand.dwellSec,
                            atAfkSpot: false,
                            wasMoving: true,
                        });
                    } else {
                        actor.path = [];
                        actor.moving = false;
                        actor.wait = Math.max(4, startSpot.dwellSec);
                        actor.facing = startSpot.facePoint
                            ? socialFacing(startSpot.facePoint.x - startSpot.x, startSpot.facePoint.y - startSpot.y, false)
                            : 0;
                        peerRoutines.set(actor.profile.id, {
                            role: 'active',
                            dest: startSpot,
                            dwellLeft: startSpot.dwellSec,
                            atAfkSpot: false,
                            wasMoving: false,
                        });
                    }
                    seededActive++;
                }
            }
        }

        // Step natural human errands & reasonable AFK routines for all non-party island players
        if (ctx.stage === 'world' && ctx.world && ctx.save && liveSocialActors.length) {
            const questCtx = currentQuestCtx();
            const stepDt = Math.max(0, Math.min(0.1, dt || 0.016));
            const occupied = liveSocialActors
                .filter(a => a?.profile?.id && !inRingIds.has(a.profile.id))
                .map(a => a.position);

            for (const actor of liveSocialActors) {
                if (!actor?.profile?.id || inRingIds.has(actor.profile.id) || actor.inParty) continue;
                const role = assignWorldPlayerRole(actor.profile, ctx.save.seed || 1);
                let state = peerRoutines.get(actor.profile.id);
                if (!state) {
                    state = {
                        role,
                        dest: null,
                        dwellLeft: role === 'afk' ? 0 : 1.5 + (hashSeed(actor.profile.id) % 4),
                        atAfkSpot: false,
                        wasMoving: actor.path?.length > 0,
                    };
                    peerRoutines.set(actor.profile.id, state);
                }

                // Helper to assign a ring-safe walking path to a realistic errand or AFK landmark
                const assignNewDestination = (targetRole, { preferNear = false, snapOffDisk = false } = {}) => {
                    const rng = createRng(hashSeed(`${ctx.save.seed || 1}:routine:${actor.profile.id}:${Math.floor(now / 1500)}`));
                    if (snapOffDisk && activeAmbient.length) {
                        for (const ring of activeAmbient) {
                            if (isPointOnRingDisk(ring, actor.position, { padX: 1.22, padY: 1.32, bottomPadY: 1.60 })) {
                                const out = spectatorSpotOutsideRing(ring, actor.position, {
                                    padX: 1.36,
                                    padY: 1.46,
                                    bottomPadY: 1.78,
                                    canStand: (x, y) => walkable(ctx.world, x, y),
                                });
                                const safePt = walkable(ctx.world, out.x, out.y) ? out : nearestWalkable(ctx.world, out.x, out.y);
                                if (safePt) {
                                    actor.position.x = safePt.x;
                                    actor.position.y = safePt.y;
                                }
                            }
                        }
                    }
                    for (let attempt = 0; attempt < 3; attempt++) {
                        const dest = pickNextHumanRoutine({
                            actor,
                            world: ctx.world,
                            rings: activeAmbient,
                            questCtx,
                            occupied,
                            heroPos: ctx.save.position,
                            preferNearHero: preferNear,
                            rng,
                            role: targetRole,
                        });
                        if (!dest) break;
                        const route = findPath(ctx.world, actor.position, dest);
                        if (route.length && pathAvoidsRings(route, activeAmbient)) {
                            actor.path = route;
                            actor.moving = true;
                            actor.wait = Math.max(12, dest.dwellSec);
                            state.dest = dest;
                            state.dwellLeft = dest.dwellSec;
                            state.atAfkSpot = false;
                            state.wasMoving = true;
                            return true;
                        }
                    }
                    return false;
                };

                // 1. Never let any strolling player stand frozen on or right next to an active battle ring!
                const tooCloseToRing = activeAmbient.length > 0
                    && !isClearOfRings(actor.position, activeAmbient, { padX: 1.38, padY: 1.48, bottomPadY: 1.74 });
                const pathCrossesRing = actor.path?.length > 0 && !pathAvoidsRings(actor.path, activeAmbient);
                if (tooCloseToRing && (!actor.path?.length || pathCrossesRing)) {
                    assignNewDestination(role, { preferNear: true, snapOffDisk: true });
                    continue;
                }
                if (pathCrossesRing) {
                    assignNewDestination(role, { preferNear: false });
                    continue;
                }

                // 2. Keep stepSocialActors from randomly dragging players onto monster/ring spots
                actor.wait = Math.max(actor.wait || 0, 6);

                // 3. Detect arrival at destination & orient naturally (e.g. facing NPC or cozy spot)
                if (actor.path?.length > 0) {
                    state.wasMoving = true;
                    continue;
                }
                if (state.wasMoving) {
                    state.wasMoving = false;
                    if (state.dest?.facePoint) {
                        actor.facing = socialFacing(
                            state.dest.facePoint.x - actor.position.x,
                            state.dest.facePoint.y - actor.position.y,
                            false,
                        );
                    }
                    if (state.dest?.afk) state.atAfkSpot = true;
                }

                // 4. AFK players who haven't walked to a reasonable AFK landmark yet walk there cleanly
                if (role === 'afk' && !state.atAfkSpot) {
                    assignNewDestination('afk', { preferNear: true });
                    continue;
                }

                // 5. Dwell naturally (short NPC/errand pause for active players, calm 20-38s pause for AFK players)
                state.dwellLeft = Math.max(0, state.dwellLeft - stepDt);
                if (state.dwellLeft <= 0) {
                    const nextRole = role === 'afk' ? 'afk' : 'active';
                    if (!assignNewDestination(nextRole, { preferNear: true })) {
                        state.dwellLeft = role === 'afk' ? 22 : 4;
                    }
                }
            }
        }

        // Flush delayed duo-banter replies and keep moving plaza actors' bubbles locked to their live coordinates
        if (delayedPlazaBubbles.length) {
            const remaining = [];
            for (const item of delayedPlazaBubbles) {
                if (now >= item.showAt) {
                    const actor = liveSocialActors.find(a => a.profile.id === item.actorId);
                    if (actor && ctx.stage === 'world') {
                        worldBubbles = worldBubbles.filter(b => b.actorId !== item.actorId);
                        worldBubbles.push({
                            plazaChatter: true, actorId: item.actorId,
                            speakerName: item.speakerName,
                            x: actor.position.x,
                            y: actor.position.y,
                            school: item.school,
                            text: item.text,
                            hint: item.hint,
                            until: now + (item.durationMs || 4200),
                        });
                    }
                } else {
                    remaining.push(item);
                }
            }
            delayedPlazaBubbles = remaining;
        }

        // Prune expired bubbles and follow live positions of walking AI players
        worldBubbles = worldBubbles.filter(b => now < b.until);
        for (const b of worldBubbles) {
            const trackId = b.actorId || b.partnerId;
            if (!trackId) continue;
            const live = liveSocialActors.find(a => a.profile.id === trackId);
            if (live) {
                b.x = live.position.x;
                b.y = live.position.y;
            }
        }
        playerRingBubbles = playerRingBubbles.filter(b => now < b.until);

        // Spectate & walk-in check while walking in world stage
        if (ctx.stage === 'world' && ctx.save && !ctx.panel && !ctx.dialog && !ctx.encounterStarting && !localPlay?.()?.active) {
            let closestSpectate = null;
            let closestDist = Infinity;
            for (const ring of ambientRings) {
                if ((ring.battle.finished && !ring.help?.choice) || behindLiveRing(ring) || live.focused) continue;
                const prox = openRingProximity(ring, ctx.save.position, p);
                // An errand can cross a plaza ring. If it ends inside, wait
                // for the hero to leave and walk back in before auto-joining.
                if (prox !== 'inside') crossedDuringActivity.delete(ring);
                else if (deferWalkIn) crossedDuringActivity.add(ring);
                if (deferWalkIn || crossedDuringActivity.has(ring)) continue;
                const dist = Math.hypot(ctx.save.position.x - ring.x, ctx.save.position.y - ring.y);
                if (prox === 'inside' && ring.joinable && now >= walkInCooldownUntil) {
                    walkInCooldownUntil = now + 2200;
                    setSpectatedRingId(null);
                    onEnterAmbientRing?.(ring);
                    return;
                }
                if (prox === 'spectate' && dist < closestDist) {
                    closestDist = dist;
                    closestSpectate = ring;
                }
            }
            const nextId = closestSpectate?.id || null;
            if (nextId !== spectatedRingId) {
                setSpectatedRingId(nextId);
                onStateChange?.();
            }
        } else if (spectatedRingId) {
            setSpectatedRingId(null);
            onStateChange?.();
        }

        // Resolve after proximity checks so leaving on this frame cancels the reply.
        if (pendingHelpReply) {
            const { ring, lang, native, bubble, showAt } = pendingHelpReply;
            if (ring !== spectatedRing() || lang !== langInfo().lang || native !== nativeLanguage() || now >= bubble.until) {
                pendingHelpReply = null;
            } else if (now >= showAt) {
                ring.bubbles = [bubble];
                pendingHelpReply = null;
            }
        }

        // Trigger proactive Round 1 / crisis AI drop-in during player's open-ring pick phase
        if (ctx.stage === 'battle' && ctx.battle?.openWorldRing && !ctx.animation && !ctx.battle.finished) {
            const turnKey = `${ctx.battle.seed}:${ctx.battle.turn}`;
            if (turnKey !== lastBattleTurnKey) {
                lastBattleTurnKey = turnKey;
                battleTurnEnteredAt = now;
            }
            const elapsedMs = Math.max(0, now - battleTurnEnteredAt);
            maybeTriggerMidBattleJoin(ctx.battle, now, { manualRequest: false, elapsedMs });
            maybeEmitTurnHint(ctx.battle, now);
        }

        // Natural, human-paced plaza chatter: variable pauses, face-to-face eye contact, max 2 concurrent bubbles
        if (
            ctx.stage === 'world'
            && ctx.save
            && !firstTeam(ctx.save) && !lanternGuide(ctx.save)
            && !ctx.panel
            && !ctx.dialog
            && !localPlay?.()?.active
            && now >= nextPlazaBanterAt
            && worldBubbles.length < 2
        ) {
            const inRingIds = new Set(ambientRings.flatMap(r => r.socialIds || []));
            const activeBubbleIds = new Set(worldBubbles.map(b => b.actorId || b.partnerId).filter(Boolean));
            const { lang } = langInfo();
            const native = nativeLanguage();
            const strollers = liveSocialActors.filter(a => {
                if (!a?.profile?.id || inRingIds.has(a.profile.id) || activeBubbleIds.has(a.profile.id)) return false;
                if (a.inParty && (spectatedRingId || companionChatOpen || lang === 'ja' || lang === 'ko')) return false;
                // Keep truly AFK players quiet instead of spamming chat while AFK
                const rt = peerRoutines.get(a.profile.id);
                if (rt?.atAfkSpot && !a.inParty) return false;
                if (view) {
                    return a.position.x >= view.x + 24 && a.position.x <= view.x + view.w - 24
                        && a.position.y >= view.y + 40 && a.position.y <= view.y + view.h - 24;
                }
                return distance(ctx.save.position, a.position) <= 520;
            });
            if (strollers.length) {
                lastPlazaBanterAt = now;
                const rng = createRng(hashSeed(`${ctx.save.seed || 1}:plaza:${Math.floor(now / 1000)}:${strollers.length}`));
                // Irregular human pause (4.6s - 8.4s) so chatter never feels like a bot timer
                nextPlazaBanterAt = now + 4600 + rng.int(0, 3800);
                // Look for two nearby strolling players who can turn face-to-face for a natural exchange
                let pair = null;
                for (let i = 0; i < strollers.length && !pair; i++) {
                    for (let j = i + 1; j < strollers.length; j++) {
                        if (distance(strollers[i].position, strollers[j].position) <= 420) {
                            pair = [strollers[i], strollers[j]];
                            break;
                        }
                    }
                }
                if (pair && worldBubbles.length === 0) {
                    const [firstActor, secondActor] = pair;
                    // Real human body language: turn to face each other & pause briefly while talking
                    firstActor.facing = spectatorFacingToward(firstActor.position, secondActor.position);
                    secondActor.facing = spectatorFacingToward(secondActor.position, firstActor.position);
                    firstActor.wait = Math.max(firstActor.wait || 0, 3.4);
                    secondActor.wait = Math.max(secondActor.wait || 0, 3.6);
                    const replyDelay = 1550 + rng.int(0, 850);
                    const questCtx = currentQuestCtx();
                    let first, second;
                    const aboutQuest = questCtx && rng.float() < 0.5;
                    if (aboutQuest) {
                        const pace = assignPeerQuestPace(firstActor.profile, ctx.save.seed || 1);
                        first = questLine({
                            slot: pace === 'ahead' ? 'boss_invite' : 'plaza',
                            pace,
                            vibe: assignPeerVibe(firstActor.profile, ctx.save.seed || 1),
                            questCtx, lang, rng,
                        });
                        second = plazaQuestReply(assignPeerQuestPace(secondActor.profile, ctx.save.seed || 1), lang, native);
                    } else {
                        ({first, second} = pickPlazaDuoBanter({lang, native, recentIds:plazaRecentIds, rng}));
                    }
                    worldBubbles.push({
                        plazaChatter: true, actorId: firstActor.profile.id,
                        speakerName: firstActor.profile.name,
                        x: firstActor.position.x,
                        y: firstActor.position.y,
                        school: firstActor.profile.school,
                        text: first.text,
                        hint: first.hint,
                        until: now + (aboutQuest ? 4400 : 4300),
                    });
                    delayedPlazaBubbles.push({
                        actorId: secondActor.profile.id,
                        speakerName: secondActor.profile.name,
                        school: secondActor.profile.school,
                        text: second.text,
                        hint: second.hint,
                        showAt: now + replyDelay,
                        durationMs: 4200,
                    });
                } else {
                    const speaker = strollers[Math.floor(rng.float() * strollers.length) % strollers.length];
                    const nearRing = ambientRings.some(r => !r.battle?.finished && distance(speaker.position, r) <= 340);
                    const questCtx = currentQuestCtx();
                    const pace = assignPeerQuestPace(speaker.profile, ctx.save.seed || 1);
                    const vibe = assignPeerVibe(speaker.profile, ctx.save.seed || 1);
                    const line = (questCtx && rng.float() < 0.58)
                        ? questLine({
                            slot: pace === 'ahead' && rng.float() < 0.5 ? 'boss_invite' : 'plaza',
                            pace,
                            vibe,
                            questCtx,
                            lang,
                            rng,
                        })
                        : pickPlazaSoloLine({
                            school: speaker.profile.school,
                            crowd: nearRing,
                            lang, native,
                            recentIds: plazaRecentIds,
                            rng,
                        });
                    worldBubbles.push({
                        plazaChatter: true, actorId: speaker.profile.id,
                        speakerName: speaker.profile.name,
                        x: speaker.position.x,
                        y: speaker.position.y,
                        school: speaker.profile.school,
                        text: line.text,
                        hint: line.hint,
                        until: now + 4200,
                    });
                }
            }
        }

        // An unanswered invitation survives a visit to language settings.
        // Update its live bubble too, but do not rewrite conversation history.
        if (welcomeInvite && ctx.stage === 'world' && !ctx.panel) {
            const {lang} = langInfo();
            const native = nativeLanguage();
            if (welcomeInvite.lang !== lang || welcomeInvite.native !== native) {
                const line = companionLine('invite', lang, native);
                const bubble = worldBubbles.find(b => b.partnerId === welcomeInvite.profile.id && b.text === welcomeInvite.line.text);
                if (bubble) Object.assign(bubble, {text:line.text, hint:line.hint});
                Object.assign(welcomeInvite, {line, lang, native});
            }
        }

        // Warm first-meeting plaza invite from a nearby complementary AI buddy when hero has no squad yet
        if (
            ctx.stage === 'world'
            && ctx.save
            && !ctx.panel
            && !ctx.dialog
            && !welcomeInvite
            && !lanternGuide(ctx.save)
            && !welcomeDismissed
            && !activeFollowingProfiles().length
            && !localPlay?.()?.active
            && worldEnteredAt > 0
            && (firstTeam(ctx.save) || now - worldEnteredAt >= Math.min(2000, p.welcomeInviteDelayMs ?? 3200))
        ) {
            const inRingIds = new Set(ambientRings.flatMap(r => r.socialIds || []));
            const eligibleActors = liveSocialActors.filter(a => a?.profile?.id && !inRingIds.has(a.profile.id) && a.profile.snapshot?.unit);
            const visibleActors = eligibleActors
                .filter(a => distance(a.position, ctx.save.position) <= 460)
                .sort((a, b) => distance(a.position, ctx.save.position) - distance(b.position, ctx.save.position));
            const nearbyProfiles = (visibleActors.length ? visibleActors : eligibleActors).map(a => a.profile);
            if (nearbyProfiles.length) {
                const rng = createRng(hashSeed(`${ctx.save.seed || 1}:welcome:${ctx.world?.zone || 'camp'}`));
                const partner = selectComplementaryAlly(nearbyProfiles, [], ctx.save.school || 'fire', rng);
                if (partner) {
                    const { lang } = langInfo();
                    const questCtx = currentQuestCtx();
                    const pace = assignPeerQuestPace(partner, ctx.save.seed || 1);
                    const line = firstTeam(ctx.save)
                        ? teamLine('一起帮咕噜噜吧！你来带队。', 'Let’s help Gululu! You lead.')
                        : lang === 'ja' || lang === 'ko'
                        ? companionLine('invite', lang, nativeLanguage())
                        : questCtx
                        ? questLine({ slot: 'welcome_quest', pace, questCtx, lang, rng })
                        : buildPlazaWelcomeInvite({ partner, lang, native:nativeLanguage() });
                    welcomeInvite = { profile: partner, line, lang, native:nativeLanguage(), offeredAt: now };
                    const actor = liveSocialActors.find(a => a.profile.id === partner.id);
                    worldBubbles = worldBubbles.filter(b => (b.actorId || b.partnerId) !== partner.id);
                    delayedPlazaBubbles = delayedPlazaBubbles.filter(item => item.actorId !== partner.id);
                    worldBubbles.push({
                        actorId: partner.id,
                        partnerId: partner.id,
                        speakerName: partner.name,
                        x: actor ? actor.position.x : ctx.save.position.x + 68,
                        y: actor ? actor.position.y : ctx.save.position.y - 12,
                        school: partner.school,
                        text: line.text,
                        hint: line.hint,
                        until: now + 6000,
                    });
                    islandSocial?.()?.playPairedAction?.(partner.id, 'greet');
                    onStateChange?.();
                }
            }
        }

        updateStroll(ctx, now, deferWalkIn);
    }

    function updateStroll(ctx, now, deferWalkIn) {
        // Only invite a joint cheer while the player can actually tap Cheer.
        const watching = spectatedRing();
        const busy = companionChatOpen || companionTyping || live.ring || watching?.help || watching?.battle.finished;
        const invitation = worldBubbles.find(b => b.companionCue === 'cheerTogether');
        if (invitation && (busy || !watching || primaryCompanion()?.actor?.profile.id !== invitation.partnerId)) {
            worldBubbles = worldBubbles.filter(b => b !== invitation);
        }
        if (busy || firstTeam(ctx.save) || lanternGuide(ctx.save) || watching?.cheerOffered || ctx.stage !== 'world' || !ctx.save || ctx.panel || ctx.dialog || deferWalkIn
            || now - lastStrollBanterAt < 15000 || localPlay?.()?.active) return;
        const primary = primaryCompanion();
        if (!primary?.actor || worldBubbles.some(b => b.spectatorCheer || b.pairedJump || b.companionCue)) return;
        if (!watching && worldBubbles.length >= 2) return;

        lastStrollBanterAt = now;
        const {lang} = langInfo();
        const native = nativeLanguage();
        if (watching) {
            // Silence is a choice. A fresh exhibition gets a fresh offer.
            watching.cheerOffered = true;
            pushWorldBubbleForPartner(primary.profile, companionLine('cheerTogether', lang, native),
                4400, {companionCue:'cheerTogether', now});
            return;
        }
        let cue = 'idle';
        const pos = ctx.save.position;
        if (ambientRings.some(r => !r.battle?.finished && distance(pos, r) <= 440)) cue = 'ring';
        else if ((ctx.world?.encounters || []).some(e => !e.hidden && distance(pos, e) <= 300)) cue = 'monster';
        else if ((ctx.world?.npcs || []).some(n => !n.hidden && distance(pos, n) <= 210)) cue = 'npc';
        else {
            const shore = findNearestWorldActivity(ctx.world, pos, { kind: 'fish' });
            if (shore && distance(pos, shore) <= 230) cue = 'shore';
        }
        const rng = createRng(hashSeed(`${ctx.save.seed || 1}:stroll:${Math.floor(now / 1000)}:${cue}`));
        const questCtx = currentQuestCtx();
        if (cue === 'idle' && questCtx?.bossName && rng.float() < 0.55) cue = 'quest_boss';
        const line = pickAmbientStrollLine({cue, lang, native, rng, questCtx, translate:textFor});
        pushWorldBubbleForPartner(primary.profile, line, 4400, {stroll:true, now});
    }

    function clearSpectatorExchange() {
        clearTimeout(cheerReplyTimer);
        cheerReplyTimer = null;
        pendingHelpReply = null;
        worldBubbles = worldBubbles.filter(b => !b.spectatorCheer && b.companionCue !== 'cheerTogether');
    }

    function setSpectatedRingId(id) {
        if (id === spectatedRingId) return;
        // Don't leave a personal reply in world space when the camera follows
        // the player away. Ordinary chatter still belongs to the ring.
        clearSpectatorExchange();
        const previous = ambientRings.find(r => r.id === spectatedRingId);
        if (previous) previous.bubbles = previous.bubbles.filter(b => !b.cheerReply && !b.helpReply);
        spectatedRingId = id;
    }

    function spectatedRing() {
        if (!spectatedRingId) return null;
        return ambientRings.find(r => r.id === spectatedRingId && (!r.battle.finished || r.help?.choice)) || null;
    }

    function spectatorLine(slot, school, lang, native) {
        return pickRingLine(dialogueBank, {
            slot, school, lang, native,
            recentIds: recentLineIds,
            antiRepeatWindow: params().antiRepeatWindow,
        }) || companionLine(slot, lang, native);
    }

    function cheerNearRing() {
        const ring = spectatedRing();
        const { save } = getContext();
        if (!ring || !save) return false;
        const now = performance.now();
        const { lang } = langInfo();
        const native = nativeLanguage();
        // A paired invitation calls for an actual cheer. Ordinary solo
        // spectators can still comment on spells or ask to join the fight.
        const partner = primaryCompanion();
        const paired = !!partner?.actor && !companionTyping && !worldBubbles.some(b => b.pairedJump);
        const cheer = paired ? companionLine('spectator_cheer', lang, native)
            : spectatorLine('spectator_cheer', save.school, lang, native);
        // A solo cheer or a different teammate cannot stand in for this pair.
        // Keep the player's bubble at the hero, separate from partnerId tracking.
        const clapPartnerId = paired ? partner.profile.id : undefined;
        if (paired && !worldBubbles.some(b => b.spectatorCheer && b.clapPartnerId === clapPartnerId && now < b.until)) {
            ring.cheerOffered = true;
            islandSocial?.()?.playPairedAction?.(partner.profile.id, 'clap', {beside:true});
            lastStrollBanterAt = now;
            worldBubbles = worldBubbles.filter(b => b.partnerId !== partner.profile.id);
        }
        // Only the latest exchange should take up space above the hand.
        clearSpectatorExchange();
        ring.bubbles = ring.bubbles.filter(b => !b.cheerReply);
        const until = now + 3400;
        worldBubbles.push({
            spectatorCheer: true,
            clapPartnerId,
            companionCue: paired ? 'spectator_cheer' : undefined,
            x: save.position.x,
            y: save.position.y,
            school: save.school,
            text: cheer.text,
            hint: cheer.hint,
            until,
        });
        speakLine(cheer);
        // A quick cheer is a social gesture, not verified language practice.

        // AI inside the ring warmly responds 650ms later
        const responder = ring.battle.sides.near[0];
        if (responder) {
            cheerReplyTimer = setTimeout(() => {
                cheerReplyTimer = null;
                if (spectatedRing() !== ring || ring.battle.finished || performance.now() >= until
                    || langInfo().lang !== lang || nativeLanguage() !== native) return;
                const reply = paired ? companionLine('spectator_reply', lang, native)
                    : spectatorLine('spectator_reply', responder.school, lang, native);
                ring.bubbles.push({
                    unitId: responder.id,
                    cheerReply: true,
                    companionCue: paired ? 'spectator_reply' : undefined,
                    school: responder.school,
                    text: reply.text,
                    hint: reply.hint,
                    until: performance.now() + 3800,
                });
            }, 650);
        }
        return true;
    }

    function pickRingAt(worldPoint) {
        const p = params();
        if (live.ring && openRingProximity(live.ring,worldPoint,p)==='inside') return {ring:live.ring};
        for (const ring of ambientRings) {
            if (ring.battle.finished || behindLiveRing(ring)) continue;
            const occupied = new Set(ring.battle.sides.near.map((u, i) => u.slot ?? i));
            const seat = pickOpenRingSeat(ring, worldPoint, occupied, p);
            if (seat || openRingProximity(ring, worldPoint, p) === 'inside') {
                return { ring, seat };
            }
        }
        return null;
    }

    function prepareEncounterOptions(encounter, { ambientRing = null } = {}) {
        const ctx = getContext();
        const { world, save, assets } = ctx;
        const p = params();
        if (!p.enabled || !openRingSupportsWorld(world, { localDuo: localPlay?.()?.active }) || save?.coopRun) {
            return {};
        }
        const anchor = {
            x: ambientRing?.x ?? encounter.x,
            y: ambientRing?.y ?? encounter.y,
            rx: p.ringRx,
            ry: p.ringRy,
            encounterId: encounter.id,
            ringId: ambientRing?.id || `player:${world.zone}:${encounter.id}`,
        };

        // Collect starting AI allies: explicit teammates plus anyone already fighting in an ambient ring (up to 3 allies)
        const explicitProfiles = [...squadProfiles.values(), ...(islandSocial?.()?.team || [])];
        const rawProfiles = ambientRing
            ? [...explicitProfiles, ...(ambientRing.profiles || [])]
            : explicitProfiles;
        const unique = [];
        const seen = new Set();
        for (const prof of rawProfiles) {
            if (!prof?.id || seen.has(prof.id) || !prof.snapshot?.unit) continue;
            seen.add(prof.id);
            unique.push(prof);
            if (unique.length >= 3) break;
        }
        const openRingAllies = unique
            .map((prof, idx) => buildRingAllySpec(prof, assets.dataset, { id: `ring_ally_${idx + 1}`, slot: idx + 1 }))
            .filter(Boolean);

        for (const ally of openRingAllies) {
            const healer=homePlan?.partner===ally.arenaProfile.id && homePlan.intent==='heal';
            ally.fixedCards = [...ringPartnerOpening(ally.school,assets.dataset.cards,healer), ...(ally.fixedCards||[])];
        }
        return { openRingAnchor: anchor, openRingAllies };
    }

    function onBattleEntered(battle, { joinedFromAmbient = false } = {}) {
        clearCommandDialogue();
        const plan = openingPlan;
        openingPlan = null;
        pendingSquadIntent = null;
        pendingJoinSpecs = [];
        incomingAlly = null;
        playerRingBubbles = [];
        islandReactionTurn = null;
        enchantedSeqs.clear();
        delayedPlazaBubbles = [];
        welcomeInvite = null;
        lastTurnHintKey = '';
        lastSmartCastKey = '';
        companionChatOpen = false;
        cancelCompanionReply();
        battleTurnEnteredAt = performance.now();
        lastBattleTurnKey = battle ? `${battle.seed}:${battle.turn}` : '';
        stopVoice();
        if (!battle?.openWorldRing) return;
        // Only replace the ambient battle after the player's checkpoint was saved.
        if (joinedFromAmbient) {
            ambientRings = ambientRings.filter(r => r.id !== battle.openWorldRing.ringId);
            setSpectatedRingId(null);
        }
        const ctx = getContext();
        const p = params();
        ctx.renderer?.setBattleRingCamera?.(true, p.cameraZoom);

        const now = performance.now();
        const { lang } = langInfo();
        const buddy = plan && battle.turn === 1 && battle.openingCooperationVersion === 1
            && battle.openWorldRing.encounterId === 'ice-scout'
            && battle.sides.near.find(u=>u.arenaProfile?.id === plan.partner && u.hp > 0);
        if (buddy) {
            const follow = plan.order === 'follow';
            const intent = follow ? 'focus' : 'shield';
            pendingSquadIntent = {id:intent, intent, allyId:buddy.id, follow};
            lastTurnHintKey = battle.seed + ':' + battle.turn;
            const line = follow ? teamLine('你破盾后，我跟你打同一个！', 'Break the shield and I’ll follow your hit!')
                : teamLine('收到，你破盾，我来保护你！', 'Break their shield. I’ll cover you!');
            playerRingBubbles.push({unitId:buddy.id,school:buddy.school,commandDialogue:true,...line,until:now+5200});
            return;
        }
        const trained = homePlan && battle.turn===1 && battle.sides.near.find(u=>u.arenaProfile?.id===homePlan.partner);
        if (trained) {
            const cmd=OPEN_RING_COMMANDS.find(c=>c.id===homePlan.intent);
            pendingSquadIntent={id:cmd.id,intent:cmd.intent,allyId:trained.id};
            lastTurnHintKey=battle.seed+':'+battle.turn;
            playerRingBubbles.push({unitId:trained.id,school:trained.school,text:cmd[lang],commandDialogue:true,
                hint:tr(cmd.id==='heal'?'按小屋里练的，受伤我来治！':'按小屋里练的来！'),until:now+5200});
            homePlan=null;
            return;
        }
        const existingAlly = battle.sides.near.slice(1).find(u => u.arenaProfile);
        if (existingAlly) {
            if (islandSquad(battle)) {
                maybeEmitTurnHint(battle,now);
                return;
            }
            if (battle.openingCooperationVersion === 1) lastTurnHintKey = battle.seed + ':' + battle.turn;
            const line = battle.openingCooperationVersion === 1
                ? teamLine('你先出招，我跟上！', 'You go first. I’ll follow!')
                : joinedFromAmbient ? spectatorLine('spectator_reply', existingAlly.school, lang, nativeLanguage()) : pickRingLine(dialogueBank, {
                slot: 'victory_follow',
                school: existingAlly.school,
                lang,
                recentIds: recentLineIds,
                antiRepeatWindow: p.antiRepeatWindow,
            }) || { text: 'Glad you jumped in! Let us fight together!', hint: '太好了你进来啦！一起战斗吧！', voiceLocale: 'en-US' };
            playerRingBubbles.push({
                unitId: existingAlly.id,
                school: existingAlly.school,
                text: line.text,
                hint: line.hint,
                until: now + 4200,
            });
            speakLine(line);
        }
    }

    function maybeTriggerMidBattleJoin(battle, now, { manualRequest = false, elapsedMs = 0 } = {}) {
        if (!battle?.openWorldRing || battle.finished) return false;
        // Let the leader choose the opening party. Explicit calls for help still work.
        if (battle.openingCooperationVersion === 1 && !manualRequest) return false;
        if (pendingJoinSpecs.length || incomingAlly) return false;
        const p = params();
        const questCtx = currentQuestCtx();
        const activeEncId = battle.openWorldRing?.encounterId || null;
        const isQuestTarget = !!(activeEncId && questCtx && [
            questCtx.currentEncounter?.id,
            questCtx.aheadEncounter?.id,
            questCtx.bossEncounter?.id,
        ].includes(activeEncId));
        if (!manualRequest && lastAutoJoinTurn.get(battle) === battle.turn) return false;
        if (!shouldTriggerMidBattleJoin(battle, p, { manualRequest, elapsedMs, isQuestTarget })) return false;

        const ctx = getContext();
        const existingProfileIds = [
            ...battle.sides.near.map(u => u.arenaProfile?.id).filter(Boolean),
            ...pendingJoinSpecs.map(s => s.arenaProfile?.id).filter(Boolean),
        ];
        const hero = battle.sides.near[0];
        const hpRatio = hero && hero.maxHp > 0 ? hero.hp / hero.maxHp : 1;
        const needsHeal = hpRatio <= 0.62;
        const needsShield = !needsHeal && (hpRatio <= 0.78 || battle.sides.far.length > 1);
        const rng = createRng(hashSeed(`${battle.seed}:midjoin:${battle.turn}:${existingProfileIds.length}`));
        const allCandidates = socialPool();
        const latePool = peerPoolByPace(allCandidates, ['behind', 'same'], ctx.save?.seed || 1);
        const candidate = selectComplementaryAlly(latePool, existingProfileIds, hero?.school || 'fire', rng, { needsHeal, needsShield })
            || selectComplementaryAlly(allCandidates, existingProfileIds, hero?.school || 'fire', rng, { needsHeal, needsShield });
        if (!candidate) {
            if (manualRequest) toast?.('附近暂时没有空闲伙伴。');
            return false;
        }
        const slot = nextFreeRingSlot([...battle.sides.near, ...pendingJoinSpecs]);
        if (slot < 0) return false;
        const spec = buildRingAllySpec(candidate, ctx.assets.dataset, {
            id: `ring_join_${battle.turn}_${slot}`,
            slot,
        });
        if (!spec) return false;

        spec.fixedCards = [...ringPartnerOpening(spec.school,ctx.assets.dataset.cards), ...(spec.fixedCards||[])];
        lastAutoJoinTurn.set(battle, battle.turn);
        pendingJoinSpecs.push(spec);
        const ring = battle.openWorldRing;
        const targetSeat = openRingSlotPoint(ring, 'near', slot);
        const socialActor = (islandSocial?.()?.actors || []).find(a => a.profile.id === candidate.id);
        const fromX = socialActor ? socialActor.position.x : targetSeat.x - 165;
        const fromY = socialActor ? socialActor.position.y : targetSeat.y + 45;
        incomingAlly = {
            profileId: candidate.id,
            profile: spec.arenaProfile,
            slot,
            fromX,
            fromY,
            toX: targetSeat.x,
            toY: targetSeat.y,
            x: fromX,
            y: fromY,
            facing: targetSeat.x >= fromX ? 2 : 1,
            startedAt: now,
            durationMs: 820,
            arrived: false,
        };

        const { lang } = langInfo();
        const mobTmpl = battle.monsterTemplates?.[0] || null;
        const battleQuestCtx = mobTmpl
            ? {
                ...(questCtx || {}),
                currentMonsterName: mobTmpl.name || questCtx?.currentMonsterName || '侦察兵',
                currentMonsterEn: monsterEnglishLabel(mobTmpl, activeEncId || ''),
            }
            : questCtx;
        const pace = assignPeerQuestPace(candidate, ctx.save?.seed || 1);
        const line = (battleQuestCtx
            ? questLine({ slot: 'late_join', pace, questCtx: battleQuestCtx, lang, rng })
            : null) || pickRingLine(dialogueBank, {
            slot: 'midbattle_join',
            school: candidate.school,
            lang,
            recentIds: recentLineIds,
            antiRepeatWindow: p.antiRepeatWindow,
            rng,
        }) || { text: 'Hold on! Joining your battle!', hint: '撑住！我进法阵帮你！', voiceLocale: 'en-US' };
        worldBubbles.push({
            x: targetSeat.x,
            y: targetSeat.y,
            school: candidate.school,
            text: line.text,
            hint: line.hint,
            until: now + 4600,
        });
        speakLine(line);
        onStateChange?.();
        return true;
    }

    // Use the on-screen HP during playback. The battle object can already
    // describe a much later hit, even a KO that has not been shown yet.
    function islandSpeaker(battle, preferred) {
        const animation=getContext().animation;
        const available=battle.sides.near.slice(1).filter(u=>u.arenaProfile&&u.id!==live.pilot?.id&&
            (animation?.hp?.[u.id]??u.hp)>0&&!animation?.events?.some((e,i)=>
                e.type==='ally_join'&&e.unit===u.id&&i>animation.index));
        return available.find(u=>u.id===preferred)||available[0];
    }

    function showIslandLine(ally,line,now) {
        if(!ally||!line)return;
        playerRingBubbles=playerRingBubbles.filter(b=>!b.islandLine&&b.unitId!==ally.id);
        playerRingBubbles.push({unitId:ally.id,school:ally.school,islandLine:true,commandDialogue:true,...line,until:now+3800});
    }

    function maybeEmitTurnHint(battle, now) {
        if (!battle?.openWorldRing || battle.finished) return;
        const key = `${battle.seed}:${battle.turn}`;
        if (lastTurnHintKey === key || pendingSquadIntent) return;
        const ally = battle.sides.near.slice(1).find(u => u.hp > 0 && u.arenaProfile && u.id!==live.pilot?.id);
        if (!ally) return;
        lastTurnHintKey = key;
        if(islandSquad(battle)){
            // Let the last impact finish speaking. A new phoenix tell has
            // priority because it changes whom the player must protect.
            if(battle.islandScene!=='shadow'&&playerRingBubbles.some(b=>b.islandLine&&b.until>now))return;
            showIslandLine(ally,islandTurnSpeech(battle,ally,islandLanguages()),now);
            return;
        }
        if(!dialogueBank)return;
        const hero = battle.sides.near[0];
        const lowHp = hero && hero.maxHp > 0 && hero.hp / hero.maxHp < 0.6;
        // Real teammates stay focused and quiet on some routine rounds instead of speaking like a tutorial bot every turn
        if (!lowHp && battle.turn > 1 && (hashSeed(`${battle.seed}:turn-talk:${battle.turn}`) % 100) >= 48) return;
        const { lang } = langInfo();
        const line = pickRingLine(dialogueBank, {
            slot: 'turn_signal',
            school: ally.school,
            tag: lowHp ? 'low_hp' : 'ready',
            lang,
            recentIds: recentLineIds,
            antiRepeatWindow: params().antiRepeatWindow,
        });
        if (line) {
            playerRingBubbles = playerRingBubbles.filter(b => b.unitId !== ally.id);
            playerRingBubbles.push({
                unitId: ally.id,
                school: ally.school,
                text: line.text,
                hint: tr(line.hint),
                until: now + 4000,
            });
            while (playerRingBubbles.length > 2) playerRingBubbles.shift();
        }
    }

    // A spoken exchange ends when superseded. The selected tactic has its own
    // lifetime: cheering a teammate must not cancel their next play.
    function clearCommandDialogue() {
        clearTimeout(commandReplyTimer);
        commandReplyTimer = null;
        playerRingBubbles = playerRingBubbles.filter(b => !b.commandDialogue);
        worldBubbles = worldBubbles.filter(b => !b.commandDialogue);
    }

    function sendTacticalCommand(commandOrTranscript, { input = 'read' } = {}) {
        const ctx = getContext();
        const battle = ctx.battle;
        if (!battle?.openWorldRing || battle.finished || ctx.animation) return false;
        const cmd = OPEN_RING_COMMANDS.find(c => c.id === commandOrTranscript) || parseOpenRingCommand(commandOrTranscript);
        if (!cmd) {
            toast?.('没听清也没关系，照常出牌或点一个暗号胶囊吧！');
            return false;
        }
        const now = performance.now();
        const { lang, voiceLocale } = langInfo();
        const hero = battle.sides.near[0];
        const heroText = cmd[lang];
        if (voiceListening) stopVoice();
        const heroHint = ringCommandHint(cmd,lang,tr);
        clearCommandDialogue();

        playerRingBubbles = playerRingBubbles.filter(b => b.unitId !== hero.id);
        playerRingBubbles.push({
            unitId: hero.id,
            school: hero.school,
            commandDialogue: true,
            text: heroText,
            hint: heroHint,
            until: now + 3600,
        });
        speakLine({ text: heroText, voiceLocale });
        live.signal(battle,cmd.id);
        const word = input==='voice' && spokenCommandWord(cmd,lang,commandOrTranscript);
        if (word) onPracticeWords?.([word], lang, 'speech', `open-ring:${battle.seed}:${battle.turn}:${cmd.id}:${Date.now()}`);

        if (cmd.intent !== 'cheer') {
            pendingSquadIntent = { intent: cmd.intent, id: cmd.id };
        }

        // Find an active or incoming AI teammate to acknowledge enthusiastically
        const ally = battle.sides.near.slice(1).find(u => u.hp > 0 && u.arenaProfile && u.id!==live.pilot?.id)
            || (pendingJoinSpecs[0] ? { id: pendingJoinSpecs[0].id, school: pendingJoinSpecs[0].school, seat: openRingSlotPoint(battle.openWorldRing, 'near', pendingJoinSpecs[0].slot) } : null);
        if (ally) {
            const turn = battle.turn;
            const ackDelay = 520 + (hashSeed(`${battle.seed}:${turn}:${cmd.id}`) % 360);
            commandReplyTimer = setTimeout(() => {
                commandReplyTimer = null;
                if (getContext().battle !== battle || battle.turn !== turn || battle.finished
                    || ally.id === live.pilot?.id || langInfo().lang !== lang) return;
                const unit = battle.unitsById[ally.id];
                if (unit ? unit.hp <= 0 : !ally.seat) return;
                if(islandSquad(battle)&&cmd.intent!=='cheer'){
                    showIslandLine(unit,orderSpeech(cmd.intent,null,islandLanguages(),battle),performance.now());
                    return;
                }
                const reply = pickRingLine(dialogueBank, {
                    slot: 'command_ack',
                    tag: cmd.intent,
                    school: ally.school,
                    lang,
                    recentIds: recentLineIds,
                    antiRepeatWindow: params().antiRepeatWindow,
                });
                const bubble = {
                    commandDialogue: true,
                    school: ally.school,
                    text: reply?.text || heroText,
                    hint: reply ? tr(lang === 'zh' ? reply.text : reply.hint) : heroHint,
                    until: performance.now() + 3800,
                };
                if (unit) {
                    playerRingBubbles = playerRingBubbles.filter(b => b.unitId !== ally.id);
                    playerRingBubbles.push({ ...bubble, unitId: ally.id });
                } else {
                    worldBubbles.push({ ...bubble, x: ally.seat.x, y: ally.seat.y });
                }
            }, ackDelay);
        }
        onStateChange?.();
        return true;
    }

    function speechSupported() {
        return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    }

    function toggleVoiceCommand() {
        if (voiceListening) {
            stopVoice();
            onStateChange?.();
            return;
        }
        const Rec = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
        if (!Rec) {
            toast?.('当前浏览器暂不支持语音识别，点击外语暗号胶囊同样生效。');
            return;
        }
        try {
            const rec = new Rec();
            const { battle } = getContext();
            const turn = battle?.turn;
            rec.lang = langInfo().voiceLocale;
            rec.interimResults = false;
            rec.maxAlternatives = 3;
            voiceRecognizer = rec;
            voiceListening = true;
            onStateChange?.();
            // A new recording or round may have started before results arrive.
            // Consume each recording once, and never join alternate guesses.
            const finish = () => {
                if (voiceRecognizer !== rec) return false;
                voiceListening = false;
                voiceRecognizer = null;
                onStateChange?.();
                return true;
            };
            rec.onresult = event => {
                if (!finish() || !battle || getContext().battle !== battle || battle.turn !== turn
                    || rec.lang !== langInfo().voiceLocale) return;
                const alternatives = Array.from(event.results?.[0] || [], item => item.transcript);
                const text = alternatives.find(value => parseOpenRingCommand(value));
                const input = text === alternatives[0] ? 'voice' : 'read';
                if (!text || !sendTacticalCommand(text, {input})) {
                    toast?.(`听到了「${alternatives[0] || '…'}」，直接点暗号或正常出牌即可。`);
                }
            };
            rec.onerror = rec.onend = finish;
            rec.start();
        } catch {
            voiceListening = false;
            voiceRecognizer = null;
            toast?.('麦克风暂时不可用，可直接点击外语暗号胶囊。');
            onStateChange?.();
        }
    }

    /** Voluntarily chant a selected card's foreign-language phrase to upgrade it to a Golden +12% spell. */
    function enchantCard(battle, seq, key, { input = 'read' } = {}) {
        if (!battle?.openWorldRing || battle.finished || !Number.isInteger(seq)) return false;
        const card = battle.resolved?.cards?.[key];
        if (!card) return false;
        if (enchantedSeqs.has(seq)) return true;
        const { lang } = langInfo();
        const chant = cardChantFor(card, { seq, lang });
        if (!chant) return false;
        enchantedSeqs.add(seq);
        const now = performance.now();
        const boostPct = params().enchantBoostPct ?? 12;

        playerRingBubbles = playerRingBubbles.filter(b => b.unitId !== 'hero');
        playerRingBubbles.push({
            unitId: 'hero',
            school: battle.sides.near[0]?.school || 'fire',
            text: chant.text,
            hint: chant.hint,
            until: now + 3800,
        });
        speakLine(chant);
        if (chant.words?.length) {
            onPracticeWords?.(chant.words, lang, input, `open-ring-enchant:${battle.seed}:${battle.turn}:${seq}`);
        }
        const ally = battle.sides.near.slice(1).find(u => u.hp > 0 && u.arenaProfile && u.id!==live.pilot?.id);
        if (ally) {
            const cheer = lang === 'zh'
                ? { text: '哇！闪金咒语附魔成功！', hint: 'WHOA! Golden chant spell ready!' }
                : { text: 'WHOA!! Golden spell power!!', hint: '哇！！闪金咒语附魔太帅了！' };
            setTimeout(() => {
                const nowCtx = getContext();
                if (nowCtx.battle !== battle || battle.finished || ally.id===live.pilot?.id) return;
                playerRingBubbles = playerRingBubbles.filter(b => b.unitId !== ally.id);
                playerRingBubbles.push({
                    unitId: ally.id,
                    school: ally.school,
                    text: cheer.text,
                    hint: cheer.hint,
                    until: performance.now() + 3600,
                });
            }, 420);
        }
        onStateChange?.();
        return true;
    }

    /** Attach pending mid-battle AI joins, golden enchantment and squad intent into the outgoing round decision. */
    function decorateRoundDecision(battle, decision) {
        if (!battle?.openWorldRing) return decision;
        clearCommandDialogue();
        const next = { ...decision };
        if (Number.isInteger(decision.seq) && enchantedSeqs.has(decision.seq)) {
            next.enchantSeq = decision.seq;
            enchantedSeqs.delete(decision.seq);
        }
        if (pendingJoinSpecs.length) {
            next.joiningAllies = pendingJoinSpecs.map(s => structuredClone(s));
            pendingJoinSpecs = [];
            incomingAlly = null;
        }
        // A promise to follow is conditional on the leader targeting a foe.
        if (pendingSquadIntent?.plannedTurn && (live.pilot || pendingSquadIntent.plannedTurn !== battle.turn)) {
            pendingSquadIntent = null;
        }
        if (pendingSquadIntent?.follow && (decision.pass || !battle.sides.far.some(u=>u.id===decision.targetId))) {
            pendingSquadIntent = null;
        }
        if (pendingSquadIntent) {
            next.squadIntent = {
                intent: pendingSquadIntent.intent,
                ...(pendingSquadIntent.allyId ? {allyId:pendingSquadIntent.allyId} : {}),
                ...(decision.targetId ? { targetId: decision.targetId } : {}),
            };
            const holdHeal=pendingSquadIntent.allyId && pendingSquadIntent.intent==='heal'
                && battle.sides.near.every(u=>u.hp===u.maxHp || u.hp<=0);
            if (!holdHeal) pendingSquadIntent = null;
        }
        return next;
    }

    function onBattleAnimationEvent(battle, event, now) {
        if (!battle?.openWorldRing || !event) return;
        // Ask while approaching the ring. Once seated, the cast banner
        // already announces the new ally, in the camp and on the islands.
        if (event.type === 'ally_join') return;
        if(islandSquad(battle)){
            const a=getContext().animation;
            const turn=a?.turn??event.turn;
            if(!a?.hp||islandReactionTurn===turn||pendingSquadIntent)return;
            const ally=islandSpeaker(battle,event.type==='heal'&&event.caster==='hero'?event.target:event.caster);
            if(!ally)return;
            const line=islandImpactSpeech(battle,event,a.hp,ally,islandLanguages());
            if(line){
                islandReactionTurn=turn;
                showIslandLine(ally,line,now);
            }
            return;
        }
        if (!dialogueBank) return;
        const allies = battle.sides.near.slice(1).filter(u => u.hp > 0 && u.arenaProfile && u.id!==live.pilot?.id);
        if (!allies.length) return;
        const { lang } = langInfo();
        let tag = null;
        let speaker = allies[0];
        if (event.type === 'damage' && battle.unitsById[event.target]?.isMob) {
            tag = event.mark === 'c' || event.amount >= 90 ? 'crit' : 'damage';
            speaker = allies.find(u => u.id !== event.caster) || allies[0];
        } else if (event.type === 'damage' && event.target === 'hero') {
            tag = 'mob_hit';
        } else if (event.type === 'heal' && event.target === 'hero') {
            tag = 'heal';
        } else if (event.type === 'fizzle' && event.caster === 'hero') {
            tag = 'fizzle';
        } else if (event.type === 'cast') {
            const caster = battle.unitsById[event.caster];
            if (event.enchanted && caster?.id === 'hero' && allies.length) {
                const cheer = lang === 'zh'
                    ? { text: '太帅了！闪金大招命中！', hint: 'Awesome golden spell cast!' }
                    : { text: 'WHOA!! Golden spell power!! So cool!', hint: '哇！！闪金大招威力太帅了！' };
                playerRingBubbles = playerRingBubbles.filter(b => b.unitId !== allies[0].id);
                playerRingBubbles.push({
                    unitId: allies[0].id,
                    school: allies[0].school,
                    text: cheer.text,
                    hint: cheer.hint,
                    until: now + 3600,
                });
                return;
            }
            if (caster?.side === 'near' && caster.arenaProfile && caster.id!==live.pilot?.id) {
                const pick = battle.lastDecision?.aiPicks?.[caster.id];
                const smartTag = diagnoseAllyPlay(battle, caster, pick);
                const smartKey = `${battle.turn}:${caster.id}:${event.card}`;
                if (smartTag && ['emergency_heal', 'proactive_shield', 'finisher', 'blade_setup', 'preserve_trap'].includes(smartTag) && lastSmartCastKey !== smartKey) {
                    lastSmartCastKey = smartKey;
                    const smartLine = pickRingLine(dialogueBank, {
                        slot: 'smart_play',
                        tag: smartTag,
                        school: caster.school,
                        lang,
                        recentIds: recentLineIds,
                        antiRepeatWindow: params().antiRepeatWindow,
                    });
                    if (smartLine) {
                        playerRingBubbles = playerRingBubbles.filter(b => b.unitId !== caster.id);
                        playerRingBubbles.push({
                            unitId: caster.id,
                            school: caster.school,
                            text: smartLine.text,
                            hint: tr(smartLine.hint),
                            until: now + 3600,
                        });
                        return;
                    }
                }
            }
            const card = battle.resolved.cards[event.card];
            if (caster?.side === 'near' && isRingShield(battle, card)) {
                tag = 'shield';
                speaker = caster?.arenaProfile ? caster : allies[0];
            }
        }
        if (!tag || !speaker) return;
        const line = pickRingLine(dialogueBank, {
            slot: 'cast_reaction',
            tag,
            school: speaker.school,
            lang,
            recentIds: recentLineIds,
            antiRepeatWindow: params().antiRepeatWindow,
        });
        if (line) {
            playerRingBubbles = playerRingBubbles.filter(b => b.unitId !== speaker.id);
            playerRingBubbles.push({
                unitId: speaker.id,
                school: speaker.school,
                text: line.text,
                hint: tr(line.hint),
                until: now + 3200,
            });
        }
    }

    /** Record a post-battle clearing cooldown immediately when leaving combat so the battle arena vanishes cleanly before respawning. */
    function markBattleCleared(battle) {
        const ring = battle?.openWorldRing;
        if (!ring) return;
        const ctx = getContext();
        const zone = ctx.save?.zone || ctx.world?.zone || 'camp';
        const now = performance.now();
        const clearMs = params().postBattleClearMs ?? 10000;
        clearedSpots = clearedSpots.filter(c => now < c.until);
        clearedSpots.push({
            zone,
            x: ring.x,
            y: ring.y,
            encounterId: ring.encounterId || null,
            radius: 380,
            until: now + clearMs,
        });
        recordRecentEncounter(ring.encounterId);
        ambientRings = ambientRings.filter(r =>
            r.encounterId !== ring.encounterId
            && Math.hypot(r.x - ring.x, r.y - ring.y) > 380,
        );
    }

    function onBattleExit(battle, { won = false, retreated = false } = {}) {
        const ctx = getContext();
        ctx.renderer?.setBattleRingCamera?.(false);
        markBattleCleared(battle);
        const rushedInId = incomingAlly?.profileId || pendingJoinSpecs[0]?.arenaProfile?.id || null;
        clearCommandDialogue();
        pendingSquadIntent = null;
        pendingJoinSpecs = [];
        incomingAlly = null;
        playerRingBubbles = [];
        enchantedSeqs.clear();
        stopVoice();
        if (retreated) walkInCooldownUntil = performance.now() + 4500;
        if (!battle?.openWorldRing) return;

        // Strict explicit-team rule: sharing an open battle ring does NOT auto-form a follow party!
        // Only players the hero explicitly teamed up with remain in the squad; everyone else who shared
        // the battle ring separates to safe spots outside the cleared arena and acts independently.
        const social = islandSocial?.();
        const pool = socialPool();
        const extraPool = social?.extraCompanions?.() || [];
        const explicitIds = new Set([
            ...squadProfiles.keys(),
            ...(social?.team || []).map(p => p.id),
        ]);
        const candidateIds = [
            ...battle.sides.near.slice(1).map(u => u.arenaProfile?.id).filter(Boolean),
            ...(rushedInId ? [rushedInId] : []),
        ];
        const resolveProfile = pid =>
            pool.find(p => p.id === pid)
            || extraPool.find(p => p.id === pid)
            || squadProfiles.get(pid)
            || null;

        const explicitCoFighters = [];
        const independentCoFighters = [];
        for (const pid of new Set(candidateIds)) {
            const full = resolveProfile(pid);
            if (!full) continue;
            if (explicitIds.has(pid)) explicitCoFighters.push(full);
            else independentCoFighters.push(full);
        }

        const now = performance.now();
        const { lang } = langInfo();
        const questCtx = currentQuestCtx();
        const monsterName = battle.monsterTemplates?.[0]?.name || '那只怪';

        // 1. Non-team co-fighters push out separately to safe perimeter spots and immediately resume independent life!
        if (independentCoFighters.length && ctx.world && ctx.save) {
            const disperseRng = createRng(hashSeed(`${ctx.save.seed || 1}:disperse:${battle.seed || Math.floor(now)}`));
            const spots = computeSafeDispersalSpots(
                ctx.world,
                battle.openWorldRing,
                ctx.save.position,
                independentCoFighters.length,
                { rng: disperseRng },
            );
            independentCoFighters.forEach((prof, idx) => {
                const spot = spots[idx];
                if (!spot) return;
                social?.placeIndependentActor?.(prof, spot, spot.facing);
                // Give each dispersed co-fighter a short 1.6-3.0s breather, then they walk off on their own errand
                peerRoutines.set(prof.id, {
                    role: 'active',
                    dest: null,
                    dwellLeft: 1.6 + idx * 0.85,
                    atAfkSpot: false,
                    wasMoving: false,
                });
            });

            const lead = independentCoFighters[0];
            const leadSpot = spots[0];
            const nextEn = questCtx?.aheadMonsterEn || questCtx?.currentMonsterEn || '';
            const nextCn = questCtx?.aheadMonsterName || questCtx?.currentMonsterName || '';
            const partingLine = won
                ? (lang === 'zh'
                    ? {
                        text: nextCn && nextCn !== monsterName ? `打得不错！我先去看看${nextCn}了，待会儿见` : '打得不错！先逛去了，待会儿见',
                        hint: nextEn && nextCn !== monsterName ? `gg! heading toward ${nextEn}, cya around` : 'gg! cya around',
                        voiceLocale: 'zh-CN',
                    }
                    : {
                        text: nextEn && nextCn !== monsterName ? `gg! heading toward ${nextEn}, cya around` : 'gg!! nice fight, cya around',
                        hint: nextCn && nextCn !== monsterName ? `打得不错！我去看看${nextCn}了，待会儿见` : '打得不错！先各自逛啦，待会儿见',
                        voiceLocale: 'en-US',
                    })
                : (lang === 'zh'
                    ? { text: '哎呀差点，回完血再见！', hint: 'oof close one, cya after healing!', voiceLocale: 'zh-CN' }
                    : { text: 'oof close one, gonna go heal up!', hint: '哎呀差点，我先去回口血！', voiceLocale: 'en-US' });

            worldBubbles = worldBubbles.filter(b => (b.actorId || b.partnerId) !== lead.id);
            worldBubbles.push({
                actorId: lead.id,
                partnerId: lead.id,
                speakerName: lead.name,
                x: leadSpot ? leadSpot.x : ctx.save.position.x + 110,
                y: leadSpot ? leadSpot.y : ctx.save.position.y - 35,
                school: lead.school,
                text: partingLine.text,
                hint: partingLine.hint,
                until: now + 4400,
            });
            speakLine(partingLine);

            // Optional non-blocking invite ONLY if player currently has no explicit team; player must explicitly click 组队!
            if (explicitIds.size === 0 && won && lead.snapshot?.unit) {
                const inviteLine = companionLine('invite', lang, nativeLanguage());
                welcomeInvite = { profile: lead, line: inviteLine, lang, native:nativeLanguage(), offeredAt: now, monsterName };
                welcomeDismissed = false;
            }
            onStateChange?.();
        }

        // 2. Only explicitly teamed buddies remain in the player's squad and continue chatting together
        if (explicitCoFighters.length && ctx.save) {
            lastStrollBanterAt = now;
            const first = explicitCoFighters[0];
            squadMemory.battlesTogether += 1;
            if (won) squadMemory.winsTogether += 1;
            squadMemory.lastMonsterName = monsterName;
            squadMemory.lastPartnerId = first.id;

            // Leave the next target to the two players in the victory recap.
            const greeting = won && firstTeam(ctx.save) && battle.openWorldRing?.encounterId === 'fire-scout'
                ? teamLine('赢啦！回去接咕噜噜吧。', 'We won! Let’s go get Gululu.')
                : won && lanternGuide(ctx.save) && !live.hasResult(battle)
                ? teamLine('这场赢了！一起回去报个好消息吧。', 'We won! Let’s take the news back.')
                : buildSquadGreeting({ partner: first, memory: squadMemory, lang, native:nativeLanguage(), won,
                questCtx:live.hasResult(battle) ? null : questCtx });
            appendCompanionMessage({
                sender: 'ai',
                name: first.name,
                school: first.school,
                text: greeting.text,
                hint: greeting.hint,
            });
            pushWorldBubbleForPartner(first, greeting, 5200);
            speakLine(greeting);
            if (won) {
                setTimeout(() => {
                    islandSocial?.()?.playPairedAction?.(first.id, 'jump');
                }, 320);
            }
            onStateChange?.();
        }
    }

    function openingQuestions() {
        return [
            {question:teamLine('怎么配合？','What’s our plan?'),
                answer:teamLine('你先点攻击牌，再点对手。我会跟上！跳过时我只支援。','Play an attack and pick a foe. If you pass, I’ll only support you.')},
            {question:teamLine('怎么破盾？','How do we break a shield?'),
                answer:teamLine('你用小招打掉盾，下一回合咱们再一起放大招！','Use a small hit on the shield. Then we can hit hard together!')},
        ];
    }

    function companionUiModel() {
        const ctx = getContext();
        if (ctx.stage !== 'world' || !ctx.save || ctx.panel || ctx.dialog || localPlay?.()?.active) {
            return null;
        }
        const primary = primaryCompanion();
        if (!primary?.profile) return null;
        const { lang } = langInfo();
        const native = nativeLanguage();
        const persona = companionPersona(primary.profile.school);
        const questCtx = currentQuestCtx();
        const opening = firstTeam(ctx.save);
        return {
            partner: {
                id: primary.profile.id,
                name: primary.profile.name,
                school: primary.profile.school,
                trait: persona.trait,
            },
            squadNames: primary.list.map(p => p.name),
            squadCount: primary.list.length,
            winsTogether: squadMemory.winsTogether,
            lastMonsterName: squadMemory.lastMonsterName,
            lang,
            chatOpen: companionChatOpen,
            typingName: companionTyping?.partnerId === primary.profile.id ? companionTyping.name : '',
            messages: squadMemory.messages.slice(-10),
            opening,
            native,
            quickReplies: opening ? openingQuestions().map(({question})=>({label:question.text,hint:question.hint})) : companionChatOpen ? [
                ...companionGreetings(lang, native),
                ...companionQuickReplies(lang, questCtx, native),
            ] : [],
            questSig: `${questCtx?.questId || ''}:${questCtx?.questStage || ''}:${questCtx?.currentEncounter?.id || ''}:${questCtx?.bossEncounter?.id || ''}`,
            bossName: questCtx?.bossName || '',
            canFish: !opening && !ctx.world?.isDungeon && !ctx.world?.isEarth,
        };
    }

    // Called once when the result of a cast comes into view. These replies belong
    // to the current cast, not the free-chat planner or its departure timers.
    function fishingReaction(outcome, canCast, repeatedMiss = false) {
        if (outcome === 'miss' && !canCast) return null;
        const ctx = getContext();
        const partner = primaryCompanion()?.profile;
        if (!partner || ctx.stage !== 'world' || !ctx.save || ctx.panel || ctx.dialog || localPlay?.()?.active) return null;
        const {lang} = langInfo(), native = nativeLanguage(), world = ctx.world;
        const guide = outcome === 'miss' && repeatedMiss;
        const cue = guide ? 'guidePull' : outcome === 'miss' ? 'missedPull'
            : !canCast ? 'catchCheer' : outcome === 'normal' ? 'catchAgain' : 'bigCatchAgain';
        const line = companionLine(cue, lang, native);
        appendCompanionMessage({sender:'ai', name:partner.name, school:partner.school, text:line.text, hint:line.hint});
        lastStrollBanterAt = performance.now();
        const reaction = {name:partner.name, lang, line};
        let answered = null;
        function current(now) {
            return now.stage === 'world' && now.world === world && now.save && !now.panel && !now.dialog
                && !localPlay?.()?.active && primaryCompanion()?.profile.id === partner.id
                && langInfo().lang === lang && nativeLanguage() === native;
        }
        // A catch can start a quiz even on the last net. Only an accepted offer
        // after two misses may call out directions during the next cast.
        if (guide || outcome !== 'miss') {
            const canReview = () => answered === (guide ? 'again' : null) && current(getContext());
            const direction = id => canReview() ? companionLine('pull_' + id, lang, native) : null;
            if (guide) Object.assign(reaction, {canReview, direction});
            else reaction.quiz = {lang, canReview, direction};
        }
        if (!canCast) return reaction;
        const again = companionLine('castAgain', lang, native), rest = companionLine('rest', lang, native);
        return {...reaction, again, rest, reply(choice) {
            const now = getContext();
            if (answered || (choice !== 'again' && choice !== 'rest') || !current(now)) return false;
            answered = choice;
            const response = choice === 'again' ? again : rest;
            appendCompanionMessage({sender:'hero', name:now.save.name, school:now.save.school, text:response.text, hint:response.hint});
            return true;
        }};
    }

    function toggleCompanionChat(force) {
        const next = force === undefined ? !companionChatOpen : !!force;
        companionChatOpen = next;
        if (companionChatOpen && !squadMemory.messages.length) {
            const primary = primaryCompanion();
            if (primary?.profile) {
                const greeting = companionLine('welcome', langInfo().lang, nativeLanguage());
                appendCompanionMessage({
                    sender: 'ai',
                    name: primary.profile.name,
                    school: primary.profile.school,
                    text: greeting.text,
                    hint: greeting.hint,
                });
            }
        }
        onStateChange?.();
    }

    // Both the typing delay and the pause before departure belong to the
    // last invitation. A direct activity button supersedes it just like chat.
    function cancelCompanionReply() {
        clearTimeout(companionReplyTimer);
        companionReplyTimer = null;
        companionTyping = null;
    }

    function runCompanionActivity(kind, { fromChat = false } = {}) {
        const primary = primaryCompanion();
        const ctx = getContext();
        if (!primary?.profile || !ctx.world || !ctx.save) return false;
        cancelCompanionReply();
        const partner = primary.profile;
        const social = islandSocial?.();
        const { lang } = langInfo();

        if (kind === 'home') {
            companionChatOpen = false;
            visitHome?.();
            return true;
        }
        if (kind === 'leave') {
            if (ctx.fishingApproach?.withCompanion) {
                ctx.setFishingApproach(null);
                ctx.clearMovementPath();
            }
            homePlan = null;
            openingPlan = null;
            const leaving = activeFollowingProfiles();
            companionChatOpen = false;
            squadProfiles.clear();
            for (const prof of leaving) {
                social?.dismissCompanion?.(prof.id);
                peerRoutines.set(prof.id, {
                    role: 'active',
                    dest: null,
                    dwellLeft: 1.5,
                    atAfkSpot: false,
                    wasMoving: false,
                });
            }
            const bye = companionLine('bye', lang, nativeLanguage());
            pushWorldBubbleForPartner(partner, {...bye, action:'leave'}, 3800);
            onStateChange?.();
            return true;
        }
        if (kind === 'deep_chat') {
            companionChatOpen = false;
            openDeepChat?.(partner);
            onStateChange?.();
            return true;
        }
        if (kind === 'jump' || kind === 'clap') {
            const actionId = kind === 'clap' ? 'clap' : 'jump';
            social?.playPairedAction?.(partner.id, actionId);
            if (!fromChat) {
                const line = actionId === 'clap'
                    ? (lang === 'zh'
                        ? { text: '击掌！咱俩配合超默契！', hint: 'High five! Best team!', voiceLocale: 'zh-CN' }
                        : { text: 'High five! Best team on the island!', hint: '击掌！全岛最默契搭档！', voiceLocale: 'en-US' })
                    : (lang === 'zh'
                        ? { text: '耶！一起跳起来庆祝！', hint: 'Woohoo! Jump with me!', voiceLocale: 'zh-CN' }
                        : { text: 'Woohoo! Victory jump together!', hint: '耶！一起跳起来庆祝！', voiceLocale: 'en-US' });
                pushWorldBubbleForPartner(partner, line, 4000);
                speakLine(line);
                toast?.(`${partner.name} 和你一起${actionId === 'clap' ? '默契击掌' : '开心跳一跳'}！`);
            }
            return true;
        }
        if (kind === 'fish') {
            const spot = findNearestWorldActivity(ctx.world, ctx.save.position, { kind: 'fish' });
            if (!spot) {
                toast?.('当前地图附近没有可钓鱼的水边，换片海岛试试吧。');
                return false;
            }
            companionChatOpen = false;
            goFishing?.(spot, partner.name, () => primaryCompanion()?.profile.id === partner.id);
            if (!fromChat) {
                const line = companionLine('fishReply', lang, nativeLanguage());
                pushWorldBubbleForPartner(partner, line, 4200);
                speakLine(line);
            }
            onStateChange?.();
            return true;
        }
        if (kind === 'boss' || kind === 'quest' || kind === 'hunt') {
            const questCtx = currentQuestCtx();
            const target = findNearestWorldActivity(ctx.world, ctx.save.position, {
                kind,
                activeRings: ambientRings,
                questCtx,
            });
            if (!target) {
                toast?.('附近目标刚被清空，稍等片刻或去逛逛别的区域吧。');
                return false;
            }
            companionChatOpen = false;
            if (target.kind === 'ring') {
                walkTo?.({ ...target.ring.encounter, x: target.x, y: target.y, kind: 'encounter', ambientRing: target.ring }, true);
            } else if (target.kind === 'npc') {
                walkTo?.({ ...target.npc, kind: 'npc', questDialogue: true }, true);
            } else {
                walkTo?.({ ...target.encounter, kind: 'encounter', explicitChallenge: true }, true);
            }
            if (!fromChat) {
                const line = companionLine(kind + 'Reply', lang, nativeLanguage());
                pushWorldBubbleForPartner(partner, line, 4200);
                speakLine(line);
                const label = kind === 'boss'
                    ? `正和 ${partner.name} 并肩挑战主线强敌「${questCtx?.bossName || 'Boss'}」！`
                    : (target.kind === 'npc'
                        ? `正和 ${partner.name} 一起去找 ${target.npc.name} 推进主线！`
                        : `正和 ${partner.name} 并肩前往主线战斗！`);
                toast?.(label);
            }
            onStateChange?.();
            return true;
        }
        if (kind === 'explore') {
            const target = findNearestWorldActivity(ctx.world, ctx.save.position, { kind: 'explore' });
            if (!target) {
                toast?.('附近都逛遍啦，试试点击海面钓鱼或找下一只怪吧。');
                return false;
            }
            companionChatOpen = false;
            walkTo?.({ x: target.x, y: target.y }, false);
            toast?.(`正和 ${partner.name} 一起去岛上逛逛！`);
            onStateChange?.();
            return true;
        }
        return false;
    }

    function sendCompanionChat(rawText, { input = 'type', keepDraft = false } = {}) {
        const text = String(rawText || '').trim();
        if (!text) return false;
        const primary = primaryCompanion();
        const ctx = getContext();
        if (!primary?.profile || !ctx.save || ctx.stage !== 'world') return false;
        const partner = primary.profile;
        const { lang } = langInfo();
        const native = nativeLanguage();
        const world = ctx.world;
        const stillTogether = () => {
            const now = getContext();
            return now.stage === 'world' && now.world === world && !now.panel && !now.dialog
                && primaryCompanion()?.profile.id === partner.id && langInfo().lang === lang && nativeLanguage() === native;
        };

        appendCompanionMessage({
            sender: 'hero',
            name: ctx.save.name || '你',
            school: ctx.save.school,
            text,
            hint: '',
        });

        const rng = createRng(hashSeed(`${ctx.save.seed || 1}:chat:${squadMemory.messages.length}:${text.length}`));
        const questCtx = currentQuestCtx();
        const tip = firstTeam(ctx.save) && openingQuestions().find(({question}) => [question.text,question.hint].includes(text));
        const reply = tip?.answer || generateCompanionReply({ partner, input: text, memory: squadMemory, lang, native, rng, questCtx });
        const word = input === 'type' && typedCompanionWord(text, lang);
        if (reply.intent === 'jump' && (input === 'read' || word) && !keepDraft) companionChatOpen = false;
        if (word) onPracticeWords?.([word], lang, 'text', `open-ring-chat:${partner.id}:${Date.now()}:${messageSeq}`);

        // Natural human reading & typing pause (720-1220ms) instead of robotic 0ms bot echo
        cancelCompanionReply();
        const typingDelayMs = 720 + Math.min(500, Math.round((reply.text?.length || 20) * 7)) + rng.int(0, 180);
        companionTyping = { partnerId: partner.id, name: partner.name, startedAt: performance.now() };
        pushWorldBubbleForPartner(partner, { text: '...', hint: '' }, typingDelayMs + 300);

        // The frame loop syncs this drawer incrementally. A full HUD repaint
        // here or on reply would discard the text currently being composed.
        companionReplyTimer = setTimeout(() => {
            companionReplyTimer = null;
            companionTyping = null;
            if (!stillTogether()) return;
            appendCompanionMessage({
                sender: 'ai',
                name: partner.name,
                school: partner.school,
                text: reply.text,
                hint: reply.hint,
            });
            pushWorldBubbleForPartner(partner, reply, 4800);
            speakLine(reply);
            lastStrollBanterAt = performance.now();

            // A newer invitation, leaving the party or entering battle cancels
            // both the typing delay and the short pause before moving.
            if (reply.action) {
                const gesture = ['greet', 'jump', 'clap'].includes(reply.action);
                companionReplyTimer = setTimeout(() => {
                    companionReplyTimer = null;
                    if (!stillTogether()) return;
                    if (gesture) islandSocial?.()?.playPairedAction?.(partner.id, reply.action);
                    else runCompanionActivity(reply.action, { fromChat: true });
                }, gesture ? 220 : 680);
            }
        }, typingDelayMs);
        return true;
    }

    function dialogueCoversPlaza(ctx = getContext()) {
        return ctx.stage === 'world' && Boolean(ctx.dialog || ctx.panel === 'opening-journey');
    }

    function renderRingsForFrame(activePresentation = null) {
        const ctx = getContext();
        const list = ambientRings.filter(r=>!behindLiveRing(r));
        if (firstTeam(ctx.save) || dialogueCoversPlaza(ctx)) {
            // Keep the live sparring visible without a second recruitment conversation.
            for (let i=0; i<list.length; i++) if (list[i].bubbles?.length) list[i]={...list[i],bubbles:[]};
        }
        if (live.ring && ctx.stage==='world') list.push(live.ring);
        if (ctx.stage === 'battle' && ctx.battle?.openWorldRing) {
            const ring = ctx.battle.openWorldRing;
            const socialIds = [
                ...ctx.battle.sides.near.map(u => u.arenaProfile?.id).filter(Boolean),
                ...(incomingAlly ? [incomingAlly.profileId] : []),
            ];
            list.push({
                id: ring.ringId || 'player-open-ring',
                encounterId: ring.encounterId,
                x: ring.x,
                y: ring.y,
                rx: ring.rx || params().ringRx,
                ry: ring.ry || params().ringRy,
                isPlayerRing: true,
                helperId:live.pilot?.peerId,
                joinable: ctx.battle.sides.near.length + pendingJoinSpecs.length < 4,
                socialIds,
                battle: ctx.battle,
                presentation: activePresentation,
                bubbles: playerRingBubbles,
                incomingAlly,
            });
        }
        return list;
    }

    function cameraFocusForFrame() {
        const ctx = getContext();
        const watching=live.focused?live.ring:spectatedRing();
        if (ctx.stage==='world' && (live.focused || watching?.help) && watching) {
            return {x:watching.x,y:watching.y,verticalBias:15,fitWidth:watching.rx*2.35};
        }
        if (ctx.stage !== 'battle' || !ctx.battle?.openWorldRing) return null;
        const ring = ctx.battle.openWorldRing;
        const p = params();
        return {
            x: ring.x,
            y: ring.y,
            verticalBias: p.cameraVerticalBias || 78,
            fitWidth: (ring.rx || p.ringRx) * 2.45,
        };
    }

    function battleUiModel(battle) {
        if (!battle?.openWorldRing) return null;
        const p = params();
        const { lang } = langInfo();
        const occupied = battle.sides.near.length + pendingJoinSpecs.length;
        const turn = getContext().animation?.turn;
        return {
            active: true,
            lang,
            commands: OPEN_RING_COMMANDS,
            rescue: !live.pilot && !turn && !pendingSquadIntent?.plannedTurn
                ? rescueOrders(getContext().save,battle) : null,
            plans: !live.pilot && (!pendingSquadIntent || pendingSquadIntent.plannedTurn === battle.turn)
                ? openingRoundPlans(battle, turn ?? battle.turn-1) : [],
            planned: pendingSquadIntent?.plannedTurn === battle.turn ? pendingSquadIntent?.id : null,
            activeIntent: pendingSquadIntent?.id || null,
            humanPilot: !!live.pilot,
            canCallAlly: !battle.finished && occupied < Math.min(4, p.aiMaxPartySize || 4),
            allyIncoming: !!incomingAlly && !incomingAlly.arrived,
            allyReadyToJoin: !!incomingAlly && !!incomingAlly.arrived,
            allyCount: battle.sides.near.length - 1,
            speechSupported: speechSupported(),
            listening: voiceListening,
            enchantedSeqs: [...enchantedSeqs],
            enchantBoostPct: p.enchantBoostPct ?? 12,
            chantFor: (card, seq) => cardChantFor(card, { seq, lang }),
        };
    }

    function welcomeInviteUiModel() {
        const ctx = getContext();
        if (
            ctx.stage !== 'world'
            || !ctx.save
            || ctx.panel
            || ctx.dialog
            || activeFollowingProfiles().length
            || !welcomeInvite?.profile
            || (!welcomeInvite.monsterName && lanternGuide(ctx.save))
            || localPlay?.()?.active
        ) {
            return null;
        }
        const partner = welcomeInvite.profile;
        return {
            partner: {
                id: partner.id,
                name: partner.name,
                school: partner.school,
                trait: companionPersona(partner.school).trait,
            },
            line: welcomeInvite.line,
            lang: langInfo().lang,
        };
    }

    function acceptWelcomeInvite() {
        const invite = welcomeInvite;
        if (!invite?.profile) return false;
        const partner = invite.profile;
        welcomeInvite = null;
        welcomeDismissed = true;
        squadProfiles.set(partner.id, partner);
        if (squadMemory.lastPartnerId!==partner.id) {
            Object.assign(squadMemory,{messages:[],lastMonsterName:invite.monsterName||'',
                winsTogether:invite.monsterName?1:0,battlesTogether:invite.monsterName?1:0});
        }
        squadMemory.lastPartnerId = partner.id;
        try {
            islandSocial?.()?.recruitCompanion?.(partner, { silent: true });
        } catch { /* keep local record */ }
        const { lang } = langInfo();
        const reply = firstTeam(getContext().save)
            ? teamLine('入队啦！你先出招，或喊我进攻。', 'I’m in! Attack or call for a team strike.')
            : companionLine('welcome', lang, nativeLanguage());
        appendCompanionMessage({
            sender: 'ai',
            name: partner.name,
            school: partner.school,
            text: reply.text,
            hint: reply.hint,
        });
        pushWorldBubbleForPartner(partner, reply, 4800, {companionCue:'welcome'});
        speakLine(reply);
        setTimeout(() => {
            if (getContext().stage === 'world' && primaryCompanion()?.profile.id === partner.id
                && worldBubbles.some(b => b.partnerId === partner.id && b.companionCue === 'welcome')) {
                islandSocial?.()?.playPairedAction?.(partner.id, 'jump');
            }
        }, 160);
        onStateChange?.();
        return true;
    }

    function dismissWelcomeInvite() {
        welcomeInvite = null;
        welcomeDismissed = true;
        onStateChange?.();
    }

    function spectateUiModel() {
        const ring = spectatedRing();
        if (!ring) return null;
        const { lang } = langInfo();
        const cards=getContext().assets.dataset.cards;
        const choiceLabel = ({key, targetId}) =>
            tr(cards[key]?.name || key) + ' → ' + tr(ring.battle.unitsById[targetId].name);
        const index = ring.help?.shieldIndex;
        const shieldRequest = index ? {
            index, name:tr(ring.battle.unitsById[ring.help.options[index-1].targetId].name),
            ...companionLine('shieldRequest', lang, nativeLanguage()),
        } : null;
        return {
            ringId: ring.id,
            helping:!!ring.help,
            shieldRequest,
            title:ring.battle.sides.near[0].name+' · '+tr('AI 切磋')
                + (shieldRequest ? ' · '+fill('第 {turn} 回合',{turn:ring.battle.turn}).text : ''),
            hint:ring.help?.choice
                ? fill('{v0}（已选）', {v0:choiceLabel(ring.help.choice)}).text
                : fill('第 {turn} 回合，替我挑一张牌吧！', {turn:ring.battle.turn}).text,
            options:(ring.help?.options||[]).map(choiceLabel),
            encounterId: ring.encounterId,
            nearCount: ring.battle.sides.near.length,
            turn: ring.battle.turn,
            joinable: ring.joinable,
            monsterName: ring.battle.monsterTemplates?.[0]?.name || '怪物',
            allyNames: ring.profiles.map(p => p.name),
            lang,
            ring,
        };
    }

    return {
        live,
        homePartner() {
            const profile=primaryCompanion()?.profile;
            if (!profile) return null;
            return {profile,lastMonster:squadMemory.lastPartnerId===profile.id?squadMemory.lastMonsterName:''};
        },
        rememberHomePlan(id,intent) {
            const profile=primaryCompanion()?.profile;
            const cmd=OPEN_RING_COMMANDS.find(c=>c.id===intent);
            if (!cmd?.homeHint || profile?.id!==id) return;
            homePlan={partner:id,intent};
            appendCompanionMessage({sender:'ai',name:profile.name,school:profile.school,
                text:cmd[langInfo().lang],hint:cmd.homeHint});
        },
        helpSpectated,
        joinSpectated(id) {
            const ring=spectatedRing();
            if (ring?.id===id && ring.joinable && !behindLiveRing(ring) && !getContext().encounterStarting) onEnterAmbientRing?.(ring);
        },
        get cleanHud() { return cleanHud; },
        get guidingFirstTeam() { return firstTeam(getContext().save); },
        planOpeningRound(battle, playingTurn, order) {
            const ctx = getContext();
            if (ctx.stage !== 'battle' || ctx.battle !== battle || live.pilot || battle.finished ||
                (pendingSquadIntent && pendingSquadIntent.plannedTurn !== battle.turn)) return false;
            if (order === null) {
                if (!pendingSquadIntent || battle.turn !== playingTurn + 1) return false;
                if(islandSquad(battle))clearCommandDialogue();
                pendingSquadIntent = null;
                return true;
            }
            if ((ctx.animation && ctx.animation.turn !== playingTurn) || !openingRoundPlans(battle,playingTurn).includes(order)) return false;
            if(islandSquad(battle)){
                const line=orderSpeech(order,pendingSquadIntent?.id,islandLanguages(),battle,ctx.animation?.hp);
                clearCommandDialogue();
                showIslandLine(islandSpeaker(battle),line,performance.now());
            }
            pendingSquadIntent = {id:order,intent:order,plannedTurn:battle.turn};
            return true;
        },
        stormOrder(battle, order) {
            const ctx = getContext();
            if (ctx.battle !== battle || ctx.animation || live.pilot || !battle.openWorldRing) return false;
            const choices = stormChoices(battle);
            if (!choices || !['focus','cover',null].includes(order) || (order === 'focus' && !choices.canAttack)) return false;
            clearCommandDialogue();
            lastTurnHintKey = battle.seed + ':' + battle.turn;
            pendingSquadIntent = order ? {id:order,intent:order} : null;
            return true;
        },
        planOpeningTurn(id, order) {
            if (id && id === primaryCompanion()?.profile.id && getContext().save?.openingJourney?.phase === 'showcase'
                && ['shield','follow'].includes(order)) openingPlan = {partner:id, order};
        },
        openingParty() {
            const partner = primaryCompanion()?.profile;
            if (partner) return {id:partner.id, name:partner.name, joined:true, chatOpen:companionChatOpen};
            const invite = welcomeInvite?.profile;
            return invite ? {id:invite.id, name:invite.name, joined:false} : null;
        },
        setCleanHud(enabled) {
            cleanHud = !!enabled;
            onStateChange?.();
        },
        toggleCleanHud() {
            cleanHud = !cleanHud;
            onStateChange?.();
        },
        get dialogueCoversPlaza() { return dialogueCoversPlaza(); },
        get worldBubbles() {
            if (dialogueCoversPlaza()) return [];
            // Keep surrounding conversation alive, but leave the two jumpers
            // unobstructed until their count-in fades.
            const jump = worldBubbles.find(b => b.pairedJump);
            return jump ? [jump] : worldBubbles;
        },
        get squadCount() { return squadProfiles.size; },
        isOpenRingBattle: battle => !!battle?.openWorldRing,
        tick,
        spectatedRing,
        spectateUiModel,
        cheerNearRing,
        pickRingAt,
        prepareEncounterOptions,
        onBattleEntered,
        requestAllyDropIn: battle => maybeTriggerMidBattleJoin(battle, performance.now(), { manualRequest: true }),
        enchantCard,
        sendTacticalCommand,
        toggleVoiceCommand,
        decorateRoundDecision,
        onBattleAnimationEvent,
        markBattleCleared,
        onBattleExit,
        battleCanvasOverlay() {
            const ctx = getContext();
            if (ctx.stage !== 'battle' || !ctx.battle?.openWorldRing) return null;
            return {
                bubbles: playerRingBubbles.filter(b=>!b.islandLine&&b.unitId!==live.pilot?.id),
                squadLine: playerRingBubbles.find(b=>b.islandLine&&b.unitId!==live.pilot?.id&&
                    (ctx.animation?.hp?.[b.unitId]??ctx.battle.unitsById[b.unitId]?.hp)>0),
                pilot: live.pilot,
                incomingAlly,
            };
        },
        renderRingsForFrame,
        cameraFocusForFrame,
        battleUiModel,
        welcomeInviteUiModel,
        acceptWelcomeInvite,
        dismissWelcomeInvite,
        fishingReaction,
        companionUiModel,
        toggleCompanionChat,
        sendCompanionChat,
        runCompanionActivity,
        stopVoice,
    };
}
