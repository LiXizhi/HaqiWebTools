import {button,el} from '../ui/dom.js';
import {createCloseButton} from '../ui/controls.js';
import {guidePet} from '../companion_guide_core.js';
import {petPortrait} from '../views/adventure/view_adventure_pets.js';
import {FLIGHT_WAVES} from '../star_flight_core.js';
import {WISHES} from '../star_trail_core.js';
import {burst,sprite,trailStar} from './view_star_trail.js';

function createPilot(assets,save,reduced) {
    const canvas=el('canvas','flight-carpet');
    canvas.width=320;canvas.height=264;
    const ctx=canvas.getContext('2d');
    // A session-only pose, never an equipment or inventory edit.
    const costume={...save,mountId:'16059',facing:0};
    const look=assets.hero.appearance(costume);
    let last=-1;
    void assets.hero.ensure(look).then(()=>draw(0,true));
    function draw(time,force=false) {
        if (!force && time-last<1/24 && time>=last) return;
        if (reduced && !force && last>=0) return;
        last=time;
        ctx.clearRect(0,0,320,264);
        const drawn=assets.hero.draw(ctx,look,{x:160,y:227,size:155,facing:0,time,moving:false,reducedMotion:reduced});
        if (!drawn.ready) assets.hero.drawSave(ctx,save,160,228,time,false,2,{mounted:false,facing:0});
    }
    return {canvas,draw};
}

export function createFlightView(page,{assets,save,resources,trail,line,native,language,best},cb) {
    const root=el('section','star-flight');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pilot=createPilot(assets,save,reduced);
    const pet=petPortrait(assets,guidePet(save,assets.content),1,136);
    const art=id=>sprite(resources.items[id]);
    const exit=()=>createCloseButton(cb.close,'退出星愿寻宝');
    const sky=el('div','flight-sky');
    for(let n=0;n<6;n++)sky.append(el('i'));
    const back=()=>button('‹ 星愿地图',cb.back,'trail-chip');
    let left,right,score,question,translation,feedback,stars,veil,count,active=false;
    page.append(root);

    function intro() {
        root.dataset.phase='intro';
        const heroes=el('div','flight-heroes',pilot.canvas,trailStar(),pet);
        pilot.draw(0,true);
        const team=button('双人一起飞',()=>cb.start(true),'primary');
        const single=button('单人试飞',()=>cb.start(false),'secondary');
        const high=Math.max(best(true),best(false));
        root.replaceChildren(sky,el('div','flight-top',back(),exit()),
            el('div','trail-paper flight-info',el('b','flight-eyebrow',trail.title+'　·　'+FLIGHT_WAVES+' 轮'),
                el('h1','','星光飞毯'),heroes,
                el('div','flight-explain',el('div','',el('strong','','飞毯接图'),el('span','','A / D 或拖动金色区')),
                    el('div','',el('strong','','抱抱龙接词'),el('span','','方向键或拖动绿色区'))),
                el('p','','一起接住同一个词，飞过半程就交换任务。'),
                el('div','trail-actions',team,single),
                el('small','trail-help',high?'本机最高分　'+high:'单人时，抱抱龙会帮你接另一半。')));
    }

    function track(index,auto) {
        const rider=el('div','flight-rider',el('i','flight-tail'),index?pet:pilot.canvas,el('div','flight-platform'));
        const tag=el('strong','flight-role');
        const sides=el('div','flight-side',el('span','',index?(auto?'自动':'2P'):'1P'),tag);
        const objects=el('div','flight-drops');
        const floor=el('div','flight-lanes');
        const gem=el('div','flight-gem',trailStar(),el('b','','+5'));
        const controls=el('div','flight-controls',auto?'抱抱龙助飞':index?'←　→　　点按或拖动':'A　D　　点按或拖动');
        const status=el('div','flight-alert');
        const track=el('div','flight-track',sides,objects,floor,gem,rider,controls,status);
        track.dataset.player=index;
        const move=e=>{
            const {left,width}=track.getBoundingClientRect();
            cb.steer(index,Math.max(0,Math.min(count-1,Math.floor((e.clientX-left)*count/width))));
        };
        if(!auto){
            track.onpointerdown=e=>{
                if(e.button!==0) return;
                track.setPointerCapture(e.pointerId);
                e.preventDefault();
                move(e);
            };
            track.onpointermove=e=>{ if(track.hasPointerCapture(e.pointerId)) move(e); };
        } else track.classList.add('auto');
        return {track,objects,floor,gem,rider,tag,status,controls};
    }

    function start(run) {
        active=true;
        root.dataset.phase='play';
        score=el('b','flight-score');
        stars=el('div','flight-count');
        for(let i=0;i<FLIGHT_WAVES;i++)stars.append(trailStar());
        const head=el('header','flight-top',back(),stars,score,button('暂停',()=>cb.pause(true),'trail-chip'),exit());
        question=el('strong','');
        question.lang=language;
        translation=el('span','');
        const clue=el('div','flight-order',art(trail.art),el('div','',question,translation),
            button('听一听',cb.listen,'trail-chip'),button('提示',cb.hint,'trail-chip'));
        clue.setAttribute('aria-live','polite');
        left=track(0,false);right=track(1,!run.duo);
        feedback=el('div','flight-result');
        feedback.setAttribute('role','status');
        feedback.hidden=true;
        root.replaceChildren(sky,head,clue,el('div','flight-tracks',left.track,right.track),feedback);
        page.focus({preventScroll:true});
    }

    function wave(run) {
        const second=run.step>=WISHES;
        count=run.count;
        root.dataset.wave=run.step;
        root.dataset.phase='play';
        const target=line(run.target);
        question.textContent=second?target.request.replace(target.word,'____'):target.request;
        translation.textContent=second || !run.step ? line(run.target,native).request : '两边接住同一样宝物';
        feedback.hidden=true;
        feedback.replaceChildren();
        for (const [i,t] of [left,right].entries()) {
            const p=run.pilots[i];
            t.tag.textContent=p.word?'接单词':'接图片';
            if (!p.auto) t.controls.textContent=(i?(count===3?'← ↓ →':'← →'):(count===3?'A S D':'A D'))+'　点按或拖动';
            t.status.replaceChildren();
            t.track.dataset.state='flying';
            t.track.dataset.kind=p.word?'word':'picture';
            t.track.style.setProperty('--lanes',count);
            t.floor.replaceChildren();
            t.objects.replaceChildren();
            t.gem.hidden=p.auto;
            t.gem.style.left=p.gem*100+'%';
            t.gem.classList.remove('collected');
            for (const [j,id] of p.choices.entries()) {
                const part=p.word?el('strong','',line(id).word):art(id);
                const drop=el('div','flight-drop',el('div','flight-orb',part));
                drop.dataset.item=id;
                drop.setAttribute('aria-label',line(id).word);
                drop.style.setProperty('--offset',(-1.2*j)+'s');
                t.objects.append(drop);
                t.floor.append(el('div','flight-lane'));
            }
        }
    }

    function hint(run) {
        question.textContent=line(run.target).request;
        translation.textContent=line(run.target,native).request;
        for (const t of [left,right]) for(const drop of t.objects.children) {
            drop.classList.toggle('hinted',drop.dataset.item===run.target);
        }
    }

    function place(run) {
        const points=run.score+' 分';
        if(score.textContent!==points)score.textContent=points;
        pilot.draw(run.time);
        for(const [i,t] of [left,right].entries()) {
            const p=run.pilots[i];
            t.rider.style.left=p.x*100+'%';
            const rotation=reduced ? 0 : Math.max(-14,Math.min(14,p.v*12));
            t.rider.style.setProperty('--lean',rotation+'deg');
            const fall=reduced ? .42 : .12+.47*p.progress;
            t.objects.style.top=fall*100+'%';
            t.gem.classList.toggle('faint',p.progress>=.71);
            for(const [j,slot] of Array.from(t.floor.children).entries()) {
                slot.classList.toggle('aim',p.selected===j);
            }
            t.track.classList.toggle('waiting',p.selected===null && p.progress>=.68 && !p.caught);
        }
    }

    function effect(run,e) {
        const t=e.player?right:left;
        if (e.type==='spark') {
            t.gem.classList.add('collected');
        } else if(e.type==='miss') {
            t.track.dataset.state='missed';
            t.status.textContent=line(e.id).word+' · '+line(e.id,native).word+'　再试试！';
            hint(run);
        } else if(e.type==='retry') {
            t.track.dataset.state='flying';
            t.status.replaceChildren();
        } else if(e.type==='catch') {
            t.track.dataset.state='caught';
            t.status.textContent='接住啦！　+10';
            if (run.pilots[e.player].auto) t.status.textContent='抱抱龙接住啦！';
            const sparks=el('div','flight-sparks');
            if(!reduced)burst(sparks);
            t.status.append(sparks);
        }
    }

    function match(run,event) {
        root.dataset.phase='match';
        stars.children[run.step].classList.add('lit');
        const answer=el('strong','',line(run.target).reply);
        answer.lang=language;
        const label=run.step===WISHES-1?'交换任务！飞毯接词，抱抱龙接图。':
            event.together?'默契接住　+10':run.streak>=2?'一起飞　× '+run.streak:'配对成功！';
        feedback.hidden=false;
        feedback.replaceChildren(art(run.target),el('div','',el('b','',label),answer,el('span','',line(run.target,native).reply)));
        return answer;
    }

    function pause(on) {
        if (on) {
            veil=el('div','flight-veil',el('div','trail-paper',el('h2','','飞行暂停'),
                el('p','','你们的星星都在，准备好再出发。'),
                el('div','trail-actions',button('继续飞行',()=>cb.pause(false),'primary'),button('返回地图',cb.back,'secondary'))));
            root.append(veil);
            veil.querySelector('button').focus();
        } else {
            veil?.remove();
            veil=null;
            page.focus({preventScroll:true});
        }
    }

    function victory(run,record) {
        active=false;
        root.dataset.phase='won';
        const medal=el('div','flight-medal',trailStar(),el('strong','',run.score+' 分'));
        const picks=el('div','trail-finds');
        for (const id of run.words) picks.append(button([art(id),el('b','',line(id).word),el('small','',line(id,native).word)],
            ()=>cb.listenWord(line(id).reply),'trail-pick'));
        const info=el('div','trail-paper flight-info',el('h1','',run.duo?'合力飞过六道星门！':'六道星门，全都点亮！'),medal,
            el('strong','flight-eyebrow',(record?'新纪录！　':'')+'连击 × '+run.best+'　星尘 × '+run.stars+(run.duo?'　默契 × '+run.sync:'')),
            picks,el('div','trail-actions',button('再飞一次',()=>cb.start(run.duo),'primary'),button('返回地图',cb.back,'secondary')));
        root.replaceChildren(sky,el('div','flight-top',back(),exit()),info);
        if(!reduced)burst(medal);
        page.focus({preventScroll:true});
    }

    function key(e) {
        if (e.key==='Escape') {
            e.preventDefault();e.stopPropagation();
            if(active) cb.pause(!veil);else cb.back();
            return;
        }
        if (!active || veil) return;
        const code=e.key.toLowerCase();
        if (count===3 && (code==='s'||code==='arrowdown')) {
            e.stopPropagation();e.preventDefault();
            if(!e.repeat) cb.steer(code==='s'?0:1,1);
            return;
        }
        const input={a:[0,0],d:[0,count-1],arrowleft:[1,0],arrowright:[1,count-1]}[code];
        if(input) {
            e.stopPropagation();e.preventDefault();
            if(!e.repeat) cb.steer(...input);
        }
    }
    page.addEventListener('keydown',key,true);
    return {intro,start,wave,place,effect,match,pause,victory,hint,prompt:()=>question,
        dispose(){page.removeEventListener('keydown',key,true);root.remove();}};
}
