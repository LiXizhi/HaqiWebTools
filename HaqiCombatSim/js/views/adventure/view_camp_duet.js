import {button,el} from './primitives.js';
import {fill,tr} from '../../locale_runtime.js';
import {drawSchoolIcon} from '../../card_renderer.js';
import {resolveOpenRingLanguage} from '../../open_ring_dialogue_core.js';
import {createDuetStage} from './view_duet_stage.js';
import {partnerCamp,partnerResult,planning} from './view_camp_partner.js';
import {createPartnerMailView} from './view_partner_mail.js';
import {createPartnerHomeView} from './view_partner_home.js';
import {createIslandVisitView} from './view_island_visits.js';
import {squadNotice} from './view_island_squad.js';
import {voyageNotice} from './view_voyage_port.js';
import {visitNotice} from '../../island_visits_core.js';

const SCHOOLS={fire:'烈火',ice:'寒冰',storm:'风暴'};
const CALLS={
    fire:{zh:'用烈火！',en:'Use fire!',ja:'炎を使って！',ko:'불을 써 줘!'},
    ice:{zh:'用寒冰！',en:'Use ice!',ja:'氷を使って！',ko:'얼음을 써 줘!'},
    storm:{zh:'用风暴！',en:'Use storm!',ja:'嵐を使って！',ko:'폭풍을 써 줘!'},
    me:{zh:'保护我！',en:'Shield me!',ja:'私を守って！',ko:'날 지켜 줘!'},
    you:{zh:'保护好自己！',en:'Shield yourself!',ja:'自分を守って！',ko:'자신을 지켜!'},
};
const GLYPHS={
    swords:'M3 2l4 1 12 13-3 3L3 6zM14 20l6-6M18 18l4 4M13 8l4-5 4-1-1 4-5 5M9 15l-4 4M4 14l6 6M6 18l-4 4',
    shield:'M12 2L3 5v6q0 7 9 11 9-4 9-11V5zM8 11l3 3 5-6',
    heart:'M12 21L3 12C-3 4 8 0 12 7c4-7 15-3 9 5z',
    send:'M2 10L22 2l-8 20-3-9zM11 13L22 2',
    star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
};
function glyph(kind) {
    const node=el('span','duet-glyph '+kind);
    node.setAttribute('aria-hidden','true');
    node.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${GLYPHS[kind]}"/></svg>`;
    return node;
}
function schoolIcon(key) {
    const canvas=el('canvas','duet-school');
    canvas.width=canvas.height=64;
    drawSchoolIcon(canvas.getContext('2d'),key,32,32,54);
    return canvas;
}
const fmt=(source,vars)=>fill(source,vars).text;
const row=(...parts)=>el('div','duet-row',parts);
const seat=(m,id)=>m.players[id].name;
const partner=m=>seat(m,1-m.me);
const labelFor=(m,id)=>id===m.me?tr('我')+' · '+seat(m,id):seat(m,id);
function command(m,speaker,lang) {
    const key=speaker===m.attacker ? (m.target===speaker?'me':'you') : m.element;
    const words=CALLS[key];
    const local=tr(words.zh), foreign=words[lang]||words.en;
    return el('span','duet-call',el('b','',foreign),local!==foreign && el('small','',local));
}

function inviteBox(m,action) {
    if(m.phase==='nearby'){
        if(m.partner?.days)return partnerCamp(m,action);
        const list=el('div','duet-candidates',m.candidates.map(p=>
            action(fmt('邀请 {name}',p),'invite',p.id,'duet-go')));
        return [row(glyph('swords'),el('div','duet-info',el('strong','','双人破阵'),el('small','','你报目标，伙伴报弱点')),list)];
    }
    const incoming=m.phase==='invited';
    const title=fmt(incoming?'{name} 邀你双人破阵':'等 {name} 加入破阵',{name:partner(m)});
    return [row(glyph('swords'),el('div','duet-info',el('strong','',title),el('small','',m.reunion?'搭档重逢 · 双星守护可挡一次失误':'一起出牌，每回合交换攻守'))),
        row(incoming && action('接受邀请','accept',null,'duet-go'),action(incoming?'拒绝':'取消','leave'))];
}

function score(m,action) {
    const progress=el('div','duet-progress',
        el('strong','',fmt('破阵 {hits}/{goal}',m)),Array.from({length:m.goal},(_,i)=>el('i',i<m.hits?'lit':'')));
    const life=el('div','duet-life',m.ward&&glyph('star'),el('small','',m.ward?'双星守护':'共享生命'),[0,1].map(i=>{
        const icon=glyph('heart');
        if(i>=m.hearts)icon.classList.add('empty');
        return icon;
    }));
    const header=el('header','duet-header',row(glyph('swords'),el('strong','',m.reunion?'搭档重逢':'双人破阵')),
        el('span','duet-turn',fmt('第 {game} 局 · 回合 {turn}',m)),action('离开','leave'));
    return [header,el('div','duet-score',progress,life)];
}

function choose(m,action,lang) {
    const attack=m.me===m.attacker;
    const role=el('b',attack?'duet-attack':'duet-guard',attack?'主攻':'守护');
    const clue=attack ? fmt('敌人盯上了 {name}',{name:labelFor(m,m.target)})
        : fmt('敌人的弱点是{school}',{school:SCHOOLS[m.element]});
    const tip=el('div','duet-tip',role,el('strong','',clue));
    const reply=el('div','duet-reply',el('span','duet-speaker',partner(m)),m.heard
        ?command(m,1-m.me,lang):el('span','duet-wait',attack?'正在侦察弱点…':'正在观察目标…'));
    if(!m.sent){
        return [tip,reply,action([glyph('send'),el('span','','告诉队友'),command(m,m.me,lang)],'signal',null,'duet-go duet-signal'),
            m.turn===1&&el('small','duet-hint','两人都选对，击破一层护盾')];
    }
    const sent=el('small','duet-sent','已告诉队友');
    if(!m.heard)return [tip,reply,sent,el('strong','duet-wait','等伙伴发来口令…')];
    const option=value=>attack ? [schoolIcon(value),el('b','',SCHOOLS[value])]
        : [glyph('shield'),el('b','',labelFor(m,value))];
    if(m.pick!==null)return [tip,reply,row(el('span','duet-locked',option(m.pick)),el('small','',fmt('等 {name} 出牌…',{name:partner(m)})))];
    const values=attack?Object.keys(SCHOOLS):[0,1];
    return [tip,reply,el('small','duet-hint',attack?'按队友口令，选法术':'按队友口令，选保护对象'),
        row(values.map(value=>action(option(value),'pick',value,'duet-pick '+(attack ? value:'guard'))))];
}

function result(m,action,buddy) {
    const {attackOK,guardOK}=m.last;
    const hit=attackOK&&guardOK, won=m.phase==='won', another=m.phase!=='round';
    const title=won?(m.wins===1?'双人破阵成功！':fmt('双人破阵成功 · {wins} 连胜',m))
        :m.phase==='lost'?'生命耗尽，再配合一次吧':hit?'合击成功，击破一层！'
        :m.last.protectedHit?'双星守护挡下了这次失误！':'配合失误，共享生命 −1';
    const attack=fmt(attackOK?'{name} 用{school}命中':'需要{school}才能命中',
        {name:seat(m,m.attacker),school:SCHOOLS[m.element]});
    const guardLine=m.target===1-m.attacker?'{name} 护住了自己':'{name} 护住了 {target}';
    const guard=fmt(guardOK?guardLine:'需要保护 {target}',
        {name:seat(m,1-m.attacker),target:seat(m,m.target)});
    const note=another?(m.peerReady?fmt('{name} 想和你再来一局',{name:partner(m)}):'下一局 · 换人先攻，挑战三层护盾'):'下回合交换攻守';
    const cheer=m.cheer
        ?el('span',m.peerCheer?'duet-mutual':'duet-sent',m.peerCheer?'击掌成功！':'已送出击掌')
        :action(m.peerCheer?'回应击掌':'击掌','cheer',null,'duet-cheer');
    const next=another?(m.peerReady?'接受再战':'再来一局'):'交换攻守';
    const plan=won && (buddy && !m.partner?.together && !m.partner?.canSend ?
        el('section','bloom-result',el('strong','',fmt('冒险搭档 · 和 {name} 一起获胜',{name:partner(m)}))) :
        partnerResult(m,action));
    const headline=row(hit&&glyph('star'),el('strong',hit?'duet-win':'duet-miss',title),hit&&glyph('star'));
    if(won && planning(m.partner))return [headline,plan];
    return [headline,
        el('div','duet-team',el('span','',attack),el('span','',guard)),
        plan,(!plan || m.peerReady)&&el('small','',note),row(another&&cheer,m.ready?el('b','duet-wait',fmt('等 {name} 确认…',{name:partner(m)}))
            :action(next,'next',null,'duet-go'),another&&action('回营地','leave'))];
}

// Keep the same stage across decisions and rematches. Only the controls
// change on a new snapshot, so a heartbeat cannot steal focus mid-tap.
export function createCampDuetView(duet,post,visits) {
    let currentSave,currentAssets;
    const social=createIslandVisitView(visits,post,duet);
    const mailView=createPartnerMailView(post,(hud,chart)=>garden.open(hud,chart));
    const garden=createPartnerHomeView(post,(hud,initial)=>mailView.open(hud,initial),hud=>social.open(hud,currentSave,currentAssets),
        ()=>visits.status!=='idle' && visits.status!=='unavailable');
    const solo={phase:'nearby',candidates:[]};
    let root,stage,strip,dock,previous,signature='';
    let lastSummary,lastSocial,boardingClock;
    function updateClock(seconds) {
        if (!boardingClock || !seconds || boardingClock.dataset.seconds===String(seconds)) return;
        boardingClock.dataset.seconds=String(seconds);
        boardingClock.textContent=fmt('{n} 秒',{n:seconds});
    }
    function close(){
        stage?.dispose();
        if(root?.open)root.close();
        root?.remove();
        previous=null;
        stage=root=strip=dock=boardingClock=null;
        signature='';
    }
    function mount(hud,assets,active){
        root=el(active?'dialog':'aside',active?'duet-modal':'duet-invite');
        root.setAttribute('aria-label',tr('双人破阵'));
        root.addEventListener('keydown',e=>e.stopPropagation());
        hud.parentElement.append(root);
        if(!active)return;
        const canvas=el('canvas','duet-scene');
        strip=el('div','duet-strip');
        dock=el('div','duet-dock');
        dock.setAttribute('aria-live','polite');
        root.append(el('section','duet-card',strip,canvas,dock));
        root.tabIndex=-1;
        root.addEventListener('cancel',e=>{e.preventDefault();duet.act('leave');});
        root.showModal();
        stage=createDuetStage(canvas,assets);
    }
    function sync(hud,assets,save,now,blocked){
        currentSave=save;
        currentAssets=assets;
        mailView.sync(blocked || duet.active);
        garden.sync(blocked || duet.active);
        social.sync(blocked || duet.active);
        const connections=visits.data;
        const showSolo=connections && !blocked && (connections.album || connections.squad || connections.away || connections.inbox.length ||
            connections.people.some(p=>p.friend!=='none'));
        const m=duet.model || (showSolo?solo:null);
        if(!m){if(root)close();return;}
        if(root && !!stage!==duet.active)close();
        if(!root)mount(hud,assets,duet.active);
        const summary=m.phase==='nearby' && m.partner?.days ? post.summary : null;
        const notice=visitNotice(connections);
        const buddy=m.players && connections?.people.some(p=>p.buddy==='yes' && p.playerId===m.players[1-m.me].id);
        const team=squadNotice(connections?.squad);
        const next=connections?.squad?.harbor?.next;
        const seconds=next?.yes && next.seconds;
        // Keep the button stable under a finger as the seconds tick down.
        updateClock(seconds);
        const socialKey=m.phase==='nearby' && connections ? (notice||'visits')+team : buddy?'buddy':'';
        if(m===previous && summary===lastSummary && lastSocial===socialKey){stage?.draw(m,now);return;}
        previous=m;
        const attention=summary && (summary.unread>(lastSummary?.unread||0)
            || (summary.waiting && !lastSummary?.waiting)
            || (summary.reminder.phase!==lastSummary?.reminder.phase && ['soon','now'].includes(summary.reminder.phase)));
        lastSummary=summary;
        if ((notice || voyageNotice(connections?.squad) || ['小队邀请','小队 · 待回应','小队来信','收到回谢','昨日心愿',
            '双队集合','联航邀请','双队联航','星港回礼','下一局集合','轮到你上船'].includes(team)) && socialKey!==lastSocial)
            root.classList.remove('bloom-folded');
        lastSocial=socialKey;
        const id=JSON.stringify([m,summary,socialKey]);
        if(signature!==id){
            signature=id;
            const action=(label,kind,value,cls='')=>{
                const b=button(label,()=>{
                    if(signature!==id)return;
                    if(kind==='mail')mailView.open(hud,value);
                    else if(kind==='garden')garden.open(hud);
                    else if(kind==='visits')social.open(hud,save,assets);
                    else if(kind==='squad')social.open(hud,save,assets,'squad');
                    else if(duet.act(kind,value) && kind==='forget')post.unlink();
                },'duet-btn '+cls);
                b.dataset.duet=kind;
                return b;
            };
            root.dataset.phase=m.phase;
            root.classList.toggle('has-bloom',!!m.partner?.days);
            if(m.phase!=='nearby'||!m.partner?.days)root.classList.remove('bloom-folded');
            if(!stage){
                if(attention)root.classList.remove('bloom-folded');
                boardingClock=null;
                const controls=m===solo?[]:summary ? partnerCamp(m,action,summary) : inviteBox(m,action);
                if(m.phase==='nearby' && connections) {
                    const open=action(notice||'星岛串门','visits',null,'visit-entry'+(notice?' highlight':''));
                    const list=controls.find(node=>node?.classList?.contains('duet-candidates'));
                    if (team) {
                        const squad=action(team,'squad',null,'visit-entry'+(team==='我的小队'?'':' highlight'));
                        if (seconds) {
                            squad.classList.add('hw-board');
                            boardingClock=el('span','hw-seconds');
                            updateClock(seconds);
                            squad.append(boardingClock);
                        }
                        controls.push(row(squad,open));
                    } else if (summary && list) {
                        controls.splice(controls.indexOf(list),1,row(open,list));
                    } else controls.push(open);
                }
                root.replaceChildren(...controls.filter(Boolean));
            }
            else{
                strip.replaceChildren(...score(m,action));
                const controls=m.last?result(m,action,buddy):choose(m,action,resolveOpenRingLanguage(save).lang);
                dock.replaceChildren(...controls.filter(Boolean));
                if(!root.contains(document.activeElement))root.focus({preventScroll:true});
            }
        }
        stage?.draw(m,now);
    }
    return {sync,get reading(){return mailView.active||garden.active||social.active;}};
}
