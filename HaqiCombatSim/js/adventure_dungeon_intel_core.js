import {dungeonProgress} from './adventure_city_dungeon_world_core.js';

// Small, read-only previews keep the startup index and loaded encounters aligned.
export function arenaEnemySummary(arena,monsters=null){
    const ids=arena.monsterIds||arena.slots?.filter(Boolean)||[];
    const units=monsters?ids.map(id=>monsters[id]).filter(Boolean):[];
    if(!units.length)return arena.enemySummary||null;
    const levels=units.map(unit=>unit.level).filter(level=>Number.isFinite(level)&&level>=1);
    if(!levels.length)return null;
    return {minLevel:Math.min(...levels),maxLevel:Math.max(...levels),count:units.length,levels,firstHp:units[0].hp};
}

export function dungeonChallengeIntel(dungeon,save={}){
    const arenas=(dungeon.arenas||[]).filter(arena=>!arena.blocked?.length);
    if(dungeon.kind==='tower'){
        const cleared=new Set(dungeonProgress(save)[dungeon.id]?.cleared||[]);
        let floor=0;
        while(floor<arenas.length&&cleared.has(arenas[floor].id))floor++;
        const record=save.towerRecords?.[dungeon.id]?.floor;
        if(Number.isInteger(record)&&record>=0)floor=Math.max(floor,record);
        floor=Math.min(floor,arenas.length-1);
        const summary=arenas[floor]?.enemySummary;
        return summary?{...summary,floor:floor+1}:null;
    }
    const summaries=arenas.map(arena=>arena.enemySummary).filter(Boolean);
    return summaries.length?{minLevel:Math.min(...summaries.map(row=>row.minLevel)),maxLevel:Math.max(...summaries.map(row=>row.maxLevel)),count:Math.max(...summaries.map(row=>row.count))}:null;
}

export function dungeonChallengeLevel(dungeon,save={}){
    return Math.max(dungeon.recommendedLevel||1,dungeonChallengeIntel(dungeon,save)?.maxLevel||1);
}
