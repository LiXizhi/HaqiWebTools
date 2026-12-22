import {tacticsNextGoal} from '../../tactics_progress_core.js';
import {HANZI_BATTLE_CARDS} from '../../hanzi_battle_core.js';
import {QUEST_REGIONS,defaultJournalRegion,journalQuestStatus,filterJournalQuests,focusJournalQuest} from '../../adventure_quest_journal_core.js';
import {catalogAcceptBlock,catalogVisibleGoalRows,trackedQuestIds} from '../../adventure_catalog_quests_core.js';
import { tr, fill, setText } from '../../locale_runtime.js';
import {currentQuest,questState,questReady,questProgress,rewardsFor,catalogStatSnapshot} from '../../adventure_core.js';
import {ItemDetails} from './view_adventure_item_details.js';
import {watchTreeText} from '../../learning/language_tree_capture.js';
import {firstJourneyPresentation} from '../../first_journey_core.js';

export function rewardChip(content, reward, { el, button, onClick, className = 'dialogue-reward' } = {}) {
    const node = onClick ? button('', onClick, className) : el('span', className);
    const petName = reward.kind === 'pet' ? content.pets?.[reward.petId]?.name : '';
    const name = petName || content.items?.[reward.id]?.name || reward.name || '';
    setText(node, petName ? '宠物·{name} × {count}' : '{name} × {count}', { name, count: reward.count });
    return node;
}
function rewardGroupCaption(group, el) {
    const optional = group.choice !== '-1' && Number(group.choice) > 0;
    const node = el('p', 'muted');
    const kind = optional ? '可选奖励' : '固定奖励';
    if (group.schoolFilter) setText(node, '{kind} · 按学系选择', { kind });
    else setText(node, kind);
    return node;
}

// Layout reference: Aries/Quest/QuestListPage.html and QuestDetailFramePage.html.
export function translatedGoal(goal) {
    const name = tr(goal.name || '');
    const pattern = goal.freed ? '已救下{name}' : goal.rescue ? '净化{name}' : goal.kind === 'kill' ? '击败{name}' : goal.kind === 'loot' ? '收集{name}' : goal.kind === 'talk' ? '与{name}交谈' : '{name}';
    const text = tr(pattern).replaceAll('{name}', name);
    return goal.blocked ? fill('{goal}（{reason}）',{goal:text,reason:translatedQuestMessage(goal.blockReason || '')}).text : text;
}
// Core messages remain Chinese; translate their structured numeric/name parts at display time.
export function translatedQuestMessage(source) {
    for(const [expression,pattern,slot] of [
        [/^需要等级 (\d+)$/,'需要等级 {level}','level'],
        [/^需要魔法战斗力 (\d+)$/,'需要魔法战斗力 {power}','power'],
        [/^条件 (\d+) 尚未接入$/,'条件 {id} 尚未接入','id'],
        [/^条件不足：(\d+)$/,'条件不足：{id}','id'],
        [/^(.+)需要原服功能，单人冒险无法推进$/,'{name}需要原服功能，单人冒险无法推进','name']
    ]){
        const match=String(source).match(expression);
        if(match)return fill(pattern,{[slot]:match[1]}).text;
    }
    return tr(source);
}
export function renderQuestJournal(body,model,cb,ui) {
    const {el,button,objectiveLabel}=ui;
    const abandonQuestButton=quest=>button('放弃',()=>{
        if(!globalThis.confirm(fill('确定放弃「{title}」吗？进度会清除，之后可以重新接取。',{title:quest.title}).text))return;
        cb.action({type:'abandon-quest',questId:quest.id});
    },'secondary');
    const untrackButton=quest=>trackedQuestIds(save,c).includes(quest.id)?button('取消追踪',()=>cb.action({type:'track-catalog',questId:quest.id,remove:true}),'secondary'):null;
    const {save,assets}=model,c=assets.content,current=currentQuest(save,c);
    const quiet=firstJourneyPresentation(save,c).quiet;
    const requestedId=model.pinJournalQuest?model.selectedQuestId??null:null;
    const inspector=new ItemDetails(body,model,ui);
    const box=body.closest('.modal');box.classList.add('quest-journal-modal');
    const stats=()=>catalogStatSnapshot(save,c);
    const rewardsForSafe=group=>{try{return rewardsFor(save,c,{rewards:[group]});}catch{return group.items;}};
    const label=q=>journalQuestStatus(save,c,q,stats());
    const languageRows=model.languageTasks?.rows||[];
    let rows=[...languageRows,...c.quests.map(q=>({...q,region:'camp'}))],selectedId=model.selectedQuestId||current?.id||rows[0]?.id,page=0;
    const pageSize=20,filters={region:defaultJournalRegion(save),status:''};
    let locate=true,userSelected=false;
    const list=el('nav','journal-directory');list.setAttribute('aria-label',tr('全岛任务'));
    const detail=el('article','journal-detail');detail.id='journal-detail';
    function pinFooter(){
        const footer=[...detail.children].find(node=>node.classList.contains('journal-footer'));
        const body=el('div','journal-detail-body');
        for(const node of [...detail.childNodes]) if(node!==footer) body.append(node);
        detail.replaceChildren(body);
        if(footer) detail.append(footer);
        body.scrollTop=0;
    }
    const counter=el('span','');
    const pager=el('div','journal-pagination');
    const sidebar=el('aside','journal-sidebar',el('div','journal-chapter',el('strong','','任务清单'),counter),list,pager);
    if(!quiet&&!model.localSecond){
        const goal=tacticsNextGoal(save),challengeDone=['normal','elite','boss'].filter(id=>save.tacticsChallenges?.completed?.[id]?.wins).length,training=button('',()=>cb.panel('tactics-training'),'journal-tactics-link');
        setText(training,'巡夜 {challenge}/3 · 战术练习 {done}/{total}',{challenge:challengeDone,done:goal.done,total:goal.total});
        training.title=tr('三场巡夜挑战 · 原有战术进度')+' '+goal.done+'/'+goal.total+' · '+tr(goal.title);training.setAttribute('aria-label',tr('巡夜挑战 / 战术练习')+'：'+tr(goal.title));
        sidebar.insertBefore(training,list);
    }
    const toolbar=el('div','journal-filters');
    function dropdown(name,values,onchange){const control=el('select','');control.setAttribute('aria-label',tr(name));for(const [value,label] of values){const option=el('option','',label);option.value=value;control.append(option);}control.addEventListener('change',()=>onchange(control.value));return control;}
    const region=dropdown('任务所在岛屿',[['','全部地区'],...Object.entries(QUEST_REGIONS)],value=>{filters.region=value;page=0;locate=false;renderList();});
    const status=dropdown('任务状态',[['','全部状态'],...['可接取','进行中','可交付','已完成','未开启','无法推进','尚未开放'].map(v=>[v,v])],value=>{filters.status=value;page=0;locate=false;renderList();});
    region.value=filters.region;
    toolbar.append(region,status);
    const header=box.querySelector('.modal-header');
    if(!quiet)header.insertBefore(toolbar,header.lastElementChild);
    const loading=el('div','journal-load-status','正在读取全岛任务…');loading.setAttribute('role','status');
    if(quiet)body.append(el('div','journal-layout opening-journal-layout',detail));
    else body.append(loading,el('div','journal-layout',sidebar,detail));
    if(!quiet&&model.languageTasks?.loading)body.prepend(el('p','journal-language-status','正在读取语言任务…'));
    if(!quiet&&model.languageTasks?.error)body.prepend(el('div','journal-language-status',el('span','',model.languageTasks.error),button('重试语言任务',()=>cb.retryLanguageTasks?.(),'secondary')));
    const entries=new Map();
    function select(row) {
        selectedId=row.id;
        if(String(detail.dataset.questId)===String(row.id)&&detail.querySelector('.journal-language-practice')){highlight(row.id);return;}
        cb.stopLanguageTask?.();
        if(row.courseId){selectLanguage(row);return;}
        const q=c.quests.find(q=>q.id===row.id);
        if(!q){selectCatalog(row);return;}
        for(const [id,b] of entries){b.classList.toggle('selected',id===q.id);if(id===q.id)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');}
        const state=questState(save,q.id),active=current?.id===q.id;
        detail.dataset.questId=q.id;
        detail.replaceChildren(el('header','journal-detail-heading',el('span','journal-status',label(q)),el('h3','',q.title)),el('p','journal-description',q.description));
        watchTreeText(detail.querySelector('.journal-description'),{source:`quest:${q.id}`,label:q.title,zh:q.description});
        const section=(title,...children)=>el('section','journal-section',el('h4','',title),...children);
        const goals=questProgress(save,q);
        const fallback=el('p','');setText(fallback,'与{name}交谈，完成指导。',{name:c.npcs[q.endNpc]?.name||'导师'});
        detail.append(section('任务目标',...(goals.length?goals.map(g=>el('div',`journal-objective ${g.value>=g.count?'complete':''}`,el('span','',objectiveLabel(g,c,q.id)),el('strong','',`${g.value} / ${g.count}`))):[fallback])));
        detail.append(el('div','journal-contacts',el('p','',el('span','','任务接取'),c.npcs[q.startNpc]?.name||'导师'),el('p','',el('span','','任务交付'),c.npcs[q.endNpc]?.name||'导师')));
        const rewards=rewardsFor(save,c,q);
        detail.append(section(state.claimed?'已获得奖励':'任务奖励',el('div','journal-rewards',...rewards.map(reward=>{
            const item=c.items[reward.id];
            if(!item||reward.kind==='pet'||reward.id===113)return rewardChip(c,reward,{el,className:'journal-reward'});
            const inspect=rewardChip(c,reward,{el,button,onClick:()=>inspector.show(item,{trigger:inspect,source:q.title}),className:'journal-reward item-inspect-button'});
            inspect.setAttribute('aria-haspopup','dialog');
            inspect.setAttribute('aria-label',fill('查看{name}详情',{name:item.name}).text);
            return inspect;
        }))));
        const footer=el('footer','journal-footer');
        if(active&&!state.claimed){
            footer.append(button(state.accepted?(questReady(save,q)?'前往交付':'追踪任务目标'):'前往接取',()=>{cb.close();cb.track(q.id);},'primary'));
            const unpin=quiet?null:untrackButton(q);if(unpin)footer.append(unpin);
            if(!quiet&&state.accepted)footer.append(abandonQuestButton(q));
        }
        else footer.append(el('p','',state.claimed?'任务已完成，奖励已领取。':'完成前置任务后开启。'));
        detail.append(footer);pinFooter();
    }
    function highlight(id){for(const [qid,b] of entries){b.classList.toggle('selected',qid===id);if(qid===id)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');}}
    function selectLanguage(q){
        highlight(q.id);detail.dataset.questId=q.id;
        detail.replaceChildren(el('header','journal-detail-heading',el('span','journal-status',fill('{region} · 语言任务 · {status}',{region:QUEST_REGIONS[q.region]||q.region,status:q.status}).text),el('h3','',q.title)),el('p','journal-description',q.description));
        const target=q.battleWon?fill('回到{name}身边，继续交谈',{name:q.course.steps[0].interaction.name}).text:q.objective;
        detail.append(el('section','journal-section',el('h4','','当前目标'),el('p','',target||'这段岛屿故事已完成。'),el('p','muted',fill('故事进度 {done} / {total}',{done:q.next,total:q.total}).text)));
        const footer=el('footer','journal-footer');
        if(q.status==='已完成')footer.append(button('到家园练习',()=>cb.panel('home'),'primary'));
        else footer.append(button(save.zone!==q.region?'前往任务岛屿':q.interaction?.kind==='npc'||q.battleWon?'前往交谈':q.interaction?.kind==='encounter'?'前往战斗':'前往场景',()=>cb.track(q.id),'primary'));
        detail.append(footer);pinFooter();
    }
    function selectCatalog(q){
        highlight(q.id);detail.dataset.questId=q.id;
        const runtime=c.catalogQuests?.byId[q.id];
        const regionLabel=el('span','journal-status');setText(regionLabel,'{region} · {status}',{region:QUEST_REGIONS[q.region]||'其他任务',status:label(q)});
        detail.replaceChildren(el('header','journal-detail-heading',regionLabel,el('h3','',q.title)),el('p','journal-description',q.description));
        watchTreeText(detail.querySelector('.journal-description'),{source:`quest:${q.id}`,label:q.title,zh:q.description});
        const section=(title,...nodes)=>el('section','journal-section',el('h4','',title),...nodes);
        if(!runtime)detail.append(el('p','journal-unavailable','全岛任务数据还没有载入，目前可以查看任务内容。'));
        else {
            const rowsNow=catalogVisibleGoalRows(save,c,runtime,stats());
            const block=translatedQuestMessage(catalogAcceptBlock(save,c,runtime,stats()));
            if(rowsNow.some(g=>g.kind==='custom'&&[20046,20048,52212].includes(g.id)))detail.append(button('前往红蘑菇赛场',()=>cb.panel('social-pvp'),'primary'),el('p','muted','网页赛场任务积分：胜利 +25，平局 +10；完成2对2计一次参赛。'));
            detail.append(section('任务目标',...(rowsNow.length?rowsNow.map(g=>el('div',`journal-objective ${g.value>=g.count?'complete':''}`,el('span','',translatedGoal(g)),el('strong','',`${g.value} / ${g.count}`))):[el('p','','与任务居民交谈后即可交付。')])));
            detail.append(el('div','journal-contacts',el('p','',el('span','','任务接取'),q.startNpc),el('p','',el('span','','任务交付'),q.endNpc)));
            if(q.prerequisites.length)detail.append(section('前置任务',...q.prerequisites.map(p=>{
                const target=rows.find(r=>r.id===p.id);if(!target)return el('p','',p.title);
                return button(p.title,()=>{filters.region=target.region;filters.status='';region.value=target.region;status.value='';selectedId=target.id;page=Math.floor(filterJournalQuests(rows,filters,save,c,stats()).findIndex(item=>item.id===target.id)/pageSize);renderList();},'journal-prerequisite');
            })));
            if(block&&label(q)==='未开启')detail.append(section('接取条件',el('p','',block)));
            const rewardQuest=runtime;
            detail.append(section(questState(save,q.id).claimed?'已获得奖励':'任务奖励',...(rewardQuest.rewards.length?rewardQuest.rewards.map(group=>el('div','journal-reward-group',rewardGroupCaption(group,el),el('div','journal-rewards',...(rewardsForSafe(group)).map(r=>{
                const item=c.items[r.id];
                if(!item||r.id===113||r.kind==='pet')return rewardChip(c,r,{el,className:'journal-reward'});
                const inspect=rewardChip(c,r,{el,button,onClick:()=>inspector.show(item,{trigger:inspect,source:q.title}),className:'journal-reward item-inspect-button'});
                inspect.setAttribute('aria-haspopup','dialog');inspect.setAttribute('aria-label',fill('查看{name}详情',{name:item.name}).text);return inspect;
            })))):[el('p','','无物品奖励')])));
            const footer=el('footer','journal-footer');
            const state=label(q),record=questState(save,q.id),accepted=record.accepted&&!record.claimed;
            if(state==='可接取'||state==='进行中'||state==='可交付')footer.append(button(state==='可接取'?'前往接取':state==='可交付'?'前往交付':'追踪任务目标',()=>{cb.close();cb.track(q.id);},'primary'));
            const unpin=untrackButton(q);if(unpin)footer.append(unpin);
            if(accepted)footer.append(abandonQuestButton(q));
            else if(state==='已完成')footer.append(el('p','','任务已完成，奖励已领取。'));
            else if(!footer.childElementCount)footer.append(el('p','',block||'这个目标依赖尚未接入的原服功能。'));
            detail.append(footer);pinFooter();return;
        }
        detail.append(section('任务目标',...(q.objectives.length?q.objectives.map(g=>el('div','journal-objective',el('span','',g.type==='ClientDialogNPC'?fill('交谈：{name}',{name:g.name}).text:tr(g.name)),el('strong','',`× ${g.count}`))):[el('p','','与任务居民交谈。')])));
        detail.append(el('div','journal-contacts',el('p','',el('span','','任务接取'),q.startNpc),el('p','',el('span','','任务交付'),q.endNpc)));
        if(q.prerequisites.length)detail.append(section('前置任务',...q.prerequisites.map(p=>{
            const target=rows.find(r=>r.id===p.id);if(!target)return el('p','',p.title);
            return button(p.title,()=>{filters.region=target.region;filters.status='';region.value=target.region;status.value='';selectedId=target.id;page=Math.floor(filterJournalQuests(rows,filters,save,c).findIndex(q=>q.id===target.id)/pageSize);renderList();},'journal-prerequisite');
        })));
        if(q.requirements.length||q.validDate)detail.append(section('原版接取条件',...q.requirements.map(r=>el('p','',fill(r.max&&r.max!=='-1'?'{name}：{min} ～ {max}':'{name}：{min}',{name:r.name,min:r.min||'0',max:r.max}).text)),...(q.validDate?[el('p','',q.validDate)]:[])));
        detail.append(section('任务奖励',...(q.rewards.length?q.rewards.map(group=>el('div','journal-reward-group',rewardGroupCaption(group,el),el('div','journal-rewards',...group.items.map(r=>{const item=c.items[r.id];if(!item||r.id===113)return rewardChip(c,r,{el,className:'journal-reward'});const inspect=rewardChip(c,r,{el,button,onClick:()=>inspector.show(item,{trigger:inspect,source:q.title}),className:'journal-reward item-inspect-button'});inspect.setAttribute('aria-haspopup','dialog');inspect.setAttribute('aria-label',fill('查看{name}详情',{name:item.name}).text);return inspect;})))):[el('p','','无物品奖励')])));
        detail.append(el('footer','journal-footer',el('p','',fill('任务编号 {id} · 开放后可接取',{id:q.id}).text)));pinFooter();
    }
    function renderList(){
        if(quiet){
            if(current)select(current);
            else detail.replaceChildren(el('p','muted','先和营地导师聊聊，继续你的冒险。'));
            return;
        }
        if(locate){
            if(requestedId){
                const focus=focusJournalQuest(rows,filters,requestedId,pageSize,save,c,stats());
                const found=filterJournalQuests(rows,focus.filters,save,c,stats()).some(quest=>String(quest.id)===String(requestedId));
                if(found){filters.region=focus.filters.region;region.value=filters.region;page=focus.page;selectedId=requestedId;locate=false;}
            }else{
                const here=filterJournalQuests(rows,filters,save,c,stats());
                const index=here.findIndex(quest=>String(quest.id)===String(selectedId));
                if(index>=0)page=Math.floor(index/pageSize);
                if(index>=0||rows.length>c.quests.length)locate=false;
            }
        }
        const filtered=filterJournalQuests(rows,filters,save,c,stats()),pages=Math.max(1,Math.ceil(filtered.length/pageSize));
        page=Math.max(0,Math.min(page,pages-1));entries.clear();list.replaceChildren();pager.replaceChildren();
        setText(counter,'{shown} / {total} 项',{shown:filtered.length,total:rows.length});
        for(const [index,q] of filtered.slice(page*pageSize,(page+1)*pageSize).entries()){
            const b=button([el('span','journal-index',String(page*pageSize+index+1).padStart(2,'0')),el('span','journal-entry-text',el('strong','',q.title),el('small','',q.courseId||c.catalogQuests?.byId[q.id]?.learningLanguage?fill('语言任务 · {status}',{status:label(q)}).text:tr(label(q))))],()=>{userSelected=true;select(q);},'journal-entry');
            b.dataset.questId=q.id;b.setAttribute('aria-controls',detail.id);entries.set(q.id,b);list.append(b);
        }
        const previous=button('上一页',()=>{page--;renderList();},'secondary'),next=button('下一页',()=>{page++;renderList();},'secondary');
        previous.disabled=page===0;next.disabled=page===pages-1;
        const pageCount=el('span','journal-page-count');setText(pageCount,'{page} / {pages}',{page:page+1,pages});pager.append(previous,pageCount,next);
        const visible=filtered.slice(page*pageSize,(page+1)*pageSize);
        const initial=visible.find(q=>String(q.id)===String(selectedId))||visible[0];
        if(initial)select(initial);else{list.append(el('p','muted','没有符合条件的任务'));detail.replaceChildren(el('p','muted','请调整岛屿或任务状态。'));delete detail.dataset.questId;}
        list.scrollTop=0;
    }
    renderList();
    async function load(){
        loading.hidden=false;setText(loading,'正在读取全岛任务…');
        try{
            if(!assets.loadQuestJournal)throw Error('任务目录未配置');
            const data=await assets.loadQuestJournal();if(!body.isConnected)return;
            const playableIds=new Set(c.quests.map(q=>q.id));
            rows=[...languageRows,...data.quests.filter(q=>!q.obsolete).sort((a,b)=>Number(playableIds.has(b.id))-Number(playableIds.has(a.id))||a.id-b.id)];
            locate=!userSelected;loading.hidden=true;renderList();
        }catch(error){if(!body.isConnected)return;loading.replaceChildren(el('span','','全岛任务读取失败，已保留教学任务。'),button('重试',load,'secondary'));}
    }
    if(!quiet)load();
    box.addEventListener('keydown',event=>{
        if(event.key!=='Tab'||event.target.closest('dialog'))return;
        const controls=[...box.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]')].filter(n=>n.getClientRects().length);
        const first=controls[0],last=controls.at(-1);
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
    });
}
