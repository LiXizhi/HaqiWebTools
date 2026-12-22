// Participant order is fixed for a game. The second round reverses both
// directions. Spectators must not see any player's private cue.
export function partyRoute(party) {
    const {members,phase,round,me}=party||{};
    if (phase!=='play' || ![1,2].includes(round) || !Number.isInteger(me)
        || !Array.isArray(members) || members.length<3 || me<0 || me>=members.length) {
        return {to:null,from:null};
    }
    const direction=round===1?1:-1,n=members.length;
    return {to:members[(me+direction+n)%n],from:members[(me-direction+n)%n]};
}

export function partyReady(party) {
    const members=party?.members;
    return Array.isArray(members) && members.length>=3 && members.length<=10
        && members.filter(m=>m.owner===true).length===2 && members.some(m=>m.owner===false);
}
