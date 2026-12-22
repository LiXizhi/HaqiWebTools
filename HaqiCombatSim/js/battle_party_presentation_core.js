// These are presentation decisions only. Keep the entire ordered stream of
// casts, impacts, statuses, heals and KOs for the game and live spectators.
export function partyPresentation(battle) {
    // Wild elites publish an intent just like a challenge. The dedicated
    // challenge with the same id also has tacticsField and keeps its clock.
    return battle?.mode==='pve' && !battle.redMushroom && !battle.tacticsField &&
        (!battle.tacticalEncounter || battle.tacticalEncounter.id==='elite') &&
        (battle.sides.near.length>1 || battle.sides.far.length>1);
}

// A session-local memory of spells actually seen on this island. Annotate
// presentation copies only, never events in the journal, RNG or decisions.
export function createJourneyPlayback(){
    let role;
    const seen=new Set();
    return (save,epoch,battle,events)=>{
        if(epoch!==role||save?.zone!=='fire'){seen.clear();role=epoch;}
        const exam=save?.zone==='camp'&&battle?.examOpening&&battle.fieldEncounter==='death-scout';
        if((!exam&&save?.zone!=='fire')||save.openingJourney?.version!==1||save.coopRun||
           battle.localHumans||battle.localHumanIds?.length||!partyPresentation(battle))return events;
        // Count distinct actors, not hits. A single area spell and its
        // reflected projectiles must not turn into a party sequence.
        const actors=new Set(events.filter(e=>e.type==='cast'&&e.caster&&
            e.sourceType!=='reflection'&&e.label!=='reflection').map(e=>e.caster));
        const chain=actors.size>=3;
        const stage=exam?'exam':save.quests?.[62109]?.claimed?'late':null;
        const brisk=chain||!!stage;
        const hero=battle.sides.near[0].id;
        return events.map(e=>{
            // A new summon, a loan, a language cast or a finishing blow
            // deserves its own shot. Use the wide party shot for familiar
            // attacks so that the next ally can act without a second zoom.
            const playerCast=e.caster===hero&&e.type==='cast'&&e.card&&!e.enchanted&&!e.wordCardId&&
                e.sourceType!=='reflection'&&e.label!=='reflection';
            const loan=playerCast&&battle.fieldCast?.turn===e.turn&&battle.fieldCast?.key===e.card;
            const own=playerCast&&!loan;
            // Only the repeatable emergency spark uses the familiar shot.
            // Other island loans retain their own choreography.
            const spark=loan&&battle.islandScene==='puppet'&&(battle.angusHelpVersion===1||
                (battle.angusHelpVersion===2&&e.card==='Fire_SingleAttack_Level0_45'));
            const familiarArc=!!((own||spark)&&seen.has(e.card)&&!battle.finished&&
                battle.sides.far.some(u=>u.id===e.target));
            if(own||spark)seen.add(e.card);
            if(!brisk)return e;
            const beat={...e,islandBeat:true,partyChain:chain,familiarArc};
            if(stage){
                beat.journeyStage=stage;
                // Use the original camera and summon sequence for reveals.
                // Other mentors and the story combination spells keep their clocks.
                if(own||spark||(exam&&loan))beat.playerShot=true;
            }
            return beat;
        });
    };
}

// Keep rare casts with extra choreography in their original shot.
export function relayCast(battle,event,spec) {
    return event.type==='cast' && !!spec && (event.caster!==battle.sides.near[0].id||event.familiarArc===true) &&
        !battle.localHumans?.[event.caster] && !event.wordCardId && !event.enchanted &&
        event.sourceType!=='reflection' && event.label!=='reflection' &&
        spec.choreography?.placement!=='field' && spec.kind!=='environment';
}

export function partyEventDuration(event,base,relay,hp,reduced,next) {
    const compact=!!event.journeyStage;
    switch(event.type){
    case 'cast':
        if(compact&&relay){
            const familiar=event.repeatTacticalCast;
            return Math.min(base,event.familiarArc?(reduced?440:familiar?580:680):familiar?300:340);
        }
        if(event.playerShot)return Math.min(base,event.journeyStage==='exam'?1650:1500);
        if(relay&&event.familiarArc)return Math.min(base,reduced?440:event.partyChain?840:980);
        if(relay&&event.partyChain)return Math.min(base,reduced||event.repeatTacticalCast?360:400);
        if(relay&&event.islandBeat)return Math.min(base,reduced||event.repeatTacticalCast?360:420);
        if(relay)return Math.min(base,reduced?440:event.repeatTacticalCast?460:580);
        return base;
    case 'ally_join': return event.islandBeat?Math.min(base,compact?280:380):base;
    case 'tactic_charge': case 'tactic_block': case 'tactic_shield_break':
        // These describe an impact already on screen. The overhead effects
        // and floating numbers persist across the next actor's wind-up.
        if(compact)return Math.min(base,120);
        if(event.partyChain)return Math.min(base,160);
        return event.islandBeat?Math.min(base,260):base;
    case 'tactic_counter_window': case 'tactic_prepare_guard':
        return event.islandBeat?Math.min(base,compact?210:260):base;
    case 'movearrow': return Math.min(base,35);
    case 'speak': case 'status': return 0;
    case 'pass': return 110;
    case 'damage': case 'dot':
        // Multi-target impacts share a wind-up. Preserve hit order and HP
        // snapshots but leave their floating numbers on screen together.
        if(next?.type==='damage'&&next.caster===event.caster&&next.card===event.card&&next.target!==event.target)return 30;
        if(compact)return hp<=0?240:70;
        if(event.partyChain)return hp<=0?240:85;
        return hp<=0 ? 300 : 105;
    case 'heal': case 'hot': return compact?110:130;
    default: return base;
    }
}

// Let the numbers finish rising while the next actor starts. Track them
// on the transient presentation, never the save or combat event itself.
export function partyAmounts(animation,event,entering,now) {
    const rows=(animation.amounts||[]).filter(row=>now-row.start<850);
    if(entering && ['damage','heal','dot','hot'].includes(event.type)){
        rows.push({target:event.target, amount:event.amount, heal:event.type==='heal'||event.type==='hot',
            critical:event.mark==='c',start:now});
    }
    animation.amounts=rows;
    return rows;
}
