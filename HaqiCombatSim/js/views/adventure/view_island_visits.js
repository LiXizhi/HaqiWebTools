import {button,el} from './primitives.js';
import {fill,tr} from '../../locale_runtime.js';
import {createCloseButton} from '../../ui/controls.js';
import {festivalScene} from './view_island_festival.js';
import {partySky} from './view_party_sky.js';
import {createMemoryAlbum} from './view_memory_album.js';
import {createSquadView} from './view_island_squad.js';
import {voyageNotice} from './view_voyage_port.js';
import {squadMailNotice} from '../../island_squad_core.js';
import {harborNotice} from '../../island_harbor_core.js';
import {partyEntrance,partyPanel,partyRecord,partyExit} from './view_island_party.js';
import {resolveOpenRingLanguage} from '../../open_ring_dialogue_core.js';
import {visitName,visitCandidates,visitorActions,visitDuelTarget} from '../../island_visits_core.js';

const fmt=(source,vars)=>fill(source,vars).text;
const flowers=['雏菊','郁金香','向日葵'];
const cheers=['好温暖！','好喜欢这里！','下次一起玩！'];
const row=(...nodes)=>el('div','visit-row',nodes);
const hint=value=>el('small','visit-hint',value);
const control=(label,key,fn,style='')=>{
    const b=button(label,fn,'visit-button '+style);
    b.dataset.visit=key;
    return b;
};
const titleFor=p=>p.buddy==='yes'?'冒险搭档':p.buddy==='received'?'想和你成为冒险搭档':
    p.buddy==='sent'?'已发搭档邀请':p.friend==='received'?'想加你为岛友':
    p.friend==='sent'?'已发岛友申请':p.friend==='yes'?'岛友':'新朋友';

export function createIslandVisitView(visits,office,duet) {
    let dialog,title,body,nav,banner,area,notice,tab,sceneKey,complete,seen,signature,scene,confirm,lock;
    let sky,skyKey,language,inviting,warning,album,squad;
    function close(leave=true) {
        if (!dialog) return;
        visits.setVisible(false);
        office.garden.setVisible(false);
        album.reset();
        dialog.close();
        dialog.remove();
        dialog=seen=scene=complete=confirm=sceneKey=sky=skyKey=null;
        inviting=warning=null;
        if (leave) void visits.dismiss();
    }
    function note(value) {notice.textContent=tr(value);}
    async function change(kind,target,value) {
        const op={kind};
        if (target) op.target=target;
        if (Number.isInteger(value)) op.value=value;
        if (kind==='leave' || kind==='close' || kind==='accept') return requestExit(op);
        return perform(op);
    }
    async function perform(op) {
        if (!dialog || lock || visits.busy) return;
        const active=dialog;
        const {kind}=op;
        lock=true;
        dialog.setAttribute('aria-busy','true');
        if (op.party || kind==='readStars' || op.week || kind.endsWith('Harbor')) note('');
        else note('正在保存…');
        const result=kind==='albumPage'?await visits.selectPhoto(op.photo):await visits.change(op);
        if (dialog!==active) return;
        dialog.setAttribute('aria-busy','false');
        lock=false;
        confirm=null;
        if (result==='saved') {
            if (['open','accept','leave','exitParty','endParty'].includes(kind)) tab='home';
            if (kind==='party' || kind==='joinParty') tab='party';
            if (kind==='reunite' && visits.data?.away) tab='home';
            if (kind.endsWith('Squad') || kind.endsWith('Harbor')) {
                if (['declineSquad','leaveSquad'].includes(kind) && !visits.data?.squad) tab='album';
                else tab='squad';
                dialog.scrollTop=0;
            }
            if (['party','joinParty','startParty','accept','exitParty','endParty','albumPage','reunite'].includes(kind)) dialog.scrollTop=0;
            note(kind==='invite'?'请帖已送出':kind==='close'?'已停止待客':kind==='cheer'?'已送上花火祝福':'');
        } else {
            note(kind==='inviteHarbor'?'暂时无法邀约，稍后再试。':
                kind==='trailHarbor'?'引鲸进度已变化，再看看下一盏灯。':
                ['cheerHarbor','waveHarbor'].includes(kind)?'伙伴已经进入下一步，看看最新进度。':
                ['nextHarbor','againHarbor','waitHarbor'].includes(kind)?'下一局的报名或船位有变化，请再看看。':
                ['planHarbor','allyHarbor','replyHarbor','declineHarbor','quitHarbor','buildHarbor','arriveHarbor',
                    'delayHarbor','offerHarbor','resolveHarbor'].includes(kind)?
                    '邀约或共建进度有变化，请刷新后再试。':
                kind.endsWith('Harbor')?'船位或联航有变化，请确认队友在线。':
                kind==='fitSquad'?'装扮已变化，请确认后再试。':op.week?'远征状态已变化，请再看看。':
                ['letterSquad','thankSquad','readSquad'].includes(kind)?'这封信已更新，请再看看。':
                ['formSquad','inviteSquad','joinSquad'].includes(kind)?'小队名额或邀请有变化，请重新选择':
                ['wishSquad','answerSquad'].includes(kind)?'今天已贡献过，或队伍状态有变化':'状态有变化，刷新后再试');
            void visits.refresh();
        }
        render();
    }
    function toggle(next) {
        if (next==='origin') {
            const id=visits.data.squad?.photo;
            toggle('album');
            if (id && visits.data.album?.photo.id!==id) void perform({kind:'albumPage',photo:id});
            return;
        }
        if (next==='photo') {
            const id=visits.data.party?.id;
            toggle('album');
            if (id && visits.data.album?.photo.id!==id) void perform({kind:'albumPage',photo:id});
            return;
        }
        if (next==='invite') {
            inviting=visits.data.party.id;
            render();
            body.querySelector('.ps-recruit')?.scrollIntoView({block:'nearest'});
            return;
        }
        tab=next;
        inviting=null;
        confirm=null;
        note('');
        render();
        dialog.scrollTop=0;
    }
    function requestExit(op,after) {
        const p=visits.data?.party;
        const leave=after || (()=>op?perform(op):close());
        const end=op?.kind==='endParty'||op?.kind==='close';
        if (!p || p.phase==='won' || (!end && (p.me<0 || p.phase==='lobby'))) return leave();
        if (warning) {warning.remove();warning=null;return;}
        const cancel=()=>{warning?.remove();warning=null;};
        warning=el('div','ps-warning',el('b','',end?'结束后，所有人都会离开庆典。':'现在离开，大家需要重新集合。'),
            row(control('继续玩','stay',cancel,'gold'),
                control(end?'确认结束':'确认离开','leave-now',()=>{
                    cancel();
                    if (p.id===visits.data?.party?.id && visits.data.party.phase!=='won') leave();
                },'warn')));
        warning.setAttribute('role','alert');
        warning.dataset.id=p.id;
        dialog.append(warning);
        warning.querySelector('button').focus({preventScroll:true});
    }
    function partyView(data) {
        title.textContent=tr('星空庆典');
        const p=data.party;
        const home=data.away||office.garden.data||{days:0,done:0,decor:[-1,-1,-1,-1]};
        const key=JSON.stringify([p.id,p.phase,p.round,p.members,home.days,home.done,home.decor]);
        if (key!==skyKey) {
            sky.replaceChildren(partySky({party:p,home}));
            skyKey=key;
        }
        sky.hidden=false;
        body.append(partyPanel(data,perform,toggle,language));
        if (!data.away && (p.phase==='lobby' || (p.phase==='won' && inviting===p.id))) {
            const targets=visitCandidates(data,duet.model);
            const section=el('div','ps-recruit');
            for (const target of targets) section.append(person(target,'邀请来参加庆典',true));
            if (!targets.length && (p.phase==='won' || !data.host?.guests.length))
                section.append(hint('请朋友到同一营地，或邀请已有岛友。'));
            if (section.childElementCount) body.append(section);
        }
        const back=partyExit(data,requestExit,toggle);
        if (back) body.append(back);
    }
    function entrance(data) {
        const card=partyEntrance(data,perform,toggle);
        if (card) body.append(card);
    }
    function challenge(id) {
        const player=visitDuelTarget(visits.data,id,duet.model);
        if (!player || !duet.act('invite',player)) return note('回到同一营地，靠近后再邀请');
        close();
    }
    function person(p,description,invite=false) {
        const tag=el('b','visit-name',visitName(visits.data,p));
        const face=el('div','visit-avatar',[...p.name][0]);
        const info=el('div','visit-who',tag,hint(description||titleFor(p)));
        const line=el('article','visit-person',face,info);
        const choices=row();
        if (invite) {
            if (p.invited) choices.append(hint('已邀请'));
            else choices.append(control('发请帖','invite',()=>change('invite',p.id),'gold'));
        } else if (confirm===p.id) {
            choices.append(control('取消','cancel',()=>{confirm=null;render();},'quiet'));
            if (p.buddy==='yes') choices.append(control('解除冒险搭档','unbuddy',()=>change('unbuddy',p.id),'quiet'));
            choices.append(control('删除岛友','remove',()=>change('remove',p.id),'warn'));
        } else {
            for (const [key,label] of visitorActions(p)) {
                const yes=['friend','buddy'].includes(key);
                choices.append(control(label,key,()=>change(key,p.id),yes?'gold':'quiet'));
            }
            if (p.buddy==='yes') {
                if (visitDuelTarget(visits.data,p.id,duet.model)) choices.append(control('一起破阵','duel',()=>requestExit(null,()=>challenge(p.id)),'gold'));
                else choices.append(hint('相约营地再战'));
            }
            if (p.friend==='yes') choices.append(control('管理','manage',()=>{confirm=p.id;render();},'quiet'));
        }
        if (choices.childElementCount) line.append(choices);
        return line;
    }
    function showScene(data,interactive=false) {
        // Let a guest finish the three taps even if an owner redecorates in
        // the meantime. Show the latest decoration with the chosen greeting.
        const key=interactive?'play-'+data.id:JSON.stringify([data.days,data.done,data.decor,data.cheer,visits.data.away?.id]);
        if (key!==sceneKey) {
            sceneKey=key;
            const node=festivalScene({...data,interactive,onComplete(){
                if (!dialog || scene!==node) return;
                complete=visits.data.away?.id;
                render();
            }});
            area.replaceChildren(node);
            scene=node;
        }
        area.hidden=false;
    }
    function inviteCard(from) {
        return el('section','visit-card',el('strong','',fmt('{name} 邀你去家园做客',{name:visitName(visits.data,from)})),
            hint('点亮许愿灯，送主人一场花火'),
            row(control('去做客','accept',()=>change('accept',from.id),'gold'),
                control('这次不了','decline',()=>change('decline',from.id),'quiet')));
    }
    function guestView(data) {
        const a=data.away;
        const yard=Number.isInteger(a.yard);
        const coowner=data.people.find(p=>p.id===a.coowner);
        const name=coowner?visitName(data,a)+' & '+visitName(data,coowner):visitName(data,a);
        title.textContent=fmt(yard?'做客 · {name} 的小院':'做客 · {name} 的星岛',{name});
        showScene(a,a.cheer<0);
        if (data.party) entrance(data);
        const leave=control('离开家园','leave',()=>change('leave'),'quiet');
        if (a.cheer<0 && complete===a.id) {
            const buttons=cheers.map((label,index)=>{
                const b=control(label,'cheer',()=>change('cheer',null,index),'wish tone-'+index);
                b.dataset.tone=index;
                return b;
            });
            body.append(el('b','','给主人留一句祝福'),row(buttons));
        } else if (a.cheer>=0) {
            body.append(el('strong','visit-quote',fmt('你的祝福 · {words}',{words:cheers[a.cheer]})));
        } else body.append(hint('来做客可以放花火，不会改动主人的装饰。'));
        const host=data.people.find(p=>p.id===a.id);
        if (host) body.append(person(host));
        const other=data.people.filter(p=>p.id!==a.id && (p.here||p.friend==='received'||p.buddy==='received'));
        for (const p of other) body.append(person(p));
        body.append(row(leave));
    }
    function hostView(data) {
        const host=data.host;
        const yard=Number.isInteger(host?.yard);
        if (!host) {
            if (office.appointment) {
                body.append(hint('正在同步共同家园…'));
            } else if (data.people.some(p=>p.friend==='yes')) {
                body.append(el('section','visit-card',el('strong','','回礼小院'),
                    hint('选一种花开放临时小院，邀请岛友回访。关门后收起。'),
                    row(flowers.map((f,i)=>control(f,'yard',()=>change('open',null,i),'gold')))));
            } else if (!data.inbox.length) body.append(hint('接受请帖去做客，加为岛友后就能邀请对方回访。'));
            return;
        }
        const guests=host.guests;
        const cheer=guests.findLast(g=>g.cheer>=0)?.cheer??-1;
        const display=yard?{days:0,done:0,decor:[-1,host.yard,-1,-1]}:office.garden.data;
        if (display) showScene({...display,cheer});
        const status=host.open?(yard?'回礼小院正在待客':'星岛正在待客'):host.mine?'等搭档同意':host.other?'搭档想邀请朋友来玩':'你们的星岛只对彼此开放';
        const head=el('div','visit-line',el('b','',status),!yard&&el('span','visit-total',fmt('收到 {n} 份祝福',{n:host.lights})));
        body.append(head);
        const record=partyRecord(data.record);
        if (record) body.append(record);
        if (!host.open) {
            body.append(hint('两人同意后可发请帖，开放 30 分钟，任一人可随时关门。'));
            body.append(hint('开门后可邀请好友，三人一起点亮星空庆典。'));
            body.append(row(host.mine?control('撤回同意','close',()=>change('close'),'quiet'):
                control('同意待客','open',()=>change('open'),'gold')));
            return;
        }
        if (!yard) entrance(data);
        for (const g of guests) {
            const p=data.people.find(person=>person.id===g.id);
            const label=g.cheer>=0?cheers[g.cheer]:'正在做客';
            if (p) body.append(person(p,label));
            else body.append(hint(g.name+' · '+tr(label)));
        }
        const targets=visitCandidates(data,duet.model);
        for (const p of targets) body.append(person(p,p.near?'同营地':'岛友',true));
        if (!targets.length && !guests.length) body.append(hint('在营地遇到新朋友后，就能发请帖。'));
        body.append(row(hint('仅受邀者可参观'),control('停止待客','close',()=>change('close'),'quiet')));
    }
    function book(data) {
        const contacts=data.people.filter(p=>p.friend!=='none');
        const requests=p=>p.friend==='received'||p.buddy==='received';
        contacts.sort((a,b)=>Number(requests(b))-Number(requests(a)));
        body.append(hint('岛友可以互访。双方同意成为冒险搭档后，可在营地一起破阵，原家园不变。'));
        if (!contacts.length) body.append(el('div','visit-card','去朋友家做客，认识第一个岛友吧！'));
        for (const p of contacts) body.append(person(p));
    }
    function render() {
        const data=visits.data;
        const before=seen?.party;
        if (!data?.album) {
            album.reset();
            if (tab==='album' || (tab==='squad' && !data?.squad)) tab='home';
        } else if (tab!=='album') album.hide();
        dialog.classList.toggle('in-album',tab==='album');
        dialog.classList.toggle('in-squad',tab==='squad');
        if (warning && (warning.dataset.id!==data?.party?.id || data.party.phase==='won')) {
            warning.remove();
            warning=null;
        }
        if (!data?.party && tab==='party') tab='home';
        if (tab==='party' && before && data?.party && !lock && before.id!==data.party.id) {
            note(before.phase==='won'?'新一场开始招募啦':'有人离开，请重新集合');
        }
        if (tab==='party' && before?.phase!==data?.party?.phase) dialog.scrollTop=0;
        dialog.classList.toggle('in-party',tab==='party');
        sky.hidden=true;
        if (!data?.party) {sky.replaceChildren();skyKey=null;}
        seen=data;
        signature=stateKey();
        const pending=duet.model?.phase==='invited';
        banner.replaceChildren();
        if (pending) banner.append(el('div','visit-line',el('b','',fmt('{name} 邀你双人破阵',{name:duet.model.players[0].name})),
            control('接受邀请','accept-duel',()=>requestExit(null,()=>{if (duet.act('accept')) close();}),'gold'),
            control('拒绝','refuse-duel',()=>duet.act('leave'),'quiet')));
        nav.replaceChildren();
        body.replaceChildren();
        area.hidden=true;
        title.textContent=tr('星岛串门');
        if (!data || visits.status==='unavailable') {
            area.replaceChildren();
            sceneKey=scene=null;
            body.append(hint(visits.status==='unavailable'?'当前游戏服尚未开启串门':'正在同步…'),
                row(control('刷新','refresh',()=>visits.refresh(),'quiet')));
            return;
        }
        if (!data.away) complete=null;
        const count=data.people.filter(p=>p.friend==='received'||p.buddy==='received').length;
        const tabs=[['home',data.away?'正在做客':'串门与待客'],['book',count?fmt('岛友 · {n}',{n:count}):'岛友']];
        if (data.party) tabs.splice(1,0,['party','庆典']);
        if (data.album) tabs.splice(tabs.length-1,0,['album','纪念册']);
        if (data.squad || data.album) tabs.splice(tabs.length-1,0,['squad','小队']);
        for (const [id,label] of tabs) {
            const b=control(label,id,()=>toggle(id),'visit-tab');
            if (id==='album' && (data.album.unread || ['today','pending'].includes(data.album.reason))) b.classList.add('ma-dot');
            if (id==='squad' && data.squad && (!data.squad.members[data.squad.me].joined ||
                squadMailNotice(data.squad) || voyageNotice(data.squad) || harborNotice(data.squad)))
                b.classList.add('ma-dot');
            b.setAttribute('aria-pressed',String(tab===id));
            nav.append(b);
        }
        nav.append(control('刷新','refresh',()=>{note('');void visits.refresh();},'quiet'));
        if (tab==='book') book(data);
        else if (tab==='squad') {
            title.textContent=tr(data.squad?'小队挑战':'固定小队');
            squad.show(data,body);
        }
        else if (tab==='album') {
            title.textContent=tr('庆典纪念册');
            album.show(data,body);
        }
        else if (tab==='party') partyView(data);
        else if (data.away) guestView(data);
        else {
            for (const from of data.inbox) body.append(inviteCard(from));
            hostView(data);
        }
        const next=data.squad?.harbor?.next;
        if (next?.yes && next.seconds && !body.querySelector('[data-squad="fleetJoin"]')) {
            const back=()=>{squad.returnToHarbor();toggle('squad');};
            banner.append(row(control(fmt('轮到你上船 · {n} 秒',{n:next.seconds}),'board',back,'gold')));
        }
        if (visits.status==='error') body.prepend(hint('暂时无法同步，请刷新'));
    }
    function stateKey() {
        const m=duet.model;
        return JSON.stringify([visits.status,office.garden.data?.revision,m?.phase,
            m?.phase==='invited'?m.key:null,m?.partner?.found,m?.candidates?.map(p=>p.id)]);
    }
    function open(hud,save,assets,start) {
        if (dialog) return;
        lock=false;
        language=resolveOpenRingLanguage(save).lang;
        album=createMemoryAlbum(assets,perform,toggle,render);
        squad=createSquadView(perform,toggle,render,language);
        tab=visits.data?.party&&!visits.data.inbox.length?'party':'home';
        const due=visits.data?.album?.due;
        if (due && !visits.data.inbox.length && !visits.data.away &&
            (!visits.data.party || visits.data.party.phase==='won')) tab='album';
        if (start==='squad' && visits.data?.squad) tab='squad';
        visits.setVisible(true);
        office.garden.setVisible(true);
        const done=createCloseButton(()=>requestExit());
        done.dataset.visit='dismiss';
        title=el('h2');
        nav=el('nav','visit-nav');
        banner=el('div','visit-banner');
        body=el('div','visit-body');
        area=el('div','visit-stage');
        sky=el('div','visit-stage ps-stage');
        notice=el('div','visit-notice');
        notice.setAttribute('role','status');
        dialog=el('dialog','island-visits',el('header','post-header',title,done),banner,nav,area,sky,album.frame,body,notice);
        dialog.setAttribute('aria-label',tr('星岛串门'));
        dialog.addEventListener('cancel',e=>{e.preventDefault();requestExit();});
        dialog.addEventListener('keydown',e=>e.stopPropagation());
        hud.parentElement.append(dialog);
        render();
        dialog.showModal();
        if (tab==='album' && due!==visits.data.album.photo.id) void perform({kind:'albumPage',photo:due});
        else void visits.refresh();
    }
    function sync(blocked) {
        if (!dialog) return;
        if (blocked || visits.status==='idle') {
            close(false);
            return;
        }
        if (seen!==visits.data || signature!==stateKey()) {
            if (seen?.away && !visits.data?.away && !lock) note('本次做客已结束');
            else if (!lock && seen?.party && (!visits.data?.party || seen.party.phase!==visits.data.party.phase)) note('');
            render();
        }
    }
    return {open,sync,get active(){return !!dialog;}};
}
