import {fishingTuning as tuning,fishWeight,fishingSpecies,fishSize} from '../../adventure_fishing_records_core.js';
import {nextFishingGourd} from '../../adventure/presenters/hud_view_model.js';
import {fishingAlbumSummary} from '../../fishing_bounties_core.js';
import {createRng,hashSeed} from '../../rng_core.js';
import { previewDailyStamina, staminaMax } from '../../adventure_stamina_core.js';
import { createCloseButton } from '../../ui/controls.js';
import {watchTreeText} from '../../learning/language_tree_capture.js';
import {setText,fill,tr} from '../../locale_runtime.js';
import { drawFishingScene, fishingCatchLayout } from './view_adventure_fishing_art.js';
import {fishingPullMotion,FISHING_PULL_MS} from './view_adventure_fishing_motion.js';
import {createFishingReview} from './view_adventure_fishing_review.js';

const DIRECTIONS=[{id:'up',label:'上',symbol:'↑',x:0,y:-1},{id:'right',label:'右',symbol:'→',x:1,y:0},{id:'down',label:'下',symbol:'↓',x:0,y:1},{id:'left',label:'左',symbol:'←',x:-1,y:0}];
const KEY_DIRECTION={ArrowUp:'up',ArrowRight:'right',ArrowDown:'down',ArrowLeft:'left',KeyW:'up',KeyD:'right',KeyS:'down',KeyA:'left'};
const PRESS_FLASH={good:'按中',miss:'偏了',neutral:'收到'};
const PRESS_SEEN_MS=640;
const CAST_PROMPT='再来一竿？';
const weightLabel=grams=>fishWeight(grams,tr('千克'));
const CAST_MS=600, REEL_MS=1100, SHOW_MS=4200;
// Transient scene state; the callback remains the only inventory/persistence boundary.
export function createSceneFishing(root, cb, { el, button }) {
    // Optional presentation clock for deterministic replay; normal play uses real time.
    const clock=cb.clock||(()=>performance.now());
    const layer=el('div','scene-fishing');layer.hidden=true;
    const canvas=el('canvas','fishing-effects');canvas.setAttribute('aria-hidden','true');
    const context=canvas.getContext('2d');
    const status=el('div','fishing-status');status.setAttribute('role','status');
    const trigger=button('抛竿',()=>act(),'fishing-trigger');
    const directions=DIRECTIONS.map(d=>{
        const node=button('',()=>act(d.id),'fishing-direction');
        node.append(el('span','fishing-direction-glyph'));
        node.dataset.direction=d.id;
        node.setAttribute('aria-keyshortcuts',`Arrow${d.id[0].toUpperCase()}${d.id.slice(1)}`);
        return node;
    });
    const caught=el('div','fishing-catch-label');caught.setAttribute('role','status');
    const pressFlash=el('div','fishing-press-flash');pressFlash.setAttribute('role','status');pressFlash.setAttribute('aria-live','polite');pressFlash.hidden=true;
    const select=el('select','fishing-select');select.setAttribute('aria-label','选择捕鱼道具');
    const stamina=el('small','fishing-energy');
    const potions=el('div','fishing-potions');
    const gear=button('渔具',()=>{
        records.hidden=true;
        recordsButton.setAttribute('aria-expanded','false');
        showTools(tools.hidden);
    },'fishing-gear');
    gear.setAttribute('aria-expanded','false');
    const netName=el('strong','fishing-net-name');
    const claimNet=button('领取普通奖励',()=>{
        if(!active||busy()||netId||netGourdIndex===null||claimNet.disabled||tools.hidden)return;
        if(!cb.action({type:'checkin',index:netGourdIndex}))return;
        claimNet.disabled=true;
        say('渔网到手，点「抛竿」试试！');
    },'primary fishing-net-claim');
    const stopAtShore=button('结束钓鱼',()=>stop(),'secondary fishing-net-stop');
    const supply=el('div','fishing-net-supply',netName,claimNet,stopAtShore);
    const gearHint=el('small');
    const tools=el('section','fishing-tools',select,gearHint,supply,potions);tools.hidden=true;
    tools.setAttribute('role','region');tools.setAttribute('aria-label','捕鱼道具');
    const species=el('select','fishing-select');species.setAttribute('aria-label','选择鱼种排行榜');
    const recordList=el('div','fishing-record-list');
    const recordTitle=el('strong'),recordHint=el('small');
    const records=el('section','fishing-records',recordTitle,species,recordList,recordHint);records.hidden=true;
    records.setAttribute('role','region');records.setAttribute('aria-label','个人钓鱼排行榜');
    const recordsButton=button('纪录',()=>{
        records.hidden=!records.hidden;
        recordsButton.setAttribute('aria-expanded',String(!records.hidden));
        showTools(records.hidden&&needsSupplies());
        refreshRecords();
    },'fishing-gear');
    recordsButton.setAttribute('aria-expanded','false');
    species.addEventListener('change',refreshRecords);
    const closeFishing=createCloseButton(()=>stop(),'结束钓鱼');
    const controls=el('div','fishing-controls',stamina,gear,recordsButton,closeFishing);
    const companion=el('section','fishing-companion');companion.hidden=true;
    layer.append(canvas,status,trigger,...directions,pressFlash,caught,companion,controls,tools,records);root.append(layer);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let active=false,model,water,netId=null,phase='idle',at=0,castNumber=0,biteAt=0,pending=null,result=null,lastInventory='',count=0;
    let lastSize='',pulls=0,pullGoal=3,fightRng,nextBite=0,lastPull=-Infinity,expectedDirection=null,rounds=0,mistakes=0,restPenalized=false;
    let pullDirection=null,pullAt=-Infinity,pullFeedback='',pressSerial=0;
    let invitation=null,missedLastCast=false,stopWatchingCall=null;
    // Keep the manual bite sequence only until the next cast or exit.
    let review=null;
    function clearInvitation(){
        clearCall();
        review?.panel?.cancel();
        review=null;
        invitation=null;
        companion.hidden=true;
        companion.replaceChildren();
    }
    // Ending the catch animation or closing records must not interrupt a handoff.
    function needsSupplies(){
        return !netId&&phase==='idle'&&!review?.panel?.reading;
    }
    function resumeSupplies(){
        if(records.hidden&&needsSupplies())showTools(true);
    }
    function showInvitation(offer){
        if(!offer)return;
        invitation=offer;
        function phrase(line,tag){
            const text=el(tag,'fishing-phrase');
            text.lang=offer.lang;
            text.textContent=line.text;
            watchTreeText(text,{source:'companion-chat',label:'伙伴聊天',locale:offer.lang,text:line.text});
            return text;
        }
        function answer(choice){
            if(offer!==invitation||!active||companion.hidden||busy()||answers.hidden)return;
            if(!offer.reply(choice)){clearInvitation();return;}
            if(choice==='rest')stop();
            else act(undefined,offer);
        }
        const prompt=el('div','fishing-prompt',el('span','fishing-author',offer.name+' · AI'),phrase(offer.line,'strong'));
        prompt.setAttribute('role','status');
        const hint=el('small','',offer.line.hint);
        const answers=offer.again?el('div','fishing-answers'):null;
        const source=review?.guide??offer.quiz;
        if(review?.steps.length&&source?.canReview?.()){
            const steps=review.steps.map(({id,symbol,line})=>{
                const {text,hint}=line??source.direction(id);
                return {id,text,hint:symbol+' '+hint};
            });
            review.panel=createFishingReview({
                el,button,original:el('div','fishing-review-original',prompt,hint),answers,
                steps,lang:source.lang,startBlind:!review.guide,directions:DIRECTIONS,watch:watchDirection,onDone:resumeSupplies,
                canUse(){
                    if(offer!==invitation||!active||companion.hidden||!records.hidden||!tools.hidden||busy())return false;
                    if(source.canReview())return true;
                    clearInvitation();
                    resumeSupplies();
                    return false;
                },
            });
            companion.replaceChildren(review.panel.head,review.panel.arrows);
        }else companion.replaceChildren(prompt,hint);
        if(answers){
            for(const choice of ['again','rest']){
                const btn=button('',()=>answer(choice),choice==='again'?'primary fishing-again':'secondary fishing-rest');
                btn.append(phrase(offer[choice],'span'),el('small','',offer[choice].hint));
                answers.append(btn);
            }
            companion.append(answers);
        }
    }
    function pulse(pattern){if(!reduced.matches)cb.vibrate?.(pattern);}
    function refreshRecords(){
        const id=Number(species.value)||fishingSpecies[0],rows=model.save.fishingRecords?.byFish[id]||[];
        const album=fishingAlbumSummary(model.save,model.assets.content);
        const spRow=album.speciesRows.find(r=>r.id===id);
        recordList.replaceChildren();
        if(!rows.length)recordList.append(el('p','',tr('还没有这条鱼的纪录，去试试吧。')));
        rows.forEach((row,i)=>recordList.append(el('div','fishing-record-row',el('span','',fill(`第 {v0} 名`,{v0:String(i+1)}).text),el('strong','',weightLabel(row.grams)))));
        if(spRow){
            for(const tier of spRow.tiers){
                const bountyRow=el('div','fishing-record-row fishing-bounty-row',el('span','',tr(tier.label)));
                const claim=button(tr(tier.claimed?'已领':tier.claimable?'领赏金':'未达标'),()=>{
                    if(busy()||!tier.claimable)return;
                    const res=cb.action({type:'fishing-bounty',bountyId:tier.id});
                    if(res?.changed){say(res.message||'已领取钓鱼赏金！');lastInventory='';refresh();}
                },tier.claimable?'primary small':'secondary small');
                claim.disabled=!tier.claimable||busy();
                bountyRow.append(claim);
                recordList.append(bountyRow);
            }
        }
        setText(recordsButton,album.claimableCount>0?fill('纪录 · 赏金 {n}',{n:album.claimableCount}).text:'纪录');
    }
    function clearCall(){
        stopWatchingCall?.();
        stopWatchingCall=null;
    }
    function say(text){
        clearCall();
        setText(status,text);
    }
    function watchDirection(word,lang){
        return watchTreeText(word,{source:'companion-fishing',label:'伙伴指方向',locale:lang,text:word.textContent});
    }
    function showBite(chosen){
        const guide=review?.guide;
        const line=guide?.direction(chosen.id);
        // Record the lit arrow, never the player's answer. Guided reviews only
        // include calls that were actually shown.
        if(review&&(!guide||line))review.steps.push({id:chosen.id,symbol:chosen.symbol,line});
        if(!line){
            say(fill('向{v0}提竿！ {v1}/{v2}',{v0:chosen.label,v1:rounds+1,v2:pullGoal}).text);
            return;
        }
        const word=el('strong','fishing-call-word');
        word.lang=guide.lang;
        word.textContent=line.text;
        const label=el('small','fishing-call-label',guide.name+' · AI',el('span','',`${rounds+1}/${pullGoal}`));
        const hint=el('span','fishing-call-hint');
        hint.textContent=chosen.symbol+' '+line.hint;
        delete status.dataset.zh;
        status.replaceChildren(el('div','fishing-call',label,word,hint));
        stopWatchingCall=watchDirection(word,guide.lang);
    }
    function net(){return model.assets.content.fishing.nets.find(row=>row.id===netId);}
    function busy(){return !['idle','show'].includes(phase);}
    let netGourdIndex=null,nextSupplyUpdate=0;
    function showTools(open){
        tools.hidden=!open;
        gear.setAttribute('aria-expanded',String(open));
        if(open)nextSupplyUpdate=0;
    }
    function castProblem(energy=previewDailyStamina(model.save,model.assets.content)){
        const tool=net();
        if(!tool)return '没有捕鱼道具了';
        if(energy<tool.staminaRequired)return '精力不足，打开渔具使用药剂';
        return '';
    }
    function showCastProblem(problem){
        say(problem);
        resumeSupplies();
    }
    function refreshSupply(time){
        if(supply.hidden||tools.hidden||time<nextSupplyUpdate)return;
        nextSupplyUpdate=time+1000;
        const offer=nextFishingGourd(model);
        netGourdIndex=offer?.index??null;
        claimNet.hidden=!offer;
        claimNet.disabled=!offer?.ready;
        if(!offer){
            setText(netName,'今天的葫芦渔网已领完');
            return;
        }
        setText(netName,'米酒葫芦 · {name} × {count}',{name:offer.name,count:offer.count});
        if(offer.ready)setText(claimNet,'领取普通奖励');
        else if(offer.remainingMs>60000)setText(claimNet,'还需 {minutes} 分钟',{minutes:Math.ceil((offer.remainingMs-1)/60000)});
        else setText(claimNet,'还需 {seconds} 秒',{seconds:Math.ceil(offer.remainingMs/1000)});
    }
    function refresh(){
        const {save,assets:{content}}=model,catalog=content.fishing;
        const currentStamina=previewDailyStamina(save,content);
        const signature=JSON.stringify([catalog.nets.map(n=>save.inventory[n.id]),catalog.potions.map(p=>save.inventory[p.id]),currentStamina,save.fishingRecords?.total,save.fishingBounties?.length]);
        if(signature===lastInventory)return;
        lastInventory=signature;refreshRecords();
        const owned=catalog.nets.filter(n=>save.inventory[n.id]>0);
        if(!owned.some(n=>n.id===netId))netId=owned[0]?.id??null;
        supply.hidden=!!netId||!content.checkinConfig;
        select.hidden=gearHint.hidden=!supply.hidden;
        nextSupplyUpdate=0;
        select.replaceChildren();
        for(const item of catalog.nets){
            const quantity=save.inventory[item.id]||0;
            const option=el('option');
            setText(option,'{name} ×{count}',{name:content.items[item.id].name,count:quantity});
            option.value=String(item.id);option.disabled=!quantity;option.selected=item.id===netId;select.append(option);
        }
        setText(stamina,fill(`精力 {v0} · 渔获 {v1}`,{v0:String(currentStamina),v1:String(count)}).text);
        potions.replaceChildren();
        for(const item of catalog.potions){
            if(item.blocked||!(save.inventory[item.id]>0))continue;
            const usePotion=button(fill(`使用{v0} ×{v1}`,{v0:String(content.items[item.id].name),v1:String(save.inventory[item.id])}).text,()=>{
                if(busy())return;
                const answer=cb.action({type:'stamina-potion',itemId:item.id});say(answer?.message||'药剂使用失败，请重试。');lastInventory='';
            },'secondary');
            usePotion.disabled=currentStamina>=staminaMax(content);
            if(usePotion.disabled)usePotion.title=tr('精力已满');
            potions.append(usePotion);
        }
    }
    select.addEventListener('change',()=>{if(busy())return;netId=Number(select.value);say(net()?.absolutelyHit?'必中道具会自动提竿；手动提竿有机会钓到更大的鱼':'咬钩后，按金色方向提竿；方向键或 WASD 也可以');});
    function state(next,time=clock()){
        phase=next;at=time;layer.dataset.phase=next;
        layer.dataset.direction=next==='bite'?expectedDirection||'':'';
        // A late tap on a disappearing arrow must not walk the player off the pier.
        // Keep only the original hit areas until the manual reel animation ends.
        const guard=next==='reel'&&rounds>0;
        const showKeys=['cast','wait','bite','rest'].includes(next);
        for(const node of directions){
            node.dataset.active=String(next==='bite'&&node.dataset.direction===expectedDirection);
            node.hidden=!showKeys&&!guard;
            node.disabled=guard||next==='cast'||!!pending?.automatic;
            node.setAttribute('aria-hidden',String(!showKeys));
        }
        const labels={idle:'抛竿',cast:'抛线中',wait:'等咬钩',bite:'提竿！',rest:'松线',reel:'收杆中',show:'再抛一竿'};
        setText(trigger,labels[next]);trigger.setAttribute('aria-label',trigger.textContent);
    }
    function start(point,value){
        pullDirection=null;pullAt=-Infinity;
        if(!active)cb.activeChanged?.(true);
        missedLastCast=false;
        model=value;water={...point};active=true;pending=null;result=null;castNumber=0;count=0;lastInventory='';
        layer.hidden=false;root.classList.add('is-fishing');showTools(false);caught.hidden=true;
        // This layer is constructed before the player picks an interface language.
        clearInvitation();
        closeFishing.title=tr('结束钓鱼');
        closeFishing.setAttribute('aria-label',closeFishing.title);
        setText(recordTitle,'个人重量榜');
        setText(recordHint,'每种鱼保留前十。首次上岸、钓到大鱼或巨物都能领赏金。');
        records.setAttribute('aria-label',tr('个人钓鱼排行榜'));
        species.setAttribute('aria-label',tr('选择鱼种排行榜'));
        setText(gear,'渔具');
        setText(stopAtShore,'结束钓鱼');
        setText(gearHint,'沿用背包中的渔网和捕鱼器，每次成功结算消耗一份。');
        tools.setAttribute('aria-label',tr('捕鱼道具'));
        select.setAttribute('aria-label',tr('选择捕鱼道具'));
        directions.forEach((node,i)=>{
            const {symbol,label}=DIRECTIONS[i];
            node.lastElementChild.textContent=`${symbol} ${tr(label)}`;
            node.setAttribute('aria-label',fill('向{v0}提竿',{v0:label}).text);
        });
        species.replaceChildren();
        for(const id of fishingSpecies){const option=el('option','',tr(model.assets.content.items[id]?.name||'鱼'));option.value=String(id);species.append(option);}
        records.hidden=true;recordsButton.setAttribute('aria-expanded','false');
        state('idle');refresh();act();
    }
    function stop(restoreFocus=true){
        if(!active)return;
        clearInvitation();
        cb.activeChanged?.(false);cb.vibrate?.(0);active=false;pending=null;result=null;pullDirection=null;pullAt=-Infinity;pressSerial=0;pressFlash.hidden=true;pressFlash.classList.remove('is-on');layer.hidden=true;root.classList.remove('is-fishing');
        if(restoreFocus)cb.focus?.();
    }
    function act(direction,offer){
        // Only an explicit reply may end a review with another cast. Opening
        // gear must not put a live cast button beneath the old hint position.
        if(!active||(!offer&&review?.panel?.reading))return;
        const now=clock();
        advance(now);
        // Water taps and Space only cast; they cannot substitute for a direction.
        if(busy()&&!direction)return;
        if(phase==='cast'||phase==='reel')return;
        if(direction&&['wait','bite','rest'].includes(phase)&&!pending?.automatic){
            pullDirection=direction;pullAt=now;pressSerial+=1;
            pullFeedback=phase==='bite'?(direction===expectedDirection?'good':'miss'):'neutral';
        }
        if(phase==='wait'){
            if(pending?.automatic)return;
            say('别急，等金色方向亮起；按中一次就有收获');return;
        }
        if(phase==='rest'){if(now-lastPull>tuning.fishingInputGraceMs&&!restPenalized){mistakes=Math.min(pullGoal,mistakes+1);restPenalized=true;say('松线稍等，收得太急会让鱼变小');}return;}
        if(phase==='bite'){resolvePull(direction===expectedDirection,now);return;}
        if(direction||(phase!=='idle'&&phase!=='show'))return;
        const problem=castProblem();
        if(problem){showCastProblem(problem);return;}
        clearInvitation();
        result=null;caught.hidden=true;showTools(false);records.hidden=true;recordsButton.setAttribute('aria-expanded','false');
        const automatic=!!net().absolutelyHit;
        pending={netId,automatic};
        if(!automatic)review={guide:offer?.direction?offer:null,steps:[]};
        fightRng=createRng(hashSeed(`${model.save.seed}:${model.save.revision}:${castNumber}:fish-fight`));
        pulls=0;pullGoal=fightRng.int(tuning.fishingMinPulls,tuning.fishingMaxPulls);lastPull=-Infinity;expectedDirection=null;rounds=0;mistakes=0;restPenalized=false;
        // Deterministic visual variation, independent of the reward RNG.
        biteAt=now+CAST_MS+1400+(castNumber++%3)*420;
        cb.sound?.('splash');state('cast',now);say('抛竿…');
    }
    function resolvePull(correct,time){
        rounds++;if(correct){pulls++;pulse([30,35,45]);}else pulse(15);
        lastPull=time;restPenalized=false;
        if(rounds>=pullGoal){finish(pulls>0,time,pulls?'稳稳收鱼！':'这次没有按中，再试一次吧');return;}
        nextBite=time+fightRng.int(tuning.fishingRestMinMs,tuning.fishingRestMaxMs);
        state('rest',time);say(fill(`{v0} {v1}/{v2} · 松线稍等`,{v0:String(correct?'拉住了！':pulls?'鱼还在！这次会小一点':'没关系，下次按中就有收获'),v1:String(rounds),v2:String(pullGoal)}).text);
    }
    function finish(hit,time,message){
        if(!pending)return;
        const action={type:'fish',netId:pending.netId,hit,fishingPerformance:pending.automatic?{hits:1,rounds:2,mistakes:0}:{hits:pulls,rounds:pullGoal,mistakes}};pending=null;
        const answer=cb.action(action);
        result=answer&&typeof answer==='object'?answer:null;
        if(result?.caught)count+=result.items.reduce((sum,item)=>sum+item.count,0);
        lastInventory='';
        if(!result){review=null;missedLastCast=false;state('idle',time);say('保存失败，请重试');return;}
        cb.sound?.(result.caught?'catch':'miss');
        state('reel',time);
        say(result.caught?'钓到了！':message||result.message||'鱼儿溜走了');
        const weighed=result?.catches||[];
        const best=weighed.filter(row=>row.rank).sort((a,b)=>a.rank-b.rank)[0];
        const trophy=weighed.slice().sort((a,b)=>b.grams-a.grams)[0];
        const size=fishSize(trophy?.grams||0);
        const title=size==='huge'?'巨物上岸！':size==='large'?'大鱼上岸！':'';
        const lines=weighed.length
            ?weighed.map(row=>tr(model.assets.content.items[row.itemId]?.name||'鱼')+' '+weightLabel(row.grams))
            :(result.items||[]).map(item=>fill('{name} ×{count}',{name:item.name,count:item.count}).text);
        if(title)lines.unshift(tr(title));
        if(best)lines.push(best.newBest?tr('个人新纪录！'):fill('进入该鱼种前十 · 第 {rank} 名',{rank:best.rank}).text);
        caught.textContent=result.caught?lines.join('\n'):'';
        if(best)species.value=String(best.itemId);
        pulse(result.caught?(size==='normal'?[55,50,90]:[70,40,90,50,130]):[60]);
    }
    function advance(time){
        if(phase==='cast'&&time-at>=CAST_MS){state('wait',at+CAST_MS);say('等浮漂沉下去…');}
        if((phase==='wait'&&time>=biteAt)||(phase==='rest'&&time>=nextBite)){
            const start=phase==='wait'?biteAt:nextBite;
            const choices=DIRECTIONS.filter(d=>d.id!==expectedDirection);
            const chosen=choices[fightRng.int(0,choices.length-1)];expectedDirection=chosen.id;
            state('bite',start);showBite(chosen);pulse(25);
        }
        if(phase==='bite'){
            if(pending?.automatic)finish(true,time);
            else if(!reduced.matches&&time-at>tuning.fishingBiteMs-rounds*tuning.fishingWindowStepMs)resolvePull(false,time);
        }
        if(phase==='reel'&&time-at>=REEL_MS){
            state('show',at+REEL_MS);
            say(result?.caught?'好收获！':result?.message||'再试一次吧');
            refresh();
            const repeatedMiss=missedLastCast;
            missedLastCast=false;
            if(result?.caught){
                const size=fishSize(Math.max(0,...(result.catches||[]).map(row=>row.grams)));
                showInvitation(cb.onCatch?.(size,!castProblem()));
            }else if(result?.caught===false&&!result.spent&&rounds===pullGoal&&pulls===0){
                // Only completed manual misses need a direction tip. Automatic gear can lose a fish too.
                const offer=cb.onMiss?.(!castProblem(),repeatedMiss);
                missedLastCast=!!offer;
                showInvitation(offer);
            }
        }
        if(phase==='show'&&time-at>SHOW_MS){
            state('idle',time);result=null;caught.hidden=true;
            // Keep the catch and the companion's cheer visible before opening supplies.
            const problem=castProblem();
            if(problem)showCastProblem(problem);
            else say(CAST_PROMPT);
        }
    }
    function aim(point){if(active&&point&&!review?.panel?.reading&&cb.isWater(point))act();}
    function key(event){
        if(!active)return false;
        if(event.key==='Escape'){stop();return true;}
        if(['SELECT','INPUT','TEXTAREA'].includes(event.target.tagName))return false;
        const direction=KEY_DIRECTION[event.code];
        if(direction){
            if(!event.repeat){
                if(review?.panel?.reading)review.panel.guess(direction);
                else act(direction);
            }
            return true;
        }
        if(event.code==='Space'&&!['SELECT','INPUT','TEXTAREA','BUTTON'].includes(event.target.tagName)){
            if(!event.repeat&&!review?.panel?.reading)act();return true;
        }
        return false;
    }
    // Keep native button activation out of the second player's keyboard map.
    function buttonKey(event){
        if(event.target.tagName!=='BUTTON'||(event.key!=='Enter'&&event.key!==' '))return;
        event.stopPropagation();
        if(event.repeat)event.preventDefault();
    }
    layer.addEventListener('keyup',buttonKey);
    layer.addEventListener('keydown',event=>{
        if(event.key==='Escape'){event.preventDefault();event.stopPropagation();stop();return;}
        buttonKey(event);
        if(event.repeat&&event.code==='Space')event.preventDefault();
    });
    function pose(time){
        if(!active||!model?.save.position)return null;
        const hero=model.save.position,side=water.x<hero.x?-1:1;
        const elapsed=Math.max(0,time-at),animate=!reduced.matches;
        const lean=animate?(phase==='cast'?Math.sin(elapsed/CAST_MS*Math.PI)*side*.16:phase==='reel'?-side*Math.sin(Math.min(1,elapsed/REEL_MS)*Math.PI)*.23:phase==='rest'?-side*(.12+Math.sin(elapsed/35)*.035):phase==='bite'?-side*(.06+Math.sin(elapsed/45)*.025):0):0;
        const lift=animate&&phase==='show'&&result?.caught?Math.max(0,Math.sin(Math.min(1,elapsed/420)*Math.PI))*10:0;
        const pull=fishingPullMotion(pullDirection,time-pullAt,reduced.matches);
        return {facing:side<0?1:2,lean:lean+pull.x*.2,lift:lift-pull.y*9,pullX:pull.x,pullY:pull.y};
    }
    function update(value,time,project,companionPosition){
        if(!active)return;
        model=value;advance(time);refresh();refreshSupply(time);
        const w=root.clientWidth,h=root.clientHeight,dpr=Math.min(2,globalThis.devicePixelRatio||1);
        if(`${w}:${h}:${dpr}`!==lastSize){lastSize=`${w}:${h}:${dpr}`;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
        context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,w,h);
        const hero=project(model.save.position),target=project(water),origin=project({x:0,y:0}),unit=project({x:1,y:1});
        const scale=Math.abs(unit.x-origin.x),side=target.x<hero.x?-1:1;
        const companionSide=companionPosition?Math.sign(companionPosition.x-model.save.position.x):0;
        const drawing={width:w,height:h,companionSide,phase,elapsed:Math.max(0,time-at),time,hero,target,scale,pose:pose(time),reduced:reduced.matches,result,compact:h<520};
        drawFishingScene(context,drawing,model.assets);
        function place(node,x,y,margin=30){node.style.left=`${Math.max(margin,Math.min(w-margin,x))}px`;node.style.top=`${Math.max(24,Math.min(h-36,y))}px`;}
        const compact=h<520,leftDock=compact&&hero.x>=400;
        // Keep the cast button opposite the tools panel, whichever way the water is.
        const panelSide=compact?(leftDock?-1:1):side;
        place(trigger,hero.x-panelSide*70,hero.y+(compact?35:-30));
        const reading=!!review?.panel?.reading;
        status.hidden=!!(result?.caught&&phase==='show')||(reading&&status.dataset.zh===CAST_PROMPT);
        const centerY=hero.y-40*scale;
        const ringY=compact?68:78;
        directions.forEach((node,i)=>{
            const d=DIRECTIONS[i];
            // Leave room below the 63px HUD for the 60px key's 1.42x pop.
            const minY=compact?(d.x?108:44):38;
            place(node,hero.x+d.x*86,Math.max(minY,centerY+d.y*ringY),34);
            const responding=d.id===pullDirection&&time-pullAt>=0&&time-pullAt<PRESS_SEEN_MS;
            const impulse=responding?fishingPullMotion(pullDirection,time-pullAt,reduced.matches):{x:0,y:0,strength:0};
            node.dataset.feedback=responding?pullFeedback:'';
            if(responding&&node.dataset.burst!==String(pressSerial)){
                node.dataset.burst=String(pressSerial);
                node.classList.remove('is-pressed');
                node.getBoundingClientRect();
                node.classList.add('is-pressed');
            }else if(!responding&&node.dataset.burst){
                node.classList.remove('is-pressed');
                node.dataset.burst='';
            }
            node.style.setProperty('--pull-x',`${impulse.x*18}px`);
            node.style.setProperty('--pull-y',`${impulse.y*18}px`);
            node.style.setProperty('--pull-scale',String(1+impulse.strength*.42));
            node.style.setProperty('--pull-ring',String(1+impulse.strength*.7));
        });
        const pressed=directions.find(node=>node.dataset.burst===String(pressSerial)&&node.dataset.feedback);
        if(pressed){
            pressFlash.hidden=false;
            if(pressFlash.dataset.burst!==String(pressSerial)){
                pressFlash.dataset.burst=String(pressSerial);
                pressFlash.dataset.feedback=pullFeedback;
                setText(pressFlash,PRESS_FLASH[pullFeedback]||'收到');
                pressFlash.classList.remove('is-on');
                pressFlash.getBoundingClientRect();
                pressFlash.classList.add('is-on');
            }
            // Above the upper key the feedback would cover the HUD or the next instruction.
            if(compact||centerY<300||pressed.dataset.direction==='up'){
                place(pressFlash,hero.x+96,compact?44:Math.max(100,centerY-68),48);
            }else place(pressFlash,parseFloat(pressed.style.left)||hero.x,(parseFloat(pressed.style.top)||centerY)-52,36);
        }else{pressFlash.hidden=true;pressFlash.classList.remove('is-on');}
        // Leave the top HUD and the four pull directions clear on short phones.
        companion.hidden=!invitation||!tools.hidden||!records.hidden;
        // On short screens the settings button fills the old upper-right gap.
        // Reserve 8px at the edge, 86px to the left key, its 30px radius,
        // up to 14px of shake or expansion, and 4px between key and text.
        const narrow=compact&&!leftDock&&companion.hidden;
        const statusWidth=narrow?Math.min(220,Math.max(120,hero.x-142)):220;
        status.style.maxWidth=statusWidth+'px';
        const statusY=compact?Math.max(162,hero.y-28)
            :centerY<300&&busy()?hero.y+170:Math.max(130,centerY-148);
        place(status,narrow?8+statusWidth/2:leftDock?138:hero.x,statusY,statusWidth/2+4);
        let controlX=hero.x,controlY=hero.y+108;
        if(!companion.hidden){
            const width=companion.offsetWidth||280,height=companion.offsetHeight||112;
            const top=Math.min(compact?Math.max(128,hero.y-20):hero.y+144,h-height-8);
            place(companion,compact?width/2+8:hero.x,top,width/2+8);
            // Keep the net-retained message visible during the miss result.
            if((invitation.again||reading)&&phase!=='show')status.hidden=true;
            if(compact){
                // Keep the reply buttons clear even with long localized gear labels.
                controlX=Math.max(hero.x,width+24+controls.offsetWidth/2);
                if(width+controls.offsetWidth+28>w)controlY=Math.max(controlY,top+height+32);
                // The usual landscape status position can be inside the reply card.
                if(!status.hidden)place(status,(width+8+w)/2,Math.min(h-36,controlY)-52,110);
            }
        }
        place(controls,controlX,controlY,Math.min((controls.offsetWidth||274)/2+4,w/2));
        // Below the toolbar allow 250px for records and 52px for the bottom HUD.
        // Above it, keep the star-trail button clear and scroll the list if needed.
        const recordsAbove=!compact&&hero.y+144+250>h-52;
        const panelY=compact?Math.max(68,hero.y-160):recordsAbove?Math.max(128,hero.y-210):hero.y+144;
        if(recordsAbove&&!records.hidden)status.hidden=true;
        const toolsY=leftDock?statusY+38:compact?Math.max(74,hero.y-80):hero.y+144;
        place(tools,leftDock?138:compact?hero.x+185:hero.x,toolsY,Math.min(130,w/2));
        const bottom=compact&&!leftDock?hero.y+76:h-52;
        tools.style.maxHeight=Math.min(160,Math.max(96,bottom-toolsY))+'px';
        const recordsRoom=Math.min(controlY,h-36)-32-panelY;
        records.style.maxHeight=compact||recordsAbove?Math.max(90,Math.min(250,recordsRoom))+'px':'';
        place(records,compact?hero.x+185:hero.x,panelY,Math.min(140,w/2));
        const trophyLayout=fishingCatchLayout(drawing);
        place(caught,trophyLayout.labelX,trophyLayout.labelY,110);
        caught.hidden=!records.hidden||!tools.hidden||!(result?.caught&&phase==='show');
        if(!caught.hidden){
            // Wrapped names / double catches must stay readable even near the top edge.
            const halfWidth=(caught.offsetWidth||220)/2,halfHeight=(caught.offsetHeight||76)/2;
            caught.style.left=`${Math.max(halfWidth+8,Math.min(w-halfWidth-8,trophyLayout.labelX))}px`;
            caught.style.top=`${Math.max(halfHeight+70,Math.min(h-halfHeight-8,trophyLayout.labelY))}px`;
        }
        const energy=previewDailyStamina(model.save,model.assets.content);
        trigger.hidden=reading||!records.hidden||busy()||!!castProblem(energy)||(!companion.hidden&&!!invitation?.again);
        trigger.disabled=['cast','reel'].includes(phase);
        gear.disabled=busy();recordsButton.disabled=busy();select.disabled=busy()||!netId;
        const potionBlocked=busy()||energy>=staminaMax(model.assets.content);
        for(const node of potions.children)node.disabled=potionBlocked;
    }
    return {start,stop,aim,key,update,pose,get active(){return active;}};
}
