import {el, button} from '../ui/dom.js';
import {createCloseButton} from '../ui/controls.js';
import {replyStep, TRAIL_LANGUAGES} from '../star_trail_core.js';
import {tr, fill} from '../locale_runtime.js';

export function popup(page, title, leave) {
    const modal = el('dialog','trail-popup');
    modal.setAttribute('aria-label',title);
    const body = el('section','trail-paper');
    const dismiss = ()=>{
        modal.close();
        modal.remove();
        leave?.();
    };
    const head = el('header','trail-header',el('h2','',title),createCloseButton(dismiss,tr('返回')));
    modal.oncancel=e=>{e.preventDefault();dismiss();};
    modal.onkeydown=e=>e.stopPropagation();
    body.append(head);
    modal.append(body);
    page.append(modal);
    return {modal,body,dismiss};
}

export function showTrailLanguages(page,m,cb) {
    const {modal,body,dismiss}=popup(page,tr('选择语言'));
    modal.classList.add('trail-language-picker');
    let from=m.native, to=m.language;
    const choices=[];
    const row=(title,first)=>{
        const grid=el('div','trail-languages');
        grid.setAttribute('role','group');
        grid.setAttribute('aria-label',title);
        for(const [id,{name}] of Object.entries(TRAIL_LANGUAGES)) {
            const node=button(name,()=>{
                if(first) {
                    if(id===to) to=from;
                    from=id;
                } else {
                    if(id===from) from=to;
                    to=id;
                }
                paint();
            },'trail-language-option');
            node.lang=id;
            node.dataset.language=id;
            choices.push({node,id,first});
            grid.append(node);
        }
        return el('section','trail-language-row',el('b','',title),grid);
    };
    function paint(){
        for(const {node,id,first} of choices) node.setAttribute('aria-pressed',String(id===(first?from:to)));
    }
    const swap=button(tr('交换语言'),()=>{[from,to]=[to,from];paint();},'secondary');
    const apply=button(tr('确认选择'),()=>{dismiss();cb.setLanguages(from,to);},'primary');
    const note=m.paused ? fill('新局用所选语言，继续双人寻宝仍用 {pair}。',{
        pair:TRAIL_LANGUAGES[m.paused.native].name+' → '+TRAIL_LANGUAGES[m.paused.language].name,
    }).text : tr('只改变本次寻宝的线索和提示，角色设置保持不变。');
    body.append(row(tr('我熟悉的语言'),true),row(tr('我想练习的语言'),false),
        el('small','trail-help',note),el('div','trail-actions',swap,apply));
    paint();
    modal.showModal();
}

export function openTrailComposer(page,{draft,language,translation},image,cb) {
    const {modal,body,dismiss}=popup(page,tr('拼句回信'),cb.cancelLetter);
    modal.classList.add('trail-composer');
    const source=el('strong','',draft.line.request);
    source.lang=language;
    const prompt=el('div','trail-prompt',image,el('div','',source,el('p','',tr('我想说')+'　'+translation)));
    const letter=el('div','trail-letter');
    letter.lang=language;
    const message=el('p','trail-instruction');
    message.setAttribute('role','status');
    const tray=el('div','trail-word-tray');
    const buttons=draft.order.map(index=>{
        const b=button(draft.line.parts[index],()=>cb.piece(index),'trail-piece');
        b.lang=language;
        b.dataset.index=index;
        tray.append(b);
        return b;
    });
    const hint=button(tr('提示'),cb.hintLetter,'secondary');
    const hear=button(tr('听示范'),()=>cb.listen(draft.line.reply),'secondary');
    const send=button(tr('送出回信'),cb.sendLetter,'primary');
    const actions=el('div','trail-letter-actions',hear,hint,send);
    body.append(prompt,letter,tray,message,actions);
    function edit(current,showHint=false,wrong=false) {
        const {ready,next,phrase}=replyStep(current);
        for(const [slot,index] of draft.order.entries()) {
            const b=buttons[slot];
            b.disabled=current.picked.includes(index);
            b.classList.toggle('suggested',!b.disabled && showHint && draft.line.parts[index]===next);
        }
        send.disabled=!ready;
        hint.disabled=ready;
        letter.textContent=phrase;
        letter.classList.toggle('sealed',ready);
        message.textContent=tr(ready?'拼好啦！听一遍，试着自己说出来。':showHint?'试试亮起来的那一块。':wrong?'换一块试试，也可以先听示范。':'按顺序点词块，拼出你的回应。');
        if (ready) send.focus({preventScroll:true});
    }
    edit(draft);
    modal.showModal();
    return {edit,close(){if(modal.open) dismiss();}};
}
