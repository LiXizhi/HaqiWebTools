import {button,el,svgEl} from '../ui/dom.js';
import {createCloseButton} from '../ui/controls.js';
import {fireflyLayout} from '../star_garden_core.js';
import {TRAIL_LANGUAGES,WISHES} from '../star_trail_core.js';
import {petPortrait} from '../views/adventure/view_adventure_pets.js';
import {burst,sprite} from './view_star_trail.js';

function lightWheel(puzzle,cb) {
    const points=fireflyLayout(puzzle.tiles.length);
    const svg=svgEl('svg',{viewBox:'0 0 100 100','aria-hidden':'true',class:'garden-lines'});
    for (const radius of [31,38.8,47]) svg.append(svgEl('circle',{cx:50,cy:50,r:radius,fill:'none'}));
    const line=svgEl('polyline',{fill:'none'});
    svg.append(line);
    const slots=el('div','garden-spelling');
    slots.lang=puzzle.language;
    const text=el('b','garden-hint','连起萤火虫');
    const center=el('div','garden-center',text,slots,el('small','','点按或拖动'));
    const board=el('div','garden-wheel',svg,center);
    const tiles=puzzle.tiles.map((value,i)=>{
        const tile=button([el('span','',value)],e=>{if (!e.detail) cb.touch(i,false);},'garden-light');
        tile.lang=puzzle.language;
        tile.dataset.index=i;
        tile.style.left=points[i].x+'%';
        tile.style.top=points[i].y+'%';
        tile.style.setProperty('--offset',(-i*.67)+'s');
        board.append(tile);
        return tile;
    });
    let pointer;
    function hit(e,drag) {
        const r=board.getBoundingClientRect();
        const x=100*(e.clientX-r.left)/r.width,y=100*(e.clientY-r.top)/r.height;
        const i=points.findIndex(p=>Math.hypot(p.x-x,p.y-y)<10.5);
        if (i>=0) cb.touch(i,drag);
    }
    board.onpointerdown=e=>{
        if (e.button!==0 || pointer!==undefined) return;
        e.preventDefault();
        pointer=e.pointerId;
        board.setPointerCapture(pointer);
        hit(e,false);
    };
    board.onpointermove=e=>{if (e.pointerId===pointer) hit(e,true);};
    board.onlostpointercapture=e=>{if (e.pointerId===pointer) pointer=undefined;};
    function draw(p,missed,index) {
        const {picked,letters,solved}=p,help=p.help || p.demo;
        slots.replaceChildren();
        slots.style.setProperty('--chars',letters.length);
        for (const [i,ch] of letters.entries()) {
            const filled=solved || i<picked.length;
            slots.append(el('span',filled?'lit':'',filled || help?ch:''));
        }
        const valid=p.tiles.findIndex((t,i)=>t===letters[picked.length] && !picked.includes(i));
        for (const [i,tile] of tiles.entries()) {
            tile.classList.toggle('touched',picked.includes(i));
            tile.classList.toggle('hinted',help && i===valid);
            tile.classList.toggle('miss',missed && index===i);
        }
        text.textContent=solved?'开花啦！':missed?'再试一次':help?'跟着光点连':'连起萤火虫';
        line.setAttribute('points',picked.map(i=>points[i].x+','+points[i].y).join(' '));
    }
    return {board,draw};
}

export function createGardenView(page,{assets,resources,language,native,line},cb) {
    const {data,backgrounds,items}=resources;
    const {visitors}=data.garden;
    const art=id=>sprite(items[id]);
    const name=id=>assets.content.pets[id].name;
    const pet=(id,size)=>petPortrait(assets,id,0,size);
    const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
    const root=el('section','star-garden');
    const field=el('div','garden-scene');
    field.style.backgroundImage='url("'+backgrounds.starlight+'")';
    for(let i=0;i<30;i++){
        const mote=el('i');
        mote.style.cssText='left:'+(i*47%99)+'%;top:'+(i*31%93+6)+'%;animation-delay:-'+(i*.73)+'s';
        field.append(mote);
    }
    for(const id of ['bush','garden-lantern','flower-bed','mushroom','bush','garden-lantern','rose-bush']){
        const detail=art(id);
        detail.classList.add('garden-edge');
        field.append(detail);
    }
    let wheel,plot,progress,clue,input,feedback,header,guest,footer;
    page.append(root);
    function bar() {
        return el('header','garden-bar',button('‹ 星愿地图',cb.back,'trail-chip'),
            el('strong','',art('sunflower'),'萤火花园'),
            guest?.today && root.dataset.phase!=='won' && button('荷叶指路',cb.pond,'trail-chip garden-cross'),
            createCloseButton(cb.close,'退出星愿寻宝'));
    }
    function start(visitor) {
        guest=visitor;
        root.dataset.phase='play';
        header=bar();
        plot=el('div','garden-plots');
        for (let i=0;i<WISHES;i++) {
            const pot=el('div','garden-pot',art(['sunflower','rose-bush','flower-bed'][i]),el('small','','第 '+(i+1)+' 朵'));
            plot.append(pot);
        }
        const guestLabel=guest.today?'荷叶指路':'开三朵花';
        const guestFace=[pet(guest.id,74),el('div','',el('strong','',guestLabel),el('small','',guest.today?name(guest.id):'唤醒小客人'))];
        const track=el('div','garden-track',plot,guest.today?button(guestFace,cb.pond,'garden-guest available'):
            el('div','garden-guest',guestFace));
        progress=el('div','garden-wheel-wrap');
        clue=el('div','garden-clue');
        input=el('input');
        input.autocomplete='off';
        input.lang=language;
        input.spellcheck=false;
        input.maxLength=80;
        input.placeholder='或输入'+TRAIL_LANGUAGES[language].label+'词语';
        input.setAttribute('aria-label',input.placeholder);
        const submit=button('施法',null,'primary');
        submit.type='submit';
        footer=el('form','garden-form',input,submit);
        footer.onsubmit=e=>{e.preventDefault();cb.submit(input.value);};
        feedback=el('div','garden-reply');
        feedback.setAttribute('role','status');
        feedback.hidden=true;
        root.replaceChildren(field,header,el('div','garden-stage',clue,progress,track),footer,feedback);
        page.focus({preventScroll:true});
    }

    function round(puzzle,step) {
        root.dataset.phase='play';
        root.dataset.round=step;
        const {line:target,entry}=puzzle;
        const source=line(entry.id,native);
        const title=el('small','',entry.missed?'再见面啦':entry.known?'老朋友':'新发现');
        const request=el('strong','',target.request.replace(target.word,'____'));
        request.lang=language;
        const copy=el('div','garden-copy',title,request,el('span','',source.request));
        const actions=el('div','garden-options',button('听一听',cb.hear,'trail-chip'),button('提示',cb.help,'trail-chip'));
        clue.replaceChildren(art(entry.id),copy,actions);
        plot.children[step].classList.add('next');
        plot.children[step].firstChild.replaceWith(art('watering-can'));
        wheel=lightWheel(puzzle,cb);
        progress.replaceChildren(wheel.board);
        wheel.draw(puzzle,false);
        feedback.hidden=true;
        input.value='';
        footer.hidden=false;
    }
    function bloom(puzzle,step) {
        root.dataset.phase='bloom';
        footer.hidden=true;
        const pot=plot.children[step];
        pot.classList.remove('next');
        pot.classList.add('grown');
        pot.replaceChildren(art(['sunflower','rose-bush','flower-bed'][step]),el('b','',puzzle.line.word));
        const reply=el('strong','',puzzle.line.reply);
        reply.lang=language;
        feedback.replaceChildren(art(puzzle.entry.id),el('div','',reply,el('span','',line(puzzle.entry.id,native).reply)));
        feedback.hidden=false;
        if (!reduced) burst(pot);
        return reply;
    }

    function finish(rounds,visitor) {
        root.dataset.phase='won';
        const welcome=guest.today?'和'+name(visitor.id)+'一起赏花':name(visitor.id)+'来花园了！';
        const featured=el('div','garden-feature',art('flower-bed'),pet(visitor.id,152),art('sunflower'));
        const album=el('div','garden-guests');
        for(const [i,id] of visitors.entries()) {
            const item=el('div','garden-stamp',pet(id,54));
            if (i>=visitor.found) item.classList.add('future');
            else item.title=name(id);
            album.append(item);
        }
        const finds=el('div','trail-finds');
        for(const {entry,line:phrase} of rounds) finds.append(button([art(entry.id),el('b','',phrase.word),
            el('small','',line(entry.id,native).word)],()=>cb.listen(phrase.reply),'trail-pick'));
        const won=el('div','trail-paper garden-finish',el('h1','',welcome),featured,
            el('strong','','花园访客　'+visitor.found+' / '+visitors.length),album,
            el('small','trail-help','每天第一局迎接一位来客，休息几天也不会失去进度。'),finds,
            el('div','trail-actions',button('荷叶指路',cb.pond,'primary'),
                button('再种三朵',cb.begin,'secondary'),button('返回地图',cb.back,'secondary')));
        root.replaceChildren(field,bar(),won);
        if (!reduced) burst(featured);
        page.focus({preventScroll:true});
    }
    function key(e) {
        if (e.key==='Escape') {
            e.preventDefault();e.stopPropagation();cb.back();
        } else if (e.target.tagName==='INPUT') e.stopPropagation();
    }
    page.addEventListener('keydown',key,true);
    return {
        loading:()=>root.replaceChildren(field,bar(),el('strong','garden-loading','萤火虫正在集合…')),
        start,round,bloom,finish,
        update:(...args)=>wheel.draw(...args),
        dispose(){page.removeEventListener('keydown',key,true);root.remove();},
    };
}
