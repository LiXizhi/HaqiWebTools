import { SCHOOL_NAMES } from '../../adventure_core.js';
import { firstJourneyPresentation } from '../../first_journey_core.js';
import {rescueOrderBar,rescueTargetPicker} from './view_firebird_orders.js';
import { isTacticalPreparation } from './view_battle_presentation.js';
import { COLORS } from '../../adventure/renderer/primitives.js';
import { describeCard } from '../../card_description_core.js';
import { tacticalHandRole } from '../../battle_tactics_core.js';
import { tr, setText, fill } from '../../locale_runtime.js';
import { partyHitReport } from '../../adventure/presenters/party_hits.js';
import { battleIntentText } from '../../adventure/presenters/battle_intent_text.js';
import { createBattleRoster, updateBattleRoster } from './view_adventure_battle_status.js';
import { guidanceCard } from './view_adventure_guidance.js';
import { fireTrapInHand, puppetReceipts } from '../../adventure/presenters/puppet_tactics.js';
import { fieldHandBackup } from '../../adventure_hand_core.js';
import { bindHandGesture } from './view_adventure_hand.js';
import { attachStatusTooltips } from './view_adventure_status_tooltip.js';
import { createBattleChat } from './view_battle_chat.js';
import { createBattlePetHint, updateBattlePetHint, updateBattleSpeech, battleSpeechController } from './view_battle_pet_hint.js';
import { defeatReviewNotes, renderDungeonWatchRetry } from './view_battle_review.js';
import { tacticalIntentPanel } from './view_tactical_intents.js';
import { tacticalReview } from '../../tactical_review_core.js';
import { openingTurnGuidance } from '../../opening_turn_guidance_core.js';
import {stormChoices, stormReport} from '../../storm_lesson_core.js';
import { huntTurnGuidance } from '../../adventure_hunt_turn_guidance_core.js';
import { bindResultSettlement } from './view_battle_result_action.js';
import { bindBattleTargeting } from './view_battle_targeting.js';
import { captureCompanionGuide, renderCompanionGuide } from './view_companion_guide.js';
import { createPetTraitBadges, traitUpgradeText } from './view_pet_traits.js';
import { buildBattleHandViewModel, buildBattleResultViewModel } from '../../adventure/presenters/battle_view_model.js';
import { TOWER_BLESSING_BY_ID } from '../../tower_blessings_core.js';
import { HANZI_SEAL_BY_ID } from '../../hanzi_seal_core.js';
import { campfireBuffDetail } from '../../campfire_cooking_core.js';
import { PET_SYNERGY_DEFS } from '../../pet_synergy_core.js';
import { wordCardLevelBonus } from '../../word_cards_core.js';
import { createOpenRingCommandPopover } from './view_open_ring.js';
import {mountRoundPlan} from './view_round_plan.js';
import {crabStrikePrompt, fieldMentorPrompt, showTrapComparison} from './view_field_mentor.js';
import {birdCourier} from '../../firebird_story_core.js';
import {islandCue,islandReturnQuest,isIslandGuard} from '../../firebird_encounter_core.js';
import {fieldMentorOffer,fieldMentorResult,fieldSpellTitle} from '../../field_mentor_core.js';
import { el, button, icon, badge, spellFace } from './primitives.js';

export { updateBattleRoster, updateBattlePetHint, updateBattleSpeech, battleSpeechController };

// 每次选牌先给短效果，详细规则由玩家主动展开。
export function renderBattle(root, model, cb) {
    try {
        renderBattleContent(root, model, cb);
    } catch (error) {
        console.error('战斗界面显示失败：', error);
        root.disposeHandGesture?.();
        root.disposeStatusTooltips?.();
        root.battleLayoutObserver?.disconnect();
        root.className = 'battle-layer visible';
        root.battleStatusEntries = [];
        root.replaceChildren(
            el(
                'div',
                'result-card',
                el('h2', '', '战斗界面暂时无法显示'),
                el('p', '', '进度已保留。可以重试显示，或撤退后重新挑战。'),
                button('重试显示', () => renderBattle(root, model, cb), 'primary'),
                button('撤退并保留进度', cb.retreat, 'secondary'),
            ),
        );
    }
}

function renderBattleContent(root, model, cb) {
    const guideState = captureCompanionGuide(root);
    const retainedCanvas = root.handBattle === model.battle ? root.querySelector('#battle-canvas') : null;
    root.disposeStatusTooltips?.();
    root.disposeHandGesture?.();
    root.battleLayoutObserver?.disconnect();
    const oldSelected = root.querySelector('.hand-card.selected')?.dataset.seq;
    const switching = root.handBattle === model.battle && !model.animating && model.selected && oldSelected !== String(model.selected.seq);
    // Capture card faces so their motion leaves the selected card's text and controls in place.
    const oldHand = switching
        ? new Map([...root.querySelectorAll('.hand-card:not([hidden]) .card-select')].map(face => [face.closest('.hand-card').dataset.seq, face.getBoundingClientRect()]))
        : null;
    const previous = root.handBattle === model.battle ? root.handSeqs || new Set() : new Set();
    const { assets, save, battle, selected, discarded = [], animating } = model;
    const hero = battle.unitsById[model.controlledUnitId] || battle.sides.near[0];
    if (battle.tacticalEncounter && root.handBattle !== battle) root.tacticalMemory = { open: false, answer: '', feedback: '' };
    // Keep a pressed call button connected across the animation → hand repaint.
    const plan = mountRoundPlan(root,model,cb);
    if (plan) {
        for (const node of Array.from(root.childNodes)) if (node!==plan) node.remove();
    } else root.replaceChildren();
    root.className = `battle-layer visible${animating ? ' battle-playing' : ''}${battle.openWorldRing ? ' open-ring-mode' : ''}`;
    root.classList.toggle('shadow-trial',battle.islandScene==='shadow');
    const crabRing=battle.islandScene==='claw'||battle.islandScene==='swarm';
    const tentacle = battle.islandScene === 'tentacle';
    const guard = isIslandGuard(battle.islandScene);
    const tide = battle.islandScene === 'tide';
    const rescueBattle = guard || tentacle || tide;
    root.classList.toggle('tide-battle',tide);
    root.classList.toggle('guard-battle',guard);
    root.classList.toggle('rescue-battle',rescueBattle);
    root.classList.toggle('crab-ring',crabRing);
    root.classList.toggle('tentacle-battle',tentacle);
    root.classList.toggle('island-formation',crabRing || rescueBattle);
    const sparkBattle = battle.islandScene === 'chief' || battle.islandScene === 'spell';
    root.classList.toggle('spark-battle', sparkBattle);
    root.classList.toggle('island-duel', save.zone === 'fire' && battle.tacticalEncounter?.id === 'elite' && battle.sides.far.length === 1);
    const soundIcon = icon('sound');
    // The storybook atlas has no sound frame; keep the small speaker SVG.
    delete soundIcon.dataset.uiIcon;
    const sound = button(soundIcon, cb.sound, 'battle-sound');
    sound.title = model.soundEnabled ? '关闭音效' : '开启音效';
    sound.setAttribute('aria-label', sound.title);
    sound.setAttribute('aria-pressed', String(!!model.soundEnabled));
    const speedOn = (model.battleSpeed || save?.battleSpeed) === 2;
    const speedBtn = cb.toggleSpeed
        ? button(speedOn ? '2x 加速' : '1x 速度', cb.toggleSpeed, 'secondary small battle-speed-toggle')
        : null;
    if (speedBtn) {
        speedBtn.title = tr('切换战斗演出倍速（1x / 2x）');
        speedBtn.setAttribute('aria-label', tr('切换战斗演出倍速（1x / 2x）'));
        speedBtn.setAttribute('aria-pressed', String(speedOn));
    }
    const activeBuffPills = [];
    const activeBlessingEntries = Object.entries(battle.towerBlessings?.picks || {})
        .filter(([id, n]) => n > 0 && TOWER_BLESSING_BY_ID[id])
        .map(([id, n]) => ({ def: TOWER_BLESSING_BY_ID[id], stacks: n }));
    if (activeBlessingEntries.length) {
        const text = activeBlessingEntries.map(({ def, stacks }) => `${tr(def.name)}×${stacks}`).join(' · ');
        activeBuffPills.push({
            kind: 'blessing',
            label: fill('试炼赐福 · {blessings}', { blessings: text }).text,
            title: activeBlessingEntries.map(({ def, stacks }) => `${tr(def.name)}×${stacks}：${tr(def.summary)}`).join('\n'),
        });
    }
    const activeSeal = battle.hanziSeal?.id ? HANZI_SEAL_BY_ID[battle.hanziSeal.id] : null;
    if (activeSeal) {
        activeBuffPills.push({
            kind: 'seal',
            label: fill('战印「{glyph}」', { glyph: activeSeal.glyph }).text,
            title: `${tr(activeSeal.name)}：${tr(activeSeal.effectText)}`,
        });
    }
    const activeMeal = campfireBuffDetail(battle.campfireBuff);
    if (activeMeal) {
        activeBuffPills.push({
            kind: 'meal',
            label: fill('料理「{name}」', { name: tr(activeMeal.name) }).text,
            title: `${tr(activeMeal.name)}：${tr(activeMeal.description)}`,
        });
    }
    const activeSynergyDefs = (battle.petSynergies?.ids || [])
        .map(id => PET_SYNERGY_DEFS[id] || null)
        .filter(Boolean);
    if (activeSynergyDefs.length) {
        activeBuffPills.push({
            kind: 'synergy',
            label: fill('羁绊：{list}', { list: activeSynergyDefs.map(d => tr(d.name)).join('·') }).text,
            title: activeSynergyDefs.map(d => `${tr(d.name)}：${tr(d.summary)}`).join('\n'),
        });
    }
    const activeBuffTags = activeBuffPills.map(item => item.label);
    const top = el(
        'div',
        'battle-heading',
        el(
            'div',
            '',
            el(
                'p',
                'eyebrow',
                battle.tacticsField
                    ? fill('借用{school}卡组 · {near} 对 {far}', { school: SCHOOL_NAMES[hero.school] || '', near: battle.sides.near.length, far: battle.sides.far.length }).text
                    : activeBuffTags.length
                        ? activeBuffTags.join(' ｜ ')
                        : '魔法对决',
            ),
            el(
                'h2',
                '',
                battle.redMushroom
                    ? fill('红蘑菇赛场 · {near} 对 {far}', { near: battle.sides.near.length, far: battle.sides.far.length }).text
                    : battle.monsterTemplates[0].name,
            ),
        ),
        el(
            'div',
            'battle-heading-actions',
            sound,
            speedBtn,
            (() => {
                const turn = el('span', 'badge');
                const resolvingTurn = animating ? model.resolvingTurn : null;
                setText(turn, '第 {turn} 回合', { turn: resolvingTurn ?? battle.turn });
                return turn;
            })(),
            button('撤退', cb.retreat, 'secondary small'),
        ),
    );
    if (battle.redMushroom && !model.localDuo && !battle.finished) {
        const timer = el(
            'span',
            'badge arena-countdown',
            animating ? '施法中…' : fill('选牌剩余 {seconds} 秒', { seconds: model.arenaCountdown ?? 30 }).text,
        );
        timer.dataset.arenaCountdown = '';
        root.append(timer);
    }
    const canvas = retainedCanvas || el('canvas', 'battle-canvas');
    canvas.id = 'battle-canvas';
    canvas.setAttribute('aria-label', tr('战斗法阵，点击敌人或自己选择目标'));

    const handVm = buildBattleHandViewModel({ battle, hero, selected, discarded, assets });
    const blockedMessage = handVm.blockedFeedback ? fill(handVm.blockedFeedback.key, handVm.blockedFeedback.vars).text : '';
    const status = el('div', 'cast-announcement');
    status.id = 'cast-announcement';
    status.setAttribute('aria-live', 'polite');
    setText(status, animating ? '魔法正在生效…' : battle.finished ? '对决结束' : model.localDuo ? blockedMessage : '');
    status.classList.toggle('cast-blocked', !!model.localDuo && !!blockedMessage && !animating && !battle.finished);
    const quietJourney = firstJourneyPresentation(save, assets.content).quiet;
    const hand = el('div', 'battle-hand');
    if ((quietJourney || crabRing) && !model.localBattlePane) hand.classList.add('opening-hand');
    const training = quietJourney && !model.localBattlePane && !battle.redMushroom && !battle.tacticsField && !battle.tacticalEncounter;
    root.classList.toggle('training-arena', training);
    if (battle.tacticalEncounter) hand.classList.add('tactical-hand');
    const bottom = el('div', 'battle-controls');
    root.battleHintObstacles = [top, hand, bottom];
    hand.classList.toggle('hand-focused', !!selected);
    hand.hidden = animating || battle.finished || model.canWatchPartner;
    const petHand = handVm.petHand;
    const petCardsOpen = !!model.petCardsOpen;
    const runeCardsOpen = !!model.runeCardsOpen;
    const runeHand = model.runeHand || [];
    const runePageSize = matchMedia('(max-width:650px)').matches ? 4 : 8;
    const runePages = Math.max(1, Math.ceil(runeHand.length / runePageSize));
    if (root.handBattle !== battle) root.runePage = 0;
    root.runePage = Math.min(Math.max(0, root.runePage || 0), runePages - 1);
    const playerHand = model.hand ? model.hand.filter(h => !discarded.includes(h.seq)) : handVm.playerHand;
    const islandHand = !hand.hidden && !runeCardsOpen && !petCardsOpen && !model.localBattlePane &&
        save.zone === 'fire' && save.openingJourney?.version === 1 && !save.coopRun;
    const puppet = islandHand && battle.islandScene === 'puppet' && battle.angusHelpVersion === 2;
    const backup = islandHand ? fieldHandBackup(battle, playerHand, petHand) : null;
    // The preview is hidden while a grey card is selected. Name the action
    // that will reappear on reselect, using the same legality checks.
    const offer = islandHand && battle.angusHelpVersion && cb.borrow &&
        !model.localDuo && !model.openRingUi?.humanPilot ? fieldMentorOffer(battle) : null;
    const sharedTrap = puppet && offer?.moves?.find(m => m.key === 'Death_GlobalDamageTrap');
    const move = offer?.action || backup?.badge;
    const cardWarning = (feedback, fallback) => move && feedback?.vars?.required != null
        ? fill('魔力点不足，需 {required} 点，现有 {available} 点。可改用「{move}」。',
            { ...feedback.vars, move: tr(move) }).text
        : fallback;
    // Keep the real sequence number on both pages. Selecting, swiping and
    // cancelling this shortcut all go through the existing pet-card rules.
    const visibleHand = runeCardsOpen ? runeHand.slice(root.runePage * runePageSize, root.runePage * runePageSize + runePageSize)
        : petCardsOpen ? petHand : backup?.pet ? [...playerHand, backup.hand] : playerHand;
    const fireCard = islandHand && !model.localDuo && !model.openRingUi?.humanPilot &&
        visibleHand.find(h => h.key === 'Fire_FireDamageTrap');
    const fireTrap = fireCard && fireTrapInHand(battle);
    const canCompare = !!(fireTrap && sharedTrap && !handVm.cardBlockedFeedback(battle.resolved.cards[fireCard.key]));
    const mentor = fieldMentorPrompt(model,cb,canCompare ? fireCard : null) ||
        (islandHand && crabRing ? crabStrikePrompt(model,cb,playerHand) : null);
    root.classList.toggle('angus-offer', !!mentor && !!battle.angusHelpVersion);
    const turnGuidance = model.localDuo || mentor ? null : openingTurnGuidance({ battle, hero, selected, visibleHand, discarded, animating,
        ring: !!model.openRingUi?.active, planned: !!model.openRingUi?.planned });
    const huntGuidance = model.localDuo ? null : huntTurnGuidance({ save, battle, hero, selected, visibleHand, discarded, animating });
    const intentGuide = !selected && turnGuidance && handVm.intent && !battle.tacticalEncounter && !model.localBattlePane ? turnGuidance : null;
    if (!intentGuide && (turnGuidance || huntGuidance) && !selected) {
        setText(status, (turnGuidance || huntGuidance).text);
        status.classList.add('opening-turn-guidance');
    }
    const clue=!animating&&!selected&&!model.localDuo&&(!mentor||tide)&&islandCue(battle);
    // Use the call bar itself for the clue when a companion can respond.
    const rescueOrders = !animating && !selected && !battle.finished && !model.localDuo && !model.localBattlePane && model.openRingUi?.rescue;
    const plannedOrders = rescueBattle && plan && rescueOrders && rescueOrders.orders.every(id => model.openRingUi.plans.includes(id));
    const showOrders = rescueOrders && !(guard && plannedOrders);
    const orderClue = rescueBattle && showOrders && clue;
    if (clue && !orderClue) {
        setText(status,clue);
        status.classList.add('opening-turn-guidance','island-cue');
    }
    hand.setAttribute('aria-label', tr(petCardsOpen ? '宠物卡牌' : '玩家手牌'));
    const togglePets = button(
        petCardsOpen
            ? fill('返回玩家卡（{count}张）', { count: playerHand.length }).text
            : fill('使用宠物卡（{count}张）', { count: petHand.length }).text,
        cb.togglePetCards,
        'secondary',
    );
    togglePets.dataset.battleControl = petCardsOpen ? 'player-cards' : 'pet-cards';
    togglePets.setAttribute('aria-pressed', String(petCardsOpen));
    togglePets.disabled = !petCardsOpen && !petHand.length;
    togglePets.hidden = animating || battle.finished || !hero.petDeckSeq?.length;
    const toggleRunes = button(
        runeCardsOpen ? '返回玩家卡' : fill('符文卡（{count}）', { count: (model.runeHand || []).reduce((total, row) => total + row.count, 0) }).text,
        cb.toggleRunes,
        'secondary',
    );
    toggleRunes.setAttribute('aria-pressed', String(runeCardsOpen));
    toggleRunes.hidden = animating || battle.finished || battle.redMushroom || !!battle.tacticsField || (training && !runeCardsOpen && !runeHand.length);
    toggleRunes.disabled = !runeCardsOpen && !model.runeHand?.length;
    const runePager = el('div', 'battle-hand-actions');
    runePager.hidden = !runeCardsOpen || runePages === 1 || animating || battle.finished;
    const changeRunePage = delta => {
        root.runePage += delta;
        cb.reselect();
    };
    const previousRunes = button('上一页', () => changeRunePage(-1), 'secondary small');
    const nextRunes = button('下一页', () => changeRunePage(1), 'secondary small');
    previousRunes.disabled = root.runePage === 0;
    nextRunes.disabled = root.runePage === runePages - 1;
    runePager.append(previousRunes, el('span', '', `${root.runePage + 1} / ${runePages}`), nextRunes);
    if (runeCardsOpen) hand.setAttribute('aria-label', tr('符文卡牌'));
    root.handBattle = battle;
    root.handSeqs = new Set(visibleHand.map(h => h.seq));
    hand.style.gridTemplateColumns = visibleHand
        .map((h, i) => (h.seq === selected?.seq || i === visibleHand.length - 1 ? 'var(--hand-width)' : 'minmax(0,calc(var(--hand-width) + 12px))'))
        .join(' ');
    hand.style.justifyContent = 'center';
    if (runeCardsOpen) {
        hand.style.gridTemplateColumns = visibleHand.map((_, index) => (index === visibleHand.length - 1 ? 'var(--hand-width)' : 'minmax(0,1fr)')).join(' ');
    }
    const enchantedSet = new Set(model.openRingUi?.enchantedSeqs || []);
    for (const h of hand.hidden ? [] : visibleHand) {
        const card = battle.resolved.cards[h.key];
        const artCard = hero.wordCards?.[h.seq]
            ? { ...assets.dataset.cards[h.key], name: hero.wordCards[h.seq].title, wordDescription: hero.wordCards[h.seq].description }
            : assets.dataset.cards[h.key];
        const unavailable = handVm.cardBlockedFeedback(card);
        const trap = h.key === 'Fire_FireDamageTrap' && fireTrap;
        const costInfo = puppet && unavailable?.vars?.required != null ? unavailable.vars : null;
        const shortcut = costInfo
            ? fill('缺{cost}魔', {cost:costInfo.required - costInfo.available}).text
            : trap?.label;
        const available = !unavailable;
        const isSelected = selected?.seq === h.seq;
        const isBackup = backup?.hand.seq === h.seq;
        const fromPet = petCardsOpen || (isBackup && backup.pet);
        const isGolden = !fromPet && !runeCardsOpen && enchantedSet.has(h.seq);
        const node = el('div', `hand-card ${isSelected ? 'selected' : ''} ${available ? '' : 'unavailable'} ${isGolden ? 'is-enchanted-gold' : ''}`);
        node.dataset.seq = h.seq;
        node.style.zIndex = isSelected ? 30 : hand.children.length + 1;
        node.hidden = !!selected && !isSelected;
        if (!animating && !previous.has(h.seq)) {
            node.classList.add('card-arriving');
            node.style.setProperty('--deal-delay', `${hand.children.length * 65}ms`);
        }
        const select = button(spellFace(assets, card, artCard, { golden: isGolden }), () => cb.select(h), 'card-select');
        const example = turnGuidance?.badge && turnGuidance.seq === h.seq ? turnGuidance : null;
        const suggested = isBackup ? backup : huntGuidance?.seq === h.seq ? huntGuidance : example;
        if (isBackup) node.classList.add('field-backup');
        if (battle.tacticalEncounter || quietJourney || crabRing || suggested) {
            const cost = Number(card.pipcost) < 0 || Number(card.pipcost) === 114 ? 'X' : String(card.pipcost ?? 0);
            const role = shortcut || suggested?.badge || (battle.tacticalEncounter ? tacticalHandRole(battle, hero, card) : null);
            if (role) select.append(el('span', 'tactical-hand-role', role));
            if (shortcut) node.classList.add(trap ? 'puppet-fire' : 'puppet-cost');
            if (suggested) node.classList.add(example || isBackup ? 'opening-example-card' : 'hunt-suggested-card');
            select.append(el('span', 'tactical-hand-caption', el('span', '', artCard.name), el('b', '', cost)));
        }
        select.disabled = animating || battle.finished;
        const selectionLabel = fill('选择{name}', { name: artCard.name }).text;
        const unavailableReason = unavailable ? cardWarning(unavailable, fill(unavailable.key, unavailable.vars).text) : '';
        select.setAttribute('aria-label', unavailableReason ? selectionLabel + ' — ' + unavailableReason : selectionLabel + (suggested ? '，' + tr(suggested.badge) : ''));
        if (trap && !unavailableReason) {
            select.setAttribute('aria-label', select.getAttribute('aria-label') + '，' + trap.detail);
            select.title = trap.lesson;
            if (!selected && sharedTrap) select.dataset.compareTrap = 'fire';
        }
        if (unavailableReason) select.title = unavailableReason;
        select.setAttribute('aria-pressed', String(isSelected));
        const drop = button('弃牌', () => cb.discard(h.seq), 'secondary discard-button');
        if (battle.tacticalEncounter) {
            drop.title = tr(handVm.drawPileCount ? '弃牌不占出招次数，下回合从待抽牌中补牌' : '没有待抽牌了，弃掉后这张手牌不会自动补回');
        }
        drop.disabled = animating || battle.finished;
        const description = describeCard(card, { dataset: battle.resolved, translate: tr });
        node.title = fill('{name} · {target} · {description}', { name: artCard.name, target: description.target, description: description.summary }).text;
        node.title += ' · ' + (runeCardsOpen ? fill('符文剩余 {count}', { count: h.count }).text : tr(fromPet ? '宠物卡' : '向下拖动或右键弃牌'));
        if (h.runeId) node.append(badge(fill('剩余 {count}', { count: h.count }).text));
        if (isSelected) {
            const brief = el(
                'div',
                'battle-card-brief',
                el('strong', '', artCard.name),
                el('p', '', description.summary),
                el(
                    'small',
                    '',
                    fill('{target} · 魔力 {cost}', {
                        target: description.target,
                        cost: card.pipcost === 'X' || Number(card.pipcost) < 0 || Number(card.pipcost) === 114 ? 'X' : (card.pipcost ?? 0),
                    }).text,
                ),
            );
            if (battle.tacticalEncounter && handVm.drawPileCount === 0 && !fromPet && !runeCardsOpen) {
                brief.append(el('br'), el('small', '', tr('待抽牌已用完，弃掉后手牌会变少。')));
            }
            if (hero.wordCards?.[h.seq] && battle.wordCardScalingVersion === 1 && battle.heroLevel > 1) {
                const wb = wordCardLevelBonus(battle.heroLevel);
                brief.append(
                    el('br'),
                    el('small', '', fill('词卡等级成长：伤害与治疗 +{pct}% · 命中 +{acc}%（Lv.{level}）', {
                        pct: wb.damagePct,
                        acc: wb.accuracyPct,
                        level: battle.heroLevel,
                    }).text),
                );
            }
            const detailBody = el(
                'div',
                'battle-card-detail-body',
                el('h3', '', artCard.name),
                el('p', 'card-detail-meta', description.meta),
                ...description.lines.map(line => el('p', '', line)),
                el('small', '', description.note),
            );
            detailBody.id = model.localDuo ? `selected-card-detail-${hero.id}` : 'selected-card-detail';
            detailBody.tabIndex = 0;
            detailBody.setAttribute('aria-label', tr('卡牌效果说明'));
            detailBody.setAttribute('aria-live', 'polite');
            select.setAttribute('aria-describedby', detailBody.id);
            const toggleLabel = el('span', 'card-detail-toggle-label');
            const summary = el('summary', 'card-detail-toggle', toggleLabel);
            const detail = el('details', 'battle-card-detail', summary, detailBody);
            const syncToggle = () => {
                setText(toggleLabel, detail.open ? '收起' : '查看详情');
                summary.setAttribute('aria-expanded', String(detail.open));
            };
            detail.open = false;
            detail.addEventListener('toggle', syncToggle);
            syncToggle();
            const chant = battle.openWorldRing && !fromPet && !runeCardsOpen && available && model.openRingUi?.chantFor?.(card, h.seq);
            let chantBox = null;
            if (chant) {
                const boostPct = model.openRingUi?.enchantBoostPct ?? 12;
                chantBox = el(
                    'div',
                    `open-ring-chant-box${isGolden ? ' is-enchanted' : ''}`,
                    el('span', 'open-ring-chant-phrase', chant.text),
                    isGolden
                        ? el('span', 'open-ring-chant-done', fill('闪金 +{boost}%',{boost:boostPct}).text)
                        : button(fill('念咒 +{boost}%',{boost:boostPct}).text, () => cb.openRingEnchant?.(h.seq, h.key), 'primary small open-ring-chant-btn'),
                );
                if (chant.hint) chantBox.title = chant.hint;
            }
            const reselect = button('重新选择', cb.reselect, 'secondary small');
            reselect.dataset.battleControl = 'reselect';
            node.append(brief);
            if (chantBox) node.append(chantBox);
            node.append(detail, select, el('div', 'hand-focus-actions', fromPet || runeCardsOpen ? null : drop, reselect));
        } else {
            node.append(select);
        }
        hand.append(node);
    }
    const pass = button('跳过本回合', cb.pass, 'secondary');
    pass.dataset.battleControl = 'pass';
    pass.disabled = animating || battle.finished;
    const watch = model.canWatchPartner && !animating ? button('观战至结算', cb.watchPartner, 'primary') : null;
    if (cb.aiHintsToggle && !battle.redMushroom && !battle.tacticsField) {
        const hintIcon = icon('pet');
        delete hintIcon.dataset.uiIcon;
        const toggle = button(hintIcon, cb.aiHintsToggle, 'battle-sound battle-pet-hint-toggle');
        toggle.title = model.aiHintsMuted ? '开启本场宠物提示' : '关闭本场宠物提示';
        toggle.setAttribute('aria-label', toggle.title);
        toggle.setAttribute('aria-pressed', String(!model.aiHintsMuted));
        toggle.disabled = battle.finished;
        sound.parentNode.insertBefore(toggle, sound);
    }
    root.battlePetHint = battle.tacticsField || (backup && model.aiHint?.action?.pass) || mentor || islandCue(battle) || (battle.examOpening && turnGuidance) ? null : createBattlePetHint(model, { el, onDismiss: cb.aiHintDismiss });
    if (root.battlePetHint) root.append(root.battlePetHint);
    const { legalTargets, kind, canPlay, catchCard, intent } = handVm;
    const targetEnemy = button('对敌方施法', () => cb.target(legalTargets[0]?.id), 'primary');
    const targetSelf = button(legalTargets[0]?.id === hero.id ? '对自己施法' : '对友方施法', () => cb.target(legalTargets[0]?.id), 'primary');
    targetEnemy.dataset.battleControl = targetSelf.dataset.battleControl = 'cast';
    targetEnemy.hidden = legalTargets.length !== 1 || kind === 'friendly' || kind === 'self';
    targetSelf.hidden = legalTargets.length !== 1 || kind === 'hostile' || kind === 'all';
    targetEnemy.disabled = targetSelf.disabled = animating || battle.finished || !canPlay;
    if (selected && !animating && !battle.finished && !model.localDuo) {
        const instruction = el(
            'p',
            'battle-target-instruction',
            cardWarning(handVm.blockedFeedback, blockedMessage) || (turnGuidance?.text
                ? turnGuidance.text
                : !legalTargets.length
                  ? '暂时没有可选目标。'
                  : kind === 'friendly' || kind === 'self'
                    ? '点自己或伙伴施法'
                    : '点亮着的对手出招'),
        );
        instruction.setAttribute('role', 'status');
        if (fireTrap && selected.key === fireCard.key && canPlay) {
            instruction.dataset.alternative = '1';
            if (canCompare) showTrapComparison(instruction, fireTrap, sharedTrap, battle, cb.reselect);
            else {
                delete instruction.dataset.zh;
                instruction.textContent = fireTrap.lesson;
            }
        }
        if (move && handVm.blockedFeedback?.vars?.required != null) instruction.dataset.alternative = '1';
        if (turnGuidance && battle.openingCooperationVersion === 1) instruction.dataset.cooperation = '1';
        const chosen = hand.querySelector('.hand-card.selected');
        if (chosen) chosen.insertBefore(instruction, chosen.querySelector('.card-select'));
        root.classList.add('has-selected-card');
    }
    const deckLeft = el('small', '');
    const drawPileEmpty = !model.canWatchPartner && battle.tacticalEncounter && handVm.drawPileCount === 0;
    if (model.canWatchPartner) setText(deckLeft, '你已倒下，可用 4 倍速看伙伴打完');
    else if (drawPileEmpty) setText(deckLeft, '待抽已空 · 普通手牌 {count} 张，弃牌后不补回', { count: playerHand.length });
    else if (battle.tacticalEncounter) setText(deckLeft, '待抽 {count} 张', { count: handVm.drawPileCount });
    else setText(deckLeft, '卡包剩余 {count} 张', { count: handVm.deckRemainingCount });
    const chatDisabled = animating || battle.finished || hero.hp <= 0;
    let chat = null;
    if (!battle.finished && model.openRingUi?.active) {
        chat = createOpenRingCommandPopover(model.openRingUi, {
            sendCommand: id => cb.openRingCommand?.(id),
            toggleVoice: () => cb.openRingToggleVoice?.(),
            callAlly: () => cb.openRingCallAlly?.(),
        }, { disabled: chatDisabled, cooperation: battle.openingCooperationVersion === 1 });
    } else if (cb.battleChat && (!quietJourney || battle.sides.near.length > 1)) {
        chat = createBattleChat({
            el, button, onSend: cb.battleChat, battle, cards: assets.dataset.cards,
            requestId: model.chatRequest, disabled: chatDisabled, tactical: !battle.redMushroom, compact: quietJourney,
        });
    }
    bottom.append(el('div', drawPileEmpty ? 'pip-legend battle-draw-empty' : 'pip-legend', deckLeft), el('div', 'battle-actions', targetEnemy, targetSelf, el('div', 'battle-hand-actions', chat, togglePets, toggleRunes, watch, pass)));
    const focusActions = hand.querySelector('.hand-focus-actions');
    if (focusActions && !model.localDuo) bottom.querySelector('.battle-actions').prepend(focusActions);
    // Let a player inspecting an expensive card see the pet attack directly.
    // The first tap only changes the selected card. Targeting still confirms it.
    if (focusActions && puppet && backup?.pet && handVm.blockedFeedback?.vars?.required != null &&
        !animating && !battle.finished && !model.localDuo && !model.openRingUi?.humanPilot) {
        const pet = button(backup.badge, () => cb.select(backup.hand), 'primary');
        pet.dataset.battleControl = 'switch-pet';
        targetSelf.hidden = targetEnemy.hidden = true;
        focusActions.append(pet);
    }
    const targetHint = unit => {
        const chance = handVm.catchChanceText(unit);
        return chance ? fill('捕捉成功率 {chance}%', { chance }).text : '';
    };
    if (catchCard) {
        setText(targetEnemy, '捕捉怪物');
        hand.querySelector('.battle-card-detail-body')?.append(el('p', '', '降低目标血量或使用更高级符文，可以提高捕捉成功率。'));
    }
    const rosterOptions = {
        targetHint,
        heroId: hero.id,
        canTarget: unit => !animating && !battle.finished && canPlay && legalTargets.includes(unit),
        target: id => pickTarget(id),
        el,
        button,
        schoolNames: SCHOOL_NAMES,
        colors: COLORS,
    };
    const foes = createBattleRoster(battle, 'far', rosterOptions);
    const pickTarget = rescueTargetPicker(model, handVm, foes.entries, status, cb.target);
    bindBattleTargeting(canvas, pickTarget);
    if (battle.fieldEncounter && battle.sides.far.length>1) foes.roster.classList.add('field-formation');
    const allies = createBattleRoster(battle, 'near', rosterOptions);
    root.battleStatusEntries = [...foes.entries, ...allies.entries];
    updateBattleRoster(root.battleStatusEntries, model.presentation);
    const activeBuffBar = !battle.tacticsField && activeBuffPills.length
        ? el(
              'div',
              'battle-active-buffs',
              ...activeBuffPills.map(item => {
                  const chip = el('span', `battle-buff-chip is-${item.kind}`, item.label);
                  chip.title = item.title;
                  return chip;
              }),
          )
        : null;
    top.firstChild.replaceChildren(foes.roster, ...(activeBuffBar ? [activeBuffBar] : []));
    top.classList.add('battle-roster-heading');
    bottom.classList.add('battle-roster-controls');
    const targets = el('div', 'battle-party-controls', allies.roster);
    if (!battle.redMushroom && !battle.tacticsField && battle.monsterTemplates.some(row => row.speciesId)) {
        const catchStock = (model.runeHand || []).filter(row => battle.resolved.cards[row.key]?.type === 'CatchPet').reduce((sum, row) => sum + row.count, 0);
        const capture = button(catchStock ? fill('抓宠符文（{count}）', { count: catchStock }).text : '没有抓宠符文', () => cb.openRunes?.(), 'secondary');
        capture.disabled = animating || battle.finished || hero.hp <= 0 || !catchStock;
        if (!catchStock) capture.title = '向哈奇岛的安卓婆婆购买普通或高级抓宠符文';
        if (catchStock || !training) targets.append(capture);
    }
    bottom.append(targets, runePager);
    if (model.localBattlePane) {
        root.battleStatusEntries = [];
        const owner = el('strong', 'local-battle-owner', `玩家${model.localBattleOwner + 1} · ${hero.name}`);
        if (model.localBattleWaiting) {
            bottom.replaceChildren(owner, button('已准备 · 取消', cb.cancelReady, 'primary'));
            root.append(bottom);
        } else {
            bottom.replaceChildren(owner, bottom.querySelector('.battle-actions'), runePager);
            root.append(hand, bottom);
        }
        const layout = () => {
            const shared = model.localBattleFooter?.querySelector('.battle-controls');
            const footer = shared ? shared.offsetHeight + (parseFloat(getComputedStyle(shared).bottom) || 0) + 12 : 24;
            bottom.style.bottom = `${footer}px`;
            if (!selected) hand.style.bottom = `${footer + bottom.offsetHeight + 12}px`;
        };
        root.battleLayoutObserver = new ResizeObserver(layout);
        for (const node of [root, bottom, model.localBattleFooter].filter(Boolean)) root.battleLayoutObserver.observe(node);
        layout();
        root.disposeHandGesture =
            selected || model.localBattleShared || model.localBattleWaiting
                ? null
                : bindHandGesture(hand, {
                      select: seq => cb.select(visibleHand.find(h => h.seq === seq)),
                      play: seq => cb.swipePlay(visibleHand.find(h => h.seq === seq)),
                      discard: petCardsOpen || runeCardsOpen || animating || battle.finished ? null : cb.discard,
                  });
        root.oncontextmenu = e => {
            const node = e.target.closest('.hand-card');
            if (!node || petCardsOpen || runeCardsOpen || animating || battle.finished) return;
            e.preventDefault();
            cb.discard(Number(node.dataset.seq));
        };
        if (oldHand) animateHandSelection(hand, oldHand, oldSelected, String(selected.seq));
        return;
    }
    if (model.localBattleShared) {
        bottom.querySelector('.battle-actions')?.remove();
        runePager.remove();
        hand.hidden = true;
    }
    root.append(top, canvas, status, ...(model.localBattleShared ? [] : [hand]), bottom);
    if (mentor) {
        root.append(mentor);
        root.battleHintObstacles.push(mentor);
    }
    if (battle.tacticalEncounter && !animating && !battle.finished) {
        const panel = tacticalIntentPanel(model, cb, root.tacticalMemory);
        if (!selected) {
            for (const text of puppetReceipts(battle, battle.turn - 1)) {
                panel.append(el('div', 'trap-receipt', text));
            }
        }
        top.append(panel);
    } else if (intent && !animating && !battle.finished && !model.localBattlePane) {
        const base = model.assets?.effects?.cards?.[intent.cardKey]?.base;
        let icon = null;
        if (base && model.assets?.skillArt) {
            icon = el('canvas', 'intent-art');
            icon.width = icon.height = 96;
            icon.setAttribute('aria-hidden', 'true');
            const context = icon.getContext('2d');
            const paint = () => {
                context.clearRect(0, 0, 96, 96);
                model.assets.skillArt.drawSubject(context, base, 0, 0, 96, 96);
            };
            paint();
            model.assets.skillArt.ensure(base).then(paint).catch(() => {});
        }
        const intentText = battleIntentText(intent);
        const heading = el('small', '', battle.tacticsField ? '茜茜 · 边打边试' : '对手这一回合');
        const caption = el('span', '', ...(intentGuide ? [] : [heading]), el('strong', '', intentText.label));
        if (intentGuide) {
            const hint = el('small', 'opening-turn-guidance', intentGuide.text);
            if (battle.openingCooperationVersion === 1) hint.dataset.cooperation = '1';
            caption.append(hint);
        }
        if (intentText.next) caption.append(el('small', '', intentText.next));
        const notice = el('aside', 'opening-enemy-intent intent-' + intent.kind, ...(icon ? [icon] : []), caption);
        const storm = !model.localDuo && !selected && model.openRingUi?.active && !model.openRingUi.humanPilot && stormChoices(battle);
        if (storm) {
            const order = model.openRingUi.activeIntent;
            const choice = (id, label) => {
                const item = button(label,()=>cb.stormOrder(order === id ? null : id),'secondary');
                item.setAttribute('aria-pressed', String(order === id));
                return item;
            };
            const strike = choice('focus',storm.canAttack ? '一起抢攻' : '暂无攻击牌');
            strike.disabled = !storm.canAttack;
            const help = choice('cover',storm.cover);
            notice.append(el('div','storm-choice',strike,help));
            caption.replaceChildren(el('strong','',intentText.label),el('small','storm-instruction',
                order === 'cover' ? '伙伴这轮只支援。轮到你出牌。' :
                order === 'focus' ? '伙伴会跟你抢攻。选张牌吧。' :
                battle.turn % 3 === 2 ? '下轮重击！这轮怎么配合？' : '可以先分工，再选自己的牌。'));
        }
        if (turnGuidance) notice.setAttribute('data-training', '');
        if (!battle.tacticsField && !storm) {
            const details = el('details', 'intent-detail', el('summary', '', '查看行动分工'), el('p', '', intentText.detail));
            notice.append(details);
            notice.title = intentText.detail;
        }
        notice.setAttribute('role', 'status');
        notice.setAttribute('aria-label', [intentText.label, intentGuide && tr(intentGuide.text), intentText.next].filter(Boolean).join(' '));
        top.append(notice);
    }
    if (showOrders) {
        const anchor = top.querySelector('.tactical-intent-panel') || top;
        const bar = rescueOrderBar(model.openRingUi, cb, orderClue);
        if (plannedOrders) {
            bar.classList.add('planned-orders');
        }
        anchor.append(bar);
    }
    // Speech must leave the round controls and targeting surface usable.
    // Intent panels extend below the heading. Reserve their actual rectangles
    // after the orders are attached, including when the details are expanded.
    const intentPanels = Array.from(top.querySelectorAll('.tactical-intent-panel, .opening-enemy-intent, .rescue-order'));
    if (plan) intentPanels.push(plan);
    root.battleHintObstacles.push(...intentPanels);
    root.squadReply = null;
    // A short landscape hand can span the whole viewport with empty
    // space on both sides. Keep those corners available for a reply.
    const handObstacles = rescueBattle && !selected ? Array.from(hand.querySelectorAll('.card-select')) : [hand];
    root.squadObstacles = [...root.battleStatusEntries.map(entry=>entry.node),activeBuffBar,top.querySelector('.battle-heading-actions'),...handObstacles,bottom,mentor,status];
    root.battleSpeechObstacles = training
        ? [foes.roster, top.querySelector('.battle-heading-actions'), ...intentPanels, hand, bottom, mentor].filter(Boolean)
        : intentPanels;
    if ((sparkBattle || rescueBattle) && !animating) {
        const chant = hand.querySelector('.open-ring-chant-box');
        root.battleSpeechObstacles.push(...foes.entries.map(row => row.node), top.querySelector('.battle-heading-actions'), status, ...handObstacles, bottom);
        if (mentor) root.battleSpeechObstacles.push(mentor);
        if (chant) root.battleSpeechObstacles.push(chant);
    }
    if (!battle.tacticsField && !model.aiHintsMuted && !mentor) renderCompanionGuide(root, model, cb, { battle: true, state: guideState });
    attachStatusTooltips(root, canvas);
    root.oncontextmenu = e => {
        if (petCardsOpen || runeCardsOpen || animating || battle.finished || e.pointerType === 'touch' || !matchMedia('(pointer:fine)').matches) return;
        const node = e.target.closest('.hand-card') || (selected ? hand.querySelector('.hand-card.selected') : null);
        const face = node?.querySelector('.card-select');
        if (!face || node.hidden) return;
        const rect = face.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
        e.preventDefault();
        e.stopPropagation();
        cb.discard(Number(node.dataset.seq));
    };
    root.disposeHandGesture =
        selected || model.localBattleShared || model.localBattleWaiting
            ? null
            : bindHandGesture(hand, {
                  select: seq => cb.select(visibleHand.find(h => h.seq === seq)),
                  play: seq => cb.swipePlay(visibleHand.find(h => h.seq === seq)),
                  discard: petCardsOpen || runeCardsOpen || animating || battle.finished ? null : cb.discard,
              });
    const formationIntent = (crabRing || tentacle) && clue && !orderClue && top.querySelector('.tactical-intent-panel');
    const layout = () => {
        if (formationIntent) formationIntent.style.setProperty('--formation-cue-space', (status.offsetHeight+12)+'px');
        if (plan) root.style.setProperty('--plan-height', (plan.offsetHeight+12)+'px');
        const footer = bottom.offsetHeight + (parseFloat(getComputedStyle(bottom).bottom) || 0) + 12;
        if (!selected) hand.style.bottom = `${footer}px`;
        else if (sparkBattle || rescueBattle) hand.style.setProperty('--rescue-footer', `${footer}px`);
        if (rescueBattle || (sparkBattle && selected)) canvas.ringHeader = null;
        if (mentor) {
            const besideHand = (root.classList.contains('angus-offer') || guard || tide || (tentacle && plan)) && matchMedia('(min-width:481px) and (max-height:450px)').matches;
            mentor.style.bottom = (besideHand ? footer : footer + hand.offsetHeight + 3) + 'px';
        }
        // The hand is hidden during open-ring playback. Use that space for
        // the cast result, leaving the top of the ring for partner dialogue.
        if (battle.openWorldRing && animating) {
            status.style.top = 'auto';
            status.style.bottom = `${footer}px`;
        } else status.style.top = `${top.offsetTop + top.offsetHeight + 8}px`;
    };
    root.battleLayoutObserver = new ResizeObserver(layout);
    for (const node of [root, top, hand, bottom, status, plan].filter(Boolean)) root.battleLayoutObserver.observe(node);
    layout();
    if (oldHand) animateHandSelection(hand, oldHand, oldSelected, String(selected.seq));
    const log = el(
        'details',
        'battle-log',
        el('summary', '', '战斗记录'),
        el(
            'div',
            '',
            ...battle.events
                .filter(e => ['cast', 'damage', 'heal', 'dot', 'hot', 'speak', 'fizzle', 'capture', 'tactic_charge', 'tactic_block', 'tactic_shield_break', 'tactic_phase', 'tactic_counter_window', 'tactic_prepare_guard', 'tactic_clue_ward'].includes(e.type))
                .slice(-24)
                .map(e => el('p', '', eventLabel(e, battle, assets))),
        ),
    );
    root.append(log);
    if (battle.finished && !animating) {
        const resultVm = model.localBattleResult || buildBattleResultViewModel({ save, battle, assets });
        const { won } = resultVm;
        if (battle.tacticalEncounter && battle.tacticsField) {
            const field = battle.tacticsField;
            const cleared = save.tacticsChallenges?.completed?.[field.id];
            root.append(el('div', 'result-card tactical-result',
                el('p', 'eyebrow', tr(field.title) + ' · ' + tr(field.kind)),
                el('h2', '', won ? '挑战成功' : '挑战失利'),
                ...tacticalReview(battle, model.assets?.dataset?.cards).map(line => el('p', '', line)),
                won ? el('p', '', cleared ? '本次通关计入挑战记录。' : fill('首次通关称号 · {honor}', { honor: field.honor }).text) : null,
                button(won ? (field.id === 'boss' ? '重访巡夜试锋' : '迎战下一组') : '再试一次', cb.practiceNext, 'primary'),
                button('调整配卡再战', cb.adjustChallenge, 'secondary'),
                button('返回森林', cb.finish, 'secondary')));
            return;
        }
        if (battle.tacticsField) {
            root.append(
                el(
                    'div',
                    'result-card',
                    el('p', 'eyebrow', fill('{size} 对 {size} · 实战', { size: battle.tacticsField.size }).text),
                    el('h2', '', won ? '拦路怪被打退了！' : '再准备一下，重新来！'),
                    el('p', '', won ? '这次胜利会记入实战记录。' : '本场不会扣角色生命和物品。'),
                    button(won ? '继续打下一组' : '再打一次', cb.practiceNext, 'primary'),
                    button('返回森林', cb.finish, 'secondary'),
                ),
            );
            return;
        }
        const rewardLine = el('p', '');
        if (battle.redMushroom) {
            setText(rewardLine, battle.winner == null ? '本场平局，战绩已更新。' : '比赛结束，战绩已更新。');
        } else if (resultVm.rewardExhausted) {
            setText(rewardLine, '本场精力不足，不会获得经验和奇豆。');
        } else if (won) {
            setText(rewardLine, '获得 {xp} 经验 · {coins} 奇豆', { xp: resultVm.xp, coins: resultVm.coins });
        } else {
            setText(rewardLine, resultVm.usedRuneCount > 0
                ? '已保留任务进度；本场已使用的符文仍会消耗。'
                : '已保留你的物品与任务进度。');
        }
        const towerContinueBtn = won && resultVm.towerNext && cb.continueTower
            ? button(
                resultVm.towerNext.offersBlessing
                    ? fill('挑选赐福并进第 {floor} 层', { floor: resultVm.towerNext.nextFloor }).text
                    : fill('直进第 {floor} 层', { floor: resultVm.towerNext.nextFloor }).text,
                () => cb.continueTower(resultVm.towerNext),
                'primary',
            )
            : null;
        const finishLabel = resultVm.huntFeedback ? (won ? '收下奖励 · 查看猎印' : '休整后再挑战') : battle.redMushroom ? '返回红蘑菇赛场' : won ? (resultVm.rewardExhausted ? '结束战斗' : towerContinueBtn ? '返回塔内地图' : '收下奖励') : save.zone === 'camp' ? '返回营地' : '离开战斗';
        const returnId=won&&!model.localDuo&&cb.finishAndTrack&&!resultVm.droppedItems?.length&&islandReturnQuest(battle.islandScene);
        const handIn=returnId&&model.assets.content.catalogQuests?.byId[returnId];
        const npc=handIn&&model.assets.content.npcs?.[handIn.endNpc]?.name;
        const finishControl = button(finishLabel, null, towerContinueBtn||npc ? 'secondary' : 'primary');
        const finishError = el('p', 'battle-result-error');
        finishError.setAttribute('role', 'alert');
        bindResultSettlement(finishControl, cb.finish, setText, () => setText(finishError, '结算暂未完成，请重试。'), () => { finishError.textContent = ''; });
        let actions=finishControl;
        if(npc){
            const courier=birdCourier(save,returnId,handIn.endNpc);
            const follow=button(courier?fill('收下，请{name}传话',{name:courier.name}).text:fill('收下，去找{name}',{name:npc}).text,null,'primary island-return');
            bindResultSettlement(follow, cb.finishAndTrack, setText, () => setText(finishError, '结算暂未完成，请重试。'), () => { finishError.textContent = ''; });
            actions=el('div','island-return-actions',finishControl,follow);
        }
        const result = el(
            'div',
            'result-card',
            el('p', 'eyebrow', won ? '对决胜利' : '继续加油'),
            el('h2', '', battle.chiefFreed ? '救下首领了！' : won ? '我们赢了！' : '休息一下，再来挑战'),
            ...puppetReceipts(battle).map(text => el('div', 'trap-receipt', text)),
            rewardLine,
            partyHitDetails(battle,assets.dataset.cards),
            ...(won && resultVm.droppedItems?.length
                ? [el('p', 'battle-loot-line', fill('战利品掉落：{drops}', { drops: resultVm.droppedItems.map(d => `${tr(d.name)}×${d.count}`).join(' · ') }).text)]
                : []),
            towerContinueBtn,
            finishError,
            actions,
        );
        root.append(result);
        const fieldNote = fieldMentorResult(battle, tr);
        if(battle.islandResult)result.insertBefore(el('p','team-receipt island-receipt',battle.islandResult),result.lastChild);
        if (fieldNote) {
            // Keep the combo visible above the expandable hit list on short screens.
            const before = tide && result.querySelector('.party-hits');
            result.insertBefore(el('p','team-receipt field-note',fieldNote), before || result.lastChild);
        }
        if(resultVm.huntFeedback){
            const {title,body,steps,footnote}=resultVm.huntFeedback;
            result.insertBefore(guidanceCard({eyebrow:'余烬讨伐',title,body,steps,footnote}),result.lastChild);
        }
        const scoutResult = training && battle.monsterTemplates?.some(m => m.openingTrainingVersion);
        const quickWin = scoutResult && won && !resultVm.firstMilestones.length;
        const cooperation = battle.openingCooperationVersion === 1 && !model.localDuo;
        if ((quickWin || cooperation) && resultVm.openingCard) {
            const newCard = assets.dataset.cards[resultVm.openingCard]?.name;
            const borrowed = cooperation && battle.openWorldRing && hero.deckSeq.includes(resultVm.openingCard);
            if (newCard) rewardLine.append(' · ', fill(borrowed ? '收下后永久获得试用牌「{card}」' : '新卡 · {card}', { card: tr(newCard) }).text);
        }
        const report = stormReport(battle);
        if (report) result.insertBefore(el('p','team-receipt opening-cooperation-result',report), result.lastChild);
        if (cooperation && resultVm.openingTeam) {
            result.insertBefore(el('p', 'team-receipt opening-cooperation-result', resultVm.openingTeam), result.lastChild);
        }
        if (quickWin) {
            result.classList.add('training-win');
            if (!cooperation && resultVm.openingGuidance && resultVm.openingTeam) {
                result.insertBefore(el('p', 'team-receipt', tr(resultVm.openingTeam)), result.lastChild);
            }
            if (resultVm.tacticsReport.length) {
                result.insertBefore(el('p', 'team-receipt', resultVm.tacticsReport.map(line => tr(line)).join(' · ')), result.lastChild);
            }
        }
        if(resultVm.openingGuidance && !quickWin){
            const {title,body,lesson}=resultVm.openingGuidance;
            result.insertBefore(guidanceCard({eyebrow:'第一次搭档',title,body,footnote:lesson}),result.lastChild);
        }
        const retryStory=renderDungeonWatchRetry(resultVm.retryStory,el);
        if(retryStory)result.insertBefore(retryStory,result.lastChild);
        if (!battle.redMushroom) {
            const { challenge, firstReward, firstRewardExhausted, tacticsReport, firstMilestones } = resultVm;
            if (challenge?.complete) {
                result.insertBefore(
                    guidanceCard({
                        eyebrow: '整轮挑战完成',
                        title: challenge.first ? '首次通关实绩' : challenge.newBest ? '刷新个人最快记录' : '又一次完成挑战',
                        steps: [{ source: '累计 {turns} 回合 · 期间失利 {defeats} 次', vars: { turns: challenge.turns, defeats: challenge.defeats } }],
                        footnote: '收下奖励后保存本轮实绩。可从副本入口回看，并从头挑战更少回合。',
                        className: 'battle-tactics-result',
                    }),
                    result.lastChild,
                );
            }
            if (firstReward) {
                result.insertBefore(
                    guidanceCard({
                        eyebrow: firstRewardExhausted ? '首通奖励待领取' : '首通装备',
                        title: firstReward.item.name,
                        steps: [firstReward.purpose, { source: '{level} 级可装备', vars: { level: firstReward.level } }],
                        footnote: firstRewardExhausted
                            ? '当前体力不足。本次会保存通关实绩；恢复体力后，再完整挑战一轮即可领取这件装备。'
                            : '点击收下奖励，将装备放入背包。打开背包可比较属性并穿戴。',
                        className: 'battle-tactics-result',
                    }),
                    result.lastChild,
                );
            }
            if (tacticsReport.length && !quickWin) {
                result.insertBefore(
                    guidanceCard({
                        eyebrow: '本场战术',
                        title: firstMilestones.length ? { source: '首次实绩 · {titles}', vars: { titles: firstMilestones.map(row => tr(row.title)).join(' · ') } } : '你的铺垫生效了',
                        steps: tacticsReport,
                        footnote: won
                            ? quietJourney
                                ? '收下奖励后，按主线指引继续冒险。已经完成的任务，可以回去找交付人领取新奖励。'
                                : '收下奖励后，这场胜利的战术实绩会记入茜茜的战术手册。'
                            : '这次先看看哪些配合生效，再调整下一场的出牌。',
                        className: 'battle-tactics-result',
                    }),
                    result.lastChild,
                );
            }
        }
        if (model.aiReview) {
            const review = model.aiReview;
            // The rescue has a specific outcome even when an ally landed the final hit.
            if (!battle.chiefFreed) setText(result.querySelector('h2'), review.presentation.headline);
            const notes = defeatReviewNotes(review, battle.winner);
            if (notes.length) {
                const details = el('details', '', el('summary', '', '查看复盘'), ...notes.map(note => el('p', '', note)));
                result.insertBefore(details, result.lastChild);
                for (const route of model.aiGrowth || []) {
                    result.insertBefore(button(route.title, () => cb.aiNavigate(route.entry), 'secondary'), result.lastChild);
                }
            }
        }
        if (quickWin) {
            const heading = resultVm.openingGuidance?.title || (!cooperation && resultVm.openingTeam);
            if (heading) result.querySelector('h2').textContent = tr(heading);
            if (resultVm.openingGuidance) result.insertBefore(el('p', 'training-next', tr(resultVm.openingGuidance.body)), result.lastChild);
        }
        for (const row of resultVm.captures) {
            const card = el('section', 'capture-growth-result', el('strong', '', row.name), createPetTraitBadges(row.traits, assets.content, el));
            card.append(
                el('p', '', fill('累计成功捕获 {count} 次', { count: row.captureCount }).text),
                el('p', '', row.upgrades.length ? traitUpgradeText(row.upgrades) : tr('标签已保留最优等级，本次增加获得次数和经验。')),
            );
            result.insertBefore(card, result.lastChild);
        }
        // Keep settlement reachable while long guidance, loot and reviews scroll.
        const content = el('div', 'battle-result-content');
        for (const child of [...result.children]) {
            if (child !== actions && child !== finishError) content.append(child);
        }
        result.insertBefore(content, finishError);
        result.classList.add('result-with-action');
    }
}

function partyHitDetails(battle,cards) {
    const report=partyHitReport(battle,cards);
    if(!report)return null;
    const {last,values,rows}=report;
    const turn=n=>fill('第 {turn} 回合',{turn:n}).text;
    const crab=battle.islandScene==='claw'||battle.islandScene==='swarm';
    const text=crab ? [turn(last.turn),report.recovery,last.source+' → '+last.name+' '+last.value].filter(Boolean).join(' · ')
        : turn(last.turn)+' · '+last.name+' '+values.join(' ');
    const summary=el('summary','',el('strong','','命中明细'),el('span','',text));
    const details=el('details','party-hits',summary);
    let previous;
    for(const hit of rows){
        if(previous!==hit.turn)details.append(el('strong','hit-turn',turn(hit.turn)));
        previous=hit.turn;
        details.append(el('div','hit-line',
            el('span','',[hit.source,hit.name].filter(Boolean).join(' → ')),
            el('b',hit.heal?'heal':'',hit.value)));
    }
    return details;
}

export function animateHandSelection(hand, previous, oldSelected, selected) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const node of hand.children) {
        if (node.hidden) continue;
        const before = previous.get(node.dataset.seq);
        const face = node.querySelector('.card-select');
        if (!before || !face) continue;
        const after = face.getBoundingClientRect();
        const dx = before.left - after.left;
        const dy = before.top - after.top;
        const entering = node.dataset.seq === selected;
        const returning = node.dataset.seq === oldSelected;
        if (!dx && !dy && !entering && !returning) continue;
        const restingZ = node.style.zIndex;
        if (returning) node.style.zIndex = '30';
        if (entering) node.style.zIndex = '31';
        const motion = face.animate(
            [{ translate: `${dx}px ${dy}px` }, { translate: `${dx * 0.45}px ${dy * 0.45 + (entering ? -22 : returning ? 8 : 0)}px`, offset: 0.5 }, { translate: '0px 0px' }],
            { duration: entering || returning ? 340 : 300, easing: 'cubic-bezier(.22,.7,.25,1)' },
        );
        motion.finished.then(
            () => {
                node.style.zIndex = restingZ;
            },
            () => {},
        );
    }
}

// Copy the painted face before a round redraw removes the old hand.
export function capturePlayedCard(root, seq) {
    const source = root.querySelector(`.hand-card[data-seq="${seq}"] .card-select`);
    if (!source) return null;
    const node = source.cloneNode(true);
    const rect = source.getBoundingClientRect();
    const base = root.getBoundingClientRect();
    const originals = source.querySelectorAll('canvas');
    node.querySelectorAll('canvas').forEach((canvas, i) => canvas.getContext('2d').drawImage(originals[i], 0, 0));
    return { node, seq, x: rect.left - base.left, y: rect.top - base.top, width: rect.width, height: rect.height };
}

export function animatePlayedCard(root, card, duration) {
    if (!duration) return;
    const { node, x, y, width, height } = card;
    node.classList.add('played-card');
    node.disabled = true;
    node.setAttribute('aria-hidden', 'true');
    Object.assign(node.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` });
    root.append(node);
    const arena = root.querySelector('.battle-canvas').getBoundingClientRect();
    const base = root.getBoundingClientRect();
    const dx = arena.left - base.left + arena.width / 2 - x - width / 2;
    const dy = arena.top - base.top + arena.height * 0.53 - y - height / 2;
    node.animate(
        [
            { transform: 'translate(0,0) scale(1)', opacity: 1 },
            { transform: `translate(${dx}px,${dy}px) scale(.85)`, opacity: 1, offset: 0.72 },
            { transform: `translate(${dx}px,${dy - 20}px) scale(.45)`, opacity: 0 },
        ],
        { duration, easing: 'ease-in-out', fill: 'forwards' },
    ).finished.then(
        () => node.remove(),
        () => node.remove(),
    );
}

export function eventLabel(e, battle, assets, pilot = null) {
    const name = id => pilot && id === pilot.id ? pilot.profile.name : battle.unitsById[id]?.name || '';
    const caster = name(e.caster);
    const target = name(e.target);
    const card = fieldSpellTitle(battle,e) || assets.dataset.cards[e.card]?.name || '';
    if (e.type === 'tactic_phase') return fill('第二阶段 · {caster} 开始组合施法', { caster }).text;
    if (e.type === 'tactic_prepare_guard') return fill('{caster} 升起蓄力护盾 · 可用小攻击先破盾', { caster }).text;
    if (e.type === 'tactic_counter_window') {
        if (e.kind === 'charm') return fill('{target} 抓住反击机会！下次本系攻击伤害提高 {boost}%', { target: battle.unitsById[e.targetId]?.name || '反制者', boost: e.boost }).text;
        return fill('{caster} 露出破绽！下次攻击伤害提高 {boost}%', { caster, boost: e.boost }).text;
    }
    if (e.type === 'tactic_block') return fill(e.segment === 'dot' ? '防住了！{target} 的护盾挡下部分持续伤害' : '防住了！{target} 的护盾挡下部分伤害', { target: battle.unitsById[e.targetId]?.name || '目标' }).text;
    if (e.type === 'tactic_shield_break') return fill(e.segment === 'dot' ? '破盾！持续伤害消耗了 {target} 的一层护盾' : '破盾！击破了 {target} 的一层护盾', { target: battle.unitsById[e.targetId]?.name || '目标' }).text;
    if (e.type === 'tactic_charge') return fill('{caster} 释放了蓄好的强化', { caster }).text;
    if (e.type === 'tactic_clue_ward') return fill('{target} 解读口令，获得一层护盾', { target }).text;
    if (isTacticalPreparation(e, battle)) return fill('{caster} 开始蓄力 · {card}', { caster, card }).text;
    if (e.type === 'freeze') return fill(e.success ? '{target} 被冰封了' : '{target} 抵抗了冰封', { target }).text;
    if (e.type === 'guardian') return fill('{target} 获得一次替身守护', { target }).text;
    if (e.type === 'enrage') return fill('{target} 被激怒了', { target }).text;
    if (e.revived) return fill('{target} 受到守护，复活并恢复 {amount} 点生命', { target, amount: e.amount }).text;
    if (e.type === 'pass' && e.reason === 'frozen') return fill('{caster} 被冰封，无法行动', { caster }).text;
    if (e.label === 'reflection' && ['cast', 'damage'].includes(e.type)) {
        return fill(e.type === 'cast' ? '{caster} 的魔镜反弹 {card} → {target}' : '{target} 受到魔镜反弹的 {amount} 点伤害', {
            caster,
            target,
            card,
            amount: e.amount,
        }).text;
    }
    if (e.type === 'ally_join') return fill('{name} 踩进开放法阵助阵！', { name: e.name || '伙伴' }).text;
    if (e.type === 'cast') return fill('{caster} → {target} · {card}', { caster, target, card }).text;
    if (e.type === 'damage' || e.type === 'dot') return fill('{target} 受到 {amount} 点伤害', { target, amount: e.amount }).text;
    if (e.type === 'heal' || e.type === 'hot') return fill('{target} 恢复 {amount} 点生命', { target, amount: e.effective ?? e.amount }).text;
    if (e.type === 'speak') return fill('{caster}：{text}', { caster, text: e.text }).text;
    if (e.type === 'capture') return fill(e.success ? '{target}捕获成功！' : e.runeId ? '{target}挣脱了抓宠符文' : '{target}挣脱了晶球', { target }).text;
    if (e.type === 'pass') return fill('{caster} 跳过本回合', { caster }).text;
    if (e.type === 'hanzi_buff') return `${caster} · ${e.description}`;
    if (e.type === 'fizzle') {
        if(e.reason==='dispel')return fill('{caster} 的 {card} 被驱散打断', {caster,card:card||tr('魔法')}).text;
        if(Number.isFinite(e.accuracy))return fill('{caster} 的 {card} 施法失误（命中 {accuracy}%），未消耗魔力', {caster,card:card||tr('魔法'),accuracy:Math.round(e.accuracy*100)/100}).text;
        return fill('{caster} 的魔法失误了', { caster }).text;
    }
    return '';
}

export function setCastAnnouncement(battleRoot, text, trigger = '') {
    const banner = battleRoot?.querySelector?.('#cast-announcement') || (typeof document !== 'undefined' ? document.getElementById('cast-announcement') : null);
    if (!banner) return;
    // Keep the receipt visible through the rest of the cast sequence.
    // The normal round repaint clears it, without inserting a delay.
    if (trigger) banner.append(el('span', 'trap-receipt', trigger));
    else if (banner.childElementCount) banner.replaceChildren(text, ...banner.children);
    else banner.textContent = text;
}

export function syncBattleFrame({ battleRoot, renderer, battle, save, content, now, presentation, speechEvent, localActive, openRingOverlay = null }) {
    const canvas = battleRoot?.querySelector?.('#battle-canvas') || (typeof document !== 'undefined' ? document.getElementById('battle-canvas') : null);
    if (localActive) {
        for (const half of battleRoot?.querySelectorAll?.('.local-battle-shared,.local-battle-half') || []) {
            updateBattleRoster(half.battleStatusEntries, presentation);
        }
    } else if (battleRoot) {
        updateBattleRoster(battleRoot.battleStatusEntries, presentation);
    }
    if (canvas && renderer) {
        canvas.battlePositions = renderer.renderBattle(canvas, battle, save, now, presentation, openRingOverlay);
        updateBattlePetHint(battleRoot, battle, save, content, canvas);
        updateBattleSpeech(battleRoot, battle, canvas, now, speechEvent, openRingOverlay?.squadLine);
    }
    return canvas;
}
