// adventure/battle_controller.js — 战斗回合、入场/计时与结算控制器（AI 提示桥接由 battle_advisor_bridge 管理）。
import { BATTLE_CHAT } from '../battle_chat_core.js';
import { crabStrike } from '../crab_finish_core.js';
import { fieldMentorOffer } from '../field_mentor_core.js';
import { firstJourneyPresentation } from '../first_journey_core.js';
import { HUNT_ID } from '../adventure_hunt_core.js';
import { createBattleIntro } from '../adventure_battle_intro.js';
import { createArenaClock } from '../adventure_arena_clock.js';
import { captureBattlePresentation, battleStatusChanges, isTacticalPreparation } from '../views/adventure/view_battle_presentation.js';
import { resolveRecordedBattleRound } from '../battle_round_transaction.js';
import { isBattleReducedMotion } from '../battle_motion_pref.js';
import { castHitReactions } from '../actor_animation_core.js';
import { withBattlePointer, nextBattlePointer } from '../battle_pointer_core.js';
import {partyPresentation,relayCast,partyEventDuration,partyAmounts,createJourneyPlayback,nextPartyBeat} from '../battle_party_presentation_core.js';
import {
    markRepeatedTacticalCasts,
    presentationEventDurationMs,
    presentationEventProgress,
    presentationEffectDuration,
} from '../battle_presentation_core.js';
import { presentedEnvironment } from '../spell_environment_core.js';
import { battleEventSound } from '../audio/game_sound_core.js';
import { cardsInHand, selectableCards, PET_CARD_SEQ_BASE } from '../combat_unit_core.js';
import { validTargets } from '../combat_arena_core.js';
import { resolveHandSwipe } from '../adventure_hand_core.js';
import { castBlockedFeedback } from '../adventure_cast_feedback_core.js';
import { openingStrategyCue, trainingPlayback } from '../opening_training_core.js';
import { openingCompanionEvent } from '../opening_journey_core.js';
import { playTacticsFieldRound } from '../tactics_field_battle_core.js';
import { createLearningVoice } from '../audio/language_adventure_voice.js';
import { displayLocale, textFor } from '../locale.js';
import { fill } from '../locale_runtime.js';
import * as A from '../adventure_core.js';
import {islandReturnQuest} from '../firebird_encounter_core.js';
import {catalogQuestReady} from '../adventure_catalog_quests_core.js';
import * as P from '../combat_pve_core.js';
import { puppetTriggerText } from './presenters/puppet_tactics.js';
import { battleSpeechController, eventLabel, renderBattle, setCastAnnouncement } from '../views/adventure/view_battle_layer.js';
import { createBattleAdvisorBridge } from './battle_advisor_bridge.js';
import { createTacticalClueHandler } from './tactical_clue_controller.js';
import { settleFinishedEncounter } from './encounter_settlement.js';
import { towerBlessingPendingOffer } from '../tower_blessings_core.js';

export function createBattleController({
    nodes,
    getContext,
    model,
    services,
    bus,
    persist = services?.persistence?.persist,
    close = services?.navigation?.close,
    openPanel = services?.navigation?.openPanel,
    enterWorld = services?.navigation?.enterWorld,
    loadPet,
    interact,
    track,
    finishTacticsFight,
    showRewards,
    updateMusic,
    toggleSound,
    openCloud,
    toast = services?.feedback?.toast,
    safely = services?.feedback?.safely,
    framePacer = services?.runtime?.framePacer,
    spellSound = services?.feedback?.spellSound,
    wordLearning,
    hanziMemory,
    languageTasks,
    islandSocial,
    localPlay,
    openRing,
    renderBattleView = renderBattle,
}) {
    const resolveRef = ref => (typeof ref === 'function' ? ref() : ref);
    const getWordLearning = () => resolveRef(wordLearning);
    const getHanziMemory = () => resolveRef(hanziMemory);
    const getLanguageTasks = () => resolveRef(languageTasks);
    const getOpenRing = () => resolveRef(openRing);
    const battleChatRequests = new WeakMap();
    const tacticalSpellsSeen = new WeakMap();
    const journeyPlayback=createJourneyPlayback();
    let fastChallengePlayback = false;
    const watchedChallenges = new WeakSet();
    const canWatchPartner = battle => !!battle.tacticalEncounter && !battle.finished
        && battle.sides.near[0].hp <= 0 && battle.sides.near.slice(1).some(unit => unit.hp > 0);
    const finishingBattles = new WeakSet();
    const settledBattleOutcomes = new WeakMap();
    const answerTacticalClue = createTacticalClueHandler({ getContext, paintBattle, spellSound });
    const battleChatVoice = createLearningVoice({ getSettings: () => getContext().save?.languageLearning || {} });
    let battleChatAbort = null;

    const advisorBridge = createBattleAdvisorBridge({
        getContext,
        onHintReady: () => paintBattle(),
        onAnalyzeFallback: () => toast('分析暂时不可用，按原选择继续。'),
    });

    const battleIntro = createBattleIntro({
        root: nodes.overlay,
        onDone: current => {
            const ctx = getContext();
            if (ctx.stage === 'battle' && ctx.battle === current) {
                paintBattle();
                const canvas = document.getElementById('battle-canvas');
                if (canvas) {
                    canvas.tabIndex = 0;
                    canvas.focus({ preventScroll: true });
                }
            }
        },
    });

    const arenaPickClock = createArenaClock({
        onSecond: seconds => {
            const badge = nodes.battle.querySelector('[data-arena-countdown]');
            if (badge) {
                badge.textContent = `选牌剩余 ${seconds} 秒`;
                badge.classList.toggle('urgent', seconds <= 5);
            }
            if (seconds > 0 && seconds <= 5) spellSound.play(seconds === 1 ? 'countdownFinal' : 'countdown');
        },
        onExpire: () => {
            const ctx = getContext();
            if (ctx.stage === 'battle' && ctx.battle?.redMushroom && !ctx.animation && !ctx.battle.finished) {
                playRound({ pass: true });
            }
        },
    });

    function enterArenaCombat(match) {
        const ctx = getContext();
        close();
        ctx.clearMovementInput();
        ctx.setAnimation(null);
        ctx.setSelected(null);
        ctx.setDiscarded([]);
        ctx.setPetCardsOpen(false);
        ctx.setRuneCardsOpen(false);
        ctx.setBattle(match.arena);
        ctx.setStage('battle');
        nodes.hud.hidden = true;
        void spellSound.unlock();
        arenaPickClock.start(match.arena.resolved.redMushroom.pickMs);
        paintBattle();
        updateMusic();
    }

    function leaveArenaCombat() {
        arenaPickClock.stop();
        islandSocial().leaveArena();
        enterWorld(getContext().save, null, { announceBeans: false });
        openPanel('social-pvp');
    }

    function stopBattleChatVoice() {
        battleChatAbort?.abort();
        battleChatAbort = null;
        void battleChatVoice.cancel();
    }

    function sendBattleChat(id) {
        const { stage, animation, battle, save } = getContext();
        if (stage !== 'battle' || animation || battle.finished || battle.sides.near[0].hp <= 0) return false;
        if (id === null) {
            if (battleChatRequests.delete(battle)) {
                stopBattleChatVoice();
                battleSpeechController(battle).clear(battle.sides.near[0].id);
            }
            toast('已取消本回合指令，伙伴会自行应战。');
            return true;
        }
        const row = BATTLE_CHAT.find(item => item.id === id);
        if (!row) return false;
        if (row.intent && !battle.redMushroom) battleChatRequests.set(battle, id);
        if (row.intent && !battle.redMushroom) toast('本回合指令已选，确认出牌后伙伴按可用卡牌响应。');
        const quietJourney = firstJourneyPresentation(save).quiet;
        const locale = !quietJourney && save.languageLearning?.enabled ? save.languageLearning.target || 'en' : displayLocale();
        const text = textFor(row.text, locale);
        const spokenLocale = text === row.text && /[\u3400-\u9fff]/u.test(text) ? 'zh-CN' : locale;
        const speech = battleSpeechController(battle);
        const hero = battle.sides.near[0];
        speech.clear(hero.id);
        speech.say(hero.id, row.emoji || text);
        stopBattleChatVoice();
        if (!row.emoji && spellSound.enabled) {
            const abort = (battleChatAbort = new AbortController());
            void battleChatVoice.speak(text, spokenLocale, abort.signal, save).catch(() => {
                if (!abort.signal.aborted) toast('语音暂时不可用，对白已发送。');
            });
        }
    }

    async function finishBattle(battle, destination, { towerNext = null, returnToQuest=false } = {}) {
        const { stage, battle: activeBattle, save, roleEpoch, assets, roleStorage, roleStore, panel } = getContext();
        if (stage !== 'battle' || activeBattle !== battle || !battle.finished || finishingBattles.has(battle)) return;
        const owner = roleStore?.owner, role = roleStore?.catalog.activeId, zone = save.zone;
        const isOwner = () => {
            const current = getContext();
            return current.save === save && current.roleEpoch === roleEpoch && current.roleStorage === roleStorage
                && current.roleStore?.owner === owner && current.roleStore?.catalog.activeId === role && save.zone === zone;
        };
        const isCurrentBattle = () => {
            const current = getContext();
            return isOwner() && current.stage === 'battle' && current.battle === battle && current.panel === panel;
        };
        finishingBattles.add(battle);
        try {
            if (battle.tacticsField) return await finishTacticsFight();
            if (battle.redMushroom) return leaveArenaCombat();
            let completion = settledBattleOutcomes.get(battle);
            if (completion && !completion.isOwner()) return;
            if (!completion) {
                const outcome = await settleFinishedEncounter({
                    battle, save, content: assets.content, loadPet,
                    completeLanguageTask: ticket => getLanguageTasks().won(ticket),
                    isCurrent: isCurrentBattle,
                });
                if (!outcome || !isCurrentBattle()) return;
                // Settlement clears the checkpoint. Keep its result if returning to the world needs a retry.
                completion = { isOwner, outcome, notified: false };
                settledBattleOutcomes.set(battle, completion);
            }
            const { before, settle, encounterId } = completion.outcome;
            if (!completion.notified) {
                if (battle.winner === 'near') getHanziMemory().won(encounterId);
                islandSocial().settled(battle, settle);
                if (battle.winner === 'near') islandSocial().activity('battle');
                completion.notified = true;
            }
            save.careAt = Date.now();
            const ringController = battle.openWorldRing ? getOpenRing() : null;
            ringController?.markBattleCleared?.(battle);
            await enterWorld(save, null, { announceBeans: false });
            const ctx = getContext();
            if (!isOwner() || ctx.stage !== 'world') return;
            ringController?.onBattleExit?.(battle, { won: battle.winner === 'near', retreated: false });
            if (ctx.panel) return;
            if (!bus?.emit('rewards:show', { before })) showRewards?.(before);
            if (settle?.insufficientStamina) toast('你的精力值不足，无法得到这场战斗的战利品。');
            if (settle?.huntReward) toast(settle.huntReward.message);
            bus?.emit('battle:settled', { settle });
            if(returnToQuest&&battle.winner==='near'&&!ctx.dialog&&!ctx.localSecond&&isOwner()){
                const id=islandReturnQuest(battle.islandScene);
                const quest=assets.content.catalogQuests?.byId[id];
                if(quest&&save.quests[id]?.accepted&&!save.quests[id].claimed&&catalogQuestReady(save,assets.content,quest)){
                    track?.(id,{pin:false});
                }
                return;
            }
            if (destination) {
                openPanel(destination);
                return;
            }
            if (encounterId === HUNT_ID) {
                openPanel('equipment', {tab:'hunt'});
                return;
            }
            const blessingOffer = towerBlessingPendingOffer(save, save.zone);
            if (blessingOffer) {
                openPanel('tower-blessing', towerNext ? { nextEncounterId: towerNext.nextEncounterId, nextFloor: towerNext.nextFloor } : {});
                return;
            }
            if (towerNext?.nextEncounterId && interact) {
                const nextEnc = ctx.world?.encounters?.find(e => e.id === towerNext.nextEncounterId && !e.hidden);
                if (nextEnc) {
                    const pos = ctx.world.layout?.encounterPositions?.[towerNext.nextEncounterId];
                    if (pos) save.position = { x: pos[0], y: Math.max(80, pos[1] - 70) };
                    interact({ ...nextEnc, kind: 'encounter' });
                }
            }
        } catch (error) {
            const ctx = getContext();
            if (!isOwner() || (!isCurrentBattle() && (ctx.stage !== 'world' || ctx.panel))) return;
            const canRetryReturn = ctx.stage === 'battle' && ctx.battle === battle && settledBattleOutcomes.has(battle);
            toast(canRetryReturn ? '暂时没能返回场景，请再点一次重试。' : error.message);
        } finally {
            finishingBattles.delete(battle);
        }
    }

    function paintBattle() {
        updateMusic();
        framePacer.wake();
        const ctx = getContext();
        const lp = localPlay();
        if (lp.active && ctx.battle && (ctx.battle.localHumans || ctx.battle.localHumanIds)) {
            lp.paintBattle();
            return;
        }
        ctx.perf.end('combat-entry');
        if (battleIntro.active) return;
        advisorBridge.refreshPetHint();
        const currentBattle = ctx.battle;
        const hero = currentBattle.sides.near[0];
        const hand = [...selectableCards(hero), ...P.runeCardsInHand(currentBattle)];
        for (const card of Object.values(currentBattle.resolved.cards || {})) {
            const base = ctx.assets.effects.cards[card.key]?.base;
            if (base) ctx.assets.skillArt.ensure(base).catch(() => {});
        }
        if (ctx.selected && (ctx.discarded.includes(ctx.selected.seq) || !hand.some(h => h.seq === ctx.selected.seq && h.key === ctx.selected.key))) {
            ctx.setSelected(null);
        }
        const latest = getContext();
        const { advisor, aiReview, aiGrowth, aiHintsMuted, aiHint } = advisorBridge.reviewModel(
            currentBattle,
            ctx.save,
            ctx.assets.content,
            latest.discarded,
        );
        renderBattleView(
            nodes.battle,
            {
                ...model(),
                battleSpeed: ctx.save?.battleSpeed === 2 ? 2 : 1,
                fastChallengePlayback,
                canWatchPartner: canWatchPartner(currentBattle),
                chatRequest: battleChatRequests.get(currentBattle),
                resolvingTurn: latest.animation?.turn,
                aiReview,
                aiHintsMuted,
                aiHint,
                aiGrowth,
                petCardsOpen: latest.petCardsOpen,
                runeCardsOpen: latest.runeCardsOpen,
                runeHand: P.runeCardsInHand(currentBattle),
                openRingUi: getOpenRing()?.battleUiModel?.(currentBattle) || null,
            },
            {
                battleChat: sendBattleChat,
                planRound: (playingTurn, order) => {
                    const ok = getOpenRing()?.planOpeningRound?.(currentBattle,playingTurn,order);
                    if (ok && !getContext().animation) paintBattle();
                    return ok;
                },
                stormOrder: order => {
                    if (getOpenRing()?.stormOrder?.(currentBattle,order)) paintBattle();
                },
                openRingCommand: id => getOpenRing()?.sendTacticalCommand?.(id),
                openRingToggleVoice: () => getOpenRing()?.toggleVoiceCommand?.(),
                openRingCallAlly: () => getOpenRing()?.requestAllyDropIn?.(currentBattle),
                openRingEnchant: (seq, key) => getOpenRing()?.enchantCard?.(currentBattle, seq, key),
                answerTacticalClue: answer => answerTacticalClue(currentBattle, answer),
                setFastChallengePlayback: enabled => {
                    const ctx = getContext();
                    if (ctx.battle === currentBattle && currentBattle.tacticalEncounter && !ctx.animation) {
                        fastChallengePlayback = enabled;
                    }
                },
                aiHintsToggle: () => {
                    advisor.muted = !advisor.muted;
                    advisor.dismissedHintState = null;
                    paintBattle();
                },
                aiHintDismiss: () => {
                    advisor.dismissedHintState = advisor.hintState;
                },
                aiNavigate: entry => finishBattle(currentBattle, entry),
                toggleRunes: () => {
                    const nowCtx = getContext();
                    if (nowCtx.animation || nowCtx.battle.finished) return;
                    nowCtx.setRuneCardsOpen(!nowCtx.runeCardsOpen);
                    nowCtx.setPetCardsOpen(false);
                    nowCtx.setSelected(null);
                    paintBattle();
                },
                togglePetCards: () => {
                    const nowCtx = getContext();
                    if (nowCtx.animation || nowCtx.battle.finished) return;
                    nowCtx.setPetCardsOpen(!nowCtx.petCardsOpen);
                    nowCtx.setRuneCardsOpen(false);
                    nowCtx.setSelected(null);
                    paintBattle();
                },
                sound: toggleSound,
                toggleSpeed: () => {
                    const nowCtx = getContext();
                    if (!nowCtx.save) return;
                    nowCtx.save.battleSpeed = nowCtx.save.battleSpeed === 2 ? 1 : 2;
                    persist();
                    paintBattle();
                },
                cloud: openCloud,
                swipePlay: h => {
                    const nowCtx = getContext();
                    if (nowCtx.animation) return;
                    const intent = resolveHandSwipe(nowCtx.battle, h, nowCtx.discarded);
                    if (!intent) return;
                    nowCtx.setSelected(h);
                    if (intent.decision) playRound(intent.decision);
                    else {
                        paintBattle();
                        toast(intent.feedback ? fill(intent.feedback.key, intent.feedback.vars).text : intent.message);
                    }
                },
                reselect: () => {
                    const nowCtx = getContext();
                    if (nowCtx.animation || nowCtx.battle.finished) return;
                    nowCtx.setSelected(null);
                    paintBattle();
                },
                select: h => {
                    const nowCtx = getContext();
                    if (getWordLearning().wordPractice.active || nowCtx.animation || nowCtx.battle.finished || !h || nowCtx.discarded.includes(h.seq)) return;
                    nowCtx.setSelected(h);
                    spellSound.play('select');
                    paintBattle();
                },
                discard: seq => {
                    const nowCtx = getContext();
                    if (
                        nowCtx.animation
                        || nowCtx.battle.finished
                        || seq < 0
                        || seq >= PET_CARD_SEQ_BASE
                        || nowCtx.discarded.includes(seq)
                        || !hand.some(h => h.seq === seq)
                    ) {
                        return;
                    }
                    spellSound.play('discard');
                    nowCtx.setDiscarded([...nowCtx.discarded, seq]);
                    if (nowCtx.selected?.seq === seq) nowCtx.setSelected(null);
                    paintBattle();
                    if (nowCtx.battle.tacticalEncounter) toast('已弃牌，本回合尚未结束。');
                },
                target: id => {
                    const nowCtx = getContext();
                    if (!nowCtx.selected || nowCtx.animation || nowCtx.battle.finished) return;
                    const card = nowCtx.battle.resolved.cards[nowCtx.selected.key];
                    const feedback = castBlockedFeedback(hero, card, nowCtx.battle.resolved);
                    const message = nowCtx.discarded.includes(nowCtx.selected.seq)
                        ? '这张卡牌已弃掉'
                        : feedback ? fill(feedback.key, feedback.vars).text : '';
                    if (message) {
                        toast(message);
                        return;
                    }
                    if (!validTargets(nowCtx.battle, hero, card).some(t => t.id === id)) {
                        toast('请选择这张卡牌可施放的目标。');
                        return;
                    }
                    playRound({ ...nowCtx.selected, targetId: id, discardSeqs: nowCtx.discarded });
                },
                openRunes: () => {
                    const nowCtx = getContext();
                    if (nowCtx.animation || nowCtx.battle.finished) return;
                    nowCtx.setRuneCardsOpen(true);
                    nowCtx.setPetCardsOpen(false);
                    nowCtx.setSelected(null);
                    paintBattle();
                },
                strikeCrab: (turn, handCard, targetId) => {
                    const live = getContext();
                    if (live.battle !== currentBattle || live.stage !== 'battle' || live.animation || live.selected ||
                        live.petCardsOpen || live.runeCardsOpen || currentBattle.turn !== turn || localPlay().active ||
                        getWordLearning().wordPractice.active || getOpenRing()?.battleUiModel?.(currentBattle)?.humanPilot) return;
                    // A late join or redraw must never substitute a different card or target.
                    const hit = crabStrike(currentBattle, cardsInHand(hero).filter(h => !live.discarded.includes(h.seq)));
                    if (!hit || hit.hand.seq !== handCard.seq || hit.hand.key !== handCard.key || hit.target.id !== targetId) return;
                    playRound({ ...hit.hand, targetId, discardSeqs:live.discarded });
                },
                borrow: (id, turn, targetId, key) => {
                    const live = getContext();
                    if (live.battle !== currentBattle || live.stage !== 'battle' || live.animation ||
                        live.selected || currentBattle.turn !== turn || localPlay().active) return;
                    const offer = fieldMentorOffer(currentBattle,targetId,key);
                    if (!offer || offer.id !== id || !offer.target || offer.target.id !== targetId) return;
                    playRound({mentorId:id, key:offer.key, targetId, discardSeqs:live.discarded});
                },
                pass: () => playRound({ pass: true, discardSeqs: getContext().discarded }),
                watchPartner: () => {
                    const latest = getContext();
                    if (latest.battle !== currentBattle || latest.animation || !canWatchPartner(currentBattle)) return;
                    watchedChallenges.add(currentBattle);
                    playRound({ pass: true, discardSeqs: latest.discarded });
                },
                practiceNext: () => safely(() => finishTacticsFight({ next: true })),
                adjustChallenge: () => safely(() => finishTacticsFight({ adjust: true })),
                retreat: () => {
                    const nowCtx = getContext();
                    if (nowCtx.stage !== 'battle' || nowCtx.battle !== currentBattle || nowCtx.roleEpoch !== ctx.roleEpoch || finishingBattles.has(currentBattle)) return;
                    if (currentBattle.finished) return finishBattle(currentBattle);
                    if (nowCtx.battle.tacticsField) return safely(() => finishTacticsFight());
                    if (nowCtx.battle.redMushroom) {
                        leaveArenaCombat();
                        return;
                    }
                    if (nowCtx.assets.content.pets) A.settleParty(nowCtx.save, nowCtx.assets.content, nowCtx.battle, { retreat: true });
                    const result = A.applyAction(nowCtx.save, nowCtx.assets.content, { type: 'retreat' });
                    nowCtx.save.careAt = Date.now();
                    getOpenRing()?.stopVoice?.();
                    getOpenRing()?.markBattleCleared?.(currentBattle);
                    void Promise.resolve(enterWorld(nowCtx.save)).then(() => {
                        getOpenRing()?.onBattleExit?.(currentBattle, { won: false, retreated: true });
                    });
                    toast(result?.message || '你撤到了怪物附近。已保留物品与任务进度。');
                },
                continueTower: nextInfo => finishBattle(currentBattle, null, { towerNext: nextInfo }),
                finish: () => finishBattle(currentBattle),
                finishAndTrack:track?()=>finishBattle(currentBattle,null,{returnToQuest:true}):null,
            },
        );
    }

    function playRound(decision, readyAnalysis = null) {
        const ctx = getContext();
        if (getWordLearning().wordPractice.active || battleIntro.active || ctx.animation || ctx.battle.finished) return;
        const chosen = ctx.battle.sides.near[0].wordCards?.[decision.seq];
        if (!ctx.battle.openWorldRing && !decision.pass && !decision.capture && chosen && !chosen.activated) {
            void getWordLearning().openBattleWord(decision);
            return;
        }
        const advisor = advisorBridge.advisorFor(ctx.battle);
        if (ctx.battle.redMushroom && arenaPickClock.claim().expired) decision = { pass: true };
        const analysis = readyAnalysis || advisorBridge.resolveRoundAnalysis(ctx.battle, decision, playRound);
        if (!analysis) return;
        safely(() => {
            const nowCtx = getContext();
            const currentBattle = nowCtx.battle;
            advisor.strategyMemory = analysis.memory || advisor.strategyMemory;
            if (!currentBattle.redMushroom && !currentBattle.tacticsField) {
                advisor.session.record(currentBattle, analysis.unavailable ? null : analysis, decision);
            }
            const chatRequest = battleChatRequests.get(currentBattle);
            decision = { ...decision, aiVersion: 1, ...(chatRequest && !currentBattle.redMushroom ? { chatRequest } : {}) };
            if (getOpenRing()?.isOpenRingBattle?.(currentBattle)) {
                decision = getOpenRing().decorateRoundDecision(currentBattle, decision);
            }
            const hp = Object.fromEntries(Object.values(currentBattle.unitsById).map(u => [u.id, u.hp]));
            const aura = currentBattle.aura ? { ...currentBattle.aura } : null;
            const hand = cardsInHand(currentBattle.sides.near[0]);
            const previous = nextBattlePointer(currentBattle);
            const turn = currentBattle.turn;
            const tacticsPractice = nowCtx.tacticsPractice;
            const live = currentBattle.openWorldRing ? getOpenRing()?.live : null;
            const assist = live?.assist(currentBattle);
            const round = currentBattle.redMushroom
                ? { playback: captureBattlePresentation(currentBattle, () => islandSocial().playArena(decision)) }
                : currentBattle.tacticsField
                    ? playTacticsFieldRound({ battle: currentBattle, decisions: tacticsPractice.decisions, create: tacticsPractice.create }, decision, captureBattlePresentation)
                    : resolveRecordedBattleRound({
                          save: nowCtx.save,
                          battle: currentBattle,
                          resolve: () => P.playPveRound(currentBattle, decision, assist),
                          record: () => A.recordDecision(nowCtx.save, currentBattle.lastDecision || decision, currentBattle),
                          restore: checkpoint => P.restorePveBattle(nowCtx.assets.dataset, nowCtx.assets.content, checkpoint),
                      });
            if (round.error) {
                nowCtx.setBattle(round.battle);
                paintBattle();
                console.error('战斗回合已恢复：', round.error);
                throw new Error('本回合未完成，已恢复到出牌前。请重新选择目标。', { cause: round.error });
            }
            for (const unit of Object.values(currentBattle.unitsById)) {
                if (hp[unit.id] === undefined) hp[unit.id] = unit.maxHp;
            }
            const playback = round.playback;
            battleChatRequests.delete(currentBattle);
            nowCtx.setSelected(null);
            nowCtx.setDiscarded([]);
            nowCtx.setPetCardsOpen(false);
            nowCtx.setRuneCardsOpen(false);
            let events = playback.events;
            const training=currentBattle.tacticalEncounter||currentBattle.monsterTemplates?.some(m=>m.openingTrainingVersion>=3);
            if(training)events=trainingPlayback(events,turn,currentBattle.sides.far);
            if(training||partyPresentation(currentBattle)){
                if(!tacticalSpellsSeen.has(currentBattle))tacticalSpellsSeen.set(currentBattle,new Map());
                events=markRepeatedTacticalCasts(events,tacticalSpellsSeen.get(currentBattle));
            }
            events=journeyPlayback(nowCtx.save,nowCtx.roleEpoch,currentBattle,events);
            nowCtx.setAnimation({
                turn,
                events: withBattlePointer(
                    events.map(e => ({ ...e, periodic: e.type === 'dot' || e.type === 'hot', type: e.type === 'dot' ? 'damage' : e.type === 'hot' ? 'heal' : e.type })),
                    previous,
                    nextBattlePointer(currentBattle),
                ),
                pointer: previous,
                index: 0,
                start: performance.now(),
                hp,
                aura,
                status: playback.initial,
                pips: playback.initialPips,
                statusFeedback: [],
                entered: -1,
                hand: hand.filter(h => (decision.pass || decision.capture || h.seq !== decision.seq) && !decision.discardSeqs?.includes(h.seq)),
            });
            live?.resolved?.(currentBattle, turn, playback.events, assist);
            paintBattle();
            if (!currentBattle.redMushroom && !currentBattle.tacticsField) persist();
            if (currentBattle.finished) stopBattleChatVoice();
        });
    }

    function tickAnimation(now) {
        const ctx = getContext();
        const a = ctx.animation;
        if (!a) {
            spellSound.stopCast();
            return null;
        }
        const currentBattle = ctx.battle;
        const e = a.events[a.index];
        if (now < a.start) {
            return { hp: a.hp, aura: a.aura, status: a.status, pips: a.pips, statusFeedback: a.statusFeedback };
        }
        if (!e) {
            getWordLearning().clearConsumedWordAudio();
            spellSound.stopCast();
            ctx.setAnimation(null);
            if (currentBattle.openWorldRing && currentBattle.finished) getOpenRing()?.live?.playbackEnded?.(currentBattle);
            if (currentBattle.redMushroom && !currentBattle.finished && !localPlay().active) {
                arenaPickClock.start(currentBattle.resolved.redMushroom.pickMs);
            }
            if (currentBattle.finished && !a.events.some(event => event.type === 'combat_end')) {
                spellSound.play(currentBattle.winner === 'near' ? 'victory' : 'defeat');
            }
            paintBattle();
            if (watchedChallenges.has(currentBattle)) {
                if (canWatchPartner(currentBattle) && getContext().stage === 'battle') playRound({ pass: true });
                else watchedChallenges.delete(currentBattle);
            }
            return null;
        }
        const entering = a.entered !== a.index;
        if (entering) {
            a.entered = a.index;
            const cue = isTacticalPreparation(e, currentBattle) ? 'tacticCharge' : battleEventSound(a.events, a.index);
            if (cue && a.index > (a.silentThrough ?? -1)) spellSound.play(cue);
            if (e.status) {
                a.statusFeedback.push(...battleStatusChanges(a.status, e.status, e).map(change => ({ ...change, start: now })));
                a.status = e.status;
            }
            if (e.pips) a.pips = e.pips;
            if (e.type === 'ally_join' && Number.isFinite(e.hp)) a.hp[e.unit] = e.hp;
            if (e.type === 'damage') a.hp[e.target] = Math.max(0, a.hp[e.target] - e.amount);
            if (e.type === 'heal') {
                a.hp[e.target] = Math.min(currentBattle.unitsById[e.target].maxHp, Number.isFinite(e.hp) ? e.hp : a.hp[e.target] + e.amount);
            }
            getOpenRing()?.onBattleAnimationEvent?.(currentBattle, e, now);
            if (e.type === 'cast' && e.wordCardId) getWordLearning().playWordRecording(e.wordCardId);
            const strategyCue = openingStrategyCue(currentBattle, e);
            if (strategyCue) {
                const speech = battleSpeechController(currentBattle);
                speech.clear(strategyCue.unitId);
                speech.say(strategyCue.unitId, strategyCue.text, { duration: 2800 });
            }
            const companionText = openingCompanionEvent(ctx.save, currentBattle, e);
            if (companionText) {
                a.companionFeedback = companionText;
                const speech = battleSpeechController(currentBattle);
                speech.clear(e.caster);
                speech.say(e.caster, companionText, { duration: 3500 });
            }
            const pilot = currentBattle.openWorldRing ? getOpenRing()?.live?.pilot : null;
            const text = e.type === 'speak' ? '' : companionText || eventLabel(e, currentBattle, ctx.assets, pilot);
            const trigger = e.sourceType === 'effect_used' && e.kind === 'ward' && puppetTriggerText(currentBattle, e);
            if (text || trigger || e.type === 'speak') setCastAnnouncement(nodes.battle, text, trigger);
        }
        a.statusFeedback = a.statusFeedback.filter(change => now - change.start < 700);
        const reducedMotion = isBattleReducedMotion();
        const team = partyPresentation(currentBattle);
        const field = team || (currentBattle.mode === 'pve' && !currentBattle.localHumans && !currentBattle.redMushroom &&
            !currentBattle.tacticsField && !currentBattle.tacticalEncounter);
        const card = currentBattle.resolved.cards[e.card];
        const spec = card && ctx.assets.effects.bases[ctx.assets.effects.cards[card.key]?.base];
        const relay = team && relayCast(currentBattle,e,spec);
        const base = presentationEventDurationMs(e, {
            field,
            effects: ctx.assets.effects,
            card: currentBattle.resolved.cards[e.card],
            hp: a.hp[e.target],
            reducedMotion,
            briskTraining: !!currentBattle.tacticalEncounter || currentBattle.monsterTemplates?.some(m => m.openingTrainingVersion >= 3),
        });
        const duration = team ? partyEventDuration(e,base,relay,a.hp[e.target],reducedMotion,a.events[a.index+1]) : base;
        const userSpeed = ctx.save?.battleSpeed === 2 ? 2 : 1;
        const speed = watchedChallenges.has(currentBattle) ? 4 : Math.max(userSpeed, currentBattle.tacticalEncounter && fastChallengePlayback ? 1.5 : 1);
        const linear = duration > 0 ? Math.min(1, (now - a.start) * speed / duration) : 1;
        const progress = presentationEventProgress(e, linear, {
            field,
            effects: ctx.assets.effects,
            card: currentBattle.resolved.cards[e.card],
            reducedMotion,
        });
        const impact = spec?.kind === 'summon' ? ctx.assets.effects.timeline.summonImpact : ctx.assets.effects.timeline.impact;
        a.aura = presentedEnvironment(a.aura, a.events, a.index, progress, impact);
        const reactions = castHitReactions(
            a.events,
            a.index,
            progress,
            e.type === 'cast' && !field ? presentationEffectDuration(ctx.assets.effects, card, reducedMotion, e.repeatTacticalCast) : duration,
            impact,
        );
        a.recoiledEvents ??= new Set();
        for (const reaction of reactions) a.recoiledEvents.add(reaction.eventIndex);
        const recoilPlayed = a.recoiledEvents.has(a.index);
        if (e.type === 'cast' || e.type === 'fizzle') {
            spellSound.track(ctx.assets.effects, currentBattle.resolved.cards[e.card], progress, {
                active: !document.hidden && a.index > (a.silentThrough ?? -1),
                failed: e.type === 'fizzle',
                reducedMotion,
                instance: String(a.index),
            });
        } else {
            spellSound.stopCast();
        }
        const pointer = e.pointerFrom !== undefined
            ? { from: e.pointerFrom, to: e.caster, progress: Math.min(1, linear * duration / 75) }
            : e.type === 'movearrow' ? { from: e.from, to: e.caster, progress } : { from: a.pointer, to: a.pointer, progress: 1 };
        if (progress === 1) {
            if (e.type === 'movearrow' || e.pointerFrom !== undefined) a.pointer = e.caster;
            a.index++;
            a.start = nextPartyBeat(e, a.start, now, duration, speed);
        }
        return {
            event: { ...e, relay, recoilPlayed, school: e.school || currentBattle.resolved.cards[e.card]?.spellSchool },
            amounts: team ? partyAmounts(a,e,entering,now) : null,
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

    return {
        advisorFor: advisorBridge.advisorFor,
        battleIntro,
        arenaPickClock,
        enterArenaCombat,
        leaveArenaCombat,
        stopBattleChatVoice,
        sendBattleChat,
        refreshPetHint: advisorBridge.refreshPetHint,
        paintBattle,
        playRound,
        tickAnimation,
    };
}
