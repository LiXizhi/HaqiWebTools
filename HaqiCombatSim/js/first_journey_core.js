// Native adventure presentation. Unlocks derive from saved progress, never elapsed time.
import {defaultParams} from './combat_params_core.js';
import {OPENING_PET} from './opening_journey_core.js';
import {catalogAcceptBlock} from './adventure_catalog_quests_core.js';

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
        cardLesson:quiet&&ownsBlade&&save.openingJourney?.phase==='done'&&save.openingJourney.firstCardKey===blade&&!save.deck?.some(row=>row.key===blade&&row.count>0)?blade:null,
    };
}

// Keep the player's promise to Woody visible through the actual delivery.
// The compact HUD never pins, accepts, completes or unlocks a quest.
const gourdStory=[62101,62102,62103,62104,62105,62106,62107,62108,62109];
// After the rescue, point at the next story instead of the optional patrol
// 61076, which asks for the very same guard all over again.
const afterRescue=[62110,62111,62112,62113,62114,62115,62118,62119,62120,62121,62122,62123,62124,62125,62126,62127];
export function journeyHudPresentation(save,content,expanded=false){
    const base=firstJourneyPresentation(save,content);
    if(expanded||!save.graduated||save.openingJourney?.version!==1)return base;
    const crossing=save.quests?.[63014],onIsland=save.zone==='fire';
    const rescued=save.firebirdRescue?.phase==='done';
    if(onIsland&&crossing?.claimed&&save.quests[62101]?.claimed&&save.level>=10&&(rescued||save.level<=13)){
        // At the farewell, leave the choice in the player's hands. Never
        // send them straight back to the same octopus patrol on a hand-in.
        const finale=rescued&&save.quests[62127]?.claimed;
        const route=finale?[62129,62130]:rescued?afterRescue:gourdStory;
        const id=route.find(id=>!save.quests[id]?.claimed&&(!finale||save.quests[id]?.accepted||
            content.catalogQuests?.byId[id]&&!catalogAcceptBlock(save,content,content.catalogQuests.byId[id])));
        const next=content?.catalogQuests?.byId?.[id];
        if(!next||next.region!=='fire'||(!save.quests[id]?.accepted&&catalogAcceptBlock(save,content,next)))return base;
        const pinned=save.trackedQuestIds?.some(k=>k!==id&&!save.quests[k]?.claimed&&content.catalogQuests.byId[k]?.region==='fire');
        if(pinned)return base;
        return rescued?{...base,departureId:id}:{...base,quiet:true,advanced:false,departureId:id};
    }
    if(save.level!==milestones.fullHudLevel)return base;
    if(save.zone!=='camp'&&!(onIsland&&(crossing?.accepted||crossing?.claimed)))return base;
    const departureId=onIsland&&crossing.claimed?62101:63014;
    if(save.quests?.[departureId]?.claimed||!content?.catalogQuests?.byId?.[departureId])return base;
    return {...base,quiet:true,advanced:false,departureId};
}

// Both the result preview and settlement read the party that entered this battle.
// A solo detour or replay of an old completed chapter is not the first paired win.
function earnsFirstBlade(save,pending){
    const state=save.openingJourney;
    if(state?.version!==1||save.zone!=='camp'||state.firstCardKey||pending!==save.pendingEncounter)return false;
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
