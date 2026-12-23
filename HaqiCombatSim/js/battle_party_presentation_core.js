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
        const scout=save?.zone==='camp'&&battle?.openingCooperationVersion===1&&
            (battle.fieldEncounter==='storm-scout'||battle.fieldEncounter==='life-scout');
        if((!exam&&!scout&&save?.zone!=='fire')||save.openingJourney?.version!==1||save.coopRun||
           battle.localHumans||battle.localHumanIds?.length||!partyPresentation(battle))return events;
        // Count distinct actors, not hits. A single area spell and its
        // reflected projectiles must not turn into a party sequence.
        const actors=new Set(events.filter(e=>e.type==='cast'&&e.caster&&
            e.sourceType!=='reflection'&&e.label!=='reflection').map(e=>e.caster));
        const chain=actors.size>=3;
        const hero=battle.sides.near[0].id;
        const playerCast=e=>e.caster===hero&&e.type==='cast'&&e.card&&!e.enchanted&&!e.wordCardId&&
            e.sourceType!=='reflection'&&e.label!=='reflection';
        const borrowed=e=>battle.fieldCast?.turn===e.turn&&battle.fieldCast?.key===e.card;
        // Keep the Life scout's first-aid lesson intact. Only use the
        // shorter handoff when the player leads a multi-actor attack.
        if(scout){
            if(actors.size<2)return events;
            if(battle.fieldEncounter==='life-scout'&&(!chain||!events.some(e=>
                playerCast(e)&&!borrowed(e)&&battle.sides.far.some(u=>u.id===e.target))))return events;
        }
        // These two early rings precede 62109. Multiple hits on the
        // three crabs alone do not qualify as three distinct casters.
        // A third actor's failed cast also takes a full beat. Keep its
        // failure message intact and shorten the two successful casts.
        // A clean-up turn can end before anyone else acts. Only a won
        // fight with a real hostile hit qualifies, never a pass or retreat.
        const closing=battle.finished&&battle.winner==='near'&&events.some(e=>
            e.type==='damage'&&e.amount>0&&battle.sides.far.some(u=>u.id===e.target));
        const crabs=(battle.islandScene==='claw'||battle.islandScene==='swarm') &&
            (chain||closing||actors.size===2&&events.some(e=>e.type==='fizzle'&&e.caster&&!actors.has(e.caster)&&
                e.sourceType!=='reflection'&&e.label!=='reflection'));
        // The shell's first round teaches how to spend its ward. On a
        // later winning strike, a pet can finish before a newly arrived
        // ally gets a turn. The arrival is not another cast.
        const shell=battle.islandScene==='shell'&&closing&&events.some(e=>
            playerCast(e)&&e.turn>1&&!borrowed(e)&&battle.sides.far.some(u=>u.id===e.target));
        const stage=scout?'scout':exam?'exam':shell?'shell':crabs?'crabs':save.quests?.[62109]?.claimed?'late':null;
        const brisk=chain||!!stage;
        // A round can end on a partner's hit. Keep the finishing shot for
        // the actor who actually landed it, not every player cast that turn.
        const sequence=(stage==='late'||crabs||shell)&&actors.size>=2&&
            battle.islandScene!=='chief'&&battle.islandScene!=='shadow';
        const lastHit=sequence&&battle.finished&&events.findLast(e=>
            e.type==='damage'&&e.amount>0&&battle.sides.far.some(u=>u.id===e.target));
        const partnerFinish=lastHit&&battle.sides.near.some(u=>u.id===lastHit.caster&&u.id!==hero);
        return events.map(e=>{
            // A new summon, a loan, a language cast or a finishing blow
            // deserves its own shot. Use the wide party shot for familiar
            // attacks so that the next ally can act without a second zoom.
            const player=playerCast(e);
            const loan=player&&borrowed(e);
            const own=player&&!loan;
            // Only the repeatable emergency spark uses the familiar shot.
            // Other island loans retain their own choreography.
            const spark=loan&&battle.islandScene==='puppet'&&(battle.angusHelpVersion===1||
                (battle.angusHelpVersion===2&&e.card==='Fire_SingleAttack_Level0_45'));
            const familiarArc=!!((own||spark)&&seen.has(e.card)&&(!battle.finished||partnerFinish)&&
                battle.sides.far.some(u=>u.id===e.target));
            if(!scout&&(own||spark))seen.add(e.card);
            if(!brisk)return e;
            const beat={...e,islandBeat:true,partyChain:chain,familiarArc};
            if(stage){
                beat.journeyStage=stage;
                // Use the original camera and summon sequence for reveals.
                // Other mentors and the story combination spells keep their clocks.
                if(own||spark||(exam&&loan))beat.playerShot=true;
                if(closing&&own&&!sequence&&stage==='crabs')beat.crabFinish=true;
                if(sequence){
                    beat.islandSequence=true;
                    // Only shorten the two kinds of island assistance. Keep
                    // bespoke lessons, echoes and combination spells intact.
                    if(loan&&((battle.firebirdSupport&&battle.fieldCast.mentorId===battle.firebirdSupport)||
                        (battle.islandScene==='puppet'&&battle.angusHelpVersion===2)))beat.playerShot=true;
                }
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
        if(event.journeyStage==='scout'){
            // Keep the first reveal readable. A teammate's follow-up also
            // leaves time to see the scout charging or landing its heavy hit.
            if(relay)return Math.min(base,event.repeatTacticalCast?340:400);
            if(event.playerShot)return Math.min(base,event.partyChain?1380:1520);
        }
        if(event.journeyStage==='shell'&&event.playerShot&&!relay){
            // Keep the actual boulder and the last impact in the shot.
            return Math.min(base,event.islandSequence?1200:1080);
        }
        if(event.journeyStage==='crabs'&&event.playerShot&&!relay){
            // Leave room for the first meteor / boulder. The mentor's
            // area lesson, words and reflections do not carry playerShot.
            return Math.min(base,event.crabFinish?1080:event.partyChain?1150:1320);
        }
        if(event.journeyStage==='late'&&event.islandSequence){
            // Once the camp and early-island lessons are over, let the next
            // actor start while the previous amount is still floating.
            if(relay&&event.familiarArc)return Math.min(base,reduced?310:event.repeatTacticalCast?330:370);
            if(relay)return Math.min(base,event.repeatTacticalCast?210:240);
            if(event.playerShot)return Math.min(base,event.partyChain?830:940);
        }
        if(event.islandSequence){
            // Keep a full wind-up for the lead and an identifiable arc for
            // each ally. Repeated supports need less time than a new spell.
            if(relay&&event.familiarArc)return Math.min(base,reduced?400:event.repeatTacticalCast?440:510);
            if(relay)return Math.min(base,event.repeatTacticalCast?260:300);
            if(event.playerShot)return Math.min(base,event.partyChain?1080:1200);
        }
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
    case 'ally_join':
        if(event.journeyStage==='crabs')return Math.min(base,320);
        return event.islandBeat?Math.min(base,event.islandSequence?190:compact?280:380):base;
    case 'tactic_charge': case 'tactic_block': case 'tactic_shield_break':
        // These describe an impact already on screen. The overhead effects
        // and floating numbers persist across the next actor's wind-up.
        if(compact)return Math.min(base,event.islandSequence?80:120);
        if(event.partyChain)return Math.min(base,160);
        return event.islandBeat?Math.min(base,260):base;
    case 'tactic_counter_window': case 'tactic_prepare_guard':
        return event.islandBeat?Math.min(base,compact?210:260):base;
    case 'movearrow': return Math.min(base,35);
    case 'speak': case 'status': return 0;
    case 'pass': return event.islandSequence?65:110;
    case 'damage': case 'dot':
        // Multi-target impacts share a wind-up. Preserve hit order and HP
        // snapshots but leave their floating numbers on screen together.
        if(next?.type==='damage'&&next.caster===event.caster&&next.card===event.card&&next.target!==event.target)return 30;
        if(compact)return hp<=0?240:event.islandSequence?45:70;
        if(event.partyChain)return hp<=0?240:85;
        return hp<=0 ? 300 : 105;
    case 'heal': case 'hot': return event.islandSequence?85:compact?110:130;
    default: return base;
    }
}

// Both the live badges and the result use confirmed impacts. A heal
// may have rolled for more than the missing HP, and ticks keep their source.
export const PARTY_AMOUNT_MS=1350;
export function partyImpact(event) {
    if(!['damage','heal','dot','hot'].includes(event.type))return null;
    const heal=event.type==='heal'||event.type==='hot';
    return {
        target:event.target, caster:event.caster, turn:event.turn, card:event.card,
        amount:heal&&Number.isFinite(event.effective)?event.effective:event.amount,
        critical:event.mark==='c', heal, reflected:event.label==='reflection',
        periodic:!!event.periodic||event.type==='dot'||event.type==='hot',
    };
}

// Carry at most one slow frame across a continuous shot. Previously every
// short beat lost the tail of its last frame, even a zero-duration status.
// A suspended tab cannot skip ahead. Each event still gets its own render.
export function nextPartyBeat(event, start, now, duration, speed) {
    if (!event.islandSequence || !Number.isFinite(start)) return now;
    return Math.min(now, Math.max(now - 32, start + duration / speed));
}

// Never hold up the next action or add events to the journal.
export function partyAmounts(animation,event,entering,now) {
    const rows=(animation.amounts||[]).filter(row=>now-row.start<PARTY_AMOUNT_MS);
    const hit=entering&&partyImpact(event);
    if(hit)rows.push({...hit,start:now});
    animation.amounts=rows;
    return rows;
}
