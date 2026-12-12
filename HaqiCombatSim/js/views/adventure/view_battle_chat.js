import {BATTLE_CHAT,chatSupportPreview} from '../../battle_chat_core.js';
import {battleUnitDisplayName} from '../../battle_unit_labels.js';
import {tr,fill} from '../../locale_runtime.js';

export function createBattleChat({el,button,onSend,battle,cards,requestId,disabled=false,tactical=true,compact=false}){
    const panel=el('details','battle-chat');
    const glyph=el('span','battle-chat-icon');
    glyph.setAttribute('aria-hidden','true');
    glyph.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h18a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H13l-7 5v-5a4 4 0 0 1-3-4V8a4 4 0 0 1 4-4Z"/><circle cx="16" cy="14" r="7"/><path d="M13 12v.5m6-.5v.5m-6 4q3 3 6 0"/></svg>';
    const trigger=el('summary','secondary',glyph);
    const label=tr(compact?'伙伴配合':'对白与表情');
    trigger.setAttribute('aria-label',label);trigger.title=label;
    const triggerLabel=compact?el('span','',label):null;
    if(triggerLabel)trigger.append(triggerLabel);
    const menu=el('div','battle-chat-menu');
    const status=el('small','battle-chat-request');
    status.setAttribute('aria-live','polite');
    if(tactical)menu.append(status,el('small','',tr('看当前手牌，行动时再判断。指令只持续一回合。')));
    const actions=[];
    const cancel=button('取消本回合指令',()=>{
        if(onSend(null)===false)return;
        updateRequest(null);panel.open=false;trigger.focus();
    },'secondary battle-chat-cancel');
    cancel.disabled=disabled;
    function updateRequest(id){
        requestId=id;
        const row=BATTLE_CHAT.find(item=>item.id===id&&item.intent);
        status.textContent=row?fill('本回合：{request}',{request:row.text}).text:tr('选择这一回合的配合');
        trigger.setAttribute('data-request',row?'selected':'none');
        trigger.setAttribute('aria-label',row?fill('伙伴配合，已选：{request}',{request:row.text}).text:label);
        trigger.title=row?fill('本回合：{request}',{request:row.text}).text:label;
        if(triggerLabel)triggerLabel.textContent=tr(row?.text||'伙伴配合');
        cancel.hidden=!row;
        for(const {row:option,action} of actions)action.setAttribute('aria-pressed',String(option.id===id));
    }
    // In scout fights show one button per distinct playable response. A shield
    // or boost should still be a separate choice when the partner has one.
    const training=compact&&tactical&&battle?.monsterTemplates?.some(monster=>monster.openingTrainingVersion);
    const shown=new Set();
    for(const row of BATTLE_CHAT.filter(row=>!compact||row.intent)){
        const preview=tactical&&row.intent&&battle?chatSupportPreview(battle,row.id):null;
        if(training){
            const key=JSON.stringify(preview.responses);
            if(!preview.responses.length&&row.id!==requestId&&!['heal','attack'].includes(row.id))continue;
            if(preview.responses.length&&shown.has(key)&&row.id!==requestId)continue;
            shown.add(key);
        }
        const action=button(row.emoji||row.text,()=>{
            if(onSend(row.id)===false)return;
            if(tactical&&row.intent)updateRequest(row.id);
            panel.open=false;trigger.focus();
        },'secondary');
        action.disabled=disabled;action.setAttribute('aria-label',tr(row.text));
        if(tactical&&row.intent&&battle){
            if(training&&!preview.responses.length&&preview.reason!=='healthy')action.disabled=true;
            const unavailable=training&&preview.reason==='unavailable'
                ?tr(row.id==='attack'?'这回合没有可用的攻击牌':'这回合没有可用的支援牌'):null;
            const text=preview.responses.length?preview.responses.map(pick=>fill('{partner} · {card}',{
                partner:battleUnitDisplayName(battle,battle.unitsById[pick.unitId]),
                card:cards?.[pick.key]?.name||battle.resolved.cards[pick.key].name||pick.key,
            }).text).join('、'):unavailable||tr({alone:'当前没有可行动的伙伴',disabled:'伙伴当前无法行动',healthy:'你现在满血，可在受伤前预先求助',unavailable:'当前手牌无法配合，伙伴会自行应战'}[preview.reason]);
            action.append(el('small','battle-chat-availability',text));
        }
        if(tactical&&row.intent)actions.push({row,action});
        menu.append(action);
    }
    if(tactical)menu.append(cancel);
    updateRequest(requestId);
    panel.append(trigger,menu);
    panel.onkeydown=event=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();panel.open=false;trigger.focus();}};
    panel.onfocusout=event=>{if(!panel.contains(event.relatedTarget))panel.open=false;};
    return panel;
}
