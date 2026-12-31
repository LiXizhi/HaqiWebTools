import {inviteImageUrl} from '../../invite_image_url.js';
import {fill,setText} from '../../locale_runtime.js';
import {STRENGTHENING_FILTERS,affordableUnstrengthenedGear,strengtheningItems,strengtheningPreview} from '../../adventure_strengthening_core.js';
import {teachPointer} from '../../learning/view_teaching.js';
import {questReady} from '../../adventure_quests_core.js';
// Kids MCML window: selected equipment → target properties / material; 4 × 3 paged inventory.
export function renderStrengthening(body,model,cb,{el,button,art}) {
    const {save,assets,strengtheningView:state}=model,c=assets.content;
    const shell=body.closest?.('.modal');
    shell?.classList.add('strengthening-modal');
    if(shell){
        shell.style.translate=`${state.offsetX||0}px ${state.offsetY||0}px`;
        const header=shell.querySelector('.modal-header');let drag=null;
        header.onpointerdown=event=>{
            if(event.button!==0||event.target.closest('button')||matchMedia('(max-width:700px)').matches)return;
            const rect=shell.getBoundingClientRect();drag={x:event.clientX,y:event.clientY,dx:state.offsetX||0,dy:state.offsetY||0,rect};header.setPointerCapture(event.pointerId);
        };
        header.onpointermove=event=>{
            if(!drag)return;
            const dx=Math.max(-drag.rect.left,Math.min(innerWidth-drag.rect.right,event.clientX-drag.x));
            const dy=Math.max(-drag.rect.top,Math.min(innerHeight-drag.rect.bottom,event.clientY-drag.y));
            state.offsetX=drag.dx+dx;state.offsetY=drag.dy+dy;shell.style.translate=`${state.offsetX}px ${state.offsetY}px`;
        };
        header.onpointerup=header.onpointercancel=()=>{drag=null;};
        shell.onkeydown=event=>{
            if(event.key==='Escape'){event.stopPropagation();cb.close();return;}
            if(event.key!=='Tab')return;
            const controls=[...shell.querySelectorAll('button:not(:disabled),summary')].filter(node=>node.getClientRects().length);
            const first=controls[0],last=controls.at(-1);
            if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
            else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
        };
    }
    for(const [key,row] of Object.entries(c.upgradeSkin||{}).filter(([key])=>['beans','pearl'].includes(key))) {
        const url=assets.mode==='local'?new URL(row.local,document.baseURI).href:inviteImageUrl(row.cdn);
        if(url)shell?.style.setProperty(`--strength-${key}`,`url(${JSON.stringify(url)})`);
    }
    const layout=el('div','strengthening-layout'),left=el('section','strengthening-workbench'),right=el('section','strengthening-inventory');
    const heading=el('p','strengthening-instruction','请放入你要强化的装备');
    const slot=button('',()=>{state.guid=null;state.message='';paint();},'strengthening-slot');slot.setAttribute('aria-label','取出强化栏装备');
    const arrow=el('div','strengthening-arrow');arrow.setAttribute('aria-hidden','true');
    const preview=el('div','strengthening-preview'),material=el('div','strengthening-material'),status=el('p','strengthening-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const submit=button('强 化',()=>{
        const p=strengtheningPreview(save,c,state.guid);
        if(p.error){state.message=p.error;paint();return;}
        if(state.pending)return;
        const search=cb.track&&submit.dataset.search==='true';
        state.pending=true;submit.disabled=true;
        try {
            const result=cb.action({type:'upgrade',itemId:p.item.id,guid:p.instance.guid});
            if(result===false){state.message='强化未成功，请检查材料后重试。';return;}
            state.message=fill(`强化成功！{v0} +{v1}`,{v0:String(p.item.name),v1:String(p.level+1)}).text;
        }finally{state.pending=false;cb.refresh?.();paint();}
        if(search)cb.track(63007,{pin:false});
    },'primary strengthening-submit');
    const report=button('回去找青龙',()=>cb.track(63007,{pin:false}),'primary strengthening-submit');
    const actions=el('div','strengthening-actions',report,submit);
    left.append(heading,slot,arrow,preview,el('h3','strengthening-material-title','强化材料'),material,actions,status);
    const tabs=el('div','strengthening-filters');
    STRENGTHENING_FILTERS.forEach((filter,index)=>{
        const b=button(filter.name,()=>{state.filter=index;state.page=0;paint();},'strengthening-filter');b.setAttribute('aria-pressed',String(index===state.filter));tabs.append(b);
    });
    const grid=el('div','strengthening-grid'),pager=el('div','strengthening-pager');
    right.append(tabs,grid,pager);layout.append(left,right);body.append(layout);
    let guideTarget=null;
    function showGuide(target){
        if(guideTarget===target)return;
        guideTarget?._teachFloat?.();
        guideTarget?.querySelector?.(':scope > .teach-pointer')?.remove();
        guideTarget=target;
        if(target)teachPointer(target,save,c,{guide:true});
    }
    function paint(){
        const p=strengtheningPreview(save,c,state.guid);
        const lesson=save.quests?.[63007];
        const ready=!!(cb.track&&lesson?.accepted&&!lesson.claimed&&questReady(save,c.quests?.find(q=>q.id===63007)));
        const guide=!ready&&affordableUnstrengthenedGear(save,c);
        const lamp=save.openingJourney?.fieldMentors===1 && save.equipment[11]===1912 && lesson?.accepted&&!lesson.claimed;
        setText(report,lamp?'用法杖照草丛':'回去找青龙');
        report.hidden=!ready;
        report.disabled=!!save.pendingEncounter;
        submit.classList.toggle('primary',!ready);
        submit.classList.toggle('secondary',ready);
        if(submit.dataset.ready!==String(ready)){
            submit.dataset.search=String(!!lamp && !ready && !!cb.track);
            setText(submit,ready?'继续强化':submit.dataset.search==='true'?'强化，照亮草丛':'强 化');
            submit.dataset.ready=String(ready);
        }
        let rows=strengtheningItems(save,c,state.filter);
        if(guide&&!rows.some(row=>row.guid===guide.guid)&&state.filter!==0){state.filter=0;state.page=0;paint();return;}
        if(guide){
            const index=rows.findIndex(row=>row.guid===guide.guid);
            const guidePage=index<0?state.page:Math.floor(index/12);
            if(guidePage!==state.page){state.page=guidePage;paint();return;}
        }
        const pages=Math.max(1,Math.ceil(rows.length/12));state.page=Math.max(0,Math.min(state.page||0,pages-1));
        [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state.filter)));
        slot.replaceChildren();preview.replaceChildren();material.replaceChildren();grid.replaceChildren();pager.replaceChildren();
        slot.disabled=!p.item;setText(heading,lamp&&ready?'杖尖亮了！看看咕噜噜在找什么。':lamp&&p.item?'强化给法杖充能，照亮草丛':ready?'强化任务已完成，无需再消耗材料。':p.item?'确认材料，强化这件装备':'先选一件要强化的装备');
        if(p.item){
            slot.append(art(assets,p.item.art,64,64),el('span','strengthening-level',`+${p.level}`));
            slot.title=fill(`{v0} +{v1}，点击取出`,{v0:String(p.item.name),v1:String(p.level)}).text;
            preview.append(el('strong','',`${p.item.name}：+${p.next?p.level+1:p.level}`));
            // GetProps L92–118: preserve the original labels (including its fixed-defence % suffix).
            if(p.next){
                const row=p.next,attack=row.attack_percentage??row.attack_absolute;
                for(const [value,label,unit] of [[attack,'强化攻击','%'],[row.hp,'强化HP',''],[row.resist_absolute,'强化防御','%'],[row.resilience_percentage,'韧性','%'],[row.critical_strike_percent,'暴击','%']])if(value!==undefined)preview.append(el('div','',`${label}：+${value}${unit}`));
            }
            else preview.append(el('p','','已经强化到满级了'));
            if(p.next){
                const icon=el('div','strengthening-material-icon');
                icon.style.backgroundImage=`var(--strength-${p.next.cost[0]===17213?'beans':'pearl'})`;
                icon.setAttribute('role','img');icon.setAttribute('aria-label',p.material?.name||'强化材料');
                material.append(icon,el('div','',el('strong','',p.material?.name||fill(`材料 {v0}`,{v0:String(p.next.cost[0])}).text),el('div','',fill(`需要 {v0}`,{v0:String(p.next.cost[1])}).text),el('div',p.held<p.next.cost[1]?'strengthening-shortage':'',fill(`拥有 {v0}`,{v0:String(p.held)}).text)));
                const source=String(p.material?.description||'').replaceAll('#','；');if(source)material.title=source;
            }
        }else preview.append(el('p','','放入装备后查看强化属性'));
        submit.disabled=!!state.pending||!!save.pendingEncounter;
        status.textContent=state.message||p.error||'每次强化一级，材料足够即可强化。';
        for(const instance of rows.slice(state.page*12,state.page*12+12)) {
            const item=c.items[instance.gsid],equipped=save.equipmentGuids?.[item.slot]===instance.guid;
            const b=button([art(assets,item.art,64,64),el('span','strengthening-level',`+${instance.serverdata.addlel}`),equipped?el('small','strengthening-equipped','已装备'):null],()=>{state.guid=instance.guid;state.message='';paint();},'strengthening-grid-slot');
            b.setAttribute('data-guid',instance.guid);
            b.setAttribute('aria-label',fill(`{v0} +{v1}{v2}，放入强化栏`,{v0:String(item.name),v1:String(instance.serverdata.addlel),v2:String(equipped?' 已装备':'')}).text);
            b.setAttribute('aria-pressed',String(instance.guid===state.guid));b.title=`${item.name} +${instance.serverdata.addlel}\n${String(item.description||'').replaceAll('#','\n')}`;grid.append(b);
        }
        if(!rows.length)grid.append(el('p','strengthening-empty','没有可强化的装备'));
        while(grid.children.length<12)grid.append(el('div','strengthening-grid-slot empty'));
        const previous=button('上一页',()=>{state.page--;paint();},'secondary strengthening-previous'),next=button('下一页',()=>{state.page++;paint();},'secondary strengthening-next');
        previous.disabled=state.page===0;next.disabled=state.page===pages-1;
        pager.append(previous,el('span','',`${state.page+1} / ${pages}`),next);
        const visible=guide&&[...grid.children].find(node=>node.getAttribute?.('data-guid')===guide.guid);
        showGuide(ready?report:guide?(p.item&&!p.error?submit:visible||submit):null);
    }
    paint();
}
