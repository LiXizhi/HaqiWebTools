import {guestGlyph,guestGuide} from './echo_guest_view.js';
import {leafGlyph} from './echo_leaf_view.js';
import {crossObservation,crossNote} from './echo_cross_view.js';
import {el,button} from './primitives.js';
import {createCloseButton,restoreVisibleFocus} from '../../ui/controls.js';
import {echoActions,echoJob,echoLines} from '../../echo_spring_core.js';
import {atOtherLandmark,isLetter} from '../../echo_letter_core.js';
import {openSides,sideEntry} from '../../echo_side_core.js';
import {dayLabel,visitorNames} from '../../echo_day_core.js';
import {echoPhrase} from '../../social/echo_spring_phrases.js';
import {watchTreeText} from '../../learning/language_tree_capture.js';
import {nextGift,trailButton,trailStatus,trailStory} from './echo_gift_view.js';
import {onTrail} from '../../echo_gift_core.js';

import {paperPhase,letterReady} from '../../echo_pocket_core.js';
import {pocketButton,pocketStatus,paperStory} from './echo_pocket_view.js';
import {crossTouches} from '../../echo_cross_core.js';
import {teamTouchIds,teamStops} from '../../echo_team_core.js';
import {answerButton,answerPrompt,answerStatus,answerStory} from './echo_answer_view.js';
import {memoryStory,memoryStatus,memoryButton} from './echo_memory_view.js';

const places={spring:'泉边',bells:'风铃旁',fireflies:'树洞旁'};
const labels={
    askDay:'明天还在这里见？',keepDay:'好，记到明天',noDay:'只约这次',manageDay:'查看约定',cancelDay:'取消约定',forget:'确认取消',
    quickHelp:'一起帮忙 · 泉边来客',joinHelp:'一起猜',roam:'一起探秘',joinTour:'一起出发',readSite:'看水里',readTrick:'听叶子',chooseRoute:'我来带路',
    checkClues:'回泉边再看',changeRoute:'换个地方',tapIt:'轻敲',blowIt:'吹气',splashIt:'洒水',uncover:'一起揭开',
    sun:'送阳光',drop:'送水滴',another:'再探一次',makeSign:'约个暗号',
    side:'并肩玩 · 各点一边',sideMail:'并肩藏信',answer:'说一句提示',resumeBoat:'可以走了',
    plan:'约好下次在哪儿见',counter:'换个地方',agreeMeet:'就在那里',meet:'一起赴约',attend:'一起去',
    warm:'点亮暖阳',cool:'点亮水滴',dimWarm:'收起暖阳',dimCool:'收起水滴',link:'让它们碰头',
    invite:'邀请身边的人',accept:'一起看看',decline:'下次吧',touch:'碰一下水面',
    look:'请守泉人看水面',explore:'我先去找',tell:'藏起倒影，交给探路人',
    fireflies:'去树洞',bells:'去风铃',ask:'再问问守泉人',back:'换个地方',carry:'把干叶送到树洞',inspect:'再看脚印',
    show:'给守泉人看',giveBack:'把叶子交还同伴',
    follow:'跟它回泉边',request:'藏起亮光，交给守泉人',tap:'点一下',confirm:'发出信号',clear:'重来',
    repeat:'请探路人再看',retry:'再试一次',rescue:'想办法过水',boat:'放下叶船',lift:'收回叶船',light:'照亮水路',dark:'收起灯光',
    sail:'一起送它们回家',home:'去看看树洞',sign:'约个暗号',star:'星星',moon:'月牙',
    '1':'一下','2':'两下','3':'三下',changeShape:'重选图案',changeCount:'重选次数',approve:'我愿意，问问同伴',seal:'我也愿意，留下暗号',
    replay:'再看一次',finish:'回到营地',leave:'先不留了',pause:'暂停',quit:'结束这趟',resume:'接着玩',
    post:'藏一封叶信',invitePost:'邀请同伴找信',left:'左边',right:'右边',deliver:'藏好，交给同伴',
    erase:'不写这句',changeSpot:'重新藏',replyPost:'把回信交给同伴',exchange:'邀请同伴藏一封',
};
const signName=s=>(s.shape==='star'?'星星':'月牙')+' · '+['','一下','两下','三下'][s.count];
function letterStory(s,played) {
    const spot=()=>places[s.packet.place]+'，'+labels[s.packet.side];
    switch(s.phase){
        case 'offer':return ['萤火虫送来一片叶子','把你们的暗号折成信，藏起来给同伴找。'];
        case 'acceptPost':return ['有封信要藏给你','想和同伴玩一次捉迷藏吗？'];
        case 'swapOffer':return ['轮到你藏信了','这次由你决定藏在哪儿。要试试吗？'];
        case 'compose':return ['把叶信藏在哪儿？',s.sent?'写好了。选一处，让萤火虫带过去。':'可以写一句，也可以只画上次的暗号。'];
        case 'hide':return [places[s.place]+'有两丛叶子','选一边藏好。先别让同伴看见。'];
        case 'fold':return ['藏在'+spot(),s.sent?'只会把这条提示带给同伴。':'要给同伴一点提示吗？也可以让对方先找。'];
        case 'find':return ['萤火虫把信藏好了','选一处走过去，或问问藏信人。'];
        case 'peek':return ['先翻哪一边？','拨开一丛叶子看看。'];
        case 'empty':return ['只有几粒光','换一边试试，或问问同伴。'];
        case 'hint':if(s.paired)return [s.place?'同伴在'+places[s.place]:'同伴在等你指路',
            s.sent?'这句话已经让同伴看到了。':'可以自己指，也可以点一下，说出一条提示。'];
            return atOtherLandmark(s)?
            ['同伴在'+places[s.place],'信在'+spot()+'。要先告诉同伴去哪儿吗？']:
            ['还记得藏在哪儿吗？',spot()+'。选一句提示，或亲自指给同伴看。'];
        case 'letter':return played?['信里有你们的暗号',s.note?'同伴还给你留了一句话。':'只有光纹。要把找到它的喜悦送回去吗？']:['叶信打开了',''];
        case 'thanks':return played?['同伴找到你的信了','要不要换你找？']:['萤火虫带回了回信',''];
    }
}
function story(m) {
    const {s,near,dual,sign,played,arriving}=m;
    if(s.paired&&s.hand)return [m.names[s.seat]+'悄悄看','手机放中间，另一位先转过头。准备好再点开。'];
    if(s.hand&&s.openBank)return ['轮到'+m.names[s.seat]+'了',s.received==='wait'?'同伴说先等一下。':shoreStatus(s)];
    if(s.hand) return ['轮到'+m.names[s.seat]+'了',dual?'请用自己的按键接手。':'把设备交给同伴。准备好再接手。'];
    if(arriving) return ['沿着微光走', '走近了，再亲手试试。'];
    if(!near) return ['走近一点', '先到'+places[m.target]+'，再伸手。'];
    const recall=answerStory(s,played)||memoryStory(s,played);
    if(recall)return recall;
    if(paperPhase(s))return paperStory(s,played,m.lang);
    if(isLetter(s))return letterStory(s,played);
    if(onTrail(s))return trailStory(s,played);
    if(s.phase==='seal'&&m.appointment&&(s.shape!==sign.shape||s.count!==sign.count))
        return [signName(s)+' · 预览','换掉原来的暗号，也会取消'+dayLabel(m.appointment.day)+'的约定。要换吗？'];
    if(s.paired)switch(s.phase){
        case 'tourOffer':return s.source?[s.returning?'约好的礼物还在':'老朋友留下了线索',
            '跟'+visitorNames[s.source.kind]+'走，或两人一起认识新朋友。']:['泉里漂来两片叶子','一片指路，一片藏着叫醒客人的办法。一起去吗？'];
        case 'scout':return [s.seen.every(Boolean)?'把线索告诉同伴':'一人找一条线索',s.seen.every(Boolean)?'看路标的人来试，听水声的人带路。':'看看去哪儿，听听怎么做。'];
        case 'route':return ['你来带路','问问看路标的人。要往哪边走？'];
        case 'discover':return s.miss==='place'?['脚印在另一头','这里什么也没动。换个地方，或回去问同伴。']:
            s.miss==='trick'?['它翻了个身','找对地方了。问问同伴，还能怎么叫醒它？']:
            ['谁躲在'+places[s.place]+'？','问问听水声的人，要怎么做？'];
        case 'rustle':return ['好像有什么动了','另一边来揭晓，一起看。'];
        case 'surprise':return [played?'是'+visitorNames[s.kind]+'！':'快看，它醒了！',played?(s.remembered?
            '还带着上次的'+(s.remembered==='sun'?'阳光':'水滴')+'！这回送什么？':'想送它什么？两个人商量一下。'):''];
        case 'present':return [played?visitorNames[s.kind]+'收到了':'它接住了！',played?(s.gift==='sun'?'一缕暖光，':'一滴清水，')+'留在你们的足迹里。':''];
        case 'accept':return ['手机放在中间','一号坐左边，二号坐右边。'+(s.keeper?'二号守泉，一号探路。':'一号守泉，二号探路。')];
        case 'first':case 'second':return [s.phase==='first'?'一起叫醒回声泉':'这圈水纹轮到你了',m.names[s.seat]+'碰一下水面。'];
        case 'leaf':return ['缺了角的叶子','一人细看，一人带路。'];
        case 'return':return [played?'它又飞回泉边了':'快到家了',played?'跟过去，看看芦叶。':''];
        case 'shore':return [s.holds?.every(Boolean)?'两边都想等一等':s.holds?.some(Boolean)?m.names[s.holds.indexOf(true)]+'喊停了':'同一条水路',shoreStatus(s)];
        case 'plan':return ['下次在哪儿见？','先和同伴选地方。约好后，还能一起约到明天。'];
        case 'proposal':return [places[s.place]+'见，好吗？','可以点头，也可以提议换个地方。'];
        case 'booked':return s.rolledOver?['已经过了午夜','刚才的邀请没有保存。明天是哪一天？再约一次吧。']:
            ['这次在'+places[s.place]+'见','这次约到离开营地为止。明天还想在这里见吗？'];
        case 'saveDay':return [dayLabel(s.day)+'，'+places[s.place]+'见？',
            (s.replacing?'会替换原约定。':'')+(s.nextGuest||m.book.last?nextGift(s.nextGuest||m.book.last)+'。':'')+'只在本机这个角色记住。晚点也能来。'];
        case 'savedDay':return ['明天见！'+dayLabel(s.day)+' · '+places[s.place],signName(s)+'。'+
            (m.appointment?.guest?nextGift(m.appointment.guest)+'。':'')+'已存本机，回来点「一起赴约」。'];
        case 'manageDay':return [dayLabel(s.promise.day)+' · '+places[s.promise.place],signName(s.kept)+'。'+
            (s.promise.guest?nextGift(s.promise.guest)+'。':'')+'只记在本机，晚几天也能回来。'];
        case 'forgetDay':return ['取消'+dayLabel(s.promise.day)+'的约定？',s.date&&!s.arrived?'这次仍能在'+places[s.date]+'碰头。':'暗号和探秘足迹都会保留。'];
        case 'meetInvite':return ['还记得'+places[s.place]+'的约定吗？','让两只萤火虫带你们去看看。'];
        case 'meeting':case 'weave':return [s.warm&&s.cool?'两束光都亮了':places[s.place]+'的两点光','一人一端，试着连起来。'];
        case 'bridge':
            if(s.guest&&played)return [visitorNames[s.guest.kind]+'也来了！','带着那天送它的'+(s.guest.gift==='sun'?'阳光':'水滴')+'。'];
            return [played?'还认得桥下的暗号吗？':'抬头看',played?'约好的光纹又亮了。':''];
    }
    switch(s.phase){
        case 'invite': if(s.answerDue)return ['有回信啦','带上那天的礼物，问同伴还记不记得。'];
            if(s.arrived)return ['还记得'+places[s.date]+'吗？',dayLabel(s.promise.day)+'的约定 · '+signName(sign)+'。一起去找萤火虫吧。'];
            if(letterReady(s))return ['小秘密到了','和同伴一起找，猜猜藏了什么。'];
            if(s.pendingTrail&&!s.date&&!s.promise)return [visitorNames[s.pendingTrail.kind]+'还在等你们',
                signName(s.pendingTrail)+'。它把'+(s.pendingTrail.gift==='sun'?'阳光':'水滴')+'带去了'+places[s.pendingTrail.place]+'。'];
            if(s.waiting)return ['这次约在'+places[s.date],places[s.promise.place]+'的跨日约定也会保留。'];
            if(s.promise)return [dayLabel(s.promise.day)+' · '+places[s.promise.place]+'见',s.date?'今天先去，明天的约定也在。':'约定还在。今天可以先一起探秘。'];
            if(s.date)return [places[s.date]+'的约定','你们约好了在这里见。'];
            return sign?['树洞在回应', signName(sign)+'。看，还有一下！'+(s.keeper?'这次你来探路？':'再一起找找看？')]:
            ['水面在学你走路',dual?'要请身边的伙伴来碰一下吗？':'叶子下有个小客人。一起猜猜怎么帮它？'];
        case 'accept': return ['水边有一点光',s.keeper?'这次换你守泉，伙伴探路。一起吗？':'你来探路，伙伴看水面。一起吗？'];
        case 'first': return ['泉水静下来了','你先跟它打个招呼。'];
        case 'second': return ['还差一圈水纹','刚才那一下是同伴。现在换你。'];
        case 'third': return played?['我们只碰了两下','刚才，是谁又闪了一下？']:['看水面',''];
        case 'watch': return ['看看倒影','把你看到的地标告诉探路人。'];
        case 'seek': return ['它想带我们去哪儿？','听听同伴怎么说，也可以自己找。'];
        case 'search': return ['就在这里吗？',s.place==='bells'?'铃铛里有东西在动。':'树洞口堆着几片叶子。'];
        case 'miss': return ['只有几粒光','它们飞回水面了。再问问同伴？'];
        case 'leaf': return ['一片缺了角的干叶','这么小的叶子，怎么有两串脚印？'];
        case 'check': return ['同伴递来的叶子','停一下。沿着脚印，看看它们走到了哪里。'];
        case 'return': return played?['它又飞走了','不是要回家吗？']:['快到家了',''];
        case 'reeds': return ['芦叶底下','数数看，把看到的告诉守泉人。'];
        case 'reply': return ['用水光回答它',s.taps?'准备闪 '+s.taps+' 下。确认后才发光。':'点几下，就闪几下。'];
        case 'wrong': return ['它没出来','叶子下面又亮了。要试试别的次数吗？'];
        case 'reveal': return played?['原来它在等朋友','翅膀都湿了，难怪飞不起来。']:['叶子动了',''];
        case 'shore': return ['一片叶子，一束光',shoreStatus(s)];
        case 'sail': return played?['这次，两只都到家了','']:['它们出发了',''];
        case 'home': return ['树洞里传来沙沙声','要不要约个只有你们懂的暗号？'];
        case 'shape': return ['你画个光纹','同伴来决定闪几下。'];
        case 'count': return ['让'+(s.shape==='star'?'星星':'月牙')+'闪几下？','先看看效果，再一起决定。'];
        case 'approve': case 'seal': return [signName(s)+' · 预览',s.phase==='seal'?'同伴点头了。你也想留在这台设备上吗？':'喜欢这个暗号吗？两个人都愿意才留下。'];
        case 'sign': return [m.stored?'树洞记住了':'这次只亮给你们看',m.stored?(dual?'这对角色在本机留下的暗号':'这台设备上留下的暗号')+' · '+signName(s):'本机暂时无法保存。'];
    }
}

function shoreStatus(s) {
    return (s.boat?'小船已下水':'船还在岸上')+' · '+(s.light?'灯亮了':'还没点灯');
}

function pairedTouches(lanes,on) {
    let chord=null;
    lanes.addEventListener('touchstart',event=>{
        chord=null;
        if(event.touches.length!==2)return;
        const actions=[],hits=new Map();
        for(const t of event.touches){
            const b=t.target.closest('button[data-echo],button[data-stop-help]');
            const id=b?.dataset.echo||b?.dataset.stopHelp;
            if(!id||!lanes.contains(b)||!id.startsWith('try-')&&!['knock','fan','water','shine','seeMark','countRipples','lookTool','lookObject',...teamTouchIds,...teamStops,...crossTouches,'say:xWait','steady','lift','untie','pop','push','peekPaper','peekMemory','boat','light','warm','cool','readSite','readTrick','traceSide','countTrail','guessFlower','guessWheel','aimLeft','aimRight','addPower'].includes(id))return;
            actions[b.closest('.echo-lane').dataset.seat]=id;
            hits.set(t.identifier,b);
        }
        if(!actions[0]||!actions[1])return;
        event.preventDefault();
        chord={actions,hits};
    },{passive:false});
    lanes.addEventListener('touchcancel',()=>{chord=null;});
    lanes.addEventListener('touchend',event=>{
        if(!chord)return;
        event.preventDefault();
        for(const t of event.changedTouches){
            const b=chord.hits.get(t.identifier);
            if(!b||!b.contains(document.elementFromPoint(t.clientX,t.clientY))){chord=null;return;}
            chord.hits.delete(t.identifier);
        }
        if(!chord.hits.size){
            const {actions}=chord;
            chord=null;
            on('touchBoth',actions);
        }
    },{passive:false});
}

export function createEchoSpringView(world) {
    const host=el('aside','echo-spring');
    host.hidden=true;
    world.after(host);
    const launch=button('',()=>{},'echo-launch');
    host.append(launch);
    const panel=el('section','echo-paper');
    const marks=el('div','echo-marks');
    const bubble=el('div','echo-bubble');
    bubble.hidden=true;
    host.append(marks,bubble,panel);
    function silence(){bubble.hidden=true;}
    function speak(id,language) {
        const line=echoPhrase(id,language);
        bubble.textContent=line.text;
        bubble.lang=line.lang;
        bubble.hidden=false;
    }
    function aimSpeech({x,y},speaker) {
        if(bubble.hidden)return;
        const right=world.clientWidth;
        const beside=host.classList.contains('sideways')?right>world.clientHeight&&world.clientHeight<=510:
            right>=740||right>world.clientHeight;
        const limit=beside?right-panel.offsetWidth-14:right;
        const margin=bubble.offsetWidth/2+6;
        if(host.classList.contains('sideways')){
            x=limit*(speaker===1 ? .7 : .3);
            // Leave the two physical clues visible while the partners ask
            // about their colours. The sheet sits below or beside the scene.
            y=panel.dataset.phase==='answerCross'?(beside?world.clientHeight:panel.offsetTop)-bubble.offsetHeight/2-12:30;
        }
        place(bubble,{x:Math.min(limit-margin,Math.max(margin,x)),y:Math.max(25,y)});
    }
    let cancel=[],focused=0;
    function dispose(){
        for(const stop of cancel) stop();
        cancel=[];
        panel.replaceChildren();
        marks.replaceChildren();
    }
    function clear(){
        silence();
        dispose();
        if(host.classList.contains('playing')) restoreVisibleFocus(world);
        host.className='echo-spring';
        host.hidden=true;
    }
    function place(node,pos) {
        node.style.transform='translate('+Math.round(pos.x)+'px,'+Math.round(pos.y)+'px) translate(-50%,-50%)';
    }
    function entry({resume,near,returning,dual,keys,date,promise,arrived,pendingTrail,mail,answerDue},on) {
        dispose();
        host.className='echo-spring';
        host.hidden=false;
        launch.hidden=false;
        launch.onclick=()=>on('open');
        launch.classList.toggle('due',!!arrived||!!answerDue);
        launch.replaceChildren(el('i','echo-spark'),el('b','',resume?'继续 · 回声泉':answerDue?'回信到了':letterReady({mail})?'小秘密到了':date?'一起赴约 · '+places[date]:promise?'明天见 · '+places[promise.place]:pendingTrail?'追礼物 · '+visitorNames[pendingTrail.kind]:returning?'树洞的暗号':near?'谁在闪光？':'双人 · 追微光'));
        if(dual&&keys) launch.append(el('small','',keys));
    }
    function position(pos) {
        launch.classList.toggle('distant',!pos);
        if(pos) place(launch,pos);
        else launch.style.transform='';
    }
    function phrase(id,m,on,incoming=false,owner=m.s.seat){
        const row=echoPhrase(id,m.lang);
        const glyph=el('span','echo-glyph');
        glyph.innerHTML=row.icon;
        const words=el('b');
        words.textContent=row.text;
        words.lang=row.lang;
        // A draft restored by "重新藏" still belongs to the sole writer.
        // Only the shared lanes need a separate speaker for the same line.
        const chosen=m.s.sent===id&&(!openSides(m.s)||m.s.speaker===owner);
        const send=incoming?el('span','echo-heard',glyph,words):button([glyph,words],()=>on('say:'+id,owner),'echo-send');
        if(!incoming){
            if(m.s.phase==='answerCross'&&id==='xWait'||m.s.phase==='answerBuild'&&teamStops.includes('say:'+id))send.dataset.stopHelp='say:'+id;
            send.setAttribute('aria-pressed',String(chosen));
            const write=m.s.phase==='compose';
            send.append(el('small','',write?(chosen?'已写':'写'):(chosen?'已说':'说')));
        }
        const listen=button('听',()=>on('listen:'+id),'echo-mini');
        listen.setAttribute('aria-label','试听 '+row.text);
        const gloss=el('div','echo-gloss');
        gloss.textContent=echoPhrase(id,m.native).text;
        gloss.hidden=true;
        const more=button('译',()=>{
            gloss.hidden=!gloss.hidden;
            more.setAttribute('aria-expanded',String(!gloss.hidden));
            if(!gloss.hidden)gloss.parentElement.scrollIntoView({block:'nearest'});
        },'echo-mini');
        more.setAttribute('aria-label','翻译 '+row.text);
        more.setAttribute('aria-expanded','false');
        if(!m.dual) cancel.push(watchTreeText(words,{source:'echo-spring',label:'回声泉',text:row.text,zh:row.zh,locale:row.lang}));
        return el('div','echo-line',send,listen,row.text!==gloss.text&&more,gloss);
    }
    function together(m,on,title,body) {
        const {s,names}=m;
        host.classList.add('sideways');
        const head=el('header','',el('strong','',title),el('span','',body),
            createCloseButton(()=>on('pause'),'暂停回声泉，返回地图'));
        const lanes=el('div','echo-lanes');
        pairedTouches(lanes,on);
        for(const owner of [0,1]){
            const seatName=el('b','',names[owner]+' · '+echoJob(s,owner));
            const clue=answerStatus(s,owner)||memoryStatus(s,owner)||pocketStatus(s,owner)||trailStatus(s,owner);
            if(clue)seatName.append(el('span','echo-trace',clue));
            const lane=el('div','echo-lane',seatName);
            const sign=crossObservation(s,owner);
            if(sign)lane.append(el('div','echo-outlook',el('b','',sign.subject+' · '+sign.clue),el('span','',sign.forecast)));
            const note=crossNote(s,owner);
            if(note){
                const quote=el('span','',echoPhrase(note.word,m.lang).text);
                quote.lang=m.lang;
                lane.append(el('div','echo-outlook echo-reason',el('b','',note.label),quote));
            }
            lane.dataset.seat=owner;
            const actions=el('div','echo-actions');
            for(const id of echoActions(s,owner)){
                const quiet=['crossHeartBack','crossHeartEdit','crossChat','crossForget','crossEcho','crossExit','crossThread','crossSwap','crossSwitch','crossWait','crossGuess-2','crossHint','crossCheck','dark','dimCool','dimWarm','finish','replay','waitHelp','cancelHelp','backVisit','reviseHelp','decline'].includes(id)||id==='lift'&&s.phase==='shore';
                const custom={plan:'约下次见',readSite:s.seen?.[0]?'再看路标':'看水里',readTrick:s.seen?.[1]?'再听':'听叶子',chooseRoute:'带路'};
                const b=button(answerButton(s,id,m.lang,owner)||memoryButton(s,id)||pocketButton(s,id,m.lang)||trailButton(s,id)||custom[id]||labels[id],()=>on(id,owner),quiet?'secondary':'primary');
                const clueIcon=guestGlyph(s,owner,id)||leafGlyph(s,owner,id);
                if(clueIcon){
                    const icon=el('span','echo-glyph');
                    icon.innerHTML=echoPhrase(clueIcon,m.lang).icon;
                    icon.setAttribute('aria-hidden','true');
                    b.prepend(icon);
                }
                const mark={aimLeft:'left',aimRight:'right',guessFlower:'flower',guessWheel:'wheel'}[id];
                if(['starPath','moonPath'].includes(id))b.setAttribute('aria-pressed',String(id===s.answer.sky+'Path'));
                if((s.phase==='answerSeek'||s.phase==='answerHelp')&&['untie','lift','push','pop','letGo'].includes(id))b.setAttribute('aria-pressed',String(id==='letGo'||id===s.method));
                if(id.startsWith('lend-')||id.startsWith('tend-'))b.setAttribute('aria-pressed',String(id.slice(5)===(owner===s.finder?s.project.power:s.project.target)));
                if(id.startsWith('crossFriend-')&&!s.trail.ideas.includes(null))b.setAttribute('aria-pressed',String(id==='crossFriend-'+s.trail.ideas[owner]));
                if(id.startsWith('crossCare-'))b.setAttribute('aria-pressed',String(id==='crossCare-'+s.trail.ways[owner]));
                if(id.startsWith('crossMind-'))b.setAttribute('aria-pressed',String(s.heart.picks[owner]===Number(id.at(-1))));
                if(id.startsWith('crossGuess-'))b.setAttribute('aria-pressed',String(id==='crossGuess-'+s.guesses[owner]));
                if(id.startsWith('crossPick-'))b.setAttribute('aria-pressed',String(id==='crossPick-'+s.votes[owner]));
                if(id.startsWith('prefer-'))b.setAttribute('aria-pressed',String(id==='prefer-'+s.votes[owner]));
                if(id.startsWith('purpose-'))b.setAttribute('aria-pressed',String(id==='purpose-'+s.purpose));
                if(id.startsWith('predict-'))b.setAttribute('aria-pressed',String(id==='predict-'+s.prediction));
                if(id.startsWith('try-'))b.setAttribute('aria-pressed',String(s.pocket.guesses[owner]===id.slice(4)));
                if(s.memory&&['memoryFind','memorySky'].includes(s.phase))b.setAttribute('aria-pressed',
                    String([s.memory.weather,'place-'+s.memory.place,'trace-'+s.memory.trace].includes(id)));
                if(mark)b.setAttribute('aria-pressed',String([s.trail.choice,s.trail.guesses[owner]].includes(mark)));
                b.dataset.echo=id;
                actions.append(b);
            }
            if(s.phase==='answerCross'&&s.stage==='leaf'&&!actions.querySelector('[data-echo^="crossHide-"]')){
                lane.append(el('div','echo-folded',el('b','','守住这张叶片'),el('span','','等同伴选好再说')));
            }
            if(s.phase==='answerCross'&&s.stage==='trail'&&s.trail.signs[owner]!=null)
                lane.append(el('div','echo-folded',el('b','','藏在手心啦'),el('span','','等另一边选好')));
            lane.append(actions);
            for(const id of echoLines(s,owner))lane.append(phrase(id,m,on,false,owner));
            lanes.append(lane);
        }
        const help=s.phase.startsWith('answer')?answerPrompt(s)||body:(s.phase==='pocketGuess'||s.phase==='noteGuess')&&s.pocket.lit?'多看到了一点，告诉同伴吧':s.phase==='noteOpen'?(s.pocket.moment&&!s.talking?'礼物里还有一段回忆，点「聊聊那天」':body):s.phase==='trailBloom'?((s.trail.opener?'一号':'二号')+'还有一个纸包可以拆'):s.phase==='noteDesk'||s.phase==='memoryFind'&&s.memory.miss||s.phase==='present'&&s.visitingGift?body:'可以直接说，也可以指给同伴看';
        const footer=el('footer','',el('small','',s.sent?names[s.speaker]+' · '+echoPhrase(s.sent,m.lang).text:help),
            button('结束这趟',()=>on('quit'),'echo-quit'));
        const letter=s.phase==='answerRead'?[el('div','echo-answer-letter',el('small','',(s.reader?'一号':'二号')+'写给你'),phrase(s.answer.word,m,on,true))]:[];
        panel.replaceChildren(head,...letter,...guestGuide(s),lanes,footer);
        panel.dataset.phase=s.phase;
        panel.setAttribute('aria-label','左右一起玩 · '+title);
        focused=0;
        if(!host.contains(document.activeElement))restoreVisibleFocus(lanes.querySelector('button'),world);
    }
    function render(m,on) {
        const {s,dual,names,played,near,arriving,target}=m;
        dispose();
        host.hidden=false;
        const bank=s.hand&&s.openBank;
        host.className='echo-spring playing'+(bank?' bank':s.hand?' passing':'')+(!played?' observing':'');
        launch.hidden=true;
        const [title,body]=story(m);
        if(openSides(s)&&played&&near&&!arriving)return together(m,on,title,body);
        const actions=el('div','echo-actions');
        const name=names[s.seat];
        host.classList.toggle('paired',!!s.paired);
        const head=el('header','',el('b','echo-seat',s.paired?(s.seat?'右 · ':'左 · ')+name:name),el('span','',echoJob(s)),
            createCloseButton(()=>on('pause'),'暂停回声泉，返回地图'));
        const main=el('div','echo-body',el('h2','',title),body&&el('p','',body));
        if(!s.hand&&s.phase==='tourOffer'&&m.book?.last){
            const {kind,gift}=m.book.last;
            main.append(el('div','echo-album',el('b','','一起遇见过 · '+m.book.found.length+' / 6'),
                el('span','',m.book.found.map(id=>visitorNames[id]).join(' · ')),
                el('span','','上回送给'+visitorNames[kind]+'一'+(gift==='sun'?'缕阳光':'滴水')+'。')));
        }
        const incoming=s.hand?!s.covered:played&&['accept','watch','seek','search','reply','reeds','shore','check','leaf',
            'acceptPost','swapOffer','find','peek','empty','hint','letter','thanks','accept','proposal','saveDay','savedDay','tourOffer','trailOffer','trailPact'].includes(s.phase);
        if(s.received && incoming){
            main.append(el('small','echo-from',names[1-s.seat]+'说'),phrase(s.received,m,on,true));
        }
        if(near && played && !arriving) for(const id of echoLines(s)){
            if(id==='exploreNext'&&dual)continue;
            main.append(phrase(id,m,on));
        }
        let list=echoActions(s);
        if(!dual) list=[...sideEntry(s),...list];
        if(s.phase==='sign'&&!m.stored)list=list.filter(a=>a!=='plan');
        if(!near&&bank)list=['take'];
        if(!near&&!s.hand) list=['walk',...list.filter(a=>['decline','back','ask','leave'].includes(a))];
        if(arriving) list=['stop'];
        if(!played) list=[];
        const custom={
            walk:'走到'+places[target],stop:'停一下',take:isLetter(s)?(s.seat===s.writer?'我来藏信':'我来找信'):bank?'接手看看':'我来'+(s.seat===s.keeper?'守泉':'探路'),
            join:s.seat===s.keeper?'接手并照路':'接手并放船',
            pass:'交给'+echoJob(s,1-s.seat),search:s.place==='bells'?'摇一摇风铃':'拨开叶子',
            leave:['invite','offer'].includes(s.phase)?'下次吧':s.phase==='home'||s.phase==='letter'?'回到地图':'先不留了',
            invite:s.keeper?'邀请换个分工':labels.invite,
        };
        if(isLetter(s)){
            Object.assign(custom,{accept:'一起玩',ask:'问问藏信人',tell:'交给找信人',erase:s.phase==='compose'?'只画暗号':'收回提示',
                back:s.phase==='hide'?'重新选地点':'去另一处',replyPost:s.sent?'送出回信':'送回暗号'});
            if(s.phase==='compose')Object.assign(custom,{fireflies:'藏在树洞旁',bells:'藏在风铃旁'});
        }
        if(!dual)Object.assign(custom,{invite:'交手机轮流玩',invitePost:'交手机藏信'});
        if(s.phase==='invite'&&s.arrived)custom.meet='赴约 · '+places[s.date];
        if(s.phase==='invite'&&s.promise&&!s.arrived&&s.date)custom.meet='今天先去';
        if(s.phase==='invite'&&s.waiting)custom.meet='先去'+places[s.date];
        if(s.phase==='manageDay'||s.phase==='forgetDay')custom.finish='保留约定';
        if(s.phase==='saveDay'&&s.replacing)custom.keepDay='换到明天';
        if(s.paired){
            if(s.hand)custom.take=s.covered?'回到刚才那一步':s.phase==='compose'?'悄悄藏信':s.phase==='watch'?'偷看倒影':'看看闪几下';
            if(s.phase==='watch')custom.tell='收起倒影，一起找';
            if(s.phase==='reeds')custom.request='收起亮光，一起看';
            if(s.phase==='hint')custom.tell=s.sent?'一起找':'自己指给同伴看';
            if(s.phase==='fold')custom.deliver='藏好，一起找';
            if(s.phase==='proposal')custom.counter=s.place==='bells'?'改约树洞':'改约风铃';
            if(s.phase==='plan')Object.assign(custom,{leave:'先不约',fireflies:'约在树洞',bells:'约在风铃'});
            if(s.phase==='meetInvite')custom.decline='晚点再来';
            if(s.phase==='tourOffer'&&s.source)custom.joinTour='找新朋友';
            if(s.phase==='trailPact')custom.leave='先不约';
        }
        if(s.phase==='noteFold')custom.take='只有我在看';
        for (const id of list){
            const mainAction=(id===list[0]&&!['fireflies','star','1','dark','lift','left'].includes(id)&&!list.includes('sail'))||id==='sail'||id==='join';
            const b=button(answerButton(s,id,m.lang)||memoryButton(s,id)||pocketButton(s,id,m.lang)||trailButton(s,id)||custom[id]||labels[id],()=>on(id),id==='sealNote'||(mainAction&&!id.includes('-'))?'primary':'secondary');
            if(id.startsWith('part-')||id.startsWith('why-'))b.setAttribute('aria-pressed',String(['part-'+s.draft.part,'why-'+s.draft.why].includes(id)));
            if(id.startsWith('ink-')||['feather','shell'].includes(id))b.setAttribute('aria-pressed',String([s.token,'ink-'+s.ink].includes(id)));
            if(id.startsWith('wish-')||id.startsWith('ink-')){
                b.replaceChildren(el('span','echo-wish',b.textContent));
                if(id.startsWith('wish-'))b.setAttribute('aria-pressed',String(s.wish===id.slice(5)));
            }
            b.dataset.echo=id;
            actions.append(b);
            if(['fireflies','bells'].includes(id)){
                const mark=button(id==='bells'?'风铃':'树洞',()=>on(id),'echo-mark');
                mark.dataset.place=id;
                marks.append(mark);
            }
            if(id==='left'||id==='right'){
                const mark=button(labels[id],()=>on(id),'echo-mark echo-side');
                mark.dataset.place=id;
                mark.setAttribute('aria-label',places[s.place]+'的'+labels[id]+'叶丛');
                marks.append(mark);
            }
        }
        const footer=el('footer','',el('small','',dual?m.keys:s.paired?'左手边一号 · 右手边二号':'两人同屏'),button('结束这趟',()=>on('quit'),'echo-quit'));
        panel.replaceChildren(head,main,actions,footer);
        panel.dataset.phase=s.hand?'handoff':s.phase;
        panel.dataset.seat=s.seat;
        panel.setAttribute('aria-label',name+' · '+title);
        const primary=actions.querySelector('button');
        focused=0;
        if(dual) primary?.classList.add('echo-focus');
        if(!dual && !host.contains(document.activeElement)) restoreVisibleFocus(primary,world);
    }
    function moveMarks(points) {
        for(const button of marks.children) place(button,points[button.dataset.place]);
    }
    function navigate(action) {
        if(host.classList.contains('observing'))return;
        const buttons=[...panel.querySelectorAll('.echo-actions button,.echo-line button,.echo-quit,.close-button')];
        buttons.sort((a,b)=>Number(!!b.dataset.echo)-Number(!!a.dataset.echo));
        if(!buttons.length) return;
        if(action==='confirm') return buttons[focused]?.click();
        if(!['left','right','up','down'].includes(action)) return;
        focused=(focused+(['left','up'].includes(action)?-1:1)+buttons.length)%buttons.length;
        buttons.forEach((b,i)=>b.classList.toggle('echo-focus',i===focused));
        buttons[focused].scrollIntoView({block:'nearest'});
    }
    return {entry,position,render,clear,moveMarks,navigate,speak,silence,aimSpeech};
}
