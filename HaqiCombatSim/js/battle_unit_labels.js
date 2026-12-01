import {tr} from './locale_runtime.js';

// Keep defeated teammates in the numbering so surviving targets retain their labels.
export function battleUnitDisplayName(battle,unit) {
    const team=battle.sides?.[unit.side]||Object.values(battle.sides||{}).find(units=>units.some(other=>other.id===unit.id))||[];
    const peers=team.filter(other=>other.name===unit.name);
    const index=peers.findIndex(other=>other.id===unit.id);
    const name=tr(unit.name);
    return peers.length>1&&index>=0?`${name} · ${index+1}`:name;
}
