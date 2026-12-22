// An optional field story, separate from the quest catalogue and course credits.
// Only stable decisions and checkpoints survive a reload. A failed attempt costs nothing.
import {wordLanguage} from './word_lexicon_core.js';
import {defaultParams} from './combat_params_core.js';
import {syncProgression} from './adventure_deck_core.js';
import {validRescue} from './firebird_allies_core.js';
export {validRescue};

const arena='island:fire:arena:FlamingPhoenixIsland.Arenas_Mobs:';
const clues={
    tracks:{npc:30511,guard:arena+'8',foe:'绿色食蚁兽',name:'小栗',site:'灰里的三趾印',go:'找火百灵'},
    call:{npc:30517,guard:arena+'21',foe:'章鱼守卫',name:'小啾',site:'石缝里的回声',go:'找安格斯'},
};
export const rescueId='firebird-rescue';

export function rescueInvitation(save,rows=[]){
    const goal=rescueGoal(save);
    if(goal?.phase==='offer'&&(rows.some(r=>r.region==='fire'&&r.status==='进行中')||
        save.trackedQuestIds?.some(id=>!save.quests[id]?.claimed)))return null;
    return goal;
}

export function rescueGoal(save){
    if(save?.zone!=='fire'||save.openingJourney?.version!==1||!save.quests?.[62109]?.claimed)return null;
    const s=save.firebirdRescue;
    if(!s){
        if(!save.languageLearning?.enabled||wordLanguage(save.languageLearning.target)!=='en'||
            save.quests[62110]?.accepted||save.quests[62110]?.claimed||save.level>14)return null;
        return {key:'offer',phase:'offer',title:'火百灵在求救',hint:'两只幼鸟没回家。听听她发现了什么。',action:'听求救'};
    }
    if(s.phase==='done'||s.phase==='skip'||!Object.hasOwn(clues,s.first))return null;
    const route=s.safe===1?(s.first==='call'?'tracks':'call'):s.first;
    const clue=clues[route];
    const base={...clue,route,safe:s.safe,phase:s.phase,key:[s.first,s.safe,s.phase].join('-')};
    if(s.phase==='home')return {...base,npc:30511,title:'两只幼鸟回家了',hint:'把小栗和小啾送回火百灵身边。',action:'送回家'};
    if(s.phase==='search')return {...base,title:clue.site,hint:s.safe?'救出了一只！它在给你带路。':'跟紧线索，找到第一只幼鸟。',action:clue.go};
    if(s.phase==='guard')return {...base,title:clue.foe+'挡路了',hint:'和伙伴商量打法，救出'+clue.name+'。',action:'去迎战'};
    if(s.phase==='nest')return {...base,title:clue.name+'被困住了',hint:'守卫退走了。和伙伴一起接它下来。',action:'去救它'};
    return null;
}

export function rescueTarget(goal,world){
    if(!goal||world?.zone!=='fire')return null;
    if(goal.phase==='guard'){
        const site=world.encounters?.find(e=>e.id===goal.guard&&!e.hidden&&!e.blocked?.length);
        return site?{...site,kind:'encounter',rescueKey:goal.key}:null;
    }
    if(goal.phase!=='search'&&goal.phase!=='home')return null;
    const site=world.npcs.find(n=>n.id===goal.npc);
    return site?{...site,kind:'npc',questDialogue:true,rescueKey:goal.key}:null;
}

export function reunionXp(content){
    return content.balanceParams?.adventure?.firebirdReunionXp??defaultParams('kids').adventure.firebirdReunionXp;
}

export function advanceRescue(save,key,action,content){
    const goal=rescueGoal(save);
    if(!goal||goal.key!==key)return false;
    const s=save.firebirdRescue;
    if(goal.phase==='offer'&&['call','tracks','skip'].includes(action)){
        save.firebirdRescue=action==='skip'?{phase:'skip'}:{first:action,safe:0,phase:'search',methods:[]};
    }else if(goal.phase==='search'&&action===goal.route)s.phase='guard';
    else if(goal.phase==='nest'&&['rope','guide'].includes(action)){
        s.methods.push(action);
        s.phase=++s.safe===2?'home':'search';
    }else if(goal.phase==='home'&&action==='reunite'&&content&&validRescue(s)){
        s.phase='done';
        save.xp+=reunionXp(content);
        syncProgression(save,content);
    }
    else return false;
    return true;
}

// Invoked only from the authoritative normal victory settlement. Approaching
// a ring, spectating, fleeing or beating the same species elsewhere never counts.
export function rescueVictory(save,pending){
    const goal=rescueGoal(save);
    if(goal?.phase!=='guard'||pending?.encounterId!==goal.guard)return false;
    save.firebirdRescue.phase='nest';
    return true;
}

// Small, untimed co-op puzzles. The player can change roles before completion.
// Each new input is consumed once. Mistakes give a local hint, never erase progress.
export function rescuePuzzle(kind,route){
    const other=route==='call';
    const paths={
        tracks:['bird','bird','bird','bird'],
        call:['high','low','middle','high'],
        rope:other?['right','left','right','left']:['left','right','left','right'],
        guide:other?['left','middle','right','middle']:['right','middle','left','middle'],
    };
    const path=paths[kind];
    let index=0;
    return {
        get step(){return index;},
        get total(){return path.length;},
        get next(){return path[index];},
        note(i){return path[i];},
        get complete(){return index===path.length;},
        pick(id){
            if(index>=path.length||path[index]!==id)return false;
            index++;
            return true;
        },
    };
}
