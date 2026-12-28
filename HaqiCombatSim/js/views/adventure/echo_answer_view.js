import {crossButton,crossStatus,crossStory,crossPrompt} from './echo_cross_view.js';
import {echoPhrase} from '../../social/echo_spring_phrases.js';
import {aidFor,answerPlace,endingLine} from '../../echo_answer_core.js';
import {tell} from './echo_memory_view.js';
import {names} from './echo_pocket_view.js';

import {detailButton,detailStatus,detailStory,draftHint} from './echo_detail_view.js';

const labels={
    writeAnswer:'回一封',backGift:'回到礼物',cancelAnswer:'先不写了',sendAnswer:'下趟就能拆',delayAnswer:'明天才能拆',
    feather:'羽毛 · 去飞',shell:'贝壳 · 下潜',readAnswer:'拆我的回信',againAnswer:'重走上次',
    starPath:'找星星',moonPath:'找月亮',joinAnswer:'一起去找',rethinkAnswer:'换个心愿',
    'go-spring':'回声泉','go-bells':'风铃','go-fireflies':'树洞',
    untie:'解开线',lift:'托起来',pop:'戳破泡泡',push:'推一把',steady:'我来扶稳',letGo:'松手',launchAnswer:'放它自由',otherEnding:'换个心愿'
};
const results={aKite:'星星风筝',aBalloon:'月亮热气球',aGarden:'海星花园',aWhale:'月亮鲸'};
const landmarks={spring:'回声泉',bells:'风铃',fireflies:'树洞'};
const aid={untie:'解线',lift:'托起',pop:'戳泡',push:'推开'};
export function answerButton(s,id,lang,i){
    if(id.startsWith('cross'))return crossButton(s,id,i);
    // The original shore scene uses "lift" to take the leaf boat back.
    if(id==='lift'&&s.phase!=='answerSeek'&&s.phase!=='answerHelp')return;
    if(id==='answers'&&s.projects?.length&&!s.answerDue&&!s.inbox.some(x=>x.due||x.waiting||x.again))return '去看老朋友';
    if(id==='answers')return s.answerDue?'回信到了':s.phase==='bridge'&&s.projects?.length?'去看老朋友':s.inbox.some(x=>x.waiting)?'封好的回信':'回信里的故事';
    if(id==='take'&&s.phase==='answerWrite')return '只有我在看';
    if(id.startsWith('ink-'))return echoPhrase(id.slice(4),lang).text;
    if(id==='plan'&&s.phase==='answerRise')return '再约一次';
    if(id==='makeSign'&&s.phase==='answerRise')return '约个暗号';
    if(id==='finish'&&s.phase==='answerRead')return '回营地';
    return labels[id]||(s.phase.startsWith('answer')?detailButton(s,id):undefined);
}
export function answerStatus(s,i){
    const a=s.answer;
    if(s.phase==='answerCross')return crossStatus(s,i);
    if(s.phase==='answerDesk')return s.inbox[i].due?'到啦':s.inbox[i].waiting?'明天拆':s.inbox[i].again?'已读':'还没信';
    if(s.phase==='answerRoute'&&i!==s.reader)return landmarks[answerPlace(a)];
    if(['answerSeek','answerHelp'].includes(s.phase)){
        if(i===s.reader)return s.miss?'换一个':s.prepared?'好了':null;
        return aid[aidFor(a)];
    }
    return detailStatus(s,i);
}
export function answerStory(s,played){
    const a=s.answer;
    switch(s.phase){
        case 'answerCross':return crossStory(s,played);
        case 'answerWrite':return ['给'+(s.seat?'一号':'二号')+'的回信',s.ink&&!s.pin?echoPhrase(s.ink,'zh').text+(s.token?' 再挑拆信时间。':' 再选信物。'):draftHint(s)];
        case 'answerSent':return s.blocked?['这次没寄出回信','上一封还在，先和同伴走完那趟冒险吧。']:
            ['回信封好了',s.delayed?'明天回泉边，等同伴来拆。':'下次打开回声泉，轮到对方拆。'];
        case 'answerDesk':return [s.projects?.length&&!s.inbox.some(x=>x.due||x.waiting||x.again)?'我们帮过的伙伴':'我们的回信',s.answerDue?'收到信的那个人来拆，晚点再来也行。':s.projects?.length?'还记得一起帮过谁吗？去看看它吧。':'回信可以等。上次的故事也能再走。'];
        case 'answerRead':return ['从'+names[a.gift]+'来的回信',a.moment?tell(a.moment):'还记得那份'+names[a.gift]+'吗？'];
        case 'answerRoute':return [s.miss?'这边没有，问问搭档':'往哪边走？','带着'+(a.token==='feather'?'羽毛':'贝壳')+'去找'+(a.sky==='star'?'星星':'月亮')+'，看路的人给个提示。'];
        case 'answerSeek':case 'answerHelp':return [s.miss?'换个办法试试':s.holding&&s.prepared?'两边都好了！':(a.sky==='star'?'星星':'月亮')+'被困住了',
            s.miss?'请对方再说一次，扶着的手不用松。':s.holding&&s.prepared?'等扶稳的人决定什么时候放手。':'一人看办法、扶稳，另一人来帮忙。'];
        case 'answerRise':return played?[results[endingLine(a)]+'！','从'+names[a.gift]+'来的脚印，追上去看看？']:['它自由了！','看看你们一起变出了什么。'];
    }
    return detailStory(s,played);
}
export function answerPrompt(s){
    if(s.phase==='answerCross')return crossPrompt(s);
    if(s.phase==='answerDesk'&&s.crossPending)return '还记得答应过什么吗？有 '+s.crossPending+' 件等你们兑现';
    if(s.phase==='answerDesk'&&s.crossCount)return '点「两段往事」，看看你们的选择碰到一起会怎样';
    if(s.phase==='answerDesk'&&s.earlier?.length)return '去重逢，翻翻同一位伙伴的旧约定';
    if(s.phase==='answerBuild'&&s.echo){
        if(!s.seenThen||!s.seenNow)return '先猜猜，问号后面藏着什么？';
        if(!s.votes)return '当时为什么这么选？问问搭档吧';
        if(s.votes[0]!==s.votes[1])return '听听对方的理由，再拿主意';
        return '金色和蓝色的心，各代表一个人的选择';
    }
    if(s.phase==='answerReunion'&&s.total>1)return '这位伙伴的第 '+(s.total-s.page)+' / '+s.total+' 段往事';
    if(s.phase==='answerThanks'&&s.home.phase==='answerDesk'&&!s.previous.echo&&s.previous.scene)return '续这段故事，看看那次的决定带来了什么';
    if(s.phase==='answerHelped'&&s.project?.echo)return '下次去看老朋友，叫它来兑现另一件事';
    if(s.phase!=='answerRead')return '';
    const a=s.answer;
    return (a.token==='feather'?'羽毛带你们去飞':'贝壳带你们下潜')+' · '+(a.sky?'等另一人答应':'收信人选心愿');
}
