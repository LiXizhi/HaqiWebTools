import {tr} from './locale_runtime.js';
import {battleUnitDisplayName as unitDisplayName} from './battle_unit_labels_core.js';

// Keep defeated teammates in the numbering so surviving targets retain their labels.
export function battleUnitDisplayName(battle,unit) {
    return unitDisplayName(battle,unit,tr);
}
