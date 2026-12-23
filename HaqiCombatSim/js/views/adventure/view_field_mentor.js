import {crabStrike} from '../../crab_finish_core.js';
import {fieldMentorOffer} from '../../field_mentor_core.js';
import {battleUnitDisplayName} from '../../battle_unit_labels.js';
import {fireTrapInHand, puppetMoveEffect, puppetTrap, trapChoiceCue, trapMatchLabels} from '../../adventure/presenters/puppet_tactics.js';
import {icon} from './view_firebird_trail.js';
import {art, button, el} from './primitives.js';
import {fill, tr} from '../../locale_runtime.js';

// Share the mentor's reserved space above the hand, without creating a loan.
export function crabStrikePrompt(model, cb, hand) {
    const {battle, assets} = model;
    if (!cb.strikeCrab || model.animating || model.selected || model.openRingUi?.humanPilot || model.localDuo) return null;
    const hit = crabStrike(battle, hand);
    if (!hit) return null;
    const {turn} = battle;
    const {target, min, max, cost} = hit;
    const card = assets.dataset.cards[hit.hand.key];
    const label = fill('{foe}剩{hp}血', {foe:battleUnitDisplayName(battle, target), hp:target.hp}).text;
    const range = min === max ? min : min+'–'+max;
    const detail = fill('牌面直伤 {range} · {cost}魔', {range, cost}).text;
    const action = fill('施放{spell}', {spell:tr(card.name)}).text;
    const cast = button(action, () => {
        if (cast.isConnected) cb.strikeCrab(turn, hit.hand, target.id);
    }, 'primary');
    cast.dataset.crabStrike = hit.hand.seq;
    cast.setAttribute('aria-label', [action, label, detail].join(' · '));
    const panel = el('aside','field-mentor crab-strike',
        el('div','field-tip',el('strong','',label),el('span','',detail)),
        el('div','field-actions',cast));
    panel.dataset.school = battle.resolved.cards[hit.hand.key].spellSchool;
    return panel;
}

// A late ally or AI hint can redraw the board while the player is reading.
// Remember only the current preview, never an automatically committed cast.
const previews = new WeakMap();

// Switch from a real hand card to the mentor's preview without casting.
// Returning to the hand goes through its normal select callback and sequence.
export function showTrapComparison(instruction, fire, shared, battle, reselect) {
    const {turn} = battle;
    const {id, key, target} = shared;
    const trap = puppetTrap(battle, shared.card.params.wards);
    const view = button([
        el('strong', '', fill('改看{name}', {name:trap.name}).text),
        el('span', '', trap.trigger),
    ], () => {
        if (!view.isConnected || battle.turn !== turn || battle.finished) return;
        const live = fieldMentorOffer(battle, target.id, key);
        if (live?.id !== id || live.target.id !== target.id) return;
        previews.set(battle, {id, turn, targetId:target.id, key});
        reselect();
    }, 'primary trap-switch');
    view.dataset.compareTrap = 'shared';
    view.title = trap.detail;
    view.setAttribute('aria-description', trap.detail);
    delete instruction.dataset.zh;
    instruction.removeAttribute('role');
    instruction.classList.add('trap-comparison');
    instruction.replaceChildren(
        el('span', 'trap-current', el('strong', '', fire.name), el('span', '', fire.trigger)), view);
    instruction.title = fire.lesson;
}

// Paid and free tactics may target the same enemy. Keep the actual spell
// in the preview so a late redraw cannot switch a choice on the player.
function puppetPrompt(battle, npc, assets, moves, cb, fireCard) {
    const {turn} = battle;
    const title = el('strong', '');
    const tip = el('span', '');
    const actions = el('div', 'field-actions');
    const controls = el('div', 'puppet-confirm');
    const prompt = el('aside', 'field-mentor puppet-tactics',
        art(assets,npc.portrait,36,36), el('div','field-tip',title,tip), controls, actions);
    prompt.querySelector('.field-tip').setAttribute('aria-live','polite');
    const who = unit => unit === battle.sides.near[0] ? tr('自己') : battleUnitDisplayName(battle,unit);
    const shield = moves.find(m => m.target.side === 'near');
    const spark = moves.find(m => m.key === 'Fire_SingleAttack_Level0_45');
    const sharedTrap = fireCard && moves.find(m => m.key === 'Death_GlobalDamageTrap');
    if (sharedTrap) prompt.classList.add('has-trap-choice');
    let cue = tr('点招式看详情，可直接换招。');
    if (shield) cue = fill('重击将至，护住{ally}？',{ally:who(shield.target)}).text;
    else if (sharedTrap) cue = trapChoiceCue(battle, sharedTrap.target);
    else if (spark && moves.length === 1) cue = tr('先用我的小火球，留住魔力！');
    else if (!spark && battle.fieldCast?.turn === turn - 1 && battle.fieldCast.key === 'Fire_SingleAttack_Level0_45') {
        cue = tr('刚用过小火球，换一招吧。');
    }
    const labels = moves.map(move => {
        const b = button('', () => preview(move, true), 'primary');
        b.dataset.mentor = String(move.id);
        b.dataset.move = move.key;
        b.dataset.school = move.card.spellSchool;
        const effect = puppetMoveEffect(battle, move.card);
        const cost = fill('{cost}魔·{effect}', {cost:move.card.pipcost, effect}).text;
        b.append(el('span','',move.action),el('small','',cost));
        return b;
    });
    const examples = sharedTrap ? trapMatchLabels(battle, sharedTrap.target) : [];
    if (sharedTrap) {
        // The orange option selects the real card. It does not borrow
        // a second spell, skip its targeting step or use a stale hand.
        const card = battle.resolved.cards[fireCard.key];
        const fire = fireTrapInHand(battle);
        const compare = button([
            el('span','',fire.name),
            el('small','',fill('{cost}魔·{effect}', {cost:card.pipcost, effect:fire.label}).text),
        ], () => {
            if (!compare.isConnected || battle.finished || battle.turn !== turn) return;
            previews.delete(battle);
            cb.select(fireCard);
        }, 'primary fire-option');
        compare.title = fire.lesson;
        compare.setAttribute('aria-description', fire.lesson);
        labels.forEach((b, i) => {
            if (moves[i] === sharedTrap) actions.append(compare);
            actions.append(b);
        });
    } else actions.append(...labels);
    function highlight(current) {
        labels.forEach((b, i) => b.setAttribute('aria-pressed', String(moves[i] === current)));
    }
    function menu(backFrom) {
        previews.delete(battle);
        prompt.classList.remove('choosing-target');
        title.textContent = tr(npc.name);
        tip.textContent = cue;
        if (examples.length) {
            tip.replaceChildren(el('span','trap-if',tr('若再用上手招式')),
                ...examples.map(hit => el('span', hit.fire ? 'trap-example fire-hit' : 'trap-example', hit.text)));
            tip.title = cue;
        }
        controls.replaceChildren();
        highlight(null);
        if (backFrom) labels[moves.indexOf(backFrom)].focus({preventScroll:true});
    }
    function preview(move, focus) {
        const {id, target, card, key, action} = move;
        previews.set(battle, {id,turn,targetId:target.id,key});
        prompt.classList.add('choosing-target');
        const ward = battle.resolved.wards?.[card.params.wards];
        tip.removeAttribute('title');
        title.textContent = tr(action);
        if (ward) {
            tip.textContent = ward.boost_damage < 0
                ? fill('护住{ally}，下次受伤减 {value}%。',{ally:who(target),value:-ward.boost_damage}).text
                : puppetTrap(battle, card.params.wards).detail;
        } else {
            tip.textContent = fill('攻击{target}，基础伤害 {value}。',{target:who(target),value:card.params.damage_min}).text;
        }
        const choice = previews.get(battle);
        const confirm = button('用这招', () => {
            if (previews.get(battle) !== choice || battle.turn !== turn) return;
            previews.delete(battle);
            cb.borrow(id, turn, target.id, key);
        }, 'primary');
        highlight(move);
        controls.replaceChildren(confirm, button('算了', () => menu(move), 'secondary'));
        if (focus) confirm.focus({preventScroll:true});
    }
    const open = previews.get(battle);
    const chosen = moves.find(m => open?.turn === turn && open.id === m.id &&
        open.key === m.key && open.targetId === m.target.id);
    if (chosen) preview(chosen, false);
    else menu();
    return prompt;
}

export function fieldMentorPrompt(model, cb, fireCard = null) {
    const {assets,battle,selected,animating} = model;
    const canPreview=cb.borrow && !model.localDuo && !selected && !animating && !model.openRingUi?.humanPilot;
    const offer = canPreview ? fieldMentorOffer(battle) : null;
    if (!offer) {
        previews.delete(battle);
        return null;
    }
    const {id,action,card,cue} = offer;
    let target = offer.target;
    const npc = offer.route?offer:assets.content.npcs[id], turn = battle.turn;
    if (!npc) return null;
    if (offer.moves) return puppetPrompt(battle, npc, assets, offer.moves, cb, fireCard);
    const name = el('strong','',npc.name);
    const line = el('span','',cue);
    const controls = el('div','field-actions');
    const portrait=offer.route?icon('bird'):art(assets,npc.portrait,46,46);
    const prompt = el('aside','field-mentor',portrait,el('div','field-tip',name,line),controls);
    if(offer.route)prompt.dataset.bird=offer.route;
    if(offer.chooseAlly)prompt.classList.add('phoenix-guard');
    const confirm = button(offer.chooseAlly?'举盾':offer.route?'一起上！':'用这招',()=>{
        previews.delete(battle);
        cb.borrow(id,turn,target.id);
    },'primary');
    const back = button('算了',restore,'secondary');
    const options = offer.choices ? offer.choices.map(unit=>{
        const label = fill('护住{ally}',{ally:battleUnitDisplayName(battle,unit)}).text;
        const b = button(label,()=>{target=unit;showDetails(true);},'primary shield-ally');
        return b;
    }) : [button(action,()=>showDetails(true),'primary')];
    for(const b of options)b.dataset.mentor = String(id);
    function showDetails(focus) {
        previews.set(battle,{turn,id,targetId:target.id});
        name.textContent = fill(offer.route?'合击 · {spell}':'借招 · {spell}',{spell:tr(offer.route?offer.action:offer.spellTitle||assets.dataset.cards[offer.key].name)}).text;
        line.textContent = fill('对{target}施放，消耗本回合，不花魔力。',{
            target:battle.fieldEncounter==='fire-scout'||offer.area?tr('全体敌方'):battleUnitDisplayName(battle,target),
        }).text;
        controls.replaceChildren(confirm,back);
        if(focus)confirm.focus({preventScroll:true});
    }
    function restore() {
        previews.delete(battle);
        name.textContent = tr(npc.name);
        line.textContent = tr(cue);
        controls.replaceChildren(...options);
        const index = offer.choices?.indexOf(target) ?? 0;
        options[index].focus({preventScroll:true});
    }
    const open=previews.get(battle);
    if(offer.choices)target=offer.choices.find(unit=>unit.id===open?.targetId);
    if(open?.turn===turn && open.id===id && target && open.targetId===target.id)showDetails(false);
    else {previews.delete(battle);controls.append(...options);}
    prompt.dataset.school = card.spellSchool;
    return prompt;
}
