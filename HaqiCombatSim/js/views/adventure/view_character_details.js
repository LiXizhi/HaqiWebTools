import {setText,tr} from '../../locale_runtime.js';
import {DetailDialog} from '../../ui/detail_dialog.js';
import {ItemDetails} from './view_adventure_item_details.js';
import {el, button} from './primitives.js';
import {giftEligibility} from '../../character_relationship_core.js';

export function createCharacterDetails(parent,{getModel,onGift,onHistory,onList,onSelect}){
    const dialog=new DetailDialog(parent,{el,title:'关系详情'});let itemDetails,revision=0;
    const current=ticket=>ticket===revision&&dialog.dialog.open;
    function relation(record){
        const ticket=++revision;
        dialog.body.replaceChildren(el('h3','',record.peer.name),setText(el('p'),record.temporary?'好感度 {affinity} / 100 · 临时 · 初次相遇 {initial}':'好感度 {affinity} / 100 · 初次相遇 {initial}',{affinity:record.affinity,initial:record.initialAffinity}),el('p','',record.summary||'你们的故事刚刚开始。'));
        for(const event of record.events.slice(-10).reverse())dialog.body.append(el('p','',`${event.before} → ${event.after} · ${event.reason}`));
        const history=el('div','relationship-history');dialog.body.append(history);
        const append=messages=>{for(const row of messages)history.append(el('p','',`${row.role==='user'?tr('我'):record.peer.name}：${row.text}`));};
        append(record.messages);
        let cursor=record.history;
        const more=button('更早的对话',async()=>{more.disabled=true;try{const page=await onHistory(cursor);if(!current(ticket))return;append(page.messages);cursor=page.previous;more.hidden=!cursor;}catch(e){if(current(ticket))dialog.body.append(el('p','',e.message));}finally{if(current(ticket))more.disabled=false;}},'secondary');more.hidden=!cursor;
        dialog.footer.replaceChildren(more,button('所有关系',()=>void listing(),'secondary'));dialog.open();
    }
    async function listing(){
        const ticket=++revision;
        dialog.body.replaceChildren(el('h3','','交流过的角色'));dialog.footer.replaceChildren();let cursor=0;
        const more=button('加载更多',async()=>{more.disabled=true;try{const page=await onList(cursor);if(!current(ticket))return;for(const row of page.rows)dialog.body.append(setText(button('',()=>{const selection=++revision;dialog.close();onSelect(row.id,()=>selection===revision);},'secondary'),'{name} · 好感度 {affinity}',{name:row.name,affinity:row.affinity}));cursor=page.next;more.hidden=cursor===null;if(!page.rows.length)dialog.body.append(el('p','','还没有关系记录'));}catch(e){if(current(ticket))dialog.body.append(el('p','',e.message));}finally{if(current(ticket))more.disabled=false;}},'secondary');dialog.footer.append(more);more.click();
    }
    function gifts(profile,rules){
        revision++;
        const model=getModel();dialog.body.replaceChildren(setText(el('h3'),'送礼物给{name}',{name:profile.name}));dialog.footer.replaceChildren();
        const rows=Object.entries(model.save.inventory).filter(([,n])=>n>0).map(([id,n])=>({id,n,item:model.assets.content.items[id]})).filter(row=>row.item);
        for(const row of rows){
            const reason=giftEligibility(model.save,model.assets.content,rules,row.id),line=el('div','relationship-gift-row');
            const preview=button(`${tr(row.item.name)} × ${row.n}`,()=>{itemDetails?.destroy();itemDetails=new ItemDetails(dialog.dialog,model,{el});itemDetails.show(row.item);},'secondary');
            const choose=button('选择',()=>confirm(row),'primary');choose.disabled=!!reason;line.append(preview,choose);if(reason)line.append(el('small','muted',reason));dialog.body.append(line);
        }
        if(!rows.length)dialog.body.append(el('p','','背包中没有物品'));dialog.open();
        function confirm(row){
            const ticket=++revision;
            dialog.body.replaceChildren(setText(el('p'),'将实际扣除{item}并赠送给{name}。',{item:row.item.name,name:profile.name}));
            const quantity=el('input');quantity.type='number';quantity.min='1';quantity.max=String(row.n);quantity.value='1';quantity.setAttribute('aria-label',tr('赠送数量'));dialog.body.append(quantity);
            const submit=button('确认赠送',async()=>{submit.disabled=true;try{await onGift(row.id,Number(quantity.value));if(current(ticket))dialog.close();}catch(e){if(current(ticket)){dialog.body.append(el('p','',e.message));submit.disabled=false;}}},'primary');dialog.footer.replaceChildren(button('返回物品',()=>gifts(profile,rules),'secondary'),submit);
        }
    }
    return {relation,gifts,close(){revision++;itemDetails?.destroy();dialog.close();}};
}
