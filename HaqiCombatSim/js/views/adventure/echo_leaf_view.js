import {leafKept,leafItem,leafChoices,leafPass} from '../../echo_leaf_core.js';
import {leafBaskets,leafStories,leafItems} from '../../echo_leaf_stories_core.js';
import {lastCatch} from '../../echo_pace_core.js';
const bag=n=>leafBaskets[n].map(k=>leafItems[k]).join('和');
export function leafGlyph(s,i,id){
    if(!id.startsWith('crossHide-'))return;
    const slot=leafChoices(s,i)[Number(id.at(-1))];
    return (s.cross.leaf.scout===i?'fSee':'fBag')+slot;
}
export function leafButton(s,id,i){
    if(id==='crossChat')return '问线索';
    if(id==='crossPaths')return s.cross.care?'去接星':'追脚印';
    if(id==='crossThink')return '我觉得…';
    if(id.startsWith('crossOffer-'))return leafItems[Number(id.at(-1))];
    if(id==='crossUndo')return '先不说';
    if(id==='crossShare')return s.cross.leaf.scout===i?'说出发现':'说篮里有啥';
    if(!id.startsWith('crossHide-'))return;
    const slot=leafChoices(s,i)[Number(id.at(-1))];
    return s.cross.leaf.scout===i?leafStories[slot].clue:bag(slot);
}
export function leafStatus(s,i){
    if(s.stage==='leaf')return leafKept(s,i)?'藏好啦':s.cross.leaf.scout===i?'选个发现':'选一篮';
    if(s.stage==='exchange'){
        if(s.shared[i])return i===s.cross.leaf.scout?leafStories[s.cross.leaf.story].clue:bag(s.cross.leaf.bag);
        return '还没说';
    }
}
export function leafStory(s){
    if(s.stage==='leaf')return ['小黄鼠跑来了','手机放中间，各自挡着选一张，点完就藏好。'];
    if(s.stage==='exchange'){
        if(s.cross.care)return [['小黄鼠','小兔','小鸟'][s.cross.care.friend]+'要'+leafItems[s.cross.care.want],
            '最后一拍，篮里有它要的就停，缺了就再传一次。'];
        if(s.thinking)return ['你觉得它需要什么？','点一样告诉同伴。可以猜错，也能改口。'];
        const asking=['fWant','fFind','fInside','fWhy'].includes(s.sent);
        return asking?['把发现告诉对方','自己说，或点「说」替你告诉同伴。']:
            ['小黄鼠想要什么？','先猜一猜。它会不会在替别人找呢？'];
    }
}
export function leafPrompt(s){
    if(s.stage==='leaf')return '选哪一刻发生、篮里放什么。别偷看对方哦';
    if(s.stage==='exchange')return s.cross.care?'问问篮里有什么，再回去接星':'问问另一边，追着脚印听听谁来了';
}
export function leafReveal(c,names){
    const {leaf,pace,starter}=c;
    return names[lastCatch(pace,starter)]+'篮有'+bag(leaf.bag)+'，要'+leafItems[leafItem(leaf)]+
        (leafPass(leaf)?'，再传一次！':'，停在这儿！');
}
export const leafEnding=c=>leafStories[c.leaf.story].ending;

