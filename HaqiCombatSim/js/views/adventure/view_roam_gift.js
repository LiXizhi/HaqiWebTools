import {fill,tr} from '../../locale_runtime.js';
import {gifts,ways,inWords,giftName,guests,askFriend} from '../../roam_gift_core.js';
import {openTrailClues} from './view_roam_clues.js';
import {charmName,threadName} from './view_roam_words.js';
import {giftWords,guestWords} from '../../roam_gift_words_core.js';
import {roamPlaces} from '../../roam_places_core.js';

export function giftViews({el,row,button,sheet,show,run,print,pair,placeButton,get,act}){
    // Local suggestions are always visible, editable, and optional. A manual
    // choice, including "words only", wins over any subsequent typing.
    function pick(input,isWay,initial,editing=false){
        const options=isWay?ways:gifts;
        const strip=el('div','roam-charms'),note=el('small','roam-charm-note');
        let chosen=initial||'',manual=!!initial||editing;
        function update(){
            if(!manual)chosen=inWords(input.value,isWay);
            for(const b of strip.children)b.setAttribute('aria-pressed',String(b.dataset.mark===chosen));
            const title=chosen?options[chosen][0]:'';
            const name=giftName(input.value);
            // Quoted names come from the player's text. Keep them literal.
            const direction={light:'把光带到中间',sail:'顺风走到右端 ❷',listen:'循声走回左端 ❶'};
            note.textContent=chosen?(isWay?tr(direction[chosen]):fill('信里藏了{gift}，TA 的回信能让它带路',{gift:title}).text)
                +' · '+(name?tr('路名')+' “'+name+'”':tr('可用引号给路取名'))
                :tr(isWay?'只送文字。也可以选一枚回应，改变会合的方式。':'只送文字。也可以选一枚信物，让明天多一条路。');
        }
        for(const key of [...Object.keys(options),'']){
            const value=options[key];
            const label=value?charmName(value[0]):tr('只写字');
            const english=value&&!label.toLowerCase().includes(value[1])?el('small','',value[1]):'';
            const b=button((isWay?'way-':'gift-')+(key||'none'),el('span','',label,english),()=>{
                manual=true;chosen=key;update();
            });
            b.dataset.mark=key;strip.append(b);
        }
        input.addEventListener('input',update);update();
        const hint=button('charm-hint',tr('帮我写个开头'),()=>{
            if(input.value.trim()){input.focus();return;}
            input.value=options[chosen||Object.keys(options)[0]][2];update();input.focus();
        });
        const hideHint=()=>{hint.hidden=!!input.value.trim();};
        input.addEventListener('input',hideHint);hint.addEventListener('click',hideHint);hideHint();
        return {strip,note,hint,update,chosen:()=>chosen||undefined,manual:()=>manual};
    }
    function trail(r,seat,peer){
        const {route:t,visitor,guesses}=r;
        const story=giftWords(t.gift,t.way),name=tr(roamPlaces[t.id].name);
        const speak=(key,line)=>pair('memory-'+key,line,()=>run({type:'remember',key}));
        const title=(t.nickname?'「'+t.nickname+'」 · ':'')+threadName(t);
        const card=el('div','roam-diary',el('b','',title),el('small','',name+' · '+tr(t.from===seat?'你回信带来的路':'朋友回信带来的路')));
        if(t.cross){
            const line={light:'灯光照亮了{gift}',sail:'风把{gift}送来',listen:'{gift}里响起了回声'}[t.crossWay];
            const trace=fill(line,{gift:gifts[t.cross][0]}).text;
            const ending=visitor?fill('引来了{guest}',{guest:guests[visitor]}).text:tr('引来了谁？');
            card.append(el('small','',[tr('另一封信'),trace,ending].join(' · ')));
        }
        if(!visitor){
            const board=openTrailClues({get,el,row,button,act,sheet,placeButton});
            sheet.append(card);
            return board;
        }else{
            const who=i=>guests[guesses[i]]||'没猜';
            sheet.append(card,print(fill('来了！是{guest} · 我猜{mine}，TA 猜{other}',{
                guest:guests[visitor],mine:who(seat),other:who(1-seat),
            }).text,'roam-thought'));
            if(peer)sheet.append(row(speak('why',askFriend(t,seat))));
            if(r.finish){
                sheet.append(print(tr(story.why),'roam-letter'));
                if(peer)sheet.append(row(speak('after',story.after)),row(button('date-again',tr('带着今天的故事再约'),()=>show('promise'),'gold')));
            }else{
                const line=guestWords(visitor);
                if(peer)sheet.append(row(speak('guest',line)));else sheet.append(print(tr(line[1])));
                sheet.append(row(placeButton('trail',t.id,'回到现场')));
            }
        }
    }
    function footprint(r){
        const t=r.kept;if(!t)return;
        const where=roamPlaces[t.id].name;
        sheet.append(el('small','roam-past',fill('还记得{place}的{guest}吗？你们那次的信里有{gift}，回信还能引来谁？',{
            place:where,guest:guests[t.kind],gift:gifts[t.gift][0],
        }).text));
    }
    return {pick,trail,footprint};
}
