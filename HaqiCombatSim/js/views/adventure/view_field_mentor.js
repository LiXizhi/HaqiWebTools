import {fieldMentorOffer} from '../../field_mentor_core.js';
import {battleUnitDisplayName} from '../../battle_unit_labels.js';
import {icon} from './view_firebird_trail.js';
import {art, button, el} from './primitives.js';
import {fill, tr} from '../../locale_runtime.js';

// A late ally or AI hint can redraw the board while the player is reading.
// Remember only the current preview, never an automatically committed cast.
const previews = new WeakMap();

// Paid and free tactics may target the same enemy. Keep the actual spell
// in the preview so a late redraw cannot switch a choice on the player.
function puppetPrompt(battle, npc, assets, moves, commit) {
    const {turn} = battle;
    const title = el('strong', '');
    const tip = el('span', '');
    const actions = el('div', 'field-actions');
    const prompt = el('aside', 'field-mentor puppet-tactics',
        art(assets,npc.portrait,42,42), el('div','field-tip',title,tip), actions);
    const who = unit => unit === battle.sides.near[0] ? tr('自己') : battleUnitDisplayName(battle,unit);
    const shield = moves.find(m => m.target.side === 'near');
    const spark = moves.find(m => m.key === 'Fire_SingleAttack_Level0_45');
    let cue = tr('留魔给下一手，还是现在抢攻？');
    if (shield) cue = fill('重击将至，护住{ally}？',{ally:who(shield.target)}).text;
    else if (spark && moves.length === 1) cue = tr('先用我的小火球，留住魔力！');
    else if (!spark && battle.fieldCast?.turn === turn - 1 && battle.fieldCast.key === 'Fire_SingleAttack_Level0_45') {
        cue = tr('刚用过小火球，换一招吧。');
    }
    const labels = moves.map(move => {
        const b = button('', () => preview(move, true), 'primary');
        b.dataset.mentor = String(move.id);
        b.dataset.move = move.key;
        b.dataset.school = move.card.spellSchool;
        const cost = fill('{cost} 魔力', {cost:move.card.pipcost}).text;
        b.append(el('span','',move.action),el('small','',cost));
        return b;
    });
    function menu(backFrom) {
        previews.delete(battle);
        prompt.classList.remove('choosing-target');
        title.textContent = tr(npc.name);
        tip.textContent = cue;
        actions.replaceChildren(...labels);
        if (backFrom) labels[moves.indexOf(backFrom)].focus({preventScroll:true});
    }
    function preview(move, focus) {
        const {id, target, card, key, action} = move;
        previews.set(battle, {id,turn,targetId:target.id,key});
        prompt.classList.add('choosing-target');
        const ward = battle.resolved.wards?.[card.params.wards];
        title.textContent = fill('{move} · {cost} 魔力 · 一回合',{move:tr(action),cost:card.pipcost}).text;
        if (ward) {
            tip.textContent = ward.boost_damage < 0
                ? fill('护住{ally}，下次受伤减 {value}%。',{ally:who(target),value:-ward.boost_damage}).text
                : fill('下一击加 {value}%，队友也能触发。',{value:ward.boost_damage}).text;
        } else {
            tip.textContent = fill('攻击{target}，基础伤害 {value}。',{target:who(target),value:card.params.damage_min}).text;
        }
        const confirm = button('用这招', () => {
            if (previews.get(battle)?.key !== key) return;
            previews.delete(battle);
            commit(id, turn, target.id, key);
        }, 'primary');
        actions.replaceChildren(confirm, button('算了', () => menu(move), 'secondary'));
        if (focus) confirm.focus({preventScroll:true});
    }
    const open = previews.get(battle);
    const chosen = moves.find(m => open?.turn === turn && open.id === m.id &&
        open.key === m.key && open.targetId === m.target.id);
    if (chosen) preview(chosen, false);
    else menu();
    return prompt;
}

export function fieldMentorPrompt(model, cb) {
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
    if (offer.moves) return puppetPrompt(battle, npc, assets, offer.moves, cb.borrow);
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
