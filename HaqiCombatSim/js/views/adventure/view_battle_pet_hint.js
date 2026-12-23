import {selectableCards,canCast,PET_CARD_SEQ_BASE} from '../../combat_unit_core.js';
import {validTargets} from '../../combat_arena_core.js';
import {createActorSpeech,placeActorSpeech} from './view_actor_speech.js';
import {fill,setText,tr} from '../../locale_runtime.js';
import {trainingSpeechVisible} from '../../opening_training_core.js';
import {battleViewport,compactReplyRect} from '../../battle_viewport_core.js';
// DOM speech balloon anchored to the same screen positions as battle actors.
export function nearestBattlePet(battle,save,content,positions,scale=1){
    const hero=battle.sides.near[0],origin=positions[hero.id];
    if(!origin||hero.hp<=0)return null;
    const pets=battle.sides.near.filter(u=>u.hp>0&&u.speciesId&&positions[u.id]).map(u=>({
        id:u.id,name:content.pets?.[u.speciesId]?.name||u.name,x:positions[u.id].x,y:positions[u.id].y,head:96*scale,
    }));
    const supportId=save.formation?.[save.heroSlot],support=save.pets?.[supportId];
    if(support&&content.pets?.[support.speciesId||supportId]?.art)pets.push({id:support.id,name:content.pets[support.speciesId||supportId].name,x:origin.x+36*scale,y:origin.y,head:60*scale});
    return pets.sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y)||String(a.id).localeCompare(String(b.id)))[0]||null;
}
export function createBattlePetHint(model,{el,onDismiss}){
    const candidate=model.aiHint;
    if(model.aiHintsMuted||model.animating||model.battle.finished||model.selected||!candidate)return null;
    const action=candidate.action,hero=model.battle.sides.near[0];
    // Revalidate cached advice against the live hand, including the separate pet pile.
    if(!action.pass){
        const card=model.battle.resolved?.cards[action.key];
        if(hero.hp<=0||hero.stunned||(model.discarded||[]).includes(action.seq)
            ||!selectableCards(hero).some(h=>h.seq===action.seq&&h.key===action.key)
            ||!canCast(hero,card,model.battle.resolved)
            ||!validTargets(model.battle,hero,card).some(target=>target.id===action.targetId))return null;
    }
    const petCard=!action.pass&&action.seq>=PET_CARD_SEQ_BASE;
    const cardName=model.assets.dataset.cards[action.key]?.name;
    const target=model.battle.unitsById[action.targetId]?.name;
    const dropped=(action.discardSeqs||[]).map(seq=>model.assets.dataset.cards[model.battle.sides.near[0].deckSeq[seq]]?.name).filter(Boolean);
    const pattern=action.pass
        ?(dropped.length?'弃掉「{card}」，换张牌。':'先攒魔力，等机会。')
        :!cardName?null:petCard
            ?model.petCardsOpen
                ?(target?'「{card}」选{target}。':'试试「{card}」。')
                :'试试宠物卡「{card}」。'
            :(target?'「{card}」选{target}。':'试试「{card}」。');
    if(!pattern)return null;
    const vars={card:action.pass?dropped[0]:cardName,target};
    const text=el('p','');setText(text,pattern,vars);
    const message=text.textContent;
    const bubble=el('aside','battle-pet-hint',text);
    bubble.style.setProperty('--pet-hint-tail','14px');
    bubble.setAttribute('aria-live','polite');bubble.hidden=true;
    bubble.setAttribute('role','button');bubble.setAttribute('tabindex','0');
    bubble.setAttribute('aria-label',fill('{message} 点击收起提示',{message}).text);
    const dismiss=event=>{event.stopPropagation();bubble.hintDismissed=true;bubble.hidden=true;onDismiss?.();};
    bubble.onclick=dismiss;
    bubble.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();dismiss(event);}};
    return bubble;
}
export function updateBattlePetHint(root,battle,save,content,canvas){
    const bubble=root.battlePetHint;if(!bubble)return;
    // Do not cache measurements from a hidden cinematic frame. Re-anchor when
    // the normal arena returns, even if the actor's position is unchanged.
    if(canvas.battleCamera?.active){bubble.hidden=true;bubble.lastLayoutKey='';return;}
    const {scale}=battleViewport(canvas.clientWidth||root.clientWidth,canvas.clientHeight),pet=nearestBattlePet(battle,save,content,canvas.battlePositions||{},scale);
    // Hints are passive speech from a visible living pet.
    if(!pet||bubble.hintDismissed){bubble.hidden=true;bubble.lastLayoutKey='';return;}
    bubble.hidden=false;
    bubble.dataset.petId=pet?.id||'';
    const x=canvas.offsetLeft+pet.x,y=canvas.offsetTop+pet.y-pet.head;
    const statusRects=canvas.battleStatusRects||[];
    const controls=(root.battleHintObstacles||[]).filter(node=>!node.hidden&&node.offsetWidth&&node.offsetHeight);
    const bounds=controls.length?root.getBoundingClientRect():null;
    const controlRects=controls.map(node=>{const rect=node.getBoundingClientRect();return {x:rect.left-bounds.left,y:rect.top-bounds.top,width:rect.width,height:rect.height};});
    const layoutKey=JSON.stringify([pet.id,x,y,root.clientWidth,root.clientHeight,bubble.offsetWidth,bubble.offsetHeight,[...statusRects,...controlRects].map(({x,y,width,height})=>[x,y,width,height])]);
    if(bubble.lastLayoutKey===layoutKey){bubble.hidden=!!bubble.lastLayoutHidden;return;}
    bubble.lastLayoutKey=layoutKey;
    // Grow rightwards from the pet instead of centering over the hero. On narrow
    // screens wrap the text within the remaining space rather than shifting left.
    const left=Math.max(8,Math.min(root.clientWidth-96,x));
    bubble.style.maxWidth=`${Math.max(80,Math.min(root.clientWidth<=650?230:280,root.clientWidth-left-8))}px`;
    const width=bubble.offsetWidth,height=bubble.offsetHeight;
    bubble.style.left=`${left}px`;bubble.style.top=`${Math.max(8,y-height-8)}px`;
    bubble.style.setProperty('--pet-hint-tail',`${Math.max(14,Math.min(width-14,x-left))}px`);
    const obstacles=[...statusRects.map(rect=>({...rect,x:rect.x+canvas.offsetLeft,y:rect.y+canvas.offsetTop})),...controlRects];
    // Passive advice must leave the hand and action buttons available on phones.
    // Actor speech is laid out afterwards, above this hint when their columns overlap.
    if(obstacles.length){
        placeActorSpeech(bubble,root,{x:left+width/2-14,y},obstacles,{x,y});
    }
    bubble.lastLayoutHidden=bubble.hidden;
}

const battleSpeechStates=new WeakMap();
export function battleSpeech(battle,now,event=null){
    let state=battleSpeechStates.get(battle);
    if(!state){
        const queue=[];
        if(!battle.finished&&!(battle.completedDecisions>0))for(const unit of battle.sides.far){
            const lines=(unit.template?.sequences||[]).flat().filter(row=>['1','1-'].includes(String(row.round))&&row.speak&&trainingSpeechVisible(unit.template,row.speak));
            for(const text of new Set(lines.map(row=>row.speak)))queue.push({caster:unit.id,text});
        }
        state={speech:createActorSpeech(),seen:new WeakSet(),opening:new Set(queue.map(row=>`${row.caster}:${row.text}`))};
        for(const row of queue)state.speech.say(row.caster,tr(row.text));
        battleSpeechStates.set(battle,state);
    }
    if(event?.type==='speak'&&!state.seen.has(event)){
        state.seen.add(event);
        const key=`${event.caster}:${event.text}`;
        if(state.opening.has(key))state.opening.delete(key);
        else state.speech.say(event.caster,battle.unitsById?.[event.caster]?.side==='far'?tr(event.text):event.text);
    }
    const current=now===null?null:state.speech.messages(now)[0];
    return current?{caster:current.actorId,text:current.text}:null;
}
export function battleSpeechController(battle){
    if(!battleSpeechStates.has(battle))battleSpeech(battle,null);
    return battleSpeechStates.get(battle).speech;
}
// Reuse the actor layout for the single active reply so it also avoids
// the foe's intent, hand, mentor and the player's next-round controls.
function placeSquadLine(root,battle,line,anchors,obstacles,now){
    let node=root.squadReply;
    if(node?.parentNode!==root)node=null;
    const actor=line&&battle.unitsById[line.unitId],anchor=actor&&anchors[actor.id];
    if(!anchor||line.until<=now||battle.finished&&root.querySelector('.result-card')){
        if(node)node.hidden=true;
        return null;
    }
    if(!node){
        node=document.createElement('aside');
        node.className='island-squad-line';
        node.setAttribute('role','status');
        node.append(document.createElement('strong'),document.createElement('span'));
        root.append(node);
        root.squadReply=node;
    }
    if(node.line!==line){
        node.line=line;
        node.firstChild.textContent=line.text;
        node.lastChild.textContent=actor.name+' · '+line.hint;
    }
    node.hidden=false;
    const bounds=root.getBoundingClientRect(),blocked=[...obstacles];
    for(const el of root.squadObstacles||[]){
        if(!el||el.hidden)continue;
        const r=el.getBoundingClientRect();
        if(r.width&&r.height)blocked.push({x:r.left-bounds.left,y:r.top-bounds.top,width:r.width,height:r.height});
    }
    const layout=JSON.stringify([bounds.width,bounds.height,anchor,blocked.map(r=>[r.x,r.y,r.width,r.height])]);
    if(node.layout===layout&&node.rendered===line){
        node.hidden=!node.rect;
        return node.rect;
    }
    node.layout=layout;
    node.rendered=line;
    node.classList.remove('compact');
    let rect=placeActorSpeech(node,root,anchor,blocked);
    if(!rect){
        node.classList.add('compact');
        node.hidden=false;
        rect=compactReplyRect(anchor,{width:node.offsetWidth,height:node.offsetHeight},bounds,blocked);
        node.hidden=!rect;
        if(rect){
            node.style.left=rect.x+'px';
            node.style.top=rect.y+'px';
        }
    }
    node.rect=rect;
    return rect;
}

export function updateBattleSpeech(root,battle,canvas,now,event=null,squadLine=null){
    battleSpeech(battle,now,event);
    const {scale}=battleViewport(canvas.clientWidth||root.clientWidth,canvas.clientHeight);
    const heroId=battle.sides.near?.[0]?.id;
    const anchors=Object.fromEntries(Object.entries(canvas.battlePositions||{}).filter(([id])=>!canvas.battleCamera?.active||!canvas.battleCamera.focusId||canvas.battleCamera.focusId===id).map(([id,at])=>{
        const head=canvas.battleSpeechAnchors?.[id]||{x:at.x,y:at.y-104*scale};
        return [id,{x:canvas.offsetLeft+head.x,y:canvas.offsetTop+head.y,aboveOthers:id===heroId}];
    }));
    const obstacles=(canvas.battleStatusRects||[]).map(rect=>({...rect,x:rect.x+canvas.offsetLeft,y:rect.y+canvas.offsetTop}));
    // Numbers and shouted commands share the canvas origin, but are never hit targets.
    for(const boxes of [canvas.battleImpactRects,canvas.battleCommandRects]){
        for(const rect of boxes||[])obstacles.push({...rect,x:rect.x+canvas.offsetLeft,y:rect.y+canvas.offsetTop});
    }
    if(root.battleSpeechObstacles?.length){
        const bounds=root.getBoundingClientRect();
        for(const node of root.battleSpeechObstacles){
            if(node.hidden)continue;
            const r=node.getBoundingClientRect();
            if(r.width&&r.height)obstacles.push({x:r.left-bounds.left,y:r.top-bounds.top,width:r.width,height:r.height});
        }
    }
    const hint=root.battlePetHint;
    const speechObstacles=hint&&!hint.hidden?[{x:parseFloat(hint.style.left),y:parseFloat(hint.style.top),width:hint.offsetWidth,height:hint.offsetHeight,node:hint}]:[];
    const reply=(squadLine||root.squadReply)&&placeSquadLine(root,battle,squadLine,anchors,[...obstacles,...speechObstacles],now);
    if(reply)obstacles.push(reply);
    battleSpeechController(battle).render(root,anchors,now,obstacles,speechObstacles);
}
