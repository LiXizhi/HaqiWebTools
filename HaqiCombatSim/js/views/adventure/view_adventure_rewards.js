import { fill, setText, tr } from '../../locale_runtime.js';
import {equipmentComparison} from './view_adventure_guidance.js';
// DockTip.lua L630–687: bottom bag notification, equip apparel / inspect cards.
const HOLD_MS=4800,STACK_LIMIT=8;
function itemKey(item){
    if(item.kind==='dictionary')return `dictionary:${item.id}`;
    if(item.kind==='card')return `card:${item.key}`;
    if(item.kind==='pet')return `pet:${item.id}`;
    if(item.kind==='honor')return `honor:${item.id}`;
    return `item:${item.id??item.name}`;
}
// A burst already waiting in the queue is one acquisition, not one tip per item.
function absorbReward(target,event){
    target.xp=(target.xp||0)+(event.xp||0);
    if(event.level){
        if(target.fromLevel==null)target.fromLevel=event.fromLevel;
        target.level=event.level;
    }
    for(const item of event.items||[]){
        const found=target.items.find(row=>itemKey(row)===itemKey(item));
        if(found){if(item.kind!=='honor')found.count+=(item.count||0);}
        else target.items.push({...item});
    }
}
export function createRewardFeedback(root,{describe,activate,showBanner=true,onBurst=()=>{}}) {
    const queue=[];let active=null,shown=null,started=0,lastTick=null;
    const handled=new Set();
    function hasPendingItems(){return !!active?.items.length||queue.some(event=>event.items.some(actionable));}
    function notifyHandled(){
        if(hasPendingItems())return;
        const callbacks=[...handled];handled.clear();
        for(const callback of callbacks)callback();
    }
    const banner=document.createElement('div');banner.className='reward-banner';banner.setAttribute('role','status');
    const popup=document.createElement('section');popup.className='reward-popup';popup.hidden=true;popup.setAttribute('aria-label',tr('新获得的物品'));
    const announcement=document.createElement('p');announcement.className='dialogue-sr';announcement.setAttribute('role','status');root.append(banner,popup,announcement);root.hidden=true;
    function dismiss(){active=null;popup.replaceChildren();popup.hidden=true;}
    function takeBurst(){
        const burst=queue.shift();
        while(queue.length)absorbReward(burst,queue.shift());
        return burst;
    }
    function paintBanner(event){
        const rows=[];
        if(event.level)rows.push(['升级了！ {from} → {to} 级',{from:event.fromLevel,to:event.level}]);
        if(event.xp)rows.push(['获得经验 +{xp}',{xp:event.xp}]);
        for(const item of event.items.slice(0,STACK_LIMIT))rows.push([item.kind==='honor'?'解锁称号 · {name}':'{name} ×{count}',{name:item.name,count:item.count}]);
        if(event.items.length>STACK_LIMIT)rows.push(['另获 {count} 种奖励',{count:event.items.length-STACK_LIMIT}]);
        banner.replaceChildren(...rows.map(([source,vars])=>{
            const node=document.createElement('div');node.className='reward-stack-row';
            setText(node,source,vars);return node;
        }));
        if(!showBanner)announcement.textContent=banner.textContent;
        banner.classList.remove('reward-stack-dense');
        if(rows.length>4)banner.classList.add('reward-stack-dense');
    }
    function paint(){
        popup.replaceChildren();
        const reward=active.items[0];if(!reward){popup.hidden=true;return;}popup.hidden=false;
        popup.classList.remove('reward-enter');void popup.offsetWidth;popup.classList.add('reward-enter');
        popup.setAttribute('aria-label',tr(reward.kind==='honor'?'新获得的称号':'新获得的物品'));
        const info=describe(reward),heading=document.createElement('strong'),name=document.createElement('p'),hint=document.createElement('small');
        setText(heading,reward.kind==='honor'?'解锁新称号':reward.kind==='pet'?'新伙伴加入':reward.kind==='dictionary'?'获得汉字卡':reward.kind==='card'?'获得新卡牌':reward.gear?'获得新装备':'获得新物品');
        setText(name,reward.kind==='honor'||!reward.count||reward.count===1?'{name}':'{name} ×{count}',{name:info.name||reward.name,count:reward.count});
        const card=info.combineCard&&active.items.length===2&&active.items[1].kind==='card'?active.items[1]:null;
        if(card)setText(hint,'新卡「{name}」已收入卡包，随时可以配卡。',{name:describe(card).name||card.name});
        else setText(hint,info.reason||info.hint||(reward.kind==='dictionary'?'翻开看看吧':'已放入背包'));
        if(info.art)popup.append(info.art);
        const use=document.createElement('button');use.type='button';use.className='primary';use.disabled=!!info.reason;
        setText(use,info.label);
        use.onclick=()=>{
            if(activate(reward)===false)return;
            // These items were already granted. Only fold the notification
            // for the card this player saw, never a later addition to the queue.
            if(card&&active?.items[1]===card)active.items.splice(1,1);
            next();
        };
        const skip=document.createElement('button');skip.type='button';skip.className='secondary';
        if(card)setText(skip,'先看卡牌');
        else if(active.items.length>1){setText(skip,'下一件（{count}）',{count:active.items.length-1});skip.title=tr(reward.kind==='honor'?'称号已解锁，继续查看下一件奖励':'这件已放入背包，继续查看下一件奖励');}
        else setText(skip,'收下');
        skip.onclick=next;
        popup.append(heading,name,hint);
        if(info.comparison){
            const details=document.createElement('details'),summary=document.createElement('summary');
            details.className='reward-equipment-details';setText(summary,'装备变化');
            details.append(summary,equipmentComparison(info.comparison));popup.append(details);
        }
        popup.append(use,skip);
    }
    function next(){active.items.shift();paint();notifyHandled();}
    function actionable(item){return !item.bannerOnly&&(item.kind==='honor'||item.kind==='dictionary'||item.gear||item.kind==='card'||item.kind==='pet');}
    return {
        get hasPendingItems(){return hasPendingItems();},
        afterItemsHandled(callback){
            if(!hasPendingItems()){callback();return ()=>{};}
            handled.add(callback);return ()=>handled.delete(callback);
        },
        push(event){if(event.xp||event.level||event.items.length)queue.push({...event,items:[...event.items]});},
        reset(){handled.clear();announcement.textContent='';queue.length=0;shown=null;dismiss();root.hidden=true;banner.replaceChildren();banner.classList.remove('reward-stack-dense');lastTick=null;},
        tick(now,visible){
            if(!visible&&active&&lastTick!==null)started+=now-lastTick;
            lastTick=now;root.hidden=!visible;if(!visible)return null;
            if(queue.length&&active&&shown&&now-started<=HOLD_MS){
                const burst=takeBurst();
                absorbReward(shown,burst);onBurst(burst,now);
                active.items.push(...burst.items.filter(actionable));
                active.xp=shown.xp;active.level=shown.level;active.fromLevel=shown.fromLevel;
                paintBanner(shown);
                if(popup.hidden&&active.items.length)paint();
            }else if(queue.length&&(!active||now-started>HOLD_MS)){
                const pending=active?.items||[];const burst=takeBurst();started=now;
                shown={xp:0,fromLevel:null,level:null,items:[]};absorbReward(shown,burst);paintBanner(shown);onBurst(burst,now);
                active={...burst,items:[...pending,...burst.items.filter(actionable)]};
                banner.classList.remove('reward-enter');void banner.offsetWidth;banner.classList.add('reward-enter');paint();
            }
            const elapsed=now-started;
            banner.hidden=!showBanner||!active||elapsed>HOLD_MS;
            if(!active)return null;
            const effect=elapsed<HOLD_MS?{...active,elapsed}:null;
            if(!active.items.length&&elapsed>HOLD_MS)dismiss();
            return effect;
        },
    };
}

export function drawRewardEffect(c,x,y,event,reduced=false) {
    if(!event)return;
    const t=event.elapsed/1000,level=!!event.level,color=level?'#ffe498':'#94ffdf';
    c.save();
    try {
    c.translate(x,y);c.globalAlpha=Math.min(1,(4.8-t)*1.4);c.shadowColor=color;c.shadowBlur=level?22:12;
    if(level){
        const beam=c.createLinearGradient(0,-210,0,0);beam.addColorStop(0,'#ffe99900');beam.addColorStop(1,'#ffe99999');c.fillStyle=beam;c.fillRect(-42,-210,84,210);
    }
    c.strokeStyle=color;c.lineWidth=3;
    for(let i=0;i<3;i++){const r=30+i*17+(reduced?0:Math.sin(t*3-i)*6);c.beginPath();c.ellipse(0,-4-i*7,r,r*.32,0,0,Math.PI*2);c.stroke();}
    if(!reduced)for(let i=0;i<24;i++){const a=i*2.399+t*.8,r=28+(i%5)*10,h=(t*65+i*17)%190;c.fillStyle=color;c.beginPath();c.arc(Math.cos(a)*r,-h,2+i%3,0,Math.PI*2);c.fill();}
    c.shadowBlur=5;c.font='bold 24px "Microsoft YaHei", sans-serif';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#3e3921';c.fillStyle=level?'#fff0a4':'#b8ffed';
    const label=level?fill('升到 {level} 级！',{level:event.level}).text:event.xp?fill('经验 +{xp}',{xp:event.xp}).text:event.items?.some(item=>item.kind==='honor')?tr('解锁新称号！'):tr('获得物品！'),dy=-112-(reduced?0:Math.min(t*10,25));
    c.strokeText(label,0,dy);c.fillText(label,0,dy);
    } finally {c.restore();}
}
