import {button,el,art} from './primitives.js';
import {icon} from './view_firebird_trail.js';
import {createCloseButton} from '../../ui/controls.js';
import {tr} from '../../locale_runtime.js';

// One reversible search. Leaving before following the clue keeps the real
// upgrade and its cost, without claiming the next quest.
export function openLampSearch(root,assets,lamp,{close,birdNote,report}) {
    root.className='overlay visible camp-search-layer';
    const blue=lamp.target==='blue';
    const staff=art(assets,assets.content.items[1912].art,72,72,'camp-search-staff');
    const title=el('strong','','咕噜噜在找什么？');
    const note=el('p','',lamp.trace,blue?'法杖亮起了海蓝色的光。照照同色的灯！':'法杖亮起了暖金色的光。照照同色的灯！');
    note.setAttribute('role','status');
    const targets=el('div','camp-search-targets');
    const box=el('section','camp-search',el('header','',title,createCloseButton(close)),note,el('div','camp-search-field',staff,targets));
    box.setAttribute('role','dialog');
    box.setAttribute('aria-label',title.textContent);
    box.setAttribute('aria-modal','true');
    for(const [id,name] of [['gold','暖金灯'],['blue','海蓝灯']]){
        const spot=button([icon('leaf'),icon('lamp'),el('span','',name)],()=>{
            if(root.disposeDialogue!==dispose)return;
            box.dataset.aim=id;
            birdNote?.(lamp.target===id?1.2:0.85);
            if(id!==lamp.target){
                note.textContent=tr(blue?'只有几片叶子。试试海蓝灯！':'只有几片叶子。试试暖金灯！');
                return;
            }
            title.textContent=tr('光穿过草丛了！');
            note.textContent=tr(lamp.found)+tr('「口粮在我这儿，带咕噜噜来吧。」——杰西卡');
            const follow=button('带咕噜噜去找杰西卡',report,'primary');
            targets.replaceChildren(art(assets,assets.content.items[17172].art,54,54),follow);
            follow.focus({preventScroll:true});
        },'camp-search-light');
        spot.dataset.color=id;
        targets.append(spot);
    }
    function dispose(){
        box.remove();
        if(root.disposeDialogue===dispose)root.disposeDialogue=null;
    }
    root.replaceChildren(box);
    return dispose;
}
