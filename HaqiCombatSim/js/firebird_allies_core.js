// A claw mark is evidence only after the thief actually surrendered the
// candy and the player has reported the real culprit. Never create loot.
export function hasGourdPrint(save){
    const q=save.quests?.[62103];
    return save.openingJourney?.version===1 && q?.claimed && q.progress?.clawTrail===1 &&
        q.progress.gourdPrint===1 && q.progress['loot:70046']>=1;
}

// A rescue records the methods in the order the birds were found. Keep the
// route IDs as the source of truth even after the player picks a different lead.
const routes=['tracks','call'];
const other=route=>route==='tracks'?'call':'tracks';
export function validRescue(s){
    if(s===undefined)return true;
    if(!s||typeof s!=='object'||Array.isArray(s))return false;
    if(s.phase==='skip')return Object.keys(s).length===1;
    if(Object.keys(s).some(k=>!['phase','first','safe','methods','scout','signal'].includes(k))||
        !routes.includes(s.first)||!Array.isArray(s.methods)||s.methods.length!==s.safe||
        !s.methods.every(id=>['rope','guide'].includes(id)))return false;
    for(const role of [s.scout,s.signal])if(role!==undefined&&(s.phase!=='done'||!routes.includes(role)))return false;
    return ['search','guard','nest'].includes(s.phase)?[0,1].includes(s.safe):
        ['home','done'].includes(s.phase)&&s.safe===2;
}

// Entering the nest is the first checkpoint AFTER a real victory at arena 21.
// Never infer a kill from accepting a mission or merely approaching the ring.
export function clearedOctopusGate(save){
    const s=save.firebirdRescue;
    if(save.openingJourney?.version!==1||!save.quests?.[62109]?.claimed||!s||!validRescue(s)||s.phase==='skip')return false;
    const wins=s.safe+Number(s.phase==='nest');
    return wins>=(s.first==='call'?1:2);
}

// Both nests require separate normal victories. Only those two matching
// story goals inherit a victory. Side quests, bounties and drops do not.
export function rescueKillCredit(save,quest,goal){
    if(quest===62112&&goal===40016)return clearedOctopusGate(save);
    return quest===62120&&goal===40046&&save.firebirdRescue?.phase==='done'&&clearedOctopusGate(save);
}

// Reuse kids spells. Only the existing field-loan rule waives pip cost.
const tricks={
    'tracks:rope':{key:'Fire_SingleAttackWithDOT_Level2',action:'火绳缠身',cue:'小栗叼来你拉过的绳子。点燃它，连续灼烧！',effect:'持续灼烧'},
    'tracks:guide':{key:'Life_SingleAttack_Level3',action:'绿叶突袭',cue:'小栗还认得过河的绿叶。跟它从草里突袭！',effect:'重击'},
    'call:rope':{key:'Death_SingleAttackWithLifeTap_Level2',action:'回声牵引',cue:'小啾咬住救它的绳子。一起拉，打中还能回血！',effect:'攻击回血'},
    'call:guide':{key:'Storm_SingleAttack_Level2',action:'踏石引雷',cue:'小啾照着你过河的步子跳。跟着节拍引雷！',effect:'雷击'},
};
export function birdTrick(id){
    if(!Object.hasOwn(tricks,id))return null;
    const [route,method]=id.split(':');
    return {...tricks[id],route,method,id,name:route==='tracks'?'小栗':'小啾'};
}
export function birdPlans(save){
    const s=save.firebirdRescue;
    if(s?.phase!=='done'||!clearedOctopusGate(save))return [];
    return [s.first,other(s.first)].map((route,i)=>birdTrick(route+':'+s.methods[i]));
}
export function birdForQuest(save,id){
    const plans=birdPlans(save);
    if(!plans.length)return null;
    if(id===62110)return plans[0];
    const lead=save.firebirdRescue.scout||plans[1].route;
    if(id===62113)return plans.find(p=>p.route===lead);
    if(id===62115)return plans.find(p=>p.route!==lead);
    if(id===62122)return plans.find(p=>p.route===save.firebirdRescue.signal)||null;
    return null;
}

const missions={40020:62110,40026:62113,40045:62115,40114:62122};
export function firebirdSupport(save,content,encounterId){
    if(save.zone!=='fire'||save.coopRun||save.firebirdRescue?.phase!=='done')return;
    const ring=content.encounters.find(e=>e.id===encounterId);
    if(ring?.zone!=='fire'||ring.legacyOnly||ring.monsterIds?.length!==1)return;
    const source=content.monsters[ring.monsterIds[0]]?.source;
    const goal=content.catalogQuests?.paths[source?.toLowerCase()];
    const id=missions[goal],state=save.quests[id];
    if(!id||!state?.accepted||state.claimed||state.progress?.['kill:'+goal])return;
    return birdForQuest(save,id)?.id;
}
