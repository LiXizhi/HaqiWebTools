import {dungeonProgress} from '../../adventure_coop_core.js';
import {dungeonList,dungeonContinuationChallenge,dungeonProgressState,dungeonRecommendationLevel,dungeonRecommendationLineup} from '../../adventure_dungeon_recommendations_core.js';
import {dungeonChallengeIntel,dungeonChallengeLevel} from '../../adventure_dungeon_intel_core.js';
import {el, button} from './primitives.js';
import {createCloseButton} from '../../ui/controls.js';
import {dungeonFor} from '../../adventure_dungeons_core.js';
import {dungeonStaminaHint} from '../../adventure_stamina_core.js';
import {dungeonTacticsProfile} from '../../dungeon_tactics_core.js';
import {monsterArtBinding} from '../../adventure_monster_art_core.js';
import {tr,setText,fill} from '../../locale_runtime.js';

export function bossPortrait(assets,d){
    const stage=el('div','dungeon-portrait'),fallback=el('span','icon');
    fallback.dataset.uiIcon='dungeon';fallback.setAttribute('aria-hidden','true');stage.append(fallback);
    const binding=monsterArtBinding(d.boss,assets.monsterArt);
    // Portraits when the boss model was rendered; otherwise the pet already used in the world.
    if(!binding||!assets.drawMonster)return stage;
    const canvas=el('canvas','');canvas.width=256;canvas.height=256;
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label',d.boss.name);stage.append(canvas);
    const ctx=canvas.getContext('2d');let tries=0;
    const paint=()=>{
        if(!canvas.isConnected)return;
        ctx.clearRect(0,0,256,256);
        if(assets.drawMonster(ctx,d.boss,12,12,232,232)){fallback.hidden=true;return;}
        if(++tries<40)setTimeout(paint,200);
    };
    requestAnimationFrame(paint);return stage;
}

export function renderDungeons(root,{assets,save,dungeonLoading=null,social=null,dungeonId=null},cb){
    root.replaceChildren();root.className='overlay visible';
    const content=assets.content,active=dungeonFor(content,save.zone);
    const modal=el('section','modal wide dungeon-modal');modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','副本冒险');
    const header=el('header','modal-header',el('h2','','副本冒险'),createCloseButton(cb.close));
    const body=el('div','modal-body'),toolbar=el('div','dungeon-toolbar'),tabs=el('div','gui-tabs dungeon-tabs');
    const list=el('div','dungeon-list'),footer=el('div','dungeon-pagination');
    let filter=dungeonId?'all':'recommended',page=0,focusTarget=!!dungeonId;const pageSize=6;
    const filters=[['recommended','适合我'],['island','本岛秘境'],['tower','试炼之塔'],['elite','剧情精英'],['all','全部副本'],['progress','进行中']];
    for(const [key,label]of filters){const b=button(label,()=>{filter=key;page=0;draw();});b.dataset.filter=key;tabs.append(b);}
    const recommendation=el('p','muted');recommendation.setAttribute('aria-live','polite');
    toolbar.append(tabs,recommendation,el('p','muted','副本中不会自动回血，进入后需用现有生命通关。'));modal.append(header,toolbar);
    if(active){const cur=el('span','');setText(cur,'正在探索：{name}',{name:active.name});modal.append(el('div','dungeon-current',cur,button('返回探索',cb.close,'secondary'),button('暂离副本',cb.leave,'secondary')));}
    body.append(list);modal.append(body,footer);root.append(modal);
    function draw(){
        list.replaceChildren();footer.replaceChildren();body.scrollTop=0;
        for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
        const rows=dungeonList({content,save,social,filter}),level=dungeonRecommendationLevel(save,social);
        recommendation.hidden=filter!=='recommended';
        setText(recommendation,social?.team?.length||social?.localSecond?'队伍最低 {level} 级 · {size} 位出战 · {count} 个推荐副本':'{level} 级 · {size} 位出战 · {count} 个推荐副本',{level,size:dungeonRecommendationLineup(save,social),count:rows.length});
        if(focusTarget){const index=rows.findIndex(d=>d.id===dungeonId);if(index>=0)page=Math.floor(index/pageSize);focusTarget=false;}
        const pages=Math.max(1,Math.ceil(rows.length/pageSize));page=Math.min(page,pages-1);
        for(const d of rows.slice(page*pageSize,(page+1)*pageSize)){
            const {cleared,complete,inProgress}=dungeonProgressState(save,d);
            const card=el('article','dungeon-card');
            const challengeLevel=dungeonChallengeLevel(d,save),intel=dungeonChallengeIntel(d,save);
            const picture=bossPortrait(assets,d);const levelTag=el('span','dungeon-level');setText(levelTag,'建议 {level} 级',{level:challengeLevel});picture.append(levelTag);
            const monsters=d.arenas.filter(a=>!a.blocked?.length).flatMap(a=>(a.monsterIds||[]).map(id=>content.monsters[id])).filter(Boolean);
            const rewards=d.battleRewards||{xp:monsters.some(m=>m.xp>0),coins:monsters.some(m=>m.coins>0)};
            const rewardNames=[rewards.xp?tr('经验'):null,rewards.coins?tr('奇豆'):null].filter(Boolean);
            if(rewardNames.length){const sep=tr('、'),joined=rewardNames.join(sep);const reward=el('span','dungeon-rewards',joined);reward.title=fill('战斗奖励：{rewards}',{rewards:joined}).text;picture.append(reward);}
            if(cleared)picture.append(el('span','dungeon-status',complete?'已通关':'探索中'));
            const info=el('div','dungeon-card-info',el('h3','',d.name));
            info.append(el('p','dungeon-boss-name',d.kind==='tower'?fill('{floors}层 · 已通过 {floor}层',{floors:d.floors,floor:save.towerRecords?.[d.id]?.floor||0}).text:d.kind==='elite'?(dungeonTacticsProfile(d)?.companionSlots===2?tr('剧情精英 · 可携一位伙伴'):fill('剧情精英 · {size}v{size}',{size:d.partySize}).text):d.boss?.name||'秘境探索'));
            if(intel){const line=el('p','dungeon-enemy-intel');setText(line,d.kind==='tower'?'第 {floor} 层敌人 {level} 级 · 人数随出战阵容匹配':intel.minLevel===intel.maxLevel?'敌人 {level} 级 · 每波最多 {count} 位':'敌人 {min}–{max} 级 · 每波最多 {count} 位',d.kind==='tower'?{floor:intel.floor,level:intel.maxLevel}:{level:intel.maxLevel,min:intel.minLevel,max:intel.maxLevel,count:intel.count});info.append(line);}
            if(filter==='recommended')info.append(el('p','dungeon-boss-name',dungeonContinuationChallenge(d,save,social)?'继续挑战 · 下一层略高 1 级':inProgress?'继续上次的探索':complete?'已通关 · 可以再练练':challengeLevel>=level-5?'等级相近 · 尚未通关':'基础练习 · 尚未通关'));
            if(level<challengeLevel)info.append(el('p','dungeon-stamina',tr('当前等级低于建议等级，可能较难通关。')));
            const hint=dungeonStaminaHint(d);
            if(hint){
                const line=el('p','dungeon-stamina');
                setText(line,hint.min===hint.max?'战斗消耗精力 {cost}':'战斗消耗精力 {min}–{max}',hint.min===hint.max?{cost:hint.max}:{min:hint.min,max:hint.max});
                info.append(line);
            }
            const actions=el('div','dungeon-actions');
            if(social?.pickingDungeon){
                const pick=button(social.partyDungeon?.id===d.id?'已选定 · 返回队伍':'选定组队副本',()=>cb.pick?cb.pick(d.id):cb.lobby?.(d.id),'primary');
                pick.disabled=!!dungeonLoading;actions.append(pick);
            }else{
                // Entering a card opens the party lobby first; actual zone load waits for 立即出发.
                const enter=button(dungeonLoading===d.id?'正在进入…':active?.id===d.id&&d.kind!=='tower'?'返回探索':dungeonProgress(save)?.[d.id]?'继续探索':'进入副本',()=>active?.id===d.id&&d.kind!=='tower'?cb.close():(cb.lobby?cb.lobby(d.id,false):cb.enter(d.id,false)),'primary');
                enter.disabled=!!dungeonLoading||!!save.coopRun&&active?.id!==d.id;actions.append(enter);
                if(cleared&&d.kind!=='tower'){const restart=button('重新挑战',()=>cb.lobby?cb.lobby(d.id,true):cb.enter(d.id,true),'secondary');restart.disabled=!!dungeonLoading||!!save.coopRun&&active?.id!==d.id;actions.append(restart);}
            }
            info.append(actions);card.append(picture,info);list.append(card);
        }
        if(!rows.length){
            list.append(el('p','dungeon-empty',filter==='recommended'?'暂时没有等级相符的副本。先完成冒险任务提升等级，也可以查看全部副本。':filter==='progress'?'还没有进行中的副本，选一个开始冒险吧。':'该分类暂无副本。'));
            if(filter==='recommended'){
                const quests=cb.quests&&!social?.pickingDungeon;
                list.append(button(quests?'查看冒险任务':'返回冒险',()=>quests?cb.quests():cb.close(),'primary'),button('查看全部副本',()=>{filter='all';page=0;draw();},'secondary'));
            }
        }
        const prev=button('上一页',()=>{page--;draw();},'secondary'),next=button('下一页',()=>{page++;draw();},'secondary');prev.disabled=page===0;next.disabled=page>=pages-1;
        const status=el('span','',`${page+1} / ${pages}`);status.setAttribute('aria-live','polite');footer.append(prev,status,next);
    }
    draw();
}
