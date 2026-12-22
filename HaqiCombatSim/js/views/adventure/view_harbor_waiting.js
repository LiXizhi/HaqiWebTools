import {el} from './primitives.js';
import {choice,choices,hint,line,tile,title} from './view_squad_controls.js';
import {fmt} from './view_ship_collection.js';
import {voyageTime} from '../../island_voyage_core.js';

const enough=m=>m.arrived>=3 && m.across>=3;
const arriving=m=>fmt('对方有人在路上 · 约 {n} 分钟',{n:m.wait});
const change=(ctx,fields)=>{Object.assign(ctx.draft,fields);ctx.redraw();};

function trail(ctx,m) {
    const {panel,box,lang,draft,op,redraw}=ctx;
    const {turn,code,mine,other}=m.trail;
    const step=turn%4;
    if (draft.puzzle?.turn!==turn) draft.puzzle={turn,look:true,picks:[]};
    const puzzle=draft.puzzle;
    const submit=()=>op('trailHarbor',{run:m.run,turn,value:code});
    const back=choice(m.offer?'查看提议':ctx.r?.phase==='lobby'?'返回登船':enough(m)?'准备出海':'返回集合',
        'trailBack',()=>m.offer?change(ctx,{play:false,review:true}):
            ctx.r?.phase==='lobby'?ctx.navigate(null):change(ctx,{play:false}),'quiet');
    panel.dataset.trail=turn;
    box.classList.add('hw-game');
    box.append(line(title('引鲸接力',' · ',step+' / 3'),hint(fmt('我队 {n} 盏 · 对方 {m} 盏',{n:mine,m:other}))));
    if (step===3) {
        box.append(title('三盏灯全亮了，金鲸来啦！'),hint(fmt('本次集合已引来 {n} 只金鲸',{n:Math.floor(turn/4)+1})),
            line(back,choice('再引一只','trailAgain',submit,'gold')));
    } else {
        const sequence=[Math.floor(code/5)%5,code%5];
        if (step===2) sequence.unshift(Math.floor(code/25));
        const {look,picks}=puzzle;
        const slots=line(sequence.map((sign,i)=>{
            const value=look?sign:picks[i];
            const cell=el('span','sq-slot',value===undefined?String(i+1):tile(value,lang));
            if (value!==undefined) cell.dataset.mark=value;
            return cell;
        }));
        box.append(slots);
        if (look) {
            box.append(hint(step===2?'最后一盏有三个图案，记住顺序。':'记住图案顺序，每点亮一盏，金鲸就游近一点。'),
                line(back,choice('记住了','trailReady',()=>{puzzle.look=false;redraw();},'gold')));
        } else {
            const pick=value=>{
                if (value!==sequence[picks.length]) {puzzle.miss=true;redraw();return;}
                if (picks.length+1===sequence.length) {submit();return;}
                puzzle.miss=false;picks.push(value);redraw();
            };
            box.append(puzzle.miss?el('b','sq-miss','再想想，已经选对的会保留'):hint('按刚才的顺序点图案'),
                choices(lang,pick,turn%5),
                line(back,choice('再看一次','trailPeek',()=>{puzzle.look=true;puzzle.miss=false;redraw();},'quiet')));
        }
    }
    box.append(hint(m.offer?'有改约提议':m.wait?arriving(m):enough(m)?'两队都够 3 人了，随时可以上船。':
        fmt('到港 · 我队 {n} 人 · 对方 {m} 人',{n:m.arrived,m:m.across})));
}

function proposal(ctx,m,when) {
    const {offer,run}=m,{op,box,draft}=ctx;
    const decide=value=>op('resolveHarbor',{run,key:offer.key,value});
    const stay=()=>change(ctx,{review:false});
    box.append(title('改约到',' ',when(offer)),hint('北京时间'));
    if (draft.review==='accept') {
        box.append(hint('接受后结束原集合，只有你和提议者确认新时间，其他人需重新确认。'),
            line(choice('返回','offerBack',stay,'quiet'),choice('确认改约','offerConfirm',()=>decide(1),'gold')));
    } else {
        box.append(hint(offer.ours?'等对方接受，原约仍有效。':'保留原约会回绝这次提议。'),
            line(choice('返回集合','offerBack',stay,'quiet'),
                (offer.own || !offer.ours) && choice(offer.own?'撤销提议':'保留原约','offerDecline',()=>decide(0),'quiet'),
                !offer.ours && choice('接受改约','offerAccept',()=>change(ctx,{review:'accept'}),'gold')));
    }
}

function dock(ctx,m) {
    const {h,r,op,box}=ctx;
    const docked=h.ships.find(row=>row.id===m.id);
    const seated=r?.phase==='lobby' && r.me>=0;
    const act=(kind,value)=>op(kind,{run:m.run,value});
    const arrive=choice(m.here?'离开集合':'我到港了','fleetArrive',
        ()=>act('arriveHarbor',m.here?0:1),m.here?'quiet':'gold');
    if (!m.here) {
        if (seated) {
            box.append(line(arrive),hint('已上船，要离开请先返回登船页下船。'));
            return;
        }
        box.append(line(arrive,choice(m.later?'撤回迟到信号':'等我 5 分钟','fleetDelay',
            ()=>act('delayHarbor',m.later?0:1),'quiet')),
        hint(m.later?fmt('已告诉对方，约 {n} 分钟后到。',{n:m.later}):'报到后仍需亲自上船。'));
        return;
    }
    const play=m.trail && choice(m.trail.turn%4===3?'金鲸来啦！':'引鲸接力','trailPlay',
        ()=>change(ctx,{play:true}),enough(m)?'quiet':'gold');
    const busy=r && r.phase!=='won' || docked?.busy;
    const launch=h.open && docked && !busy && m.across;
    const show=!h.open && choice('展示星舟','harborShow',()=>op('showHarbor',{value:1}),enough(m)?'gold':'quiet');
    const rally=!!launch && choice('赴约并上船','fleetRally',()=>op('rallyHarbor',{run:m.run}),enough(m)?'gold':'quiet');
    box.append(line(play,show,rally,!seated && arrive));
    if (seated) box.append(hint('已上船，要离开请先返回登船页下船。'));
    if (!h.open) box.append(hint('公开队名和装扮 30 分钟，互访需双方展示。'));
    else if (r?.phase!=='lobby') box.append(hint(!m.across?'等对方到港':!docked?'等对方展示星舟':
        busy?'联航中，等两队返港再邀请。':'发起联航会自动上船，双方可见参战者角色名。'));
}

export function waitingRoom(ctx,m,when) {
    const {box,draft,s}=ctx;
    if (draft.offerKey!==m.offer?.key) {
        draft.offerKey=m.offer?.key;
        draft.review=false;
        draft.offerEdit=false;
    }
    if (draft.review && m.offer) {proposal(ctx,m,when);return true;}
    if (draft.play && m.trail && m.here) {trail(ctx,m);return true;}
    const minutes=Math.ceil((voyageTime(m.week,m.slot)-s.voyage.now)/60000);
    box.append(line(title(when(m)),hint('北京时间'),hint(minutes>0?fmt('距约定 {n} 分钟',{n:minutes}):
        fmt('还可集合 {n} 分钟',{n:60+minutes}))));
    const counts=[[m.arrived,m.mine],[m.across,m.other]];
    box.append(el('div','ha-teams',counts.map(([here,yes],i)=>el('div','ha-team',
        el('b','',ctx.label(i?m:s)),el('strong','',fmt('到港 {n} · 确认 {m}',{n:here,m:yes}))))));
    if (m.wait) box.append(el('strong','hw-delay',arriving(m)));
    if (m.offer) box.append(choice([m.offer.ours?'等待改约答复':'查看改约提议',' · ',when(m.offer)],
        'offerView',()=>change(ctx,{review:true}),m.offer.ours?'quiet':'gold'));
    if (m.yes) dock(ctx,m);
    else box.append(hint('到时间了，确认后就能报到。'));
    if (ctx.r?.phase!=='lobby')
        box.append(hint(enough(m)?'两队都够 3 人了，随时可以上船。':'每队 3 人上船就能出海，等人时可以一起引鲸。'));
    return false;
}
