import {chiefSpark,sparkShielded} from './firebird_encounter_core.js';
import {rescueGoal} from './firebird_rescue_core.js';
import {pickOpenRingAllyAction,isSingleTargetShield} from './open_ring_ai_core.js';

// Do not solve the encounter just because somebody brought an AI buddy.
// The player's target and a request to follow it are both meaningful.
export function followSpark(battle,unit,decision){
    const spark=chiefSpark(battle);
    if(!spark)return null;
    const cmd=decision.squadIntent;
    const focus=(cmd?.intent||cmd)==='focus'||decision.chatRequest==='attack';
    if(focus&&!decision.pass&&!decision.capture&&decision.targetId===spark.id&&(!cmd?.allyId||cmd.allyId===unit.id)){
        const pick=sparkAttack(battle,unit,spark);
        if(pick)return pick;
    }
    return pickOpenRingAllyAction(battle,unit,cmd,{supportOnly:true});
}
function sparkAttack(battle,unit,spark){
    return pickOpenRingAllyAction(battle,unit,{intent:'focus',targetId:spark.id},{commandOnly:true,singleOnly:true});
}
export function rescueOrders(save,battle){
    const spark=chiefSpark(battle);
    if(spark&&battle.openWorldRing&&!battle.localHumans&&!battle.localHumanIds?.length){
        const ready=battle.sides.near.slice(1).some(u=>u.arenaProfile&&u.hp>0&&!u.stunned&&!(u.freezeRounds>0)&&sparkAttack(battle,u,spark));
        return ready?{orders:['focus'],name:spark.name,chief:true,shielded:sparkShielded(spark)}:null;
    }
    const chase=battle?.islandScene==='chase'&&battle.turn===1;
    const goal=chase?{phase:'guard',name:'噬灵鼠',guard:battle.openWorldRing?.encounterId}:rescueGoal(save);
    if(goal?.phase!=='guard'||battle?.openWorldRing?.encounterId!==goal.guard||battle.finished||
       battle.localHumans||battle.localHumanIds?.length||battle.turn>2)return null;
    const party=battle.sides.near.slice(1).filter(u=>u.arenaProfile&&u.hp>0&&!u.stunned&&!(u.freezeRounds>0));
    let canGuard=false;
    const orders=['focus','shield','heal','combo'].filter(id=>party.some(ally=>{
        const pick=pickOpenRingAllyAction(battle,ally,id,{commandOnly:true});
        if(id==='shield'&&battle.turn===1&&battle.islandGuardVersion===1&&pick?.reason==='command_shield'){
            // The normal shield command also accepts stealth. Only offer the
            // division of roles when a teammate can give the hero a real ward.
            canGuard=pick.targetId===battle.sides.near[0].id&&isSingleTargetShield(battle,pick.key);
        }
        return pick?.reason===(id==='combo'?'blade_setup':'command_'+id);
    }));
    if(chase)return orders.includes('focus')?{orders:['focus'],name:goal.name,chase:true}:null;
    return orders.length?{orders:orders.slice(0,2),name:goal.name,canGuard}:null;
}
