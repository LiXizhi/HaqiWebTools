import {openingJourney,openingFireChallenge,openingRetryRest,OPENING_PET} from './opening_journey_core.js';

// Read the same pending party and story phase that settlement will use.
// A won battle alone must never imply that the companion journey is complete.
export function openingResultGuidance(save,battle){
 const state=openingJourney(save),pending=save.pendingEncounter;
 if(save.zone!=='camp'||!state||!pending||!battle.finished||battle.redMushroom||battle.tacticsField)return null;
 const fire=openingFireChallenge(state,pending);
 const ice=state.phase==='showcase'&&pending.encounterId==='ice-scout';
 if(!fire&&!ice)return null;
 if(battle.winner!=='near')return {
  title:'这段旅程还在继续',
  body:openingRetryRest(save,pending)
   ?(fire?'回营地就能恢复生命。再试一次，或找莫尼换个办法。':'回营地后，你和上场的伙伴会恢复生命。准备好就再来一次！')
   :fire?'返回营地后可以再次挑战，也可以找莫尼，换个办法帮助咕噜噜。':'返回营地后，先检查自己和伙伴的生命，再决定何时重试。',
  lesson:battle.monsterTemplates?.find(row=>row.openingLesson)?.openingLesson||'',
 };
 if(fire)return {title:'咕噜噜可以进入营地了',body:'收下奖励后，回去找莫尼，邀请咕噜噜成为搭档。',lesson:''};
 if(pending.party?.some(row=>row.speciesId===OPENING_PET))return {
  title:'第一次搭档挑战成功',body:'收下奖励后，和咕噜噜一起回营地找青龙。刚才的胜利可以记入魔法训练，领取新装备和新法术，不用重复挑战。',lesson:'',
 };
 return {title:'挑战赢了，搭档还没上场',body:'先安排咕噜噜加入队伍，再一起挑战寒冰侦查兵，完成搭档旅程。',lesson:''};
}

// Count only actual hits on the same opponent and HP restored to the hero.
// The arena replay reconstructs these events on reload, including over-heal.
export function openingTeamResult(battle,translate=source=>source){
 if(!battle?.finished||!battle.monsterTemplates?.some(m=>m.openingTrainingVersion))return '';
 const [hero,...friends]=battle.sides.near;
 const pet=friends.find(unit=>unit.speciesId===OPENING_PET);
 const cooperation=battle.openingCooperationVersion===1;
 if(!cooperation&&!pet)return '';
 const allies=new Set((cooperation?friends:[pet]).map(unit=>unit.id));
 let healed=0,playerHits=0,allyHits=0;
 const hits=new Map(),together=new Set();
 for(const event of battle.events||[]){
  const ally=allies.has(event.caster);
  if(event.type==='heal'&&ally&&event.target===hero.id&&event.effective>0)
   healed+=event.effective;
  if(event.type!=='damage'||!(event.amount>0)||event.label||event.periodic||!Number.isInteger(event.turn))continue;
  if(!ally&&event.caster!==hero.id)continue;
  if(!battle.sides.far.some(unit=>unit.id===event.target))continue;
  if(ally)allyHits++;else playerHits++;
  const key=event.turn+':'+event.target;
  if(hits.has(key)&&hits.get(key)!==ally)together.add(event.turn);
  hits.set(key,ally);
 }
 const line=(source,count)=>translate(source).replace('{count}',String(count));
 if(cooperation){
  const parts=[];
  if(together.size)parts.push(line('你和伙伴有 {count} 回合击中同一对手',together.size));
  else {
   if(playerHits)parts.push(line('你命中 {count} 次',playerHits));
   if(allyHits)parts.push(line('伙伴命中 {count} 次',allyHits));
  }
  if(healed)parts.push(line('伙伴为你恢复了 {count} 点生命',healed));
  return parts.join(' · ');
 }
 if(healed)return line('咕噜噜为你恢复了 {count} 点生命',healed);
 if(together.size)return line('你和咕噜噜有 {count} 回合一起击中了对手',together.size);
 return '';
}
