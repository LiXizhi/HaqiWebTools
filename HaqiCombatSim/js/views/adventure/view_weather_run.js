import {el,button} from './primitives.js';
import {beginRun,runAction,runFrame} from '../../weather_run_core.js';
import {drawWeatherRun} from '../../adventure/renderer/weather_run_art.js';

const names={
    flood:['左石','中石','右石'],
    glow:['星菇','月菇','花菇'],
    gust:['往左','起飞','往右'],
};
const instructions={
    flood:'等岩石浮出，趁金色水线没退完跳过去。',
    gust:'先左右移动，再起飞。风会把你吹偏。',
    glow:'记住萤火虫落下的顺序，再依次点亮蘑菇。',
};
const assists={flood:'露石更久',gust:'虚线预报落点',glow:'萤火虫领路'};
const units={flood:'跃过',gust:'摘星',glow:'引路'};
const keys={gust:['left','launch','right'],flood:[0,1,2],glow:[0,1,2]};
function label(s,f){
    if(s.type==='flood')return f.open?names.flood[f.target]+'露出，跳！':'浪来了，先站稳';
    if(s.type==='gust')return '星在 '+(f.target+1)+' · 风向'+(f.wind<0?'左':'右')+' '+Math.abs(f.wind)+' 格 · 你在 '+(s.lane+1);
    if(s.phase==='ready')return '这次要记 '+s.steps[s.index].length+' 步';
    if(s.phase==='watch')return '第 '+(f.n+1)+' 步 · '+names.glow[f.light];
    return '轮到你了 · '+s.part+' / '+s.steps[s.index].length+(s.assisted?' · '+names.glow[f.light]:'');
}
function putText(node,value){
    if(node.textContent!==value)node.textContent=value;
}

// The outer panel handles close, role swaps, saving and the final reveal.
export function mountWeatherRun(body,options,finish){
    const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let state=beginRun(options,reduced);
    const {type}=state;
    const art=el('canvas','wr-scene');
    art.width=680;art.height=396;art.setAttribute('aria-hidden','true');
    const c=art.getContext('2d');c.scale(2,2);
    const tally=el('b',''),equipment=el('small','');
    const status=el('strong','wr-signal');
    status.setAttribute('role','status');
    const triggers=names[type].map((name,i)=>{
        const action=keys[type][i];
        const b=button(name,()=>act(action),type==='gust'&&i===1?'primary':'secondary');
        b.dataset.wr=action;
        return b;
    });
    const replay=button('开始追萤',()=>act('show'),'primary');
    replay.dataset.wr='show';
    const tip=el('p','wr-tip',reduced&&type==='flood'?'找到带金星的岩石，跳过去。':instructions[type]);
    const wrapper=el('div','weather-run',el('div','wr-rail',tally,equipment),art,
        status,el('div','wr-actions',triggers),type==='glow'&&replay,tip);
    wrapper.dataset.weather=type;
    body.append(wrapper);
    let start=performance.now(),drawn=0,move=null,last=-Infinity,closed=false;
    function act(choice){
        if(move||closed||!wrapper.isConnected)return;
        const next=runAction(state,choice,drawn);
        if(next===state)return;
        const now=performance.now();
        if(choice==='show'||choice==='left'||choice==='right'){
            state=next;start=now;
        }else{
            const error=next.shields<state.shields||next.result?.won===false;
            const duration=error?930:type==='glow'?340:type==='gust'?825:655;
            move={next,choice,error,at:now,duration,p:0};
        }
        paint(now);
    }
    function paint(now){
        last=now;
        if(move){
            const p=Math.max(0,(now-move.at)/move.duration);
            move.p=reduced?0:Math.min(1,p);
            if(p>=1){
                state=move.next;move=null;start=now;
                if(state.result){
                    closed=true;finish(state.result);return;
                }
            }
        }
        if(!move)drawn=Math.max(0,now-start);
        if(state.phase==='watch'&&runFrame(state,drawn).ready){
            state=runAction(state,'listen',drawn);start=now;drawn=0;
        }
        const f=runFrame(state,drawn);
        drawWeatherRun(c,state,f,now,move);
        putText(tally,units[type]+' '+state.index+' / '+state.steps.length);
        const support=state.assisted&&!(reduced&&type==='flood')?assists[type]+' · ':'';
        putText(equipment,support+(state.shields?'可失手一次':'失手就撤离'));
        const flash=move?.error?(move.next.result?'失手了！':'绳结拉住了你，继续！'):
            type==='glow'?names.glow[move?.choice]+'亮了':type==='gust'?'迎风飞起来了！':'跳过去了！';
        putText(status,move?flash:label(state,f));
        status.classList.toggle('wr-bright',!move&&(f.open===true||state.phase==='watch'));
        status.classList.toggle('wr-error',!!move?.error);
        triggers.forEach((b,i)=>{
            const enabled=state.phase==='act'&&!(type==='gust'&&(i===0&&state.lane===0||i===2&&state.lane===4));
            if(b.disabled===enabled)b.disabled=!enabled;
        });
        if(type==='glow'){
            const locked=!!move||state.phase==='watch';
            if(replay.disabled!==locked)replay.disabled=locked;
            putText(replay,state.phase==='ready'?'开始追萤':state.phase==='watch'?'先看萤火虫':'重看这一串');
        }
    }
    if(type!=='gust'){
        art.addEventListener('click',event=>{
            const r=art.getBoundingClientRect();
            const lane=Math.floor((event.clientX-r.left)*3/r.width);
            if(lane>=0&&lane<=2)act(lane);
        });
    }
    function loop(now){
        if(closed||!wrapper.isConnected)return;
        if(now-last>=33&&(!reduced||move||state.phase==='watch'))paint(now);
        if(!closed)requestAnimationFrame(loop);
    }
    paint(start);
    requestAnimationFrame(loop);
}
