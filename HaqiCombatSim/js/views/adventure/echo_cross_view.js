import {guestButton,guestStatus,guestStory,guestPrompt} from './echo_guest_view.js';
import {guestEnding,guestSurprise} from '../../echo_guest_stories_core.js';
import {leafButton,leafStatus,leafStory,leafPrompt,leafReveal,leafEnding} from './echo_leaf_view.js';
import {heartButton,heartStatus,heartStory,heartPrompt,heartNote} from './echo_heart_view.js';
import {reasonGift} from '../../echo_reason_core.js';
import {reasonWord} from '../../echo_cross_core.js';
import {beats,starCount,waitScene} from '../../echo_pace_core.js';
import {tell,memoryButton} from './echo_memory_view.js';

const roots={path:'照亮小路',kitten:'找小猫',bunny:'给兔撑伞',boat:'放纸船',plant:'浇小苗',bird:'给鸟喝水'};
const friends={snail:'蜗牛',moth:'飞蛾',frog:'鼓手',seal:'海豹',bird:'青鸟',hedgehog:'刺猬'};
const story=(title,link,names,needs,picks,done)=>({title,link,names,needs,picks,done});
const tales={
    pathBunny:story('长耳朵的灯笼','桥边的光钻进叶伞，风把它托了起来。',
        ['灯笼','小兔'],['叶灯越飞越远','小兔怕黑，不敢过桥'],['抓住灯笼','陪兔过桥'],['灯笼回手心了','兔耳朵在桥头晃呢']),
    pathBoat:story('桥下的船赛','桥灯倒映在水里，纸船追着光跑。',
        ['小鸭','纸船'],['小鸭掉队了','纸船在打转'],['招呼小鸭','扶正船头'],['小鸭追上来啦','纸船直直往前开']),
    kittenBunny:story('毛线雨伞','猫的毛线勾住了小兔的叶伞。',
        ['小兔','小猫'],['兔脚缠住了','小猫淋湿了'],['解开毛线','给猫遮雨'],['小兔又能跳了','伞下传来呼噜声']),
    kittenBoat:story('谁在拉纸船','小猫的毛线牵着纸船，水下也有谁在拉。',
        ['小鱼','纸船'],['小鱼被线缠住了','船底在漏水'],['放开小鱼','补好纸船'],['小鱼甩着尾巴游走了','小船浮起来了']),
    pathPlant:story('桥头的树屋','沿着桥灯向上看，那棵小苗长出了树屋。',
        ['松鼠','梯子'],['松鼠下不来了','梯子断了'],['接住松鼠','修好梯子'],['松鼠落在手心里','梯子通到树屋啦']),
    pathBird:story('会走路的泉水','小鸟找到的泉水顺着亮起来的路跑来了。',
        ['靴子','刺猬'],['靴子漂走了','刺猬困在石头上'],['捞起靴子','接回刺猬'],['靴子又成对了','刺猬上岸啦']),
    kittenPlant:story('树梢上的结','猫的毛线一直绕到小苗长成的树顶。',
        ['小猫','风筝'],['小猫爬得太高了','风筝挂在树上了'],['引猫下来','放飞风筝'],['小猫钻进怀里啦','风筝飞上去了']),
    kittenBird:story('泉水上的绒球','小猫的线球滚进了小鸟找到的泉水里。',
        ['小鸟','线球'],['鸟翅膀湿了','线球漂远了'],['擦干翅膀','捞回线球'],['小鸟抖抖翅膀飞起来','毛线回到爪子里啦']),
    bunnyPlant:story('树荫里的茶会','小兔把叶伞撑在当初的小苗旁，想请你们喝茶。',
        ['茶杯','小兔'],['茶杯倒了','小兔够不着果子'],['扶起茶杯','摘颗果子'],['茶香又飘起来了','果子落在兔爪里啦']),
    bunnyBird:story('叶伞漂流记','兔子的叶伞倒过来，在小鸟的泉水上漂。',
        ['羽毛','小兔'],['蓝羽毛掉进水里了','小兔越漂越远'],['捞起羽毛','拉回小兔'],['羽毛还给小鸟了','小兔抱住了你们']),
    boatPlant:story('树叶港口','那棵树垂下树枝，成了纸船的码头。',
        ['船帆','蜗牛'],['船帆破了','小蜗牛没赶上船'],['补好船帆','等等蜗牛'],['风又把帆吹鼓了','蜗牛也上船啦']),
    boatBird:story('泉水邮局','小鸟找到了泉眼，想请纸船一起送信。',
        ['青鸟','来信'],['送信鸟迷路了','信从船上掉下来了'],['给鸟带路','捞起信封'],['青鸟看见家了','信封里的小花还在'])
};
// Both surprises belong to the same scene. Who catches the star changes
// what causes the second problem, even on a return to the very same pair.
const twists={
    pathBunny:['灯笼越飘越高，小兔不敢过桥了。','小兔一哆嗦，伞灯从爪子里飞了！'],
    pathBoat:['小鸭游岔了，船绕着它打转。','小船转了个圈，把小鸭甩在后头。'],
    kittenBunny:['兔脚绊住了，伞下的小猫淋了雨。','小猫一打喷嚏，毛线缠住了兔脚。'],
    kittenBoat:['小鱼挣着毛线，纸船被拉漏了。','水从船底冒出来，毛线套住了小鱼。'],
    pathPlant:['松鼠刚上树，梯子就断了。','断梯后面，松鼠抱紧了树枝。'],
    pathBird:['追靴子的小刺猬困在石头上了。','石头上的刺猬一滑，靴子漂走了。'],
    kittenPlant:['小猫越爬越高，线把风筝缠住了。','风筝挂了树，小猫追上去下不来。'],
    kittenBird:['小鸟扑湿了翅膀，线球被冲走了。','小鸟追线球，翅膀落进了泉水里。'],
    bunnyPlant:['杯子一翻，兔子想摘果子重泡茶。','小兔跳起来够果子，碰倒了茶杯。'],
    bunnyBird:['小兔伸手捞羽毛，叶伞漂远了。','小兔漂远了，小鸟追得掉了根羽毛。'],
    boatPlant:['补帆的蜗牛还在岸上，船就开了。','船急着回来接蜗牛，帆被树枝刮破了。'],
    boatBird:['小鸟找不到路，船一掉头信掉了。','小鸟追着落水的信，忘了回去的路。']
};
function paceClue(s,i){
    const r=s.cross.pace[i];
    return pair(s).names[i]+' '+r.distance+'步 · '+(r.boost?'顺风多走1步':r.delay?'先等'+r.delay+'拍':'直接走');
}
// On the return trip each player can open the other person's reason.
// After both help, the response goes back to the original speaker.
export function crossNote(s,i){
    if(s.phase!=='answerCross'||!s.cross.why)return;
    if(s.heart)return heartNote(s,i);
    const opened=s.stage==='return'&&s.seen[i];
    if(!opened&&s.stage!=='both'&&s.stage!=='won')return;
    const owner=opened?1-i:i,why=s.cross.why[owner];
    if(!why)return;
    const label=(owner?'二号':'一号')+'当时想先'+pair(s).picks[why.pick];
    return {word:reasonWord(s,owner),label:s.stage==='both'?
        reasonGift(s.cross.key,why.pick,why.kind):label};
}
export function crossObservation(s,i){
    if(s.phase!=='answerCross'||s.stage!=='help'||!s.scanned[i])return;
    const scene=waitScene(s,i);
    return {subject:pair(s).names[i],clue:scene.clue,forecast:scene.forecast};
}
const two=s=>s.cross.roots.map(r=>roots[r]).join(' × ');
const who=s=>[...new Set(s.cross.from)].map(k=>friends[k]).join('与');
const again=s=>s.total>1?' · '+(s.at+1)+'/'+s.total:'';
const memory=s=>s.cross.thread;
function signal(s){
    const m=memory(s)?.moment;
    if(!m)return '一起揭晓';
    if(m.type==='friend')return ({tap:'再敲一次',splash:'再洒点水',blow:'再吹口气'})[m.detail];
    if(m.type==='rescue')return m.key==='two'?'闪两下':'闪一下';
    return m.type==='bloom'?'再唤花开':'送出纸片';
}
const pair=s=>tales[s.cross.key];
const names={crossStart:'两段往事',crossReturn:'去兑现',crossExit:'回信桌',crossSwap:'换一对',crossThread:'换段回忆',
    crossEcho:'翻同伴的理由',crossForget:'不留理由',crossHint:'看提示',crossWait:'等一等',crossTalk:'商量帮忙',crossYes:'我同意',crossCall:'我来叫它',crossSwitch:'换一份约定'};
export function crossButton(s,id,i){
    const extra=guestButton(s,id,i)||heartButton(s,id,i)||leafButton(s,id,i);
    if(extra)return extra;
    if(id==='crossStart'&&s.phase==='answerHelped')return '往事碰头';
    if(id==='crossPeek')return i?'看第二段':'看第一段';
    if(id==='crossHint')return '看'+pair(s).names[i]+'的路';
    if(id==='crossCheck')return '察看'+pair(s).names[i];
    if(id==='crossCall'){
        const r=waitScene(s,1-s.first);
        if(r)return i?r.act:r.assist;
    }
    if(id==='crossOpen')return i?'一起揭晓':signal(s);
    if(id==='crossThread'&&!memory(s))return '带上回忆';
    if(id.startsWith('crossGuess-')){
        const n=Number(id.at(-1));
        if(n===2)return '先不猜';
        return pair(s).names[n];
    }
    if(id.startsWith('crossPick-'))return pair(s).picks[Number(id.at(-1))];
    return names[id];
}
export function crossStatus(s,i){
    const extra=guestStatus(s,i)||leafStatus(s,i)||(s.heart&&heartStatus(s,i,pair(s).picks));
    if(extra)return extra;
    if(s.stage==='peek')return s.seen[i]?roots[s.cross.roots[i]]:null;
    if(s.stage==='guess'){
        if(s.readyPair[i])return '等你';
        if(s.hints[i])return paceClue(s,i);
        if(s.guesses[i]===2)return '先不猜';
        return pair(s).names[s.guesses[i]];
    }
    if(s.stage==='help')return s.readyPair[i]?'点头啦':pair(s).picks[s.votes[i]];
    if(s.stage==='return')return s.readyPair[i]?(s.cross.outlook?'准备好了':'叫过啦'):null;
    if(s.stage==='open')return s.guesses[i]===2?'一起看':s.guesses[i]===s.cross.arrives?'猜中啦':'没想到';
}
export function crossStory(s,played){
    const extra=guestStory(s)||heartStory(s)||leafStory(s);
    if(extra)return extra;
    const {stage,cross,first}=s,t=pair(s),n=cross.arrives,r=memory(s);
    if(stage==='peek'){
        const i=s.seen.indexOf(true);
        return [i===-1?'两段往事碰头啦'+again(s):friends[cross.from[i]]+'记得你们先'+roots[cross.roots[i]],
            r?tell(r.moment):i===-1?'一人翻一边，猜猜会遇见谁？':'问问同伴，另一段是什么？'];
    }
    if(stage==='guess')return [two(s),s.hints.some(Boolean)||!s.guesses.includes(null)?
        '第1拍'+t.names[cross.starter]+'接，轮流。篮里缺它要的就再传一次。':t.link];
    if(stage==='open')return played?[t.title+' · '+t.names[n]+'接到星啦！',cross.leaf?leafReveal(cross,t.names):twists[cross.key][n]]:
        [who(s)+'带来的惊喜','数一数，最后一拍在哪边？'];
    if(stage==='help'){
        const same=s.votes[0]!==null&&s.votes[0]===s.votes[1];
        return [same?'先'+t.picks[s.votes[0]]+' · 下次'+t.picks[1-s.votes[0]]:
            s.votes.includes(null)?t.title+' · 先帮谁？':'想法不一样！',cross.leaf&&s.votes.every(v=>v==null)?twists[cross.key][n]:t.needs[0]+'，'+t.needs[1]+'。'];
    }
    const next=waitScene(s,1-first);
    if(stage==='won')return [t.done[first]+'！','下次一起'+t.picks[1-first]+'。'+(next?.forecast||'回信桌上约好啦。')];
    if(stage==='return'&&next)return [t.title+' · '+t.picks[1-first]+again(s),next.change];
    if(stage==='both'&&next&&cross.care)return [next.ending,'两件都做到啦！'+guestSurprise(cross.care)];
    if(stage==='both'&&next)return [next.ending,cross.why?'两件都做到啦！它还记得你们说的话。':'两件都做到啦！下一回还想帮谁？'];
    if(stage==='return')return [t.title+' · '+t.picks[1-first]+again(s),'上次先'+t.picks[first]+'。两人再叫一声吧。'];
    return [t.done[1-first]+'！','两件都做到啦！还想和谁再碰个头？'];
}
export function crossPrompt(s){
    const extra=heartPrompt(s)||guestPrompt(s)||leafPrompt(s);
    if(extra)return extra;
    if(s.stage==='open'&&s.cross.leaf)return s.cross.pace.map((p,i)=>pair(s).names[i]+beats(p)+'拍').join(' + ')+' · '+(s.cross.care?guestEnding(s.cross.care):leafEnding(s.cross));
    const r=memory(s);
    if(s.stage==='peek')return r?'带着'+memoryButton({album:[r]},'album-0')+' · 换回忆会重新翻页':'各自看一段，换一对会重新翻页';
    if(s.stage==='guess'){
        if(s.readyPair.includes(true))return '另一位也点一下，才会一起揭晓';
        if(!s.guesses.includes(null))return '想法可以不同，两人各按一次揭晓';
        return s.hints.some(Boolean)?'每拍走一步，顺风省一拍。你那边几拍？':'各看一条路，猜猜最后谁接到星星';
    }
    if(s.stage==='open')return s.cross.pace.map((p,i)=>pair(s).names[i]+beats(p)+'拍').join(' + ')+'，共'+starCount(s.cross.pace)+'拍 · 第1拍'+pair(s).names[s.cross.starter]+'接';
    if(s.stage==='help'){
        if(s.readyPair.includes(true))return '还差一位点头，随时能反悔';
        if(s.votes.includes(null))return s.scanned.every(Boolean)?'看到了什么？先听听同伴的发现':'各察看一边，想想谁更需要先帮';
        return s.votes[0]===s.votes[1]?s.cross.why?.some(Boolean)?'都点头就记住约定和理由，重逢时再听':'两人都点头，才会记下约定':'意见不同，先听听对方的理由吧';
    }
    if(s.stage==='return'&&s.cross.outlook)return '上次先'+pair(s).picks[s.first]+' · '+(r?'还记得'+memoryButton({album:[r]},'album-0')+'吗？':'今天一人做一件事');
    if(s.stage==='return')return r?'还记得'+memoryButton({album:[r]},'album-0')+'吗？':two(s);
    if(s.stage==='won')return s.cross.why?.some(Boolean)?'伙伴收下了理由，重逢时去回信桌点「去兑现」':'下次去老朋友的回信桌点「去兑现」';
    return '另约见面地点和日子，要两人都同意';
}
