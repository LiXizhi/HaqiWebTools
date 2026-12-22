import {el,button} from './primitives.js';
import {fill,tr} from '../../locale_runtime.js';
import {trailNames} from '../../firebird_trail_core.js';
import {rescueGoal} from '../../firebird_rescue_core.js';

const shapes={
    wings:'<path fill="#d4f6ff" d="M18 23Q-4 16 7 7Q18 2 22 20Q27 0 39 7Q50 17 28 24"/><path fill="#ffbe43" d="M9 25Q16 15 32 20L40 32Q25 44 9 34L2 30Z"/><path d="M14 21Q19 27 15 36M22 19Q27 25 23 37" stroke-width="5"/><path fill="#9bb5c9" d="M26 21Q30 10 41 17Q47 20 44 32H28Z"/><path stroke="#ffe96b" stroke-width="4" d="M32 24L42 22"/><path fill="none" d="M30 34L34 42M38 34L44 40"/>',
    sugar:'<path stroke="#ffecc5" stroke-width="4" d="M8 43L39 7"/><circle cx="33" cy="12" fill="#ff5137" r="9"/><circle cx="23" cy="24" fill="#e33e28" r="9"/><circle cx="14" cy="34" fill="#fa9632" r="7"/><path stroke="white" d="M29 9l2-1M19 22l2-1"/>',
    water:'<path fill="#70dcff" d="M24 3Q21 9 12 21C-4 46 49 49 37 22Z"/><path stroke="white" fill="none" d="M16 25q-2 7 4 9"/>',
    berry:'<path fill="#78be54" d="M23 23Q16 4 36 5Q36 18 23 23L8 10Q23 5 23 23Z"/><circle fill="#ff5c53" cx="17" cy="26" r="11"/><circle fill="#ca365d" cx="31" cy="30" r="11"/><path stroke="#fff9dc" d="M12 25l3-4m11 7 3-3"/>',
    leaf:'<path fill="#92df67" d="M12 36Q-1 15 41 5Q43 48 12 36Z"/><path fill="none" stroke="#397243" d="M5 43L33 14M20 27l9 1m-12 2-1-8"/>',
    feather:'<path fill="#ff9d33" d="M11 36C3 25 18 3 41 5L36 23L28 22L32 28L23 36Z"/><path stroke="#fff1af" d="M6 41L34 11" />',
    claw:'<path fill="#f29469" d="M6 11L17 19L16 6Q33 14 21 27L30 36L24 41L15 29Q1 28 6 11Z"/><path stroke="#ffe5b5" d="M32 15l1 7m8-4-4 7m6 4-5 2"/>',
    lamp:'<path fill="none" d="M15 16q0-21 18 0"/><path fill="#f8bc55" d="M8 17L24 7L40 17L34 20L35 35L39 41H9L13 35L14 20Z"/><path fill="#fff19a" d="M15 20H33V35H15Z"/><path stroke="#fc911f" d="M24 25v7"/>',
    bird:'<path fill="#f68b33" d="M8 25L2 15L13 19Q14 12 20 11L15 3L26 8L33 3L31 12Q45 19 40 33Q37 43 22 43Q10 42 8 25Z"/><path fill="#fff2b6" d="M18 37Q21 22 39 28Q41 42 25 42Z"/><path class="wind-wing" fill="#ed5530" d="M22 28Q8 21 4 33Q17 41 22 28Z"/><circle fill="#372747" cx="31" cy="21" r="3.6"/><circle stroke="none" fill="#fff" cx="32" cy="20" r="1.6"/><path fill="#ffd95c" d="M39 23L47 27L39 30Z"/>',
};
export function icon(kind){
    const node=el('span','wind-icon');
    node.innerHTML='<svg aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="#593520" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round">'+shapes[kind]+'</svg>';
    return node;
}

export function createFirebirdView(root) {
    let current,box,body,options,crest,bird,stamp,locale;
    function clear(){
        box?.remove();
        current=box=null;
    }
    function sync(trail,ctx,blocked) {
        const leg=trail.current;
        if(blocked||!leg?.shown||!root?.clientWidth){clear();return;}
        // On a rescue route keep the children we found in sight. Other
        // errands and uncompleted optional wind stops keep their own cues.
        const escort=ctx.save.firebirdRescue&&ctx.destination?.rescueKey?rescueGoal(ctx.save):null;
        if(!leg.stop&&!leg.breezy&&!escort&&!leg.scout){clear();return;}
        const stop=leg.stop;
        if(current!==leg||!box?.isConnected||locale!==ctx.save.languageLearning?.native){
            clear();
            current=leg;
            locale=ctx.save.languageLearning?.native;
            stamp=null;
            crest=el('strong');
            body=el('span','wind-line');
            options=el('div','wind-picks');
            bird=el('div','wind-bird',icon('bird'));
            if(leg.scout)bird.dataset.bird=leg.scout.route;
            if(escort?.safe){
                bird.dataset.first=ctx.save.firebirdRescue.first;
                if(escort.safe===2)bird.append(icon('bird'));
            }
            const note=el('div','wind-note',crest,body);
            note.setAttribute('aria-live','polite');
            box=el('div','firebird-trail',bird,note,options);
            root.append(box);
        }
        const state=String(leg.stepsDone)+':'+(leg.wrong||'')+':'+leg.won;
        if(state!==stamp){
            stamp=state;
            options.replaceChildren();
            box.classList.toggle('has-wind',leg.breezy||leg.won);
            box.classList.toggle('answered',leg.won||!stop);
            crest.textContent=leg.scout?tr(leg.scout.name)+' · '+tr(leg.scout.action):
                stop?.fork?tr(leg.won?'找到线索':'追噬灵鼠'):!stop&&leg.lookout?tr('哨兵带路'):
                stop?tr(stop.chapter)+'  '+(stop.progress+Number(leg.won))+' / 3'+(leg.won?' · '+tr('顺风赶路'):''):tr('熟路顺风');
            body.textContent=!stop ? tr('跟着小鸟，沿原路飞奔！') : leg.won ? tr(stop.reply) :
                leg.wrong||leg.stepsDone ? fill('接下来找{thing}',{thing:tr(trailNames[stop.steps[leg.stepsDone]])}).text : tr(stop.line);
            if(leg.carryWind){
                crest.textContent=tr('顺风赶路');
                body.textContent=tr('小鸟回来接你了，跟它走！');
            }else if(leg.scout){
                if(!stop)body.textContent=tr(leg.scout.route==='call'?'它听到了回声，快跟上！':'它找到了脚印，快跟上！');
            }else if(!stop&&escort){
                crest.textContent=tr(escort.phase==='home'?'小栗和小啾 · 一起回家':escort.title);
                body.textContent=tr(escort.phase==='home'?'两只小鸟一左一右跟着你。':
                    escort.phase==='guard'?'小鸟就在前面，和伙伴一起开路。':
                    escort.safe?escort.route==='call'?'小栗竖起羽毛。那是小啾的叫声！':'小啾发现了小栗的三趾印！':
                    escort.route==='call'?'叫声越来越近了，听！':'灰里有一串小脚印。');
            }
            if(stop&&!leg.won){
                for(const id of stop.choices){
                    const target=button([icon(id),el('span','wind-name',trailNames[id])],()=>{
                        if(!box?.isConnected||current!==leg)return;
                        trail.pick(leg,id);
                    },'wind-pick');
                    target.dataset.item=id;
                    target.disabled=stop.steps.slice(0,leg.stepsDone).includes(id);
                    target.classList.toggle('tried',leg.wrong===id);
                    options.append(target);
                }
            }
        }
        const at=ctx.renderer.worldToScreen(ctx.save.position);
        const margin=Math.min(145,root.clientWidth/2);
        const x=Math.min(root.clientWidth-margin,Math.max(margin,at.x));
        const y=Math.min(root.clientHeight-130,Math.max(146,at.y));
        const pct=Math.min(100,Math.round(leg.used/Math.max(1,leg.length-82)*100))+'%';
        if(box.style.getPropertyValue('--journey')!==pct)box.style.setProperty('--journey',pct);
        box.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
    }
    return {sync,clear};
}
