import {el} from './primitives.js';
import {choice,hint,line,title,mark} from './view_squad_controls.js';
import {fmt,treasures} from './view_ship_collection.js';
import {shipShine} from '../../island_ship_core.js';
import {harborGift,harborSky} from './view_harbor_sky.js';
import {renderRaid} from './view_harbor_raid.js';
import {afterVoyage} from './view_harbor_watch.js';
import {renderAlliance,portInvites,friendActions} from './view_harbor_alliance.js';

export const squads=['月舟小队','海风小队','萤火小队'];
const souvenirs=['月贝','海风瓶','萤火灯'];
const stamp=i=>el('span','hb-stamp',harborGift(i),el('b','',souvenirs[i]));
const giftSet=(render)=>el('div','hb-gifts',souvenirs.map((_,i)=>render(i)));

function bookPage(ctx) {
    const {h,ui,box,redraw,label}=ctx;
    box.append(title('全队收到的纪念品'),giftSet(i=>el('div','hb-keepsake',stamp(i),'× '+h.gifts[i])));
    if (h.lights) box.append(hint(fmt('星岛灯塔 × {n} · 金鲸同行 × {wins}',{n:h.lights,wins:h.escorts})));
    if (!h.book.length) box.append(hint('同一天互赠，或一起通关，就能在这里找到对方。'));
    for (const entry of h.book) {
        const docked=h.ships.find(row=>row.id===entry.id);
        const see=()=>{ui.focus=entry.id;ui.book=false;redraw();};
        box.append(el('div','hb-friend',el('b','',label(entry)),
            hint(fmt('联航胜利 {n} 次',{n:entry.wins})),
            !docked?hint('未停靠'):h.raid || h.visiting?hint('已停靠'):choice('去看看','harborFind',see,'quiet')));
        box.append(friendActions(ctx,entry));
    }
    box.append(choice('返回星港','harborBack',()=>{ui.book=false;redraw();},'gold'));
}

function exchange({box,h,other,ui,op,book,redraw}) {
    const {id:target,sent,received,busy}=other;
    if (ui.target!==target) {ui.target=target;ui.gift=null;}
    const receipt=line();
    if (received>=0) receipt.append(hint('收到'),stamp(received));
    if (sent>=0) receipt.append(hint('送出'),stamp(sent));
    if (sent>=0 && received>=0) box.append(title('互赠成功，成为星港伙伴！'));
    if (receipt.childElementCount) box.append(receipt);
    if (sent<0) {
        box.append(title(received<0?'选一件小队纪念品':'选一件回礼'),
            giftSet(i=>{
                const b=mark(choice(stamp(i),'harborGift',()=>{ui.gift=i;redraw();},'quiet'),ui.gift===i);
                b.dataset.gift=i;
                return b;
            }));
        const send=choice('送给对船','harborSend',()=>op('giftHarbor',{target,value:ui.gift}),'gold');
        send.disabled=ui.gift==null;
        box.append(line(hint('每队每天一次，不消耗藏品。'),send));
    } else if (received<0) box.append(hint('今天互赠，就能成为星港伙伴。'));
    if (sent>=0 && received>=0) box.append(choice('查看伙伴册','harborBook',book,'quiet'));
    const challenge=choice('邀请挑战金鲸海域','harborInvite',()=>op('inviteHarbor',{target}),sent>=0?'gold':'');
    if (busy || h.raid) challenge.disabled=true;
    box.append(line(choice('离船','harborHome',()=>op('homeHarbor'),'quiet'),challenge));
    if (challenge.disabled) box.append(hint('正在联航或等伙伴登船，稍后再邀请。'));
    else box.append(hint('发起联航会自动上船，双方可见参战者角色名。'));
}

function port(ctx) {
    const {h,other,ui,box,op,book,redraw,label,dress}=ctx;
    portInvites(ctx);
    const show=()=>op('showHarbor',{value:h.open?0:1});
    if (other) {
        const cycle=offset=>{
            const ships=h.ships;
            ui.focus=ships[(ships.indexOf(other)+offset+ships.length)%ships.length].id;
            redraw();
        };
        const name=line(title(label(other)),other.friends && hint('星港伙伴'));
        if (h.ships.length>1) {
            name.prepend(choice('上一艘','harborPrev',()=>cycle(-1),'quiet'));
            name.append(choice('下一艘','harborNext',()=>cycle(1),'quiet'));
        }
        box.append(name);
        const parts=other.gear.filter(x=>x>=0);
        box.append(parts.length?line(parts.map(x=>el('small','hb-part',treasures[x]))):hint('原装星舟'));
        if (other.received>=0 && other.sent<0) box.append(line(hint('对方送来了'),stamp(other.received)));
        else if (other.visitors) box.append(hint(fmt('来自对方的访客 · {n}',{n:other.visitors})));
        if (h.open) {
            const b=choice(other.received>=0 && other.sent<0?'登船回礼':'登船做客','harborVisit',
                ()=>op('visitHarbor',{target:other.id}),'gold');
            b.disabled=other.guests>=4;
            box.append(b,hint(b.disabled?'对方已满，稍后再来。':'互赠纪念品，或邀请对方一起救金鲸。'));
        }
    } else box.append(title(h.open?'星舟已停靠':'让其他小队看到我们的星舟'),
        hint('其他小队展示星舟后，就能登船做客。'));
    if (!h.open) box.append(choice('展示星舟','harborShow',show,'gold'),
        hint('公开队名和装扮 30 分钟，互访需双方展示。'));
    if (ui.hide && h.open) {
        box.append(hint('访客会离船，确定收起星舟？'),
            line(choice('继续展示','harborStay',()=>{ui.hide=false;redraw();},'quiet'),
                choice('确定收起','harborHide',()=>{ui.hide=false;show();},'warn')));
    } else box.append(line(choice('装扮星舟','harborDress',dress,'quiet'),choice('伙伴册','harborBook',book,'quiet'),
        h.open && choice('收起星舟','harborClose',()=>{ui.hide=true;redraw();},'quiet')));
}

export function renderHarbor(s,ui,lang,op,redraw,dress,picture,panel) {
    const h=s.harbor,r=h.raid,ship=s.voyage.ship;
    const find=id=>h.ships.find(row=>row.id===id);
    const other=find(r?.target)||find(h.visiting)||find(ui.focus)||find(h.next?.target)||
        h.ships.find(o=>o.received>=0 && o.sent<0)||h.ships.find(o=>o.visitors)||h.ships[0]||null;
    const label=row=>{
        // Team names come from three presets. Disambiguate matching names
        // without ever substituting a translated label for the actual target.
        const same=[s,...h.ships,...h.book,h.meeting,h.alliance].filter(x=>x?.name===row.name && x.id!==row.id);
        let n=4;
        while (same.some(x=>x.id.slice(-n)===row.id.slice(-n))) n++;
        return [squads[row.name],same.length?' · '+row.id.slice(-n).toUpperCase():''];
    };
    const raidKey=r?.run??'';
    if (r && r.phase!=='won' && r.phase!=='lobby') ui.page=null;
    if (!r && ui.waitingFor && ui.waitingFor===h.meeting?.id && !ui.page) {
        ui.page='meeting';ui.friend=ui.waitingFor;ui.draft={};
    }
    ui.waitingFor=r?.scheduled?r.target:null;
    if (ui.lastRaid!==raidKey || (!h.open && ui.open)) {
        ui.lastRaid=raidKey;ui.book=ui.hide=false;ui.gift=null;
        if (r) ui.page=null;
    }
    ui.open=h.open;
    if (!h.visiting) ui.gift=null;
    const friend=[h.alliance,h.meeting,...h.book].find(x=>x && x.id===ui.friend);
    if (!friend || (h[ui.page] && h[ui.page].id!==ui.friend)) ui.page=null;
    const raid=r && !ui.book && !ui.page;
    const phase=ui.page || (raid?r.phase:ui.book?'book':h.visiting?'visit':'port');
    const mine={gear:ship.gear,shine:shipShine(ship)};
    const crew=raid?[...r.mine,...r.other]:[];
    const progress=crew.length?crew.reduce((sum,m)=>sum+m.step,0)/(3*crew.length):0;
    const gift=phase==='visit'?(ui.gift??(other.received>=0?other.received:other.sent)):-1;
    const island=h.alliance?.island;
    const parts=island && (island.part?[island.other,island.mine]:[island.mine,island.other]);
    const scene={mine,other:other && {gear:other.gear,shine:other.shine},phase:phase==='book'?'port':phase,progress};
    if (ui.page) {
        scene.other=null;
        if (ui.page==='meeting' && h.meeting?.trail) scene.trail=h.meeting.trail.turn%4;
        if (ui.page==='alliance' && parts) {
            scene.build=parts.map(row=>row.length);
            scene.sailed=island.sailed;
            scene.past=island.past;
        }
    }
    if (island?.past || parts?.every(row=>row.length)) scene.beacon=true;
    if (gift>=0) scene.gift=gift;
    if (raid) scene.lights=[r.mine,r.other].map(row=>row.map(m=>m.step===3));
    if (raid && r.cheers) scene.cheer=r.cheers.thanks?2:1;
    const key=JSON.stringify(scene);
    if (ui.key!==key) {ui.art=harborSky(scene);ui.key=key;}
    picture.replaceChildren(ui.art,el('b','sq-tag',label(s)));
    if (ui.page || other) picture.append(el('b','sh-label',label(ui.page?friend:other)));
    panel.classList.add('hb-panel');
    Object.assign(panel.dataset,{harbor:phase,public:h.open,ships:h.ships.length,guests:h.guests,
        gifts:h.gifts.join(','),friends:h.book.length,wins:h.wins,gear:ship.gear.join(','),peer:other?.gear.join(',')??''});
    const box=el('section','sq-box hb-box');
    const book=()=>{ui.book=true;redraw();};
    const navigate=(page,entry)=>{
        ui.page=page;ui.friend=entry?.id;ui.draft={};redraw();
    };
    const ctx={s,h,r,ui,other,panel,box,lang,op,redraw,book,label,dress,navigate};
    if (ui.page) return renderAlliance(ctx,friend);
    if (raid) return renderRaid(ctx);
    const caption=ui.book?'星港伙伴册':h.visiting?'登船做客':'小队星港';
    const count=ui.book?fmt('联航胜利 {n} 次',{n:h.wins}):h.visiting?label(other):h.open?
        fmt('访客 {n} / 4',{n:h.guests}):'未展示';
    panel.append(el('div','vg-top hb-head',el('strong','',caption),el('b','',count)),box);
    if (h.next && !r && !ui.book) afterVoyage(ctx);
    if (ui.book) bookPage(ctx);
    else if (h.visiting) exchange(ctx);
    else port(ctx);
}
