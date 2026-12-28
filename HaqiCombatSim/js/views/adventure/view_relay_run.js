import {el,button} from './primitives.js';
import {beginRelay,relaySteps,relayMove,relayCost,relayWeather} from '../../relay_run_core.js';
import {drawRelay} from '../../adventure/renderer/relay_run_art.js';

const pieces={gust:'金羽毛',flood:'水滴',glow:'萤光'};
const origins={bank:'先收下，体力 +1',deep:'深入遇落石，多一座山',guide:'伙伴留下免费爪印'};
const tileNames={path:'平地',rock:'山峰',paw:'爪印'};
const position=i=>(Math.floor(i/5)+1)+' 行 '+(i%5+1)+' 列';

export function mountRelayRun(body,options,done){
    let state=beginRelay(options),busy=false;
    const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const terrain=relayWeather[state.type];
    const badge=el('b','rr-power'),status=el('strong','rr-status'),rule=el('p','rr-rule');
    const canvas=el('canvas','');
    canvas.width=720;canvas.height=576;canvas.setAttribute('aria-hidden','true');
    const c=canvas.getContext('2d');c.scale(2,2);
    const prices=state.tiles.map(()=>el('span','rr-price'));
    const cells=prices.map((cost,i)=>button(cost,()=>move(i),'rr-cell'));
    const map=el('div','rr-map',canvas,el('div','rr-grid',cells));
    map.setAttribute('role','group');
    map.setAttribute('aria-label','山谷地图，四行五列，点亮边相邻格');
    status.setAttribute('role','status');
    const undo=button('退一步',()=>move('undo'),'secondary rr-undo');
    const bonus=options.bright?'上次带星 +1':options.stage===3?'满级地标 +1':'';
    const origin=el('small','rr-origin',[origins[state.mode],bonus].filter(Boolean).join(' · '));
    const header=el('div','rr-top',badge,origin);
    const guide=el('p','rr-note','点相邻格送到旗门，数字是消耗。');
    const info=el('div','rr-bottom',rule,state.knots>0&&undo);
    const wrapper=el('div','relay-run',header,map,status,guide,info);
    body.append(wrapper);
    function sync(message){
        const s=state,valid=relaySteps(s);
        badge.textContent='体力 '+s.energy;
        status.textContent=message;
        rule.textContent=s.star?terrain.change+'，'+terrain.tile+'格消耗变为 '+terrain.after+'。':
            '可绕路摘星，让'+terrain.tile+'消耗从 '+terrain.before+' 变为 '+terrain.after+'。';
        wrapper.classList.toggle('rr-star',s.star);
        undo.disabled=!s.history.length||!s.knots||!!s.result;
        undo.textContent=s.knots?'退一步':'绳结已用';
        cells.forEach((cell,i)=>{
            const cost=relayCost(s,i);
            const name=i===s.goal?'旗门':i===s.prize&&!s.star?'星星':
                s.tiles[i]==='weather'?terrain.tile:tileNames[s.tiles[i]];
            const accessible=valid.includes(i);
            cell.classList.toggle('rr-now',i===s.pos);
            cell.classList.toggle('rr-danger',accessible&&cost>=s.energy&&i!==s.goal);
            cell.setAttribute('aria-disabled',String(!accessible));
            cell.setAttribute('aria-label',[position(i),name,
                i===s.pos?'当前位置':'',Number.isFinite(cost)?'消耗 '+cost:'山路不通',
                accessible?'可走':''].filter(Boolean).join('，'));
            cell.tabIndex=accessible?0:-1;
            prices[i].textContent=Number.isFinite(cost)?cost:'';
        });
    }
    function move(index){
        if(busy||!wrapper.isConnected)return;
        const previous=state;
        const next=relayMove(state,index);
        if(state===next){
            if(typeof index==='number'&&index!==state.pos)
                status.textContent=state.tiles[index]==='rock'?'山路不通，绕一绕。':'先点身边亮起来的格子。';
            return;
        }
        busy=true;
        state=next;
        const picked=!previous.star&&state.star;
        const danger=relaySteps(state).some(j=>relayCost(state,j)>=state.energy&&j!==state.goal);
        const label=next.result?.reason||(index==='undo'?'拉住绳结，退回一步。':picked?
            '摘到星了！'+terrain.change+'。':danger?'红色数字会耗尽体力！':
            '走到 '+position(state.pos)+' · 消耗 '+(previous.energy-state.energy));
        sync(label);
        const start=performance.now();
        function frame(now){
            if(!wrapper.isConnected)return;
            const fraction=reduced?1:Math.min(1,Math.max(0,(now-start)/265));
            drawRelay(c,next,options,previous.pos,fraction);
            if(fraction<1)requestAnimationFrame(frame);
            else if(next.result){
                setTimeout(()=>{if(wrapper.isConnected)done(next.result);},710);
            }else busy=false;
        }
        frame(start);
    }
    sync('把'+(options.cargo||pieces[state.fromType])+'送到红旗。');
    drawRelay(c,state,options);
}
