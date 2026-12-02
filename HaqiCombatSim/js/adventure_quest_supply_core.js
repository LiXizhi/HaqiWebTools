// Quest supply is runtime availability, never saved quest progress or invented combat data.
function matchingEncounters(content, goal) {
    const ids = goal.kind === 'kill' ? [goal.id] : goal.kind === 'loot' ? goal.producers || [] : [];
    const paths = content.catalogQuests?.paths;
    if (!ids.length || !paths || !content.monsters || !Array.isArray(content.encounters)) return [];
    return content.encounters.filter(encounter => !encounter.legacyOnly &&
        (encounter.monsterIds || [encounter.monsterId]).some(id =>
            ids.includes(paths[String(content.monsters[id]?.source || '').toLowerCase()])));
}

export function catalogGoalEncounter(content, goal, zone, region, includeBlocked = false) {
    const rank = encounter => encounter.zone === zone ? 0 : encounter.zone === region ? 1 : encounter.zone?.startsWith('dungeon:') ? 3 : 2;
    return matchingEncounters(content, goal).filter(encounter => includeBlocked || !encounter.blocked?.length)
        .sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id))[0];
}

export function catalogGoalSupply(content, goal) {
    if (goal.value >= goal.count) return 'complete';
    if (goal.kind !== 'kill' && goal.kind !== 'loot') return 'other';
    const matches = matchingEncounters(content, goal);
    if (matches.some(encounter => !encounter.blocked?.length)) return 'playable';
    // An unloaded dungeon can contain another, playable source for this objective.
    if (content.dungeons?.some(dungeon => dungeon.kind !== 'city' && dungeon.loaded === false)) return 'pending';
    if (matches.length) return 'blocked';
    // Partial content and test fixtures must not masquerade as a complete catalog.
    if (!Array.isArray(content.dungeons) || !content.catalogQuests?.paths || !content.monsters || !Array.isArray(content.encounters)) return 'unknown';
    return 'missing';
}
