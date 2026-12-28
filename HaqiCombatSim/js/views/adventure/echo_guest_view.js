import {sameWay} from '../../echo_guest_core.js';
import {guestPlans,guestReading} from '../../echo_guest_stories_core.js';
import {leafItems,leafStories} from '../../echo_leaf_stories_core.js';
import {el} from './primitives.js';

const friends=['小黄鼠','小兔','小鸟'];
const spots=['树下','桥边','船上'],sounds=['叮','咚','沙沙'];
const fact=(s,i)=>s.cross.leaf.scout===i?spots:sounds;
export function guestButton(s,id,i){
    if(id.startsWith('crossTrace-'))return fact(s,i)[Number(id.at(-1))];
    if(id.startsWith('crossFriend-'))return friends[Number(id.at(-1))];
    if(id==='crossReport')return i===s.cross.leaf.scout?'说地点':'说声音';
    if(id==='crossFollow')return '去看看';
    if(id.startsWith('crossCare-'))return guestPlans[s.cross.care.want][Number(id.at(-1))];
    if(id==='crossCarry')return '就这样帮';
}
export function guestGlyph(s,i,id){
    if(id.startsWith('crossTrace-'))return (i===s.cross.leaf.scout?'gSpot':'gSound')+id.at(-1);
    if(id.startsWith('crossFriend-'))return 'gFor'+id.at(-1);
    if(id.startsWith('crossCare-'))return 'gWay'+(s.cross.care.want*2+Number(id.at(-1)));
}
export function guestStatus(s,i){
    const t=s.trail;
    if(s.stage==='trail')return t.signs[i]!=null?'藏好啦':'挡着选';
    if(s.stage==='listen'){
        const idea=t.ideas[i]==null?null:t.ideas.includes(null)?'猜好啦':friends[t.ideas[i]];
        return idea||(t.told[i]?fact(s,i)[t.signs[i]]:'保密');
    }
    if(s.stage==='care')return t.ways[i]==null?'猜'+friends[t.ideas[i]]:guestPlans[s.cross.care.want][t.ways[i]];
}
export function guestStory(s){
    const t=s.trail,c=s.cross.care;
    if(s.stage==='trail')return ['谁在等它？','手挡一下，各选一条线索，记住再告诉对方。'];
    if(s.stage==='listen')return ['它在替谁找？',t.ideas.includes(null)?'找脚印那一行，听声音那一列。各猜一次。':
        t.ideas[0]===t.ideas[1]?'想到一起啦！去看看猜得对不对？':'猜得不一样！问问为什么，能改也能直接去看。'];
    if(s.stage==='care')return [spots[c.spot]+' · '+sounds[c.sound]+'！'+friends[c.friend]+'要'+leafItems[c.want],
        guestReading(c.story,c.friend).why];
}
export function guestPrompt(s){
    const t=s.trail,c=s.cross.care;
    if(s.stage==='trail')return '一边选脚印在哪儿，另一边选听到了什么';
    if(s.stage==='listen')return '可以自己说，也能点「说地点」「说声音」';
    if(s.stage==='care'){
        if(t.ways.includes(null))return '刚才，'+leafStories[c.story].clue+'。你想怎么帮？';
        return sameWay(t)?'商量好就去接星，缺了它要的就多传一次':'不一样也没关系，听听理由再选一次';
    }
    if(s.stage==='return'&&c&&!s.cross.thread)return friends[c.friend]+'带了回礼。记得上回选「'+guestPlans[c.want][c.plan]+'」吗？';
    if(s.stage==='both'&&c)return '去回信桌再碰头，或约好下一次见面的地方';
}

// Only mark a sign on the shared guide when its owner has spoken it.
// Until then even the accessibility tree is the same for all nine draws.
export function guestGuide(s){
    if(s.phase!=='answerCross'||s.stage!=='listen')return [];
    const t=s.trail,a=s.cross.leaf.scout;
    const label=(i,n,text)=>el('th',t.told[i]&&t.signs[i]===n?'heard':'',text);
    const table=el('table','echo-guide',
        el('thead','',el('tr','',el('th','','脚印 ＼ 声音'),...sounds.map((word,n)=>label(1-a,n,word)))),
        el('tbody','',...s.map.map((row,n)=>el('tr','',label(a,n,spots[n]),...row.map(v=>el('td','',friends[v]))))));
    table.setAttribute('aria-label','这次的足迹，按地点和声音找朋友');
    return [table];
}
