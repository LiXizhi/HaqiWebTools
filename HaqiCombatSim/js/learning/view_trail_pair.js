import {button,el} from '../ui/dom.js';
import {createCloseButton} from '../ui/controls.js';
import {heroHeadPortrait,heroPortrait} from '../hero_renderer.js';
import {TRAIL_GREETINGS} from '../star_trail_pair_core.js';
import {TRAIL_LANGUAGES} from '../star_trail_core.js';

const lang = language => TRAIL_LANGUAGES[language].name;
const pairName = profile => String(profile.name || '哈奇伙伴').slice(0,16);

export function createTrailSocialView(page, assets, save, cb) {
    let speech, timer, drawer, target, source;
    function meet(m) {
        const box=el('section','trail-paper trail-meet');
        page.dataset.phase='meet';
        page.replaceChildren(box);
        box.append(el('header','trail-header',el('h2','','在线语伴'),createCloseButton(cb.lobby,'返回星愿地图')));
        if (m.offline) {
            box.append(heroPortrait(assets,save,100,116),el('b','',m.signedIn?'还未连上游戏服':'本地访客可以先玩同屏双人'),
                el('p','','联机时，两人分别登录 Keepwork，用不同角色进入同一服务器、同一座岛，再打开「在线语伴」。'),
                el('div','trail-actions',button('返回地图',cb.lobby,'secondary'),button('重新连接语伴',cb.meet,'primary')));
            return;
        }
        const {badge,rows,instanceId,invited,data,language,native}=m;
        const title=data.trails[badge.route].title;
        box.append(el('div','trail-self',heroHeadPortrait(assets,save,56),
            el('div','',el('b','',pairName(save)+' · '+lang(language)),
                el('small','','游戏服 '+instanceId+'　邀请路线 · '+title))));
        if (invited) {
            box.append(el('strong','','正在等 '+pairName(invited.profile)+' 接受邀请…'),
                button('取消邀请',cb.cancel,'secondary'));
        } else {
            box.append(el('p','',m.message || '等朋友在同一座岛打开「在线语伴」，再邀请对方。'));
            const list=el('div','trail-neighbors');
            if (!rows.length) list.append(el('span','trail-wait','正在找同岛的语伴…'));
            for (const peer of rows) {
                const profile=peer.profile, other=profile.trail, asked=other.phase==='ask';
                const greeting=TRAIL_GREETINGS[other.say];
                list.append(el('div','trail-neighbor',heroHeadPortrait(assets,profile,54),
                    el('div','',el('b','',pairName(profile)+' · '+lang(other.language)),
                        el('small','',asked ? '邀请你去'+data.trails[other.route].title : greeting[language]+'  '+greeting[native])),
                    button(asked?'接受邀请':'邀请',()=>cb.invite(peer.id,other.key),asked?'primary':'secondary')));
            }
            box.append(list);
            if (m.stroll) box.append(button('边走边聊',cb.stroll,'primary trail-stroll-entry'));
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
    return {meet,chat,message,waiting,clear};
}
