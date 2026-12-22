import {button,el} from './primitives.js';
import {tr} from '../../locale_runtime.js';
import {visitName} from '../../island_visits_core.js';
import {squadSymbol} from './view_squad_sky.js';

const signs=['太阳','月亮','星星','桃心','花朵'];
const words={en:['Sun','Moon','Star','Heart','Flower'],ja:['太陽','月','星','ハート','花'],ko:['해','달','별','하트','꽃']};

const hint=text=>el('small','sq-hint',text);
const line=(...parts)=>el('div','sq-line',parts);
const title=(...parts)=>el('strong','sq-title',parts);
const choice=(label,key,fn,style='')=>{
    const b=button(label,fn,'visit-button sq-btn '+style);
    b.dataset.squad=key;
    return b;
};
const mark=(b,selected)=>{
    b.setAttribute('aria-pressed',String(selected));
    return b;
};
function who(s,m) {
    const name=el('bdi','sq-name');
    name.textContent=visitName({people:s.members,inbox:[]},m);
    name.title=name.textContent;
    return name;
}
function symbol(i) {
    const icon=el('span','sq-symbol',squadSymbol(i));
    icon.setAttribute('aria-hidden','true');
    return icon;
}
function tile(i,lang) {
    const word=words[lang]?.[i]||signs[i];
    const text=el('b','');
    text.textContent=word;
    return el('span','sq-word',symbol(i),text,word!==tr(signs[i])&&el('small','',signs[i]));
}

function steps(picks,lang) {
    return line([0,1].map(i=>el('span','sq-slot',picks[i]===undefined?String(i+1):tile(picks[i],lang))));
}
function choices(lang,fn,offset=0) {
    return el('div','sq-palette',signs.map((_,i)=>{
        const index=(i+offset)%5;
        const btn=choice(tile(index,lang),'sign',()=>fn(index),'quiet');
        btn.dataset.sign=index;
        return btn;
    }));
}


// Keep the answer hidden and retain a correct first sign through a retry.
function recallWish(box,wish,state,lang,redraw,complete,back,offset) {
    const code=[Math.floor(wish/5),wish%5];
    if (state.preview) {
        box.append(steps(code,lang),hint('记住这两个图案，再按顺序点出来。'),
            line(back,choice('记住了','ready',()=>{
                state.preview=false;
                state.miss=false;
                state.picks=[];
                redraw();
            },'gold')));
        return;
    }
    const {picks}=state;
    const pick=i=>{
        if (i!==code[picks.length]) {state.miss=true;redraw();return;}
        if (picks.length===1) {
            complete(picks[0]*5+i);
            return;
        }
        picks.push(i);
        state.miss=false;
        redraw();
    };
    box.append(steps(picks,lang),
        state.miss?el('b','sq-miss','再想想，已经选对的会保留'):hint('按刚才的顺序点图案'),
        choices(lang,pick,offset),
        line(choice('再看一次','peek',()=>{state.preview=true;redraw();},'quiet')));
}

export {hint,line,title,choice,mark,who,symbol,tile,steps,choices,recallWish};
