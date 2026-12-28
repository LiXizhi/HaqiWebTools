// Versioned cloud envelopes. No SDK, storage, clock or network in chapter rules.
import { createAdventure, parseSave } from './adventure_core.js';
import { restorePveBattle } from './combat_pve_core.js';

export const CLOUD_VERSION = 1;
const requireValue = (ok, message) => { if (!ok) throw new Error(message); };
export function checkedProgress(raw, content, dataset) {
    if (typeof raw === 'string') requireValue(raw.length <= 1024 * 1024, '存档文件过大');
    const parsed = parseSave(raw, content);
    // Only the game's known fields travel to the cloud; SDK state never enters a save.
    // These optional fields are validated by parseSave but do not exist until
    // the first online tick/claim. Keep them across role reloads and cloud sync.
    // 'magicStarFollow', 'mountHidden' and 'petMeetings' stay in the device's IndexedDB
    // runtime record. They are listed here only so role reloads keep them;
    // durableSave() removes them before every durable or cloud write, so they never
    // leave the device. Ordinary pet meetings are not long-term memories.
    const keys=[...Object.keys(createAdventure(content)),'towerRecords','dungeonMode','petFoodSlots','headId','bodyId','customHead','magicStarClaims','languageSpeechClaims','languageTreeClaims','checkin','fishingRecords','magicStarFollow','mountHidden','petMeetings','dungeonExploration','coopRun','socialActivity','socialPvpRecords','socialChallenges','relationshipEvents','petInstanceVersion','petOwnerId','petWorld','petFileRefs','petPages'];
    keys.push('timeScrollProgress','timeScrollRuntime','hanzi','hanziSeal','hanziStoryExplore','fishingBounties','gatherPantry','campfireBuff','campfireCookedCount','trilogyExplore','earthTimeClaims','dailyBounties','equippedHonor','earthProgress','earthCityProgress','earthReturn','cityReturnStack','cityFallback','openingJourney','tacticsTraining','tacticsChallenges','tacticsRecord','dungeonChallengeRecords','forestCommission','sparkRescue','islandPuzzles','towerRunBlessings','battleSpeed');
    keys.push('economyLedger','forgeCommission','hunt','campPartner','firebirdRescue','wildlife');
    const save = Object.fromEntries(keys.filter(key=>parsed[key]!==undefined).map(key => [key, parsed[key]]));
    const battle = save.pendingEncounter ? restorePveBattle(dataset, content, save.pendingEncounter) : null;
    for(const rune of save.pendingEncounter?.runes||[]){
        const pending=save.pendingEncounter,used=battle.runeUsed[rune.itemId]||0;
        const stock=save.inventory[rune.itemId]||0;
        requireValue(pending.deferredRuneSettlement ? stock===rune.count : stock>=rune.count-used&&stock<=rune.count,'符文库存与战斗重演不一致');
        requireValue(pending.runeUsed ? (pending.runeUsed[rune.itemId]||0)===used : stock===rune.count-used,'符文消耗与战斗重演不一致');
    }
    return { save, battle };
}
export function makeCloudSnapshot(save, content, dataset, updatedAt, id) {
    requireValue(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(updatedAt) && Number.isFinite(Date.parse(updatedAt)), '云端时间无效');
    requireValue(/^[a-f0-9-]{16,64}$/.test(id), '云端记录编号无效');
    return { schemaVersion: CLOUD_VERSION, app: 'HaqiAdventure', id, updatedAt, save: checkedProgress(save, content, dataset).save };
}
export function parseCloudSnapshot(raw, content, dataset) {
    requireValue(typeof raw === 'string' ? raw.length <= 1024 * 1024 : raw && typeof raw === 'object' && !Array.isArray(raw), '云端记录无法读取或文件过大');
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    requireValue(value?.schemaVersion === CLOUD_VERSION && value.app === 'HaqiAdventure', '云端记录版本不兼容');
    const snapshot = makeCloudSnapshot(value.save, content, dataset, value.updatedAt, value.id);
    return { snapshot, ...checkedProgress(snapshot.save, content, dataset) };
}
export function snapshotPath(snapshot) {
    return `checkpoints/${snapshot.updatedAt.replace(/[-:.]/g, '')}_${snapshot.id}.json`;
}
export function checkpointPaths(listing) {
    return [...new Set(String(listing).split('\n').map(x => x.trim()).filter(x => /^\d{8}T\d{9}Z_[a-f0-9-]{16,64}\.json$/.test(x)))].sort().reverse().slice(0, 30).map(x => `checkpoints/${x}`);
}
