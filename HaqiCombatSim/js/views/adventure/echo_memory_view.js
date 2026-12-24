import {visitorNames} from '../../echo_day_core.js';
const place={bells:'风铃',fireflies:'树洞',spring:'回声泉'};
const words={...visitorNames,tap:'轻敲',blow:'吹气',splash:'洒水',one:'闪一下',two:'闪两下',sunflower:'向日葵',lily:'睡莲',
    pinwheel:'纸风车',waterwheel:'水车',kite:'风筝',boat:'帆船',lantern:'灯笼',umbrella:'雨伞',balloon:'气球',plane:'纸飞机',crown:'王冠'};
const effects={rescue:'萤火秋千',friend:'星星船',bloom:'花伞',toy:'玩具列车'};
const subject=m=>m.type==='rescue'?'送萤火虫回家':m.type==='bloom'&&m.key==='pinwheel'?'小风车':words[m.key];
const unit=m=>['lily','waterwheel'].includes(m.key)?'滴水':'道光';
const clue=m=>m.type==='bloom'?m.detail+unit(m):m.type==='friend'?words[m.detail]:m.type==='rescue'?words[m.key]:words[m.key];
export function tell(m){
    if(m.type==='toy'){
        if(m.changed!==undefined)return (m.changed?'二号':'一号')+'从'+words[m.detail[m.changed]]+'改猜'+words[m.key]+'。';
        return m.detail[0]===m.detail[1]?'我们都先猜了'+words[m.detail[0]]+'。':'先猜的不同，拆出'+subject(m)+'。';
    }
    if(m.type==='friend')return (m.miss?'走错路后，':'')+'在'+place[m.place]+clue(m)+'，遇见'+subject(m)+'。';
    if(m.type==='rescue')return '泉水'+clue(m)+'，我们送两只萤火虫回家。';
    return place[m.place]+'旁，'+clue(m)+'变出'+subject(m)+'。';
}
const labels={bringAlong:'带它同行',memories:'沿回忆探秘',addMemory:'加一段回忆',backStamp:'返回',noStamp:'不放回忆',seeMemory:'聊聊那天',
    closeMemory:'看留言',recallGift:'带它出发',joinMemory:'一起回去',peekMemory:'看我的一半',compareMemory:'拼起来',
    repeatMemory:'再看线索',visitMemory:'一起出发',wind:'起风',rain:'下雨',launchMemory:'放飞回忆',otherSky:'换你选天气'};
export function memoryButton(s,id){
    if(id==='addMemory'&&s.stamp)return '已放 · '+subject(s.stamp);
    if(id.startsWith('stamp-')){
        const m=s.moments[Number(id.slice(6))];
        const detail=m.type!=='toy'?clue(m):m.changed!==undefined?'改猜了':m.detail[0]===m.detail[1]?'猜得一样':'猜得不同';
        return subject(m)+' · '+detail;
    }
    if(id.startsWith('album-')){
        const r=s.album[Number(id.slice(6))];
        return r.gift?(r.owner?'二号':'一号')+'的'+words[r.gift]+' · '+subject(r.moment):subject(r.moment);
    }
    if(id.startsWith('place-'))return place[id.slice(6)];
    if(id.startsWith('trace-'))return words[id.slice(6)]||id.slice(6)+unit(s.memory.moment);
    return labels[id];
}
export function memoryStatus(s,i){
    const r=s.memory;
    if(s.phase==='memoryLook'&&r.seen[i])return r.owner===i?clue(r.moment):place[r.moment.place];
    if(s.phase==='memoryFind'&&r.miss)return r.miss==='both'||(r.owner===i)===(r.miss==='place')?'再想想':'对了';
}
export function memoryStory(s,played){
    if(s.phase==='present'&&s.visitingGift&&played)return [visitorNames[s.kind]+'还带着…','那件'+words[s.visitingGift.gift]+'，你还记得吗？'];
    if(s.phase==='noteStamp')return ['把哪一刻放进礼物？','每种经历只收最近一次，封好就不会变。'];
    if(s.phase==='noteOpen'&&s.pocket.moment&&played){
        const m=s.pocket.moment;
        if(s.talking)return ['还记得吗？',tell(m)];
    }
    const r=s.memory,m=r?.moment;
    switch(s.phase){
        case 'memoryShelf':return ['沿回忆探秘','选一个瞬间，问同伴想不想回去。收到的礼物也能一起去。'];
        case 'memoryOffer':return ['再去看看'+subject(m)+'？',r.visitor?'和'+visitorNames[r.visitor]+'带上'+words[r.gift]+'一起去！':
            r.gift?'带上你们送的'+words[r.gift]+'，试试能变出什么。':'这一次，换你们来决定天气。'];
        case 'memoryLook':return ['那天在哪里？',r.seen.every(Boolean)?'先告诉对方，再交换分工。':'一人找地点，一人看那天发生了什么。'];
        case 'memoryFind':return ['把那天拼回来',({both:'两边都不对，再问问地点和另一半。',place:'再问问地点，另一半可以保留。',trace:'地点对了，再问问另一半。'})[r.miss]||'选同伴看到的那一半。'];
        case 'memorySky':return ['如果那天换个天气？',r.weather?(r.weather==='wind'?'起风了':'要下雨了')+'，等同伴放飞。':'一边选天气，另一边决定何时放飞。'];
        case 'memoryRise':return played?[effects[m.type]+'！',r.gift?'看看送的'+words[r.gift]+'在哪里。':'换个人，试试另一种天气。']:['那天的光回来了',''];
    }
}
