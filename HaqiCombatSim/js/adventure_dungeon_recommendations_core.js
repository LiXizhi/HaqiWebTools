import {dungeonProgress} from './adventure_city_dungeon_world_core.js';
import {dungeonChallengeLevel} from './adventure_dungeon_intel_core.js';
import {dungeonTacticsProfile} from './dungeon_tactics_core.js';

const validLevel=value=>Number.isFinite(value)&&value>=1;

// Recommendations describe the existing encounters; they never scale enemies or
// change entry requirements. A strong companion must not raise a novice's list.
export function dungeonRecommendationLevel(save,social=null){
    const heroLevel=validLevel(save.level)?save.level:1;
    return Math.min(heroLevel,...[social?.localSecond,...(social?.team||[])].map(member=>member?.level).filter(validLevel));
}

export function dungeonRecommendationLineup(save,social=null){
    if(Number.isInteger(social?.lineupCount)&&social.lineupCount>0)return Math.min(4,social.lineupCount);
    if(social?.team?.length)return Math.min(4,1+social.team.length+(social.localSecond?1:0));
    return Math.min(4,1+(save.formation||[]).filter((id,index)=>id&&index!==(save.heroSlot??0)).length);
}

export function dungeonProgressState(save,dungeon){
    const run=dungeonProgress(save)[dungeon.id],ids=new Set(run?.cleared||[]);
    const cleared=dungeon.arenas.filter(arena=>ids.has(arena.id)).length;
    const complete=dungeon.arenas.length>0&&cleared===dungeon.arenas.length;
    return {cleared,complete,inProgress:!!run&&!complete};
}

// An earned next floor may be a small step up, never a shortcut into a
// high-level tower. Keep its actual level visible and leave the enemies intact.
export function dungeonContinuationChallenge(dungeon,save,social=null){
    const level=dungeonRecommendationLevel(save,social),progress=dungeonProgressState(save,dungeon);
    return dungeon.kind==='tower'&&progress.inProgress&&progress.cleared>0
        &&validLevel(dungeon.recommendedLevel)&&dungeon.recommendedLevel<=level
        &&dungeonChallengeLevel(dungeon,save)===level+1;
}

export function dungeonList({content,save,social=null,filter='recommended'}){
    const level=dungeonRecommendationLevel(save,social);
    const lineup=dungeonRecommendationLineup(save,social);
    const grouped=!!(social?.team?.length||social?.pickingDungeon);
    const rows=(content.dungeons||[])
        .filter(d=>d.kind!=='city'&&d.playable&&!/Instance_Test/i.test(d.id))
        .filter(d=>!(grouped||filter==='recommended')||d.arenas.length>0&&d.arenas.every(a=>!a.blocked?.length))
        .filter(d=>filter!=='recommended'||d.kind!=='elite'||dungeonTacticsProfile(d)?.companionSlots||!(d.partySize>lineup))
        .filter(d=>filter==='island'?d.island===(save.dungeonReturn?.zone||save.zone):filter==='tower'?d.kind==='tower':filter==='elite'?d.kind==='elite':true)
        .filter(d=>filter==='recommended'?validLevel(d.recommendedLevel)&&(dungeonChallengeLevel(d,save)<=level||dungeonContinuationChallenge(d,save,social)):filter==='progress'?dungeonProgressState(save,d).inProgress:true);
    if(filter!=='recommended')return rows.sort((a,b)=>dungeonChallengeLevel(a,save)-dungeonChallengeLevel(b,save));

    const nearby=Math.max(1,...rows.map(d=>dungeonChallengeLevel(d,save)))-5;
    const island=save.dungeonReturn?.zone||save.zone;
    return rows.sort((a,b)=>{
        const pa=dungeonProgressState(save,a),pb=dungeonProgressState(save,b);
        return Number(pb.inProgress)-Number(pa.inProgress)
            ||Number(dungeonChallengeLevel(b,save)>=nearby)-Number(dungeonChallengeLevel(a,save)>=nearby)
            ||Number(pa.complete)-Number(pb.complete)
            ||dungeonChallengeLevel(b,save)-dungeonChallengeLevel(a,save)
            ||Number(b.island===island)-Number(a.island===island)
            ||a.id.localeCompare(b.id);
    });
}
