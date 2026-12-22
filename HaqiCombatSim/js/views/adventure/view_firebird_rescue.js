import {el,button} from './primitives.js';
import {icon} from './view_firebird_trail.js';
import {rescuePuzzle} from '../../firebird_rescue_core.js';
import {birdTrick} from '../../firebird_allies_core.js';
import {watchTreeText} from '../../learning/language_tree_capture.js';
import {wordLanguage} from '../../word_lexicon_core.js';
import {setText,tr} from '../../locale_runtime.js';

const prompts={
    tracks:['灰里有三种脚印。跟着三根细趾的那一串。','这不是小栗的。它有三根细长的脚趾。'],
    call:['看石缝亮起的顺序，点出同样的四声回应。','小啾又叫了一声。看下一道亮光。'],
    rope:['伙伴固定绳子。交替拉发亮的绳结，拉起鸟巢。','这一边太紧了，换另一边拉。'],
    guide:['点长着绿叶的落脚石，带小鸟跳过热气。','石头还烫，绿叶下的石头才是凉的。'],
};
const prints={
    bird:'M24 41V20M6 12l18 14 18-14M24 23V4',
    crab:'M23 28Q3 22 10 6L19 15L19 4Q36 17 23 28L33 40M36 12L35 18M42 20L37 24',
    mouse:'M15 30Q24 11 33 30Q37 42 24 38Q10 41 15 30M8 17l1 2M18 9l1 2M29 9l1 2M40 17l1 2',
};
const hints={bird:'三趾印',crab:'钳印',mouse:'肉垫印',high:'高音',low:'低音',middle:'中间',left:'左边',right:'右边'};

function footprint(id){
    const node=el('span','nest-print');
    node.innerHTML='<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="'+prints[id]+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/></svg>';
    return node;
}

export function openFirebirdRescue(root,goal,save,{close,choose,birdNote,xp,preview}){
    const english=save.languageLearning?.enabled&&wordLanguage(save.languageLearning.target)==='en';
    const title=el('h2');
    const back=button('稍后',close,'nest-later');
    const count=el('span','nest-count');
    const header=el('header','',icon('feather'),title,count,back);
    const scene=el('div','nest-land');
    const line=el('div','nest-line');
    const actions=el('div','nest-actions');
    const box=el('section','nest-box',header,scene,line,actions);
    box.setAttribute('role','dialog');
    box.setAttribute('aria-modal','true');
    box.setAttribute('aria-label',tr('火鸟岛救援'));
    line.setAttribute('aria-live','polite');
    root.replaceChildren(box);
    root.className='overlay visible nest-layer';
    const disposers=[];
    let timer=0,dead=false,epoch=0;
    function clear(){
        epoch++;
        clearTimeout(timer);
        for(const stop of disposers.splice(0))stop();
        scene.replaceChildren();
        line.replaceChildren();
        actions.replaceChildren();
    }
    function phrase(en,zh){
        const wrap=el('span','nest-phrase');
        if(english){
            const node=el('strong');
            node.lang='en';
            node.textContent=en;
            wrap.append(node);
            disposers.push(watchTreeText(node,{text:en,zh,locale:'en',source:'firebird-rescue',label:'火鸟岛救援'}));
        }
        wrap.append(el(english?'small':'strong','',zh));
        return wrap;
    }
    function option(id,en,zh,run){
        const b=button(phrase(en,zh),run,'nest-reply');
        b.dataset.answer=id;
        actions.append(b);
    }
    function start(kind,heading){
        clear();
        box.dataset.scene=kind;
        setText(title,heading);
        count.textContent=(goal.safe||0)+'/2';
        const birds=el('div','nest-birds',icon('bird'));
        if(goal.route==='call'&&kind!=='home')birds.firstChild.style.filter='hue-rotate(-28deg)';
        if(kind==='home'||kind==='offer')birds.append(icon('bird'));
        scene.append(birds);
        return birds;
    }
    function rescue(){
        start('nest',goal.name+'还不敢跳');
        line.append(phrase('Can you help me?','小鸟缩在巢里。你和伙伴怎么分工？'));
        option('rope','Hold the rope!','拉绳救它 · 学会'+birdTrick(goal.route+':rope').effect,()=>puzzle('rope'));
        option('guide','Follow me!','带它过河 · 学会'+birdTrick(goal.route+':guide').effect,()=>puzzle('guide'));
    }
    function puzzle(kind){
        const track=kind==='tracks',echo=kind==='call',rope=kind==='rope';
        const birds=start(kind,track?'火百灵 · 灰里的线索':echo?'安格斯 · 谁在回应？':rope?'拉起鸟巢':'带它过河');
        const token=epoch;
        const game=rescuePuzzle(kind,goal.route);
        const strip=el('div','nest-steps');
        const steps=Array.from({length:game.total},()=>el('i'));
        strip.append(...steps);
        scene.append(strip);
        const row=el('div','nest-targets');
        scene.append(row);
        const hint=el('span','',prompts[kind][0]);
        line.append(hint);
        const sing=id=>birdNote?.({high:1.35,middle:1,low:.72}[id]);
        function beat(index,repeat){
            clearTimeout(timer);
            const id=repeat?game.note(index):game.next;
            sing(id);
            for(const b of row.children)b.classList.toggle('lit',b.dataset.key===id);
            if(repeat){
                timer=setTimeout(()=>{
                    for(const b of row.children)b.classList.remove('lit');
                    timer=setTimeout(()=>{if(index+1<game.total)beat(index+1,true);},185);
                },515);
            }
        }
        function paint(){
            birds.style.setProperty('--progress',game.step/game.total);
            steps.forEach((s,i)=>s.classList.toggle('lit',i<game.step));
            row.replaceChildren();
            if(game.complete){
                clearTimeout(timer);
                box.classList.add('nest-success');
                const clues=track||echo;
                if(!clues&&choose(kind,{celebrate:true}))count.textContent=(goal.safe+1)+'/2';
                const message=clues?goal.name+'在那边！'+goal.foe+'堵住了去路。':
                    goal.safe?'两只都安全了。它们挨在一起，等你带路。':
                    goal.name+(goal.route==='call'?'落在你肩上，指向一排小脚印。':'侧过小脑袋。远处还有一声回应！');
                line.replaceChildren(phrase(clues?'Over there!':'You did it!',message));
                actions.replaceChildren(button(clues?'和伙伴去迎战':goal.safe?'送它们回家':'去找另一只',()=>choose(kind),'nest-next'));
                return;
            }
            const keys=track?[['crab','bird','mouse'],['bird','mouse','crab'],['mouse','crab','bird'],['mouse','bird','crab']][game.step]
                :echo?['low','middle','high']:rope?['left','right']:['left','middle','right'];
            for(const id of keys){
                const right=id===game.next;
                const label=track?footprint(id):echo?el('span','nest-note',id==='high'?'♪♪♪':id==='low'?'♪':'♪♪'):
                    rope?el('span','nest-knot','∞'):right?icon('leaf'):el('span','nest-steam','≋');
                const b=button(label,()=>{
                    if(dead||token!==epoch||b.parentNode!==row)return;
                    clearTimeout(timer);
                    if(!game.pick(id)){
                        b.classList.add('miss');
                        setText(hint,prompts[kind][1]);
                        if(echo)beat(0,false);
                        return;
                    }
                    if(echo)sing(id);
                    setText(hint,prompts[kind][0]);
                    paint();
                },'nest-target');
                b.dataset.key=id;
                b.setAttribute('aria-label',tr(echo&&id==='middle'?'中音':hints[id])+
                    (!track&&!echo?tr(rope?(right?'拉紧':'松开'):(right?'绿叶':'热气')):''));
                if(rope&&right)b.classList.add('lit');
                row.append(b);
            }
        }
        if(echo)actions.append(button('再听一次',()=>beat(0,true),'nest-again'));
        if(rope||kind==='guide')actions.append(button('换个办法',rescue,'nest-again'));
        paint();
        if(echo)timer=setTimeout(()=>beat(0,true),650);
    }
    if(goal.phase==='investigate'){
        // The player can inspect the evidence and reconsider. Only sending
        // the report commits the bird who will follow the flying enemy.
        const investigate=()=>{
            preview?.(null);
            start('investigate','斯诺曼 · 树后又响了！');
            count.remove();
            scene.classList.remove('uncovered');
            line.append(phrase('What was that?','小栗摇摇头。食蚁兽早就跑了，谁在响？'));
            for(const p of goal.scouts){
                const tracks=p.route==='tracks';
                option(p.route,tracks?'Check the ground!':'Listen up!',
                    tracks?'让小栗查脚印':'让小啾听树梢',()=>{
                        if(dead)return;
                        preview?.(p);
                        const guide=start('investigate',tracks?'小栗 · 旧脚印':'小啾 · 翅膀声');
                        guide.dataset.bird=p.route;
                        const insect=icon('wings');
                        insect.classList.add('iron-wings');
                        scene.append(insect);
                        scene.classList.add('uncovered');
                        if(!tracks)birdNote?.(1.35);
                        line.append(phrase(tracks?'Look up!':'I hear it!',
                            tracks?'脚印上盖满了落叶。小栗拨开树枝，露出一对铁翅膀！':
                                '小啾学了一声。树上嗡嗡作响，一只铁翅飞虫飞出来了！'));
                        const mate=goal.courier&&goal.scouts.find(b=>b.route!==p.route);
                        const send=button(mate?'我去找伍迪':'让'+p.name+'跟上，我去找伍迪',()=>{if(!dead)choose(p.route);},mate?'nest-again':'nest-next');
                        send.dataset.report=p.route;
                        actions.append(button('换个办法',investigate,'nest-again'),send);
                        if(mate){
                            const relay=button(p.name+'追，'+mate.name+'传话',()=>{if(!dead)choose(p.route,true);},'nest-next');
                            relay.dataset.courier=mate.route;
                            actions.append(relay);
                        }
                    });
            }
        };
        investigate();
    }else if(goal.phase==='gate'){
        start('gate','守卫已退 · 追击章鱼首领');
        count.remove();
        scene.replaceChildren();
        line.append(phrase('Who goes with me?','选一只并肩作战，另一只去放哨。'));
        for(const p of goal.scouts){
            const tracks=p.route==='tracks';
            const badge=el('div','scout-sign',icon('bird'),el('b','',p.name+' · '+(p.method==='rope'?'拉绳':'过河')));
            badge.dataset.bird=p.route;
            scene.append(badge);
            option(p.route,tracks?'Find the tracks!':'Follow the sound!',
                (tracks?'小栗追踪':'小啾听声')+' · '+p.effect,()=>{if(!dead)choose(p.route);});
        }
    }else if(goal.phase==='offer'){
        start('offer','火百灵 · 两只幼鸟没回家');
        line.append(phrase('Which way first?','先救的鸟会给你带路。跟脚印，还是听叫声？'));
        option('tracks','Follow the tracks!','沿脚印找小栗',()=>choose('tracks'));
        option('call','Follow the sound!','循声找小啾',()=>choose('call'));
        box.append(button('跳过这次救援，继续原来的任务',()=>choose('skip'),'nest-skip'));
    }else if(goal.phase==='search')puzzle(goal.route);
    else if(goal.phase==='nest')rescue();
    else{
        start('home','火百灵 · 一只也没少');
        const first=save.firebirdRescue.first==='tracks'?'小栗':'小啾';
        line.append(phrase('We made it home!',first+'第一个获救，现在它抢着给你带路。'));
        actions.append(button([el('span','','带上两只小鸟'),'  +'+xp+' XP'],()=>choose('reunite'),'nest-next'));
    }
    return {dispose(){dead=true;clear();box.remove();}};
}
