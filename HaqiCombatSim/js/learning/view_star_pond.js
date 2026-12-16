import {button,el} from '../ui/dom.js';
import {createCloseButton} from '../ui/controls.js';
import {petPortrait} from '../views/adventure/view_adventure_pets.js';
import {COMPASS,POND_STEPS,pondRound} from '../star_pond_core.js';
import {TRAIL_LANGUAGES} from '../star_trail_core.js';
import {burst,sprite,trailStar} from './view_star_trail.js';

const moveKeys={ArrowUp:'north',ArrowRight:'east',ArrowDown:'south',ArrowLeft:'west',w:'north',d:'east',s:'south',a:'west'};
const axes=Object.keys(COMPASS);

function place(node,{x,y}) {
    node.style.left=(10+x*20)+'%';
    node.style.top=(10+y*20)+'%';
}

export function createPondView(page,{assets,visitor,language,native,resources},cb) {
    const {data:{pond},items,backgrounds}=resources;
    const art=id=>sprite(items[id]);
    const pet=size=>petPortrait(assets,visitor,0,size);
    const name=assets.content.pets[visitor].name;
    const word=(id,locale=language)=>pond[id][locale][0];
    const root=el('section','star-pond');
    const sky=el('div','pond-sky');
    sky.style.backgroundImage='url("'+backgrounds.starlight+'")';
    const bar=el('header','garden-bar',button('‹ 星愿地图',cb.back,'trail-chip'),
        el('strong','',art('garden-lantern'),'荷叶指路'),createCloseButton(cb.close,'退出星愿寻宝'));
    const board=el('div','pond-board');
    const pads=[];
    let current,guide,mode,clue,info,answer,controls,choices,actor,score,active=[];
    for(let y=0;y<5;y++) for(let x=0;x<5;x++) {
        const pad=button([el('i'),el('span')],()=>cb.hop(pad.dataset.dir,'jump'),'pond-pad');
        pad.style.setProperty('--sway',-((x*9+y*5)%13)*.31+'s');
        place(pad,{x,y});
        pad.disabled=true;
        pads.push(pad);
        board.append(pad);
    }
    for (const [id,x,y] of [['sunflower',4,0],['garden-lantern',0,4],['rose-bush',0,0],['flower-bed',4,4]]) {
        const flower=el('div','pond-decor',art(id));
        place(flower,{x,y});
        board.append(flower);
    }
    const stage=el('div','pond-water',board);
    for (let i=0;i<24;i++) {
        const dot=el('i','pond-shimmer');
        dot.style.left=((i*17+13)%99)+'%';
        dot.style.top=((i*29+5)%98)+'%';
        dot.style.animationDelay=-i*.71+'s';
        stage.append(dot);
    }
    page.replaceChildren(root);

    function begin() {
        actor?.remove();
        actor=el('div','pond-hopper',el('div','',pet(112)));
        place(actor,{x:2,y:2});
        board.append(actor);
        mode=el('b','pond-mode');
        score=el('div','pond-meter');
        clue=el('strong','pond-sentence');
        clue.lang=language;
        info=el('span','pond-meaning');
        answer=el('div','pond-feedback');
        answer.setAttribute('role','status');
        controls=el('div','pond-controls');
        guide=el('div','pond-guide',mode,score,clue,info,
            el('div','pond-tools',button('听一听',cb.listen,'trail-chip'),button('提示',cb.hint,'trail-chip')),
            controls,answer);
        root.replaceChildren(sky,bar,el('div','pond-stage',stage,guide));
    }
    function meter(run) {
        const stars=Array.from({length:POND_STEPS},(_,i)=>{
            const node=trailStar();
            if (i<run.step) node.classList.add('lit');
            return node;
        });
        score.replaceChildren(...stars);
        score.setAttribute('aria-label','已过 '+run.step+' / '+POND_STEPS);
    }
    function locate(run) {
        active=[];
        for (const pad of pads) {
            pad.className='pond-pad';
            pad.disabled=true;
            for (const star of pad.querySelectorAll('.trail-spark')) star.remove();
            pad.lastChild.textContent='';
            pad.removeAttribute('data-dir');
            pad.removeAttribute('aria-label');
        }
        for (const p of current.pads) {
            const pad=pads[p.y*5+p.x];
            pad.dataset.dir=p.id;
            pad.setAttribute('aria-label',word(p.id));
            pad.disabled=current.phase!=='jump';
            pad.classList.add('near');
            if (!pad.disabled) pad.lastChild.textContent=COMPASS[p.id].arrow;
            else if (p.id===current.target) {
                pad.classList.add('goal');
                pad.lastChild.replaceChildren(trailStar());
            }
            active.push(pad);
        }
        if (!run.step || run.help) hint();
    }
    function hint() {
        const id=current.target;
        const pad=active.find(n=>n.dataset.dir===id);
        pad?.classList.add('hinted');
        choices?.querySelector('[data-dir="'+id+'"]')?.classList.add('hinted');
        info.textContent=COMPASS[id].arrow+'  '+word(id)+' · '+word(id,native);
    }
    function wordControls() {
        choices=el('div','pond-words');
        for (const [i,id] of current.words.entries()) {
            const b=button([el('small','',i+1),word(id)],()=>cb.hop(id,'tell'),'secondary');
            b.dataset.dir=id;
            choices.append(b);
        }
        const input=el('input');
        input.lang=language;
        input.placeholder='或输入'+TRAIL_LANGUAGES[language].label+'方向词';
        input.setAttribute('aria-label',input.placeholder);
        input.maxLength=50;
        input.autocomplete='off';
        input.spellcheck=false;
        const cast=button('施法',null,'primary');
        cast.type='submit';
        const form=el('form','pond-form',input,cast);
        form.onsubmit=e=>{e.preventDefault();cb.submit(input.value);};
        controls.replaceChildren(choices,form);
    }
    function round(run) {
        current=pondRound(run);
        const jump=current.phase==='jump',id=current.target;
        root.dataset.phase=current.phase;
        root.dataset.step=run.step;
        mode.textContent=jump?'听口令跳 · '+(run.step+1)+' / 4':'换你指路 · '+(run.step-3)+' / 4';
        meter(run);
        clue.textContent=jump?pond[id][language][1]:pond.ask[language];
        info.textContent=jump?'点相邻的荷叶，或按方向键':'选出星星所在的方向';
        answer.className='pond-feedback';
        answer.textContent=jump?'一起玩时，一人读口令，一人跳。':'换人啦！一人指，一人说。';
        choices=null;
        if (jump) {
            controls.replaceChildren(el('div','pond-compass',axes.map(dir=>{
                const label=el('span','',el('b','',COMPASS[dir].arrow),el('small','',word(dir,native)));
                label.dataset.dir=dir;
                return label;
            }),el('div','',trailStar())));
        } else wordControls();
        locate(run);
        page.focus({preventScroll:true});
        return clue;
    }
    function retry(run,id) {
        answer.className='pond-feedback retry';
        answer.textContent=COMPASS[id]?COMPASS[id].arrow+' '+word(id)+' · '+word(id,native)+'，换个方向。':'再试一次，可以点提示。';
        if (run.help) hint();
        controls.querySelector('input')?.select();
    }
    function hop(run,id) {
        root.dataset.phase='hop';
        meter(run);
        for (const pad of active) pad.disabled=true;
        for (const btn of controls.querySelectorAll('button,input')) btn.disabled=true;
        place(actor,run);
        actor.firstChild.classList.remove('leap');
        void actor.firstChild.offsetWidth;
        actor.firstChild.classList.add('leap');
        const dest=active.find(n=>n.dataset.dir===id);
        dest.classList.remove('goal');
        dest.lastChild.textContent='';
        burst(dest);
        const phrase=el('strong','',pond[id][language][1]);
        answer.className='pond-feedback success';
        answer.replaceChildren(phrase,el('span','',pond[id][native][1]));
        return phrase;
    }
    function finish(run) {
        root.dataset.phase='won';
        const prize=el('div','pond-reunion',art('rose-bush'),pet(140),art('garden-lantern'));
        const words=el('div','pond-recap',axes.map(id=>el('div','',el('span','',COMPASS[id].arrow),
            el('b','',word(id)),el('small','',word(id,native)))));
        const win=el('div','trail-paper pond-win',el('h1','',name+'过河啦！'),prize,
            el('strong','',pond.end[language]),words,
            el('small','trail-help','八步全到达　示范后独立完成 '+run.clean+' / 7　施法 '+run.spells+' 次'),
            cb.follow && el('small','trail-help','带它回岛，走上一段路，听它说说你们的方向。'),
            el('div','trail-actions',button('再跳一次',cb.again,'secondary'),
                cb.follow && button('带它回岛',cb.follow,'primary')));
        root.replaceChildren(sky,bar,win);
        burst(prize);
        page.focus({preventScroll:true});
    }
    function key(e) {
        if(e.key==='Escape') {e.stopImmediatePropagation();cb.back();return;}
        if(e.target.tagName==='INPUT' || e.altKey || e.metaKey || e.ctrlKey) return;
        const phase=root.dataset.phase;
        const id=phase==='jump'?moveKeys[e.key]:phase==='tell'?current.words[Number(e.key)-1]:null;
        if (!id) return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) cb.hop(id,phase);
    }
    page.addEventListener('keydown',key,true);
    return {begin,round,hint,hop,retry,finish,dispose(){page.removeEventListener('keydown',key,true);root.remove();}};
}
