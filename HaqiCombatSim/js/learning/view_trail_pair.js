import {button,el} from '../ui/dom.js';
import {tr} from '../locale_runtime.js';
import {createCloseButton} from '../ui/controls.js';
import {heroHeadPortrait,heroPortrait} from '../hero_renderer.js';
import {TRAIL_GREETINGS} from '../star_trail_pair_core.js';
import {TRAIL_LANGUAGES} from '../star_trail_core.js';
import {islandName} from '../adventure_world_map_core.js';
import {strollLine} from '../star_stroll_core.js';

const lang = language => TRAIL_LANGUAGES[language].name;
const pairName = profile => String(profile.name || '哈奇伙伴').slice(0,16);

export function createTrailSocialView(page, assets, save, cb) {
    let speech, timer, drawer, target, source, input, warning, previous;
    function ticket(m) {
        const code=el('input','trail-share-code');
        code.readOnly=true;
        code.value=m.mine;
        if (m.mine.length>16) code.classList.add('compact');
        code.setAttribute('aria-label','我的会合码');
        code.onclick=()=>code.select();
        const note=el('small','','退出或取消邀请后失效');
        note.setAttribute('role','status');
        async function copy(value,isLink=false) {
            const ok=await cb.copy(value);
            if (!code.isConnected) return;
            note.textContent=ok ? (isLink?'链接已复制，可发给朋友。':'会合码已复制，可发给朋友。') : '已选中，请手动复制。';
            if (ok && isLink && m.local) note.textContent='本地链接仅限本机，请跨设备分享会合码。';
            code.value=ok?m.mine:value;
            if (!ok) {code.focus();code.select();}
        }
        return el('div','trail-ticket',
            el('div','',el('b','','我的会合码'),note),
            code,el('div','trail-ticket-buttons',button('复制码',()=>copy(m.mine),'secondary'),
                m.link && button('复制链接',()=>copy(m.link,true),'secondary')));
    }
    function finder(m,value) {
        if (m.meeting) {
            const {meeting,peer,travel}=m;
            const card=el('div','trail-meeting-found',
                el('div','',el('strong','','游戏服 '+meeting.instanceId+' · '+meeting.name),
                    el('small','',peer ? '找到了！　'+m.data.trails[peer.profile.trail.route].title : meeting.code)),
                el('div','trail-ticket-buttons',travel && button('确认前往',cb.go,'primary'),button('查看全部',cb.all,'secondary')));
            if (travel) card.append(el('small','','将离开当前位置，当前会合码会失效。抵达后仍需邀请对方。'));
            return card;
        }
        input=el('input');
        input.placeholder='输入朋友的会合码或链接';
        input.value=value;
        input.setAttribute('aria-label',input.placeholder);
        input.maxLength=1024;
        input.autocomplete='off';
        input.spellcheck=false;
        const find=button('找朋友',null,'primary');
        find.type='submit';
        warning=el('small','trail-code-warning');
        warning.setAttribute('role','alert');
        const form=el('form','trail-finder',input,find,warning);
        form.onsubmit=e=>{e.preventDefault();cb.find(input.value);};
        return form;
    }
    function badCode() {
        if (!input?.isConnected) return;
        warning.textContent='没认出这个会合码，请确认每一位都写对了。';
        input.focus();
        input.select();
    }
    function meet(m) {
        const keep=previous===m.mine && input?.isConnected;
        const draft=keep ? input.value : '';
        const cursor=keep && input===document.activeElement ? [input.selectionStart,input.selectionEnd] : null;
        previous=m.mine;
        const box=el('section','trail-paper trail-meet');
        page.dataset.phase='meet';
        page.replaceChildren(box);
        box.append(el('header','trail-header',el('h2','',tr('在线语伴')),createCloseButton(cb.lobby,tr('返回星愿地图'))));
        if (m.offline) {
            const toPost=!m.signedIn&&cb.tide;
            if(toPost)box.classList.add('trail-post-guest');
            const title=toPost?'拿到朋友的六位房码了？':m.signedIn?'还未连上游戏服':'本地访客可以先玩同屏双人';
            const detail=toPost?'用房码去潮汐邮局。在线语伴的会合码需要双方先登录 Keepwork。':
                '两人分别登录 Keepwork 进入游戏，打开「在线语伴」。输入朋友的会合码，确认后前往同一座岛。';
            box.append(heroPortrait(assets,save,100,116),el('b','',tr(title)),el('p','',tr(detail)),
                el('div','trail-actions',button(tr('返回地图'),cb.lobby,'secondary'),
                    button(tr(toPost?'去潮汐邮局':'重新连接语伴'),toPost||cb.meet,'primary')));
            return;
        }
        const {badge,rows,instanceId,invited,data,language,native}=m;
        const title=data.trails[m.peer?.profile.trail.route??badge.route].title;
        box.append(el('div','trail-self',heroHeadPortrait(assets,save,56),
            el('div','',el('b','',pairName(save)+' · '+lang(language)),
                el('small','','游戏服 '+instanceId+' · '+islandName(save.zone)+'　邀请路线 · '+title))));
        if (invited) {
            box.append(el('strong','','正在等 '+pairName(invited.profile)+' 接受邀请…'),
                button('取消邀请',cb.cancel,'secondary'));
        } else {
            if (m.mine) box.append(ticket(m));
            box.append(finder(m,draft));
            if (cursor && input?.isConnected) {input.focus({preventScroll:true});input.setSelectionRange(...cursor);}
            if (m.message) box.append(el('p','',m.message));
            const list=el('div','trail-neighbors');
            if (!rows.length && !m.meeting) list.append(el('span','trail-wait','等朋友打开「在线语伴」，也可以先去岛上逛逛。'));
            for (const peer of rows) {
                const profile=peer.profile, other=profile.trail, asked=other.phase==='ask';
                const greeting=locale=>strollLine(data,other.card??other.say,locale).text;
                list.append(el('div','trail-neighbor',heroHeadPortrait(assets,profile,54),
                    el('div','',el('b','',pairName(profile)+' · '+lang(other.language)),
                        el('small','',asked ? '邀请你去'+data.trails[other.route].title : greeting(language)+'  '+greeting(native))),
                    button(asked?'接受邀请':'邀请',()=>cb.invite(peer.id,other.key),asked?'primary':'secondary')));
            }
            if (list.childElementCount) box.append(list);
            if (m.stroll && !m.travel) box.append(button('边走边聊',cb.stroll,'primary trail-stroll-entry'));
        }
        box.append(el('small','trail-help','在这里，同岛玩家可见你的寻宝状态和固定短句。退出即停止展示。'));
    }

    function chat(m) {
        const {team,language,native}=m;
        target=language;
        source=native;
        const dock=el('aside','trail-social');
        const label=el('div','trail-partner',heroHeadPortrait(assets,team.partner,44),
            el('span','',pairName(team.partner)));
        const phrases=el('div','trail-phrases');
        drawer=el('details','trail-drawer',el('summary','trail-chip','说句话'),phrases);
        for(const [i,text] of TRAIL_GREETINGS.entries()) {
            phrases.append(button([el('b','',text[language]),el('small','',text[native])],()=>{
                drawer.open=false;
                cb.say(i);
            },'trail-phrase'));
        }
        if (!speech) {
            speech=el('div','trail-speech');
            speech.setAttribute('role','status');
            speech.hidden=true;
        }
        dock.append(label,drawer,speech);
        page.append(dock);
    }
    function message(index,self) {
        if (!speech) return;
        clearTimeout(timer);
        const text=TRAIL_GREETINGS[index];
        speech.hidden=false;
        speech.replaceChildren(el('strong','',(self?'我 · ':'语伴 · ')+text[target]),el('span','',text[source]));
        timer=setTimeout(()=>{speech.hidden=true;},4800);
    }
    function waiting(m) {
        const peer=m.team.partner;
        const box=el('div','trail-paper trail-choose',
            el('small','','第 '+(m.run.step+1)+' 个心愿'),el('h2','',pairName(peer)+' 正在选宝物'),
            el('div','trail-duet',heroPortrait(assets,peer,110,136,{facing:2}),heroPortrait(assets,save,110,136,{facing:1})),
            el('strong','',TRAIL_LANGUAGES[m.language].ask),el('p','',TRAIL_LANGUAGES[m.native].ask),
            button('听一听',()=>cb.listen(TRAIL_LANGUAGES[m.language].ask),'secondary'));
        page.append(box);
    }
    function clear() {
        clearTimeout(timer);
        speech=null;
    }
    return {meet,chat,message,waiting,clear,badCode};
}
