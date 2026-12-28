import {gifts,ways,inWords,giftName,threadLabel,guests,askFriend} from '../../roam_gift_core.js';
import {giftWords,guestWords} from '../../roam_gift_words_core.js';
import {roamPlaces} from '../../roam_places_core.js';

export function giftViews({el,row,button,sheet,show,run,print,pair,placeButton,get}){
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
            note.textContent=chosen?(isWay?({light:'把光带到中间',sail:'顺风走到右端 ❷',listen:'循声走回左端 ❶'})[chosen]:'信里藏了'+title+'，TA 的回信能让它带路')
                +(name?' · 路名「'+name+'」':' · 可用引号给路取名'):'只送文字。也可以选一枚'+(isWay?'回应，改变会合的方式。':'信物，让明天多一条路。');
        }
        for(const key of [...Object.keys(options),'']){
            const value=options[key];
            const b=button((isWay?'way-':'gift-')+(key||'none'),value?el('span','',value[0],el('small','',value[1])):'只写字',()=>{
                manual=true;chosen=key;update();
            });
            b.dataset.mark=key;strip.append(b);
        }
        input.addEventListener('input',update);update();
        const hint=button('charm-hint','帮我写个开头',()=>{
            if(input.value.trim()){input.focus();return;}
            input.value=options[chosen||Object.keys(options)[0]][2];update();input.focus();
        });
        const hideHint=()=>{hint.hidden=!!input.value.trim();};
        input.addEventListener('input',hideHint);hint.addEventListener('click',hideHint);hideHint();
        return {strip,note,hint,update,chosen:()=>chosen||undefined};
    }
    function trail(r,seat,peer){
        const {route:t,visitor,sign,guesses}=r;
        const story=giftWords(t.gift,t.way),name=roamPlaces[t.id].name;
        const speak=(key,line)=>pair('memory-'+key,line,()=>run({type:'remember',key}));
        const title=(t.nickname?'「'+t.nickname+'」 · ':'')+threadLabel(t);
        const card=el('div','roam-diary',el('b','',title),el('small','',name+' · '+(t.from===seat?'你回信带来的路':'朋友回信带来的路')));
        if(t.cross){
            const token=gifts[t.cross][0];
            const trace={light:'灯光照亮了'+token,sail:'风把'+token+'送来',listen:token+'里响起了回声'}[t.crossWay];
            card.append(el('small','','另一封信 · '+trace+(visitor?'，引来了'+guests[visitor]+'。':'，引来了谁？')));
        }
        sheet.append(card);
        if(!visitor){
            sheet.append(print('你这边的踪迹 · '+sign.zh,'roam-thought'));
            if(peer)sheet.append(el('div','roam-questions',speak('trace',[sign.en,sign.zh]),speak('ask',['What did you notice? What makes you think so?','你注意到了什么？为什么这么想？'])));
            else sheet.append(print(sign.en));
            const vote=row();
            for(const kind of sign.options){
                const own=guesses[seat]===kind;
                vote.append(button('guess-'+kind,(own?'✓ ':'')+guests[kind],()=>run({type:'guess',kind},'visit'),own?'gold':''));
            }
            sheet.append(el('small','','猜猜谁来了？各自选，见到它才揭晓。也可以直接出发。'),vote,row(placeButton('trail',t.id,'去揭晓')));
        }else{
            const who=i=>guests[guesses[i]]||'没猜';
            sheet.append(print('来了！是'+guests[visitor]+' · 我猜'+who(seat)+'，TA 猜'+who(1-seat),'roam-thought'));
            if(peer)sheet.append(row(speak('why',askFriend(t,seat))));
            if(r.finish){
                sheet.append(print(story.why,'roam-letter'));
                if(peer)sheet.append(row(speak('after',story.after)),row(button('date-again','带着今天的故事再约',()=>show('promise'),'gold')));
            }else{
                const line=guestWords(visitor);
                if(peer)sheet.append(row(speak('guest',line)));else sheet.append(print(line[1]));
                sheet.append(row(placeButton('trail',t.id,'回到现场')));
            }
        }
    }
    function footprint(r){
        const t=r.kept;if(!t)return;
        const where=roamPlaces[t.id].name;
        sheet.append(el('small','roam-past','还记得'+where+'的'+guests[t.kind]+'吗？你们那次的信里有'+gifts[t.gift][0]+'，回信还能引来谁？'));
    }
    return {pick,trail,footprint};
}
