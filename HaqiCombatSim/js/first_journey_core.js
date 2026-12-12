// Native adventure presentation. Unlocks derive from saved progress, never elapsed time.
import {defaultParams} from './combat_params_core.js';
import {OPENING_PET} from './opening_journey_core.js';

const milestones=defaultParams('kids').onboarding;

export function openingBladeKey(save,content){
    return content?.learn?.[save.school]?.find(row=>row.key.endsWith('DamageBlade'))?.key||null;
}

export function firstJourneyPresentation(save,content){
    const quiet=(save.level||1)<milestones.fullHudLevel;
    const blade=openingBladeKey(save,content);
    const ownsBlade=!!(blade&&save.cards?.[blade]);
    const hasPartner=!!save.openingJourney?.petId||(!save.openingJourney&&Object.keys(save.pets||{}).length>0);
    return {
        quiet,
        deck:!quiet||ownsBlade||(save.level||1)>=milestones.deckLevel,
        pet:!quiet||hasPartner,
        advanced:!quiet,
        cardLesson:quiet&&ownsBlade&&save.openingJourney?.firstCardKey===blade&&!save.deck?.some(row=>row.key===blade&&row.count>0)?blade:null,
    };
}

// Keep one lead through the crossing and Woody's first errand. Only the HUD
// is compact. The deck, inventory and other panels retain level-10 rules.
export function journeyHudPresentation(save,content,expanded=false){
    const base=firstJourneyPresentation(save,content);
    if(expanded||save.level!==milestones.fullHudLevel||!save.graduated||save.openingJourney?.version!==1)return base;
    const crossing=save.quests?.[63014],onIsland=save.zone==='fire';
    if(save.zone!=='camp'&&!(onIsland&&(crossing?.accepted||crossing?.claimed)))return base;
    const departureId=onIsland&&crossing.claimed?62101:63014;
    if(save.quests?.[departureId]?.claimed||!content?.catalogQuests?.byId?.[departureId])return base;
    return {...base,quiet:true,advanced:false,departureId};
}

// Both the result preview and settlement read the party that entered this battle.
// A solo detour or replay of an old completed chapter is not the first paired win.
function earnsFirstBlade(save,pending){
    const state=save.openingJourney;
    if(state?.version!==1||save.zone!=='camp'||state.firstCardKey)return false;
    if(pending?.encounterId==='fire-scout')return true;
    return state.route==='talk'&&state.phase==='showcase'&&pending?.encounterId==='ice-scout'
        &&pending.party?.some(unit=>unit.speciesId===OPENING_PET);
}
export function openingVictoryXp(save,content,pending,baseXp){
    if(!earnsFirstBlade(save,pending))return baseXp;
    return Math.max(baseXp,content.progression.xpThresholds[1]-save.xp);
}

export function previewOpeningCard(save,content,pending){
    if(!earnsFirstBlade(save,pending))return null;
    const key=openingBladeKey(save,content);
    return key&&!save.cards[key]?key:null;
}

export function awardOpeningCard(save,content,pending){
    const opening=save.openingJourney;
    if(!earnsFirstBlade(save,pending))return null;
    const key=openingBladeKey(save,content);
    if(!key)return null;
    opening.firstCardKey=key;
    if(save.cards[key])return null;
    save.cards[key]=1;
    return key;
}
