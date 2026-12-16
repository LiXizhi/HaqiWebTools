import {button,el} from '../ui/dom.js';
import {createCloseButton} from '../ui/controls.js';
import {heroPortrait} from '../hero_renderer.js';
import {TRAIL_LANGUAGES} from '../star_trail_core.js';
import {strollLine} from '../star_stroll_core.js';

const name=profile=>String(profile.name||'哈奇伙伴').slice(0,16);
const lang=key=>TRAIL_LANGUAGES[key].label;

export function createNearbyBubble(canvas,preview) {
    let node,bound;
    function show(target) {
        if (!target) {
            node?.remove();
            node=bound=null;
            return;
        }
        if (target.key!==bound?.key || target.id!==bound?.id) {
            node?.remove();
            const {id,key}=target;
            node=button([el('b','',name(target)),el('span','','打招呼')],()=>preview({id,key}),'trail-nearby');
            node.setAttribute('aria-label','和正在学'+lang(target.language)+'的'+name(target)+'打招呼');
            canvas.after(node);
        }
        if (target.x!==bound?.x || target.y!==bound?.y) {
            node.style.transform='translate('+target.x+'px,'+target.y+'px)';
        }
        if (target.arrow!==bound?.arrow) node.style.setProperty('--arrow',target.arrow+'px');
        bound=target;
    }
    return {show,get selected(){return bound?.id;}};
}

export function showNearbyCard(page,assets,save,{data,peer,language,native},cb) {
    page.dataset.phase='nearby';
    page.style.backgroundImage='none';
    const partner=peer.profile;
    const person=(profile,learning,facing)=>el('div','trail-guest',
        heroPortrait(assets,profile,104,124,{facing}),el('b','',name(profile)),el('small','','在学'+lang(learning)));
    const people=el('div','trail-greeters',person(save,language,2),
        el('span','','一起散步'),person(partner,partner.trail.language,1));
    const options=el('div','trail-salute');
    const head=el('header','trail-header',el('h2','','岛上遇见了语伴'),createCloseButton(cb.close,'暂不打招呼'));
    const footer=el('div','trail-help','点一句问候，加入语伴散步。同岛玩家能看到你的状态和所选短句。');
    const box=el('section','trail-paper trail-introduction',head,people,footer,options,
        button('在本岛收起此人的提示',cb.hide,'secondary'));
    page.replaceChildren(box);
    const watches=[];
    for (const i of [8,9,14]) {
        const line=locale=>strollLine(data,i,locale).text;
        const text=el('strong','',line(language));
        text.lang=language;
        const play=button('听一听',()=>cb.listen(line(language)),'secondary');
        const say=button([el('span','',text,el('small','',line(native))),el('b','','说这句')],()=>cb.send(i),'primary');
        say.dataset.card=i;
        options.append(say,play);
        watches.push(cb.watch(text,line(language),line('zh')));
    }
    options.querySelector('button').focus({preventScroll:true});
    return ()=>{for (const cancel of watches) cancel();};
}
