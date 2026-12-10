// Native adventure presentation. Unlocks derive from saved progress, never elapsed time.
import {defaultParams} from './combat_params_core.js';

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

// Called only after a rewarded native opening victory. Collection and deck stay separate.
export function openingVictoryXp(save,content,pending,baseXp){
    const opening=save.openingJourney;
    if(opening?.version!==1||save.zone!=='camp'||pending?.encounterId!=='fire-scout'||opening.firstCardKey)return baseXp;
    return Math.max(baseXp,content.progression.xpThresholds[1]-save.xp);
}

export function awardOpeningCard(save,content,pending){
    const opening=save.openingJourney;
    if(opening?.version!==1||save.zone!=='camp'||pending.encounterId!=='fire-scout'||opening.firstCardKey)return null;
    const key=openingBladeKey(save,content);
    if(!key)return null;
    opening.firstCardKey=key;
    if(save.cards[key])return null;
    save.cards[key]=1;
    return key;
}
