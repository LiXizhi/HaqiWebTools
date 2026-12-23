import {fieldSpellTitle} from '../../field_mentor_core.js';
import {partyImpact} from '../../battle_party_presentation_core.js';
import {battleUnitDisplayName} from '../../battle_unit_labels.js';
import {tr} from '../../locale_runtime.js';

function nameOf(battle,id) {
    const actor=battle.unitsById[id];
    if(!actor)return '';
    return actor===battle.sides.near[0]&&!battle.localHumans ? tr('你') : battleUnitDisplayName(battle,actor);
}

export function signedImpact(hit) {
    return (hit.amount===0?'':hit.heal?'+':'−')+hit.amount;
}

export function impactSource(battle,hit) {
    if(hit.reflected)return tr('反弹伤害');
    if(hit.periodic)return tr(hit.heal?'持续治疗':'持续伤害');
    return nameOf(battle,hit.caster);
}

// Last enemy struck for the collapsed line. The expanded log keeps every
// target, including downed helpers, over-healing and resisted hits, in order.
export function partyHitReport(battle,cards) {
    if(!battle.finished||!battle.islandScene||battle.localHumans)return null;
    const rows=[];
    const bird=battle.firebirdSupport || battle.fieldCast?.mentorId==='rescue:echo';
    for(const event of battle.events){
        const hit=partyImpact(event);
        if(!hit||!battle.unitsById[hit.target])continue;
        const labels=[nameOf(battle,hit.caster)];
        const spell=bird && !event.wordCardText && fieldSpellTitle(battle,event);
        if(spell)labels.push(tr(spell));
        if(hit.periodic||hit.reflected)labels.push(impactSource(battle,hit));
        else if(!spell&&cards[hit.card]?.name)labels.push(tr(cards[hit.card].name));
        if(hit.critical)labels.push(tr('暴击'));
        rows.push({...hit,source:labels.filter(Boolean).join(' · '),name:nameOf(battle,hit.target),value:signedImpact(hit)});
    }
    const last=rows.findLast(r=>!r.heal&&battle.unitsById[r.target].side==='far');
    if(!last||rows.length<2)return null;
    const hits=rows.filter(r=>r.turn===last.turn&&r.target===last.target&&!r.heal);
    const aid=rows.findLast(r=>r.turn===last.turn && r.heal && r.amount>0 && r.target===battle.sides.near[0].id);
    const recovery=aid ? impactSource(battle,aid)+' '+aid.value : '';
    return {rows,last,values:hits.map(r=>r.value),recovery};
}
