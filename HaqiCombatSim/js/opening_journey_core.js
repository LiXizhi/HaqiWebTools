import {LEARNING_LANGUAGES,learningLanguage,learningLesson,normalizeLearningAnswer} from './learning_language_core.js';
import {addPet} from './adventure_pets_core.js';
import {ownedPetRecords} from './adventure_pet_files_core.js';

export const OPENING_PET='legacy_gululu';
const PHASES=['offer','guide','route','explain','challenge','rescue','showcase','done'];
const BEFORE_RESCUE=PHASES.slice(0,PHASES.indexOf('rescue'));
const assert=(ok,message)=>{if(!ok)throw Error(message);};

export function openingJourney(save){
 const state=save.openingJourney;
 if(state?.version!==1||!PHASES.includes(state.phase))return null;
 // Older saves recorded the first blade but missed the early fire victory.
 // Before rescue only the fire scout could grant that marker. Reading a goal
 // must not mutate a save, so persist this projection on the rescue action.
 if(state.firstCardKey&&BEFORE_RESCUE.includes(state.phase))return {...state,route:'battle',phase:'rescue'};
 return state;
}
export function openingJourneyActive(save){
 const state=openingJourney(save);
 return !!state&&state.phase!=='done';
}
// In local co-op the leader guides the outing. Their solo pet slot and
// the shared four seats can legitimately differ after changing partners.
export function localOpeningTarget(save,formation){
 if(!formation||save?.zone!=='camp'||!openingJourneyActive(save))return null;
 const state=openingJourney(save);
 if(state.phase==='rescue')return openingJourneyTarget(save);
 if(state.phase==='showcase'){
  const seated=formation.slots.some(p=>p?.kind==='pet'&&p.owner===0&&p.id===state.petId);
  if(!seated||!openingPetDeployed(save))return {kind:'npc',id:36201,objective:'找莫尼，让咕噜噜加入双人队伍。'};
  return openingJourneyTarget(save);
 }
 return {kind:'encounter',id:'fire-scout',objective:'一起打退烈火侦察兵，帮咕噜噜进营地。'};
}
// The opening friendship conversation also satisfies the first chapter talk goal.
// New opening victories remain useful when the matching chapter is accepted later.
// Saves without the earned-card marker retain their previous quest progress rules.
export function openingTrainingCredit(save,questId,goal){
 const state=openingJourney(save);if(!state)return 0;
 if(questId===63001&&goal.kind==='talk'&&goal.id===36201&&state.petId)return 1;
 if(state.firstCardKey||save.quests?.[questId]?.claimed){
  if(questId===63002&&goal.kind==='defeat'&&goal.id===40250&&state.route==='battle'&&['rescue','showcase','done'].includes(state.phase))return 1;
  if(questId===63003&&goal.kind==='defeat'&&goal.id===40249&&state.phase==='done')return 1;
 }
 return 0;
}
export function openingGuideAnchor(save,npc){
 if(save.zone!=='camp'||openingJourney(save)?.phase!=='guide'||!npc)return null;
 const dx=npc.x-save.position.x,dy=npc.y-save.position.y,distance=Math.hypot(dx,dy);
 return distance>180?{x:save.position.x+dx/distance*96,y:save.position.y+dy/distance*96}:null;
}
// Derived from persisted progress: opening a panel never earns a milestone.
export function openingJourneyMilestones(save){
 const state=openingJourney(save);
 if(!state)return [];
 const index=PHASES.indexOf(state.phase);
 return [
  {label:'帮咕噜噜进入营地',complete:index>=PHASES.indexOf('rescue')},
  {label:'邀请咕噜噜成为搭档',complete:!!state.petId},
  {label:'和搭档赢得一次挑战',complete:state.phase==='done'}
 ];
}
export function openingFriendAnswer(text,language='en'){
 const lesson=learningLesson(language),normalized=normalizeLearningAnswer(text,language),introduction=language==='en'?normalized.replace(/^yes[,，]?\s+/,''):normalized;
 const accepted=String(text||'').length<=100&&lesson.friends.some(line=>normalizeLearningAnswer(line,language)===introduction);
 const plural=language==='en'&&/^(we are|we're) friend$/.test(introduction);
 const messageKey=accepted?'莫尼明白了。咕噜噜可以进来了。':plural?'说“我们是朋友”，friend 要加 s：We are friends.':'用{language}告诉莫尼你们是朋友。可以说：{example}';
 const message=messageKey.replaceAll('{language}',lesson.name).replaceAll('{example}',lesson.friend);
 return {accepted,message,messageKey};
}
export function openingJourneyScene(save,npc){
 const state=openingJourney(save);
 if(save.zone!=='camp'||!npc||!state||state.petId)return null;
 const free=state.phase==='rescue';
 return {x:npc.x+(free?-40:48),y:npc.y+28,free,label:free?'咕噜噜 · 想和你一起走':'咕噜噜 · 等你帮忙'};
}
export function openingCompanionEvent(save,battle,event){
 const phase=openingJourney(save)?.phase,unit=battle?.unitsById?.[event.caster];
 if(!unit||unit.speciesId!==OPENING_PET)return '';
 const healed=event.effective??event.amount;
 if(phase==='done'&&battle.monsterTemplates?.some(m=>m.openingTrainingVersion)){
  const decision=battle.lastDecision,pick=decision?.aiPicks?.[event.caster];
  if(!pick||pick.key!==event.card||pick.targetId!==event.target||event.label||event.periodic)return '';
  if(decision.chatRequest==='heal'&&event.type==='heal'&&event.target===battle.sides.near[0].id&&healed>0)
   return '给你补了 '+healed+' 点生命！';
  if(decision.chatRequest==='attack'&&event.type==='damage'&&event.amount>0)
   return '一起打！我打了 '+event.amount+' 点！';
  return '';
 }
 if(phase!=='showcase')return '';
 if(event.type==='cast')return '这回我来！';
 if(event.type==='damage'&&event.amount>0)return '打中了，'+event.amount+' 点伤害！';
 if(event.type==='heal'&&healed>0)return '恢复了 '+healed+' 点生命！';
 if(event.type==='fizzle')return '失误了，下回合再来！';
 return '';
}
export function validateOpeningJourney(save){
 const state=save.openingJourney;
 if(state===undefined)return;
 assert(state&&state.version===1&&PHASES.includes(state.phase),'新手冒险记录无效');
 assert(state.fieldMentors===undefined||state.fieldMentors===1,'导师同行版本无效');
 assert(state.route===undefined||['talk','battle'].includes(state.route),'新手冒险路线无效');
 assert(state.celebrated===undefined||typeof state.celebrated==='boolean','新手冒险完成记录无效');
 assert(state.homeBreakSeen===undefined||typeof state.homeBreakSeen==='boolean','小屋邀请记录无效');
 assert(state.firstCardKey===undefined||typeof state.firstCardKey==='string'&&state.firstCardKey.length>0&&state.firstCardKey.length<=100,'新手卡牌记录无效');
 assert(state.petId===undefined||typeof state.petId==='string'&&state.petId.length<=200,'新手伙伴记录无效');
 if(state.practice){
  const event=state.practice;
  assert(typeof event.id==='string'&&event.id.length>0&&event.id.length<=100&&event.input==='text'&&LEARNING_LANGUAGES.includes(event.language)&&event.itemId==='opening-friend'&&Number.isFinite(event.at)&&event.at>=0,'新手语言记录无效');
 }
}
export function openingPetDeployed(save){
 const petId=openingJourney(save)?.petId;
 return !!petId&&!!save.formation?.some((id,index)=>id===petId&&index!==save.heroSlot);
}
// A free-roaming player can beat the real scout before choosing a route.
// Keep unversioned checkpoints from the original explicit challenge playable.
export function openingFireChallenge(state,pending){
 return pending?.encounterId==='fire-scout'&&BEFORE_RESCUE.includes(state?.phase)
  &&(!!pending.openingTrainingVersion||state.phase==='challenge');
}
// Only the active tutorial can restore its participants after a loss.
export function openingRetryRest(save,pending){
 const state=openingJourney(save);
 if(save.zone!=='camp'||!pending?.openingTrainingVersion||!pending.party?.length||save.coopRun)return false;
 return openingFireChallenge(state,pending)
  ||(state?.phase==='showcase'&&pending.encounterId==='ice-scout');
}
export function openingJourneyTarget(save){
 const state=openingJourney(save);
 if(!state||state.phase==='done')return null;
 if(state.phase==='showcase'&&!openingPetDeployed(save))return {id:36201,kind:'npc',objective:'先安排咕噜噜上场，再一起挑战。'};
 const rows={
  offer:[36211,'去找青龙。'],
  guide:[36201,'去莫尼身边看看。'],
  route:[36201,'帮咕噜噜进营地。'],
  explain:[36201,`向莫尼说明：${learningLesson(save).friend}`],
  challenge:['fire-scout','挑战烈火侦查兵。'],
  rescue:[36201,'邀请咕噜噜一起走。'],
  showcase:['ice-scout','和咕噜噜挑战寒冰侦查兵。']
 };
 const [id,objective]=rows[state.phase];
 return {id,kind:typeof id==='number'?'npc':'encounter',objective};
}
export function applyOpeningJourney(save,content,action){
 const state=openingJourney(save);
 assert(state,'找不到这段冒险');
 assert(save.zone==='camp'&&!save.pendingEncounter,'先回到营地并结束当前战斗');
 if(action.step==='continue'){
  assert(state.phase==='done','先和新伙伴完成挑战');
  state.celebrated=true;
  return {changed:true,message:'咕噜噜会继续陪你冒险。'};
 }
 assert(state.phase!=='done','这段冒险已经结束');
 const expected={accept:36211,meet:36201,route:36201,explain:36201,rescue:36201}[action.step];
 if(expected){
  const point=content.worldMaps?.camp?.npcPositions?.[expected];
  const near=pos=>pos&&Math.hypot(save.position.x-pos[0],save.position.y-pos[1])<=200;
  assert(near(point)||(action.step==='accept'&&near(content.worldMaps?.camp?.npcPositions?.[36201])),'走到这位居民身边再继续');
 }
 switch(action.step){
 case 'accept':assert(state.phase==='offer','先完成当前步骤');state.phase='guide';break;
 case 'meet':assert(state.phase==='guide','先完成当前步骤');state.phase='route';break;
 case 'route':
  assert(['guide','route','explain','challenge'].includes(state.phase),'先完成当前步骤');
  assert(['talk','battle'].includes(action.route),'请选择一个办法');
  state.route=action.route;state.phase=action.route==='talk'?'explain':'challenge';break;
 case 'explain':{
  assert(state.phase==='explain','先和莫尼商量办法');
  const text=String(action.text||'').trim();
  const language=learningLanguage(save);assert(action.language===undefined||action.language===language,'学习语言已切换，请按当前提示再说一次');
  const answer=openingFriendAnswer(text,language);
  assert(answer.accepted,answer.message);
  assert(typeof action.receipt==='string'&&action.receipt.length<=100,'练习记录无效');
  assert(Number.isFinite(action.at)&&action.at>=0,'练习时间无效');
  // Choosing a supplied reply advances the story, but is not evidence of typed/spoken recall.
  if(!action.choice)state.practice={id:action.receipt,input:'text',itemId:'opening-friend',language,at:action.at};
  state.phase='rescue';break;
 }
 case 'rescue':{
  assert(state.phase==='rescue','先帮咕噜噜解围');
  const owned=Object.values(ownedPetRecords(save)).find(p=>p.speciesId===OPENING_PET);
  if(owned)assert(save.pets[save.petInstanceVersion===1?owned.id:OPENING_PET],'先在宠物背包中查看咕噜噜，再回来接它');
  const pet=owned||addPet(save,content,OPENING_PET);
  // First companion supports the hero with original life spells; existing pets keep their decks.
  if(!owned)pet.deck=[{key:'Life_SingleAttack_Level0_120_adv',count:2},{key:'Life_SingleHeal_Level0',count:2}];
  state.petId=save.petInstanceVersion===1?pet.id:OPENING_PET;
  state.phase='showcase';
  save.openingJourney=state;
  if(action.join)joinOpeningPet(save,state);
  break;
 }
 case 'join':assert(state.phase==='showcase','先接到咕噜噜');joinOpeningPet(save,state);break;
 default:throw Error('未知冒险步骤');
 }
 return {changed:true,message:state.phase==='showcase'?'咕噜噜已经加入你的伙伴。':'继续和抱抱龙一起出发吧。'};
}
function joinOpeningPet(save,state){
 assert(save.pets[state.petId],'先打开宠物背包查看咕噜噜');
 if(openingPetDeployed(save))return;
 const slot=save.formation.findIndex((id,index)=>id===null&&index!==save.heroSlot);
 assert(slot>=0,'队伍满了，请在宠物面板留出一个位置');
 const supportSlot=save.formation.indexOf(state.petId);
 if(supportSlot>=0)save.formation[supportSlot]=null;
 save.formation[slot]=state.petId;
}
export function openingJourneyWon(save,pending){
 // Settlement has just awarded the blade. Update the stored checkpoint,
 // not the projected legacy state returned by openingJourney().
 const state=save.openingJourney;
 if(save.zone!=='camp'||state?.version!==1||!pending||pending!==save.pendingEncounter)return;
 if(openingFireChallenge(state,pending)){
  state.route='battle';
  state.phase='rescue';
 }
 if(state.phase==='showcase'&&pending.encounterId==='ice-scout'&&pending.party?.some(p=>p.speciesId===OPENING_PET)){
  state.phase='done';
 }
}
