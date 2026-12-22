import {button,el} from './primitives.js';
import {watchTreeText} from '../../learning/language_tree_capture.js';

export function rescueOrderBar(ring,cb){
    const {name,orders}=ring.rescue;
    const bar=el('aside',ring.rescue.chief?'rescue-order chief-order':'rescue-order');
    const active=orders.includes(ring.activeIntent);
    const prompt=el('span','',ring.rescue.chief?(active?'一起打火种，选牌吧':'你破盾，我接招？'):active?'已喊话，选你的牌':ring.rescue.chase?'一起拦住它？':name+'在等，怎么打？');
    bar.append(prompt);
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
