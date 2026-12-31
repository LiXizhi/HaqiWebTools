import {el} from './primitives.js';
import {wildlife,habitats} from '../../wildlife_core.js';
import {drawBoat,drawBrook} from '../../adventure/renderer/brook_art.js';
import {drawVista} from '../../adventure/renderer/skywhale_art.js';
import {brookBoardPage,brookRun} from './view_brook_board.js';

const name=i=>habitats[i].name;
const friend=b=>wildlife[b.kind].name;
const lands={flood:'水车',gust:'风车',glow:'萤灯'};
const gift={water:'倒流瀑布',seed:'云上花岛',both:'彩虹花瀑',miss:'一叶小舟'};
const line=t=>el('p','brook-line',t);
export function brookHeading(b){
    return b.stage?'接着送小舟':b.care==='nest'?'草窝漂起来了':b.care==='food'?'果皮变成了船':'水往天上流';
}
export function brookWords(b){
    const lines={
        water:[['水爬上了天空！','The water ran uphill!'],['你会把水引去哪儿？','Where would you send the water?']],
        seed:[['一颗种子托起了一座花岛。','A tiny seed lifted a whole garden!'],['你看到花丛里的蝴蝶了吗？','Can you spot the butterfly?']],
        both:[['我把彩虹种在了瀑布上。','I grew a rainbow on a waterfall!'],['你敢跟着小舟穿过雾吗？','Would you sail into the mist?']],
        miss:[['冲散了花种，却没弄丢朋友。','I lost the seeds, but not my friend.'],['换作你，会早点靠岸吗？','Would you have stopped sooner?']]
    };
    const site=habitats[b.reward==='both'?b.c:b[b.bank]];
    return [...lines[b.reward],['来'+site.name+'，看看我的'+gift[b.reward]+'！',
        'Meet me '+site.en+'. '+({water:'Look up!',seed:'Find the flowers!',both:'Come see the rainbow!',miss:'Let’s sail again!'})[b.reward]]];
}
export function future(b,when='明天'){
    if(!b||b.reward==='miss')return '';
    const a='顺风蓝环去'+name(b.b)+'找泉眼',c='逆流蓝环去'+name(b.a)+'找花径';
    return when+(b.reward==='both'?a+'，'+c:'小舟会带你潜水。'+(b.reward==='water'?a:c))+'。';
}
export function wakeBanks(b){
    if(b.reward==='miss')return '雾里没能带回水和花种。'+friend(b)+'抱着小船，和鲸一起留下了。';
    return gift[b.reward]+'出现在'+name(b.reward==='both'?b.c:b[b.bank])+'！';
}
function memory(b){
    const place=name(b.trace),animal=friend(b);
    if(b.care==='food')return '你在'+place+'留下的果子被吃光了。'+animal+'把果皮折成船，想送花种过河。';
    if(b.care==='nest')return place+'的草窝被水托起来了。住在里面的'+animal+'想把水带去干涸的地方。';
    return place+'的'+lands[b.sky]+'叫醒了'+animal+'，它把一片叶子推下了水。';
}
function riverArt(r,b){
    const a=el('canvas','wild-canvas brook-picture');
    a.width=640;a.height=286;
    const ctx=a.getContext('2d'),quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    ctx.scale(2,2);
    let last=-100;
    function tick(t){
        if(t-last>=60){
            last=t;
            drawVista(ctx,320,143,t,{...r,reduce:quiet});
            if(!b.bank)drawBoat(ctx,83,145,101,t,b,quiet);
            else drawBrook(ctx,0,0,320,143,t,{...b,reward:b.bank==='a'?'water':'seed'},quiet);
        }
        if(!quiet&&(!t||a.isConnected))requestAnimationFrame(tick);
    }
    tick(0);return a;
}
export function paintBrook(body,page,cmd,resume,send){
    const {brook:b,step,here}=page;
    if(step==='puzzle')return brookBoardPage(body,page,cmd,resume);
    if(step==='drifting')return brookRun(body,page,page.moves,()=>send('drifted'));
    body.append(riverArt(here,b));
    if(step==='creek'){
        body.append(line(memory(b)),
            el('div','brook-banks',el('b','','水滴　'+name(b.a)+' · 倒流瀑布'),
                el('b','','花种　'+name(b.b)+' · 云上花岛')),
            cmd('puzzle','拨开浮叶，给小舟带路',null,'primary'),
            el('small','','放船前能改主意。放船后，今天的鲸跟你走水路。'),
            el('div','wild-actions',cmd('unwind','改走天空'),resume()));
    }else{
        const water=b.bank==='a',v={...b,reward:water?'water':'seed'};
        const surprise={hare:'竖起长耳朵。雾里也有一对耳朵！',bird:'扇起一阵风，雾里露出两点星光。',
            turtle:'背上的花忽然全朝着雾里开。',fox:'照亮了雾里的两颗种子。'}[b.kind];
        body.append(line(friend(b)+surprise),
            cmd('moor',[el('b','','靠岸 · 保住'+gift[v.reward]),el('span','',future(v))],null,'wake-stay'),
            cmd('rapid',[el('b','','闯雾去'+name(b.c)),el('span','','捞到两颗种子，两岸都开路。小舟不再守家')],null,'wild-care'),
            line('入雾赌一次彩虹花瀑。失手会丢掉'+gift[v.reward]+'，鲸和小伙伴仍在这里。'),
            el('small','','今天可以从自然手帐接着走。'),resume());
    }
}
