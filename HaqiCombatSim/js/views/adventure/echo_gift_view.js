import {visitorNames} from '../../echo_day_core.js';
import {bloomName} from '../../echo_gift_core.js';

const finds={sunflower:'向日葵',lily:'睡莲',waterwheel:'水车',pinwheel:'小风车'};
const giftName=gift=>gift==='sun'?'阳光':'水滴';
export const nextGift=g=>visitorNames[g.kind]+'会带来'+giftName(g.gift);
export function trailStory(s,played){
    const t=s.trail,sun=t?.gift==='sun';
    switch(s.phase){
        case 'trailOffer':return [visitorNames[s.source.kind]+'在等你们',s.returning?
            '还记得约好的暗号吗？看看那天的礼物变成了什么。':
            '它把'+giftName(s.source.gift)+'藏进了两片叶子。一起跟去看看？'];
        case 'trailLook':return [sun?'谁踩出金脚印？':'水纹通向哪儿？',t.seen.every(Boolean)?
            '告诉对方，再换着做。':sun?'一人看脚印，一人数亮点。':'一人看水纹，一人数水珠。'];
        case 'trailPick':
            if(t.miss==='side')return ['另一边动了','次数还在，换边试试。'];
            if(t.miss==='power')return ['找对地方了','问问同伴，一共要几下？'];
            return [sun?'把光借给它':'把水浇给它','听同伴说，选边、点够次数再试。'];
        case 'trailGuess':return ['只露出一角',t.guesses.every(Boolean)?'可以改主意。另一位来揭开！':'各猜一次，猜不同也行。'];
        case 'trailBloom':return played?[visitorNames[t.kind]+'送来'+finds[bloomName(t)]+'！',(t.opener?'一号':'二号')+'，还有个纸包等你拆！']:['快看，动了！',''];
        case 'trailPact':return ['下次带'+giftName(s.nextGuest.gift)+'？','阳光会留下脚印，水滴会漾起波纹。两个人约好明天，'+visitorNames[t.kind]+'就会带来它。'];
    }
}
export function trailButton(s,id){
    switch(id){
        case 'giftPath':return s.phase==='bridge'||s.phase==='invite'||s.phase==='noteOpen'||s.returning?'追那天的礼物':'跟着礼物走';
        case 'enterTrail':return '跟它走';
        case 'takeGift':return s.kept?'好，约地方':'好，约个暗号';
        case 'switchGift':return s.nextGuest.gift==='sun'?'想换水滴':'想换阳光';
        case 'traceSide':return s.trail.gift==='sun'?'找脚印':'看水纹';
        case 'countTrail':return s.trail.gift==='sun'?'数亮点':'数水珠';
        case 'compareTrail':return '换你来试';
        case 'lookAgain':return '再看线索';
        case 'addPower':return s.trail.gift==='sun'?'借一道光':'浇一滴水';
        case 'clearPower':return '重新数';
        case 'aimLeft':return '左边';
        case 'aimRight':return '右边';
        case 'testTrail':return '试试看';
        case 'guessFlower':return '猜是花';
        case 'studyBud':return '凑近看看';
        case 'guessWheel':return '猜是轮子';
        case 'openBud':return '一起揭开';
        case 'sowSun':return '约带阳光';
        case 'sowDrop':return '约带水滴';
    }
}
export function trailStatus(s,owner){
    const t=s.trail,guide=owner===t?.guide;
    if(s.phase==='trailLook'){
        if(guide&&t.seen[0])return t.side==='left'?'← 左边':'右边 →';
        if(!guide&&t.seen[1])return (t.gift==='sun'?'☀':'●').repeat(t.beats)+' '+t.beats;
    }
    if(s.phase==='trailPick')return guide?(t.gift==='sun'?'光 ':'水 ')+t.power:t.choice==='left'?'← 左':t.choice==='right'?'右 →':'';
    if(s.phase==='trailGuess'&&t.guesses[owner])return t.guesses[owner]==='flower'?'花':'轮子';
    return '';
}
