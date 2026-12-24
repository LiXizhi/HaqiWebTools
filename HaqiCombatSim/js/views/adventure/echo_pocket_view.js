import {dayLabel} from '../../echo_day_core.js';
import {letterReady,paperGuess} from '../../echo_pocket_core.js';
import {echoPhrase} from '../../social/echo_spring_phrases.js';

export const names={kite:'风筝',boat:'帆船',lantern:'灯笼',umbrella:'雨伞',balloon:'气球',plane:'纸飞机',crown:'王冠',pinwheel:'纸风车'};
const marks={pRound:'圆圆的',pString:'有线',pAbove:'在头顶',pPoints:'有尖角',pSky:'会飞',pFold:'有折痕',pStick:'有柄'};
export function pocketStatus(s,owner){
    if(paperGuess(s)&&s.pocket.seen[owner])return marks[s.pocket.clues[owner]];
    if(s.phase==='noteDesk'&&s.mail[owner]?.due)return '到啦';
}
export function pocketButton(s,id,lang){
    if(id.startsWith('try-'))return names[id.slice(4)];
    if(id.startsWith('fold-'))return names[id.slice(5)];
    if(id.startsWith('wish-'))return echoPhrase(id.slice(5),lang).text;
    switch(id){
        case 'checkNotes':return s.phase==='bridge'||s.phase==='invite'?'拆小秘密':'留个小秘密';
        case 'followPaper':return '我来找纸包';
        case 'writeNote':return '给对方藏一个';
        case 'stopNote':return '先不藏了';
        case 'sealNote':return '封好，明天拆';
        case 'refold':return '换一件';
        case 'findNote':return '找我的秘密';
        case 'holdLight':return '对光看看';
        case 'peekPaper':return '看我的线索';
        case 'tearPaper':return s.phase==='noteGuess'?'拆我的秘密':'我来揭晓';
    }
}
export function paperStory(s,played,lang){
    const p=s.pocket,who=p?.owner?'二号':'一号';
    switch(s.phase){
        case 'noteDesk':
            if(letterReady(s)){
                const both=s.mail.every(n=>n?.due);
                return ['有秘密等你拆',both?'各点自己这边，先拆谁的都行。':(s.mail[0]?.due?'一号':'二号')+'来拆，另一位帮忙给提示。'];
            }
            if(!s.sendDay&&!s.mail.some(Boolean))return ['还没有信','回到泉边，和同伴再约一个明天吧。'];
            if(s.mail.every(Boolean))return ['两份都藏好了','明天一起回来，拆对方给你的秘密。'];
            return [s.mail.some(Boolean)?'藏好了，换你吗？':'给对方留个秘密？',
                s.sendDay?dayLabel(s.sendDay)+'才能拆。取消约定也能收到。':'回到泉边再看看。'];
        case 'noteFold':return ['想给对方折什么？','只给你看。选一样，下一步留一句话。'];
        case 'noteSign':return ['给'+(s.seat?'一号':'二号')+'的'+names[s.draft],
            s.wish?echoPhrase(s.wish,'zh').text:'选一句话，一起藏到明天。'];
        case 'pocketGuess':case 'noteGuess':
            return [p.seen.every(Boolean)?'合在一起，猜什么？':'纸包有两条线索',
                p.lit?'对光看到了什么？告诉同伴。':p.seen.every(Boolean)?who+'来拆。可以改猜。':'一人看一条，把发现告诉对方。'];
        case 'pocketOpen':return played?['是'+names[p.item]+'！',
            p.guesses.every(v=>v===p.item)?'两个人都猜到了！':'两个人一人拆了一层。再来吗？']:['纸包动了！',''];
        case 'noteOpen':return played?[who+'收到'+names[p.item]+'！',echoPhrase(p.wish,lang).text]:['给'+who+'的秘密',''];
    }
}
