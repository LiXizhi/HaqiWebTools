import {hasWish,sameWish} from '../../echo_wish_core.js';
import {childOf} from '../../echo_team_core.js';
import {purposeId} from '../../echo_clue_core.js';
import {visitorNames} from '../../echo_day_core.js';
import {tell} from './echo_memory_view.js';
import {names} from './echo_pocket_view.js';

const spots={bells:'风铃',fireflies:'树洞',spring:'回声泉'};
const moves={knock:'敲两下',water:'浇树根',fan:'扇叶子'};
const reasons=['一起做到','没想到','有你陪我'];
const creatures={snail:'蜗牛',moth:'飞蛾',frog:'青蛙',seal:'海豹',bird:'青鸟',hedgehog:'刺猬'};
const finds={snail:'背灯蜗牛',moth:'月光飞蛾',frog:'荷叶鼓手',seal:'顶球海豹',bird:'送信青鸟',hedgehog:'花帽刺猬'};
const marks={star:'星星',moon:'月牙',heart:'爱心'};
const objects={boat:'叶船',kite:'风筝',bell:'风铃'};
const tools={tape:'胶带',ribbon:'彩带',parcel:'包裹'};
const verbs={tape:'修补',ribbon:'装饰',parcel:'送回'};
const task=p=>verbs[p.tool]+objects[p.object];
const clues={mark:'印记',beats:'水纹',object:'物件',tool:'工具'};
const power={glow:'微光',wind:'清风'},target={egg:'蛋',bud:'花苞'};
const children={firefly:'小萤火虫',chick:'蓝色小鸟',star:'星星花',puff:'蒲公英'};
const grown={firefly:'萤火虫提着新灯来了',chick:'蓝鸟展翅飞回来了',star:'星星花开满了枝头',puff:'蒲公英长出白绒球了'};
const gift={firefly:'点亮一条小路',chick:'把蓝羽毛送给你们',star:'为你们洒下星雨',puff:'让种子随你们远行'};
const bringing={firefly:'萤火虫提灯',chick:'蓝鸟送羽毛',star:'星星花撒星光',puff:'蒲公英送飞絮'};
const born={firefly:'小萤火虫点亮了小灯',chick:'小鸟探出蓝脑袋',star:'星星花开了',puff:'蒲公英撑开小降落伞'};
const carried={boat:'叶船载着',kite:'风筝带着',bell:'风铃摇来'};
const weather={
    fog:{opening:'起雾了',story:'雾盖住小路，小猫也不见了。',names:['小路','小猫'],picks:['照亮小路','找小猫'],done:['小路亮了','找到小猫啦']},
    rain:{opening:'下雨了',story:'雨打湿了兔耳朵，纸船也想下水。',names:['小兔','纸船'],picks:['给兔撑伞','放纸船'],done:['小兔有伞了','纸船漂走啦']},
    heat:{opening:'好热呀',story:'小苗黄了，小鸟也渴了。只有一滴水。',names:['小苗','小鸟'],picks:['浇小苗','给鸟喝水'],done:['小苗挺起来了','小鸟喝到水了']},
    path:{then:'照亮小路',now:'一座桥',opening:'亮光一直通到桥边',story:'那条小路亮到了桥边！',names:['小龟','小鸭'],picks:['送小龟回家','领小鸭过桥'],done:['小龟到家啦','小鸭过桥啦']},
    kitten:{then:'找小猫',now:'毛线',opening:'毛线只够做一样',story:'那只小猫叼来了一团毛线！',names:['围巾','线球'],picks:['织围巾','做线球'],done:['小猫戴上了围巾','小猫抱住了线球']},
    bunny:{then:'给兔撑伞',now:'大叶子',opening:'只有一片大叶子',story:'小兔也带来一把大叶伞！',names:['信','小鼠'],picks:['给信挡雨','给小鼠盖被'],done:['信一滴雨也没淋到','小鼠盖着叶子睡着了']},
    boat:{then:'放纸船',now:'小船',opening:'纸船一趟只能载一样',story:'咱们的纸船漂回来了！',names:['蚂蚁','草莓'],picks:['载蚂蚁过河','运草莓'],done:['蚂蚁上岸啦','草莓送到啦']},
    plant:{then:'浇小苗',now:'大树',opening:'树上多了一根粗枝',story:'那棵小苗长成了大树！',names:['秋千','鸟窝'],picks:['挂秋千','搭鸟窝'],done:['秋千荡起来啦','新鸟窝搭好啦']},
    bird:{then:'给鸟喝水',now:'泉水',opening:'泉水往哪儿流',story:'小鸟带我们找到了一眼泉！',names:['水池','花'],picks:['灌满水池','浇花'],done:['水池满了','花开啦']}
};
const tale=p=>weather[p.echo||p.scene||p.weather];
const later=p=>tale(p).picks[1-p.first];
function foundMemory(s,offer){
    const p=tale(s),old=finds[s.from],same=s.from===s.secret.key;
    const title=weather[s.weather].opening+' · '+(same?old+'还记得':old+'捎来口信');
    if(s.seenThen&&s.seenNow)return [p.story,s.project.power&&s.project.target?offer+' · 点「先帮谁？」':'那次先'+p.then+'。这次借什么，护什么？'];
    if(s.seenThen)return [title,'那次你们先'+p.then+'。今天有什么变化？'];
    if(s.seenNow)return [title,'发现了'+p.now+'！还记得那次先做了什么？'];
    return [title,'一边看那次，一边看今天。也可以直接选。'];
}
function decideFirst(s){
    const {opening,picks}=tale(s);
    const ready=s.readyPair.indexOf(true);
    if(sameWish(s)){
        const p=s.project;
        return ['先'+picks[p.first]+' · 下次'+later(p),ready!==-1?(ready?'二号':'一号')+'点头了。另一位呢？':'都愿意就各点一次「我同意」。'];
    }
    const title=opening+(s.echo==='bird'?'？':'，先做哪件？');
    if(s.votes.every(v=>v==null))return [title,'各选一件，另一件留到重逢。'];
    if(s.votes.includes(null))return [title,'问问为什么。再选自己想做的事。'];
    return ['想法不一样！','问问为什么，商量好再改成同一件。'];
}
const teamLabels={discussWish:'先帮谁？',reviseHelp:'改搭配','lend-glow':'借微光','lend-wind':'借清风','tend-egg':'护蛋','tend-bud':'护花苞',
    commitHelp:'我同意',waitHelp:'等一下',cancelHelp:'先不帮',welcome:'商量帮忙',visitChild:'去重逢',bringChild:'带它帮忙',
    callChild:'我来叫它',olderChild:'换一位',replayThanks:'再看回礼',lookBack:'看那次',lookAhead:'看今天',resumeStory:'续这段故事'};
const bloom={sunflower:'向日葵',lily:'睡莲',pinwheel:'小风车',waterwheel:'水车'};
const labels={keepPin:'藏进信里',cancelPin:'返回',clearPin:'取出细节',tellMe:'直接问你',guessAgain:'重新猜',revealDetail:'告诉你',readOn:'读回信',
    seeMark:'看印记',countRipples:'数水纹',lookTool:'看工具',lookObject:'看物件',chaseAgain:'追新脚印',
    checkWho:'对一对',checkWhy:'对一对',skipWho:'先猜来意',skipWhy:'直接看',
    tracks:'追脚印',followTracks:'一起去',backEnding:'回到结局',shine:'照亮这里',unveil:'掀开叶子',lookAgain:'再看一次',...moves};
function parts(m){
    if(m.type==='toy'){
        const first=m.detail[m.changed]||m.detail.find(k=>k!==m.key);
        return [first?'猜'+names[first]:'猜得一样','拆出'+names[m.key]];
    }
    if(m.type==='friend')return [m.miss?'绕了远路':{tap:'敲一下',blow:'吹口气',splash:'洒水'}[m.detail],'遇见'+visitorNames[m.key]];
    if(m.type==='rescue')return [m.key==='one'?'闪一下':'闪两下','两只萤火虫'];
    return [m.detail+(['lily','waterwheel'].includes(m.key)?'滴水':'道光'),bloom[m.key]];
}
const describe=(m,pin)=>parts(m)[pin.part]+' · '+reasons[pin.why];
export function detailButton(s,id){
    if(id==='backEnding'&&s.quick)return '回营地';
    if(id.startsWith('prefer-'))return tale(s).picks[id.at(-1)];
    if(id==='earlierPlan')return s.page+1===s.total?'看最近那次':s.page+2===s.total?'看最早那次':'看更早那次';
    if(id==='cancelHelp'&&s.returnTo)return '回到重逢';
    if(id==='flipMemory')return s.flipped?'翻回去':'换我问你';
    if(id==='pinDetail')return s.pin?'已藏 · 修改':'藏个细节';
    if(id==='giveHint')return '给个提示';
    if(id.startsWith('part-'))return parts(s.moment)[id.at(-1)];
    if(id.startsWith('tryDetail-'))return parts(s.answer.moment)[id.at(-1)];
    if(id.startsWith('why-')||id.startsWith('tryWhy-'))return reasons[id.at(-1)];
    if(id.startsWith('seek-'))return spots[id.slice(5)];
    if(id.startsWith('predict-')){
        const r=s.puzzle.suspects.find(k=>k.key===id.slice(8));
        return creatures[r.key]+'\n'+marks[r.mark]+r.beats+'圈';
    }
    if(id.startsWith('purpose-'))return task(s.puzzle.reasons.find(k=>purposeId(k)===id.slice(8)));
    if(id==='backVisit')return s.home.phase==='answerFind'?'回到这次':'回信桌';
    if(Object.hasOwn(teamLabels,id))return teamLabels[id];
    if(id==='compareVisit')return s.remembering?'看这次':'想起上次';
    if(['answerFind','answerHelped'].includes(s.phase)){
        if(id==='tracks')return s.quick?'再猜一位':'换我找';
        if(id==='makeSign')return '约个暗号';
        if(id==='plan')return '再约一次';
    }
    if(id==='knock'&&s.knocked)return '再敲一下';
    return labels[id];
}
export function detailStatus(s,i){
    if(s.phase==='answerBuild'&&s.votes)return s.readyPair[i]?'点头啦':s.votes[i]==null?null:
        tale(s).names[s.votes[i]];
    if(s.phase==='answerBuild'&&s.echo){
        if(i===s.finder&&s.seenThen&&!s.project.power)return tale(s).then;
        if(i!==s.finder&&s.seenNow&&!s.project.target)return tale(s).now;
    }
    if(s.phase==='answerBuild')return s.readyPair[i]?'点头啦':(i===s.finder?power[s.project.power]:target[s.project.target]);
    if(s.phase==='answerReunion')return s.calls[i]?'叫过啦':i===s.finder?power[s.previous.power]:target[s.previous.target];
    if(s.phase==='answerSearch'&&s.following&&i!==s.finder)return spots[s.secret.place];
    if(s.phase==='answerNest'){
        return i===s.finder?(s.aided?'好啦':s.miss?'换一个':null):moves[s.secret.move];
    }
    if(['answerWho','answerWhy'].includes(s.phase)&&s.inspected[i]){
        const p=s.puzzle,lead=i===s.finder;
        return s.phase==='answerWho'?(lead?marks[p.mark]:p.beats+'圈'):(lead?tools[p.tool]:objects[p.object]);
    }
    if(s.phase==='answerGuess'&&s.hint&&i!==s.reader)return s.answer.pin.part?'最后':'开头';
}
export function detailStory(s,played){
    const a=s.answer,t=s.secret;
    switch(s.phase){
        case 'answerPin':return ['哪一下最难忘？为什么？',s.draft.part===undefined?'选一个真实细节，再挑一个理由。':
            s.draft.why===undefined?parts(s.moment)[s.draft.part]+' · 为什么记得？':describe(s.moment,s.draft)];
        case 'answerGuess':{
            const part=parts(a.moment)[s.guessPart];
            if(s.asked)return [s.guessWhy!==undefined?'我猜 · '+part+' · '+reasons[s.guessWhy]:'想听你亲口说','写信人点「告诉你」翻开秘密。'];
            if(part)return ['为什么记得「'+part+'」？','先猜猜对方的心思，也可以直接问。'];
            return ['你记住了哪一下？',s.hint?'看看写信人给的提示。':'从'+names[a.gift]+'那天开始猜，也可以请对方提示。'];
        }
        case 'answerRecall':{
            if(s.flipped)return ['那你呢？还记得「'+parts(a.moment)[1-a.pin.part]+'」吗？',tell(a.moment)];
            const matched=s.guessPart===a.pin.part&&s.guessWhy===a.pin.why;
            return [describe(a.moment,a.pin),matched?'你猜到了！还记得当时的心情吗？':s.guessWhy!==undefined?'原来你记得这个！换我说说看？':'你也记得那一刻吗？'];
        }
        case 'answerOffer':return ['叶子底下藏着谁？','手机放中间，各看一边。一起猜猜怎么帮它？'];
        case 'answerSearch':
            if(!s.following)return ['咦，谁的脚印？',a.pin?'从「'+parts(a.moment)[a.pin.part]+'」那一刻追起，去吗？':'信里的选择引来一串小脚印，要一起追吗？'];
            return [s.miss?'脚印断了，问问搭档':'脚印通向哪儿？','看见路标的人给个提示，另一人带路。'];
        case 'answerNest':
            return [s.miss?s.lit?'换个办法，光还在！':'换个办法，请搭档照亮':s.aided?'准备好啦，照个亮吧':s.knocked?'再敲一下！':'叶子底下动了一下',!t.index&&a.pin?['「一起做到」变成了两下轻敲。','「没想到」吹来一阵风。','「有你陪我」化成了水滴。'][a.pin.why]:'一人照亮、提示，另一人动手。'];
        case 'answerWho':case 'answerWhy':{
            const who=s.phase==='answerWho',p=s.puzzle;
            const choice=who?creatures[s.prediction]:s.purpose&&task(p.reasons.find(r=>purposeId(r)===s.purpose));
            if(s.solved)return [s.prediction&&s.purpose?'两条都对上了！':'一起看答案吧','让看印记的人掀开叶子。'];
            if(s.mismatch)return [clues[s.mismatch]+'对不上','问问搭档，换一张再试。'];
            if(choice)return ['我们猜是'+choice+'？','搭档点「对一对」，也可以改主意。'];
            if(!s.inspected.every(Boolean))return who?['谁躲在叶子里？','一人看印记，一人数水纹。问问对方？']:
                ['这次为什么来？','一人看工具，一人看物件。交换线索吧。'];
            return who?['哪张和两边都一样？','数水纹的人来猜，搭档来核对。']:
                ['轮到看工具的人猜','胶带修补 · 彩带装饰 · 包裹送回'];
        }
        case 'answerFind':return !played?['叶子掀开了！','猜猜它带来了什么？']:[finds[t.key]+' · '+task(s.puzzle),
            s.earlier?.length?'还记得最早那次吗？去重逢，翻翻看。':s.echo?'商量帮忙，听听'+finds[s.from]+'还记得什么。':
                (t.index<6?'见过 '+(t.index+1)+'/6 位':'老朋友，新心愿')+(s.previous?' · 上次的小家伙也来了！':' · 要怎么帮它？')];
        case 'answerBuild':{
            if(s.votes)return decideFirst(s);
            const p=s.project;
            const offer=(power[p.power]||'光还是风')+' × '+(target[p.target]||'蛋还是花苞');
            if(s.echo)return foundMemory(s,offer);
            const title=task(s.puzzle)+' · '+offer;
            if(p.power&&p.target)return [title,weather[s.weather].opening+'！点「先帮谁？」一起拿主意。'];
            return [title,s.brought&&!p.power&&!p.target?bringing[childOf(s.helper||s.previous)]+'来了，你们呢？':weather[s.weather].story];
        }
        case 'answerReunion':{
            const p=s.previous,order=s.total>1?(s.page===0?'最近':s.page===s.total-1?'最早':'更早')+' · ':'';
            const title=order+finds[t.key]+' · '+grown[childOf(p)];
            if(!hasWish(p))return [title,'还记得一起'+task(p)+'吗？两个人都叫它一声。'];
            return [title,s.calls.some(Boolean)?'约好了'+later(p)+'！再叫它一声。':'那次先'+tale(p).picks[p.first]+'，还记得另一件吗？'];
        }
        case 'answerThanks':{
            const k=childOf(s.previous);
            if(hasWish(s.previous))return [children[k]+gift[k]+'！',tale(s.previous).done[1-s.previous.first]+'！'+(s.home.phase==='answerFind'?'带它去帮忙？':s.previous.echo?'两件事都做到啦。':'猜猜后来怎么了？')];
            return [children[k]+gift[k]+'！',s.home.phase==='answerFind'?'要带它去帮这次的忙吗？':'上次借'+power[s.previous.power]+'护住的'+target[s.previous.target]+'，今天来帮你们了。'];
        }
        case 'answerHelped':
            if(s.remembering)return [finds[t.key]+'又来了！','上次'+task(s.lastVisit)+'，这次'+task(s.puzzle)+'。'];
            if(!played)return [task(s.puzzle)+(hasWish(s.project)?' · 先'+tale(s.project).picks[s.project.first]:'，然后呢？'),carried[s.puzzle.object]+power[s.project.power]+'，'+target[s.project.target]+'动了一下……'];
            if(hasWish(s.project))return [born[childOf(s.project)]+'！',tale(s.project).done[s.project.first]+'。下次一起'+later(s.project)+'？'];
            return [born[childOf(s.project)]+'！',(s.brought?bringing[childOf(s.previous)]+'，':carried[s.puzzle.object]+power[s.project.power]+'，')+'明天去看'+children[childOf(s.project)]+'？'];
    }
}
export function draftHint(s){
    return s.pin?'藏好啦 · '+describe(s.moment,s.pin):s.moment?'还可以藏一个细节，让对方猜猜。':'选句留言，再选信物和拆信时间。';
}
