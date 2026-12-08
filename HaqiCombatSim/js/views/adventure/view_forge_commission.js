import {fill} from '../../locale_runtime.js';
import {FORGE_SITE,forgeCommissionAvailable,forgeCommissionPhase,forgeGatherAvailable} from '../../forge_commission_core.js';
import {forgeLesson} from '../../forge_commission_language_core.js';

export function renderForgeCommission(root,model,cb,{el,button:createButton}){
 const {save,assets,forgeSite}=model,c=assets.content;
 if(!forgeCommissionAvailable(save,c))return;
 const button=(...args)=>{const node=createButton(...args);node.disabled=!!save.pendingEncounter;return node;};
 const phase=forgeCommissionPhase(save),lesson=forgeLesson(save),p=c.balanceParams.hunt.commission;
 const practiceState=save.forgeCommission?.teaPractice?.[lesson.language];
 const section=el(phase==='done'?'details':'section','forge-commission');
 if(phase==='done')section.open=!!practiceState?.attempts&&!practiceState.completed;
 section.append(el(phase==='done'?'summary':'h3','',phase==='done'?'修复回信 · 每日免费草药':'修补守卫的归路'));
 const progress={offer:0,gather:1,cook:2,challenge:3,report:4,done:4};
 if(phase!=='done')section.append(el('p','hunt-eyebrow',fill('准备委托 {step} / 4 · 莫尼转交的修复信',{step:progress[phase]}).text));
 const go=()=>cb.forgeTravel?.();
 const act=step=>cb.forgeCommission?.({step});
 const renderGathering=()=>{
  const near=save.zone==='camp'&&forgeSite?.id===FORGE_SITE&&Math.hypot(save.position.x-forgeSite.x,save.position.y-forgeSite.y)<=110;
  section.append(el('p','',fill('配方线索 · {language}',{language:lesson.name}).text),el('blockquote','forge-clue',lesson.clue),el('p','',fill('每次获得草药 ×{count}，不收奇豆。请按线索选出材料。',{count:p.herbs}).text));
  if(!near)section.append(button(save.zone==='camp'?'前往露水草圃':'返回营地找草圃',go,'primary'));
  else{
   const choices=el('div','forge-material-choices');
   for(const choice of lesson.choices){
    const pick=button(choice.label,()=>cb.forgeCommission?.({step:'gather',choice:choice.id,language:lesson.language}),'secondary');
    pick.setAttribute('data-forge-choice',choice.id);choices.append(pick);
   }
   const hint=el('details','forge-hint',el('summary','','看看材料提示'),el('p','',lesson.hint));
   section.append(choices,hint,el('p','muted','可以读出线索，也可以直接点选。选错可重试，不消耗材料。'));
  }
 };
 if(phase==='offer'){
  section.append(el('p','','“守卫还记得巡逻的路，却被余烬扰乱了节奏。先用露水草圃的草药煮茶，稳住自己，再去接住它的重击。”'),
   el('p','muted',fill('认材料 → 煮轻露茶 → 带料理增益挑战 → 寄出回信。完成获得 {coins} 奇豆、{essence} 装备精华。接取后，委托中途也可每日免费采草药。',{coins:p.coins,essence:p.essence}).text),
   button('收下修复信',()=>act('accept'),'primary'));
 }else if(phase==='gather'||phase==='done'){
  const available=forgeGatherAvailable(save,model.now);
  if(phase==='done')section.append(el('p','','回信已经寄出，备茶后的胜利已经记下。草圃每天长出一份新材料，留给需要出发的人。'));
  if(!available)section.append(el('p','muted','今天已采集。明天可免费再采一次；基础休息仍可随时使用。'));
  else renderGathering();
 }else if(phase==='cook'){
  section.append(el('p','','叶片上的露珠还没干。把刚采的三份草药煮成轻露茶，让准备真正派上用场。'),button('去营火制作轻露茶',()=>cb.panel('campfire-cooking'),'primary'));
 }else if(phase==='challenge'){
  const ready=save.campfireBuff?.id==='herbal-dew-tea'&&save.campfireBuff.remainingBattles>0;
  section.append(el('p','',ready?'轻露茶已经备好。带着它的增益战胜余烬守卫，记下应对重击的办法。':'出发前需要轻露茶增益。若已换成其他料理，可以回营火重新制作；草圃每日免费补料，其他区域的探索也会获得食材。'),
   el('p','muted','本委托只认本次备茶后的胜利；旧的讨伐记录不会代替挑战。失败可继续尝试。'));
  if(!ready)section.append(button('重新准备轻露茶',()=>cb.panel('campfire-cooking'),'primary'));
  else section.append(el('p','forge-next','准备完成 · 从下方开始挑战'));
 }else if(phase==='report'){
  section.append(el('p','','你带着轻露茶的增益取得了胜利。把这次备茶和战斗的经历写进回信，让下一位冒险者少走些弯路。'),
   button(fill('寄出回信 · 领取 {coins} 奇豆与 {essence} 精华',{coins:p.coins,essence:p.essence}).text,()=>act('report'),'primary'));
 }
 if(['cook','challenge','report','done'].includes(phase)){
  const cue=phase==='done'?'report':phase;
  section.append(el('p','hunt-eyebrow',fill('一路上的{language} · 茶',{language:lesson.name}).text),el('blockquote','forge-clue',lesson[cue]));
  if(practiceState?.completed){
   section.append(el('p','muted',fill('“{word}”的标签已写好。去完成下一步吧。',{word:lesson.tea}).text));
  }else{
   const practice=el('details','forge-tea-practice',el('summary','','试写一个补给标签（可选）'));
   practice.open=!!practiceState?.attempts;
   const label=el('label','','用这段线索里的词，写出“茶”：'),input=el('input','forge-tea-input');
   input.type='text';input.maxLength=80;input.autocomplete='off';input.disabled=!!save.pendingEncounter;
   input.setAttribute('aria-label',fill('用{language}写出茶',{language:lesson.name}).text);label.append(input);
   const submit=button('检查标签',()=>cb.forgeCommission?.({step:'practice-tea',language:lesson.language,answer:input.value||''}),'secondary');
   practice.append(label,submit,el('p','muted',fill('可对照线索写“{word}”。答错可重试，不影响材料、战斗和回信奖励。',{word:lesson.tea}).text));
   section.append(practice);
  }
 }
 if(!['offer','gather','done'].includes(phase)&&forgeGatherAvailable(save,model.now)){
  section.append(el('h4','','新一天的免费补给'));
  renderGathering();
 }
 root.append(section);
}
