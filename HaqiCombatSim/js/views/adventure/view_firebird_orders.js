import {rescueAttackAdvice} from '../../companion_battle_advice_core.js';
import {setText} from '../../locale_runtime.js';
import {button,el} from './primitives.js';
import {watchTreeText} from '../../learning/language_tree_capture.js';

export function rescueOrderBar(ring,cb,clue){
    const {name,orders,chief,shielded,chase,canGuard}=ring.rescue;
    const bar=el('aside',chief?'rescue-order chief-order':'rescue-order');
    const active=orders.includes(ring.activeIntent);
    const prompt=clue || (chief
        ? active?'一起打火种，选牌吧':shielded?'你破盾，我接招？':'一起打火种？'
        : active?'已喊话，选你的牌':chase?'一起拦住它？':canGuard?'你进攻，伙伴护巢？':name+'在等，怎么打？');
    bar.append(el('span','',prompt));
    for(const id of orders){
        const cmd=ring.commands.find(c=>c.id===id);
        const word=el('b');
        word.textContent=cmd[ring.lang]||cmd.zh;
        const b=button([word,ring.lang!=='zh'&&el('small','',cmd.hint)],()=>cb.openRingCommand(id));
        b.dataset.tactic=id;
        b.setAttribute('aria-pressed',String(ring.activeIntent===id));
        bar.append(b);
        watchTreeText(word,{text:word.textContent,zh:cmd.zh,locale:ring.lang,source:'open-ring',label:'火鸟岛战斗配合'});
    }
    return bar;
}

// Both the arena and the HP buttons share this one selection. Repainting
// (including reselecting a card) discards any unconfirmed tap.
export function rescueTargetPicker(model,hand,rows,status,send){
    const {battle,selected}=model;
    if(model.animating||model.localDuo||model.localBattlePane||model.openRingUi?.humanPilot||!selected||!hand.canPlay)return send;
    const advice=rescueAttackAdvice(battle,battle.resolved.cards[selected.key],hand.legalTargets);
    if(!advice)return send;

    // Reuse the level slot so the tap areas never move while aiming. The
    // roster also includes this hint in the button's title and accessible name.
    function mark(row,kind,label){
        row.node.dataset.rescueAim=kind;
        row.hint=setText(row.node.querySelector('.combatant-heading small'),label).textContent;
        row.lastHp=null;
    }
    // The guard is a valid tactical choice. Only the spark encounters
    // need a second tap to confirm attacking a rescue target.
    if(battle.islandScene==='tentacle'){
        const target=rows.find(row=>row.unit.id===advice.suggestedTargetId);
        if(target&&!advice.area)mark(target,'strike','先打它');
        return send;
    }
    const [bird,spark]=rows;
    if(advice.reconsider){
        mark(bird,'risk','群攻误伤');
        mark(spark,'risk','群攻误伤');
        return send;
    }
    mark(bird,'spare','别误伤');
    mark(spark,'strike',advice.shielded?'先破盾':'打火种');
    let warned=false;
    return id=>{
        if(!status.isConnected)return;
        if(id!==bird.unit.id||warned)return send(id);
        warned=true;
        mark(bird,'risk','再点攻击');
        status.classList.add('rescue-warning');
        setText(status,'打火种救它。再点火鸟就会攻击它。');
    };
}
