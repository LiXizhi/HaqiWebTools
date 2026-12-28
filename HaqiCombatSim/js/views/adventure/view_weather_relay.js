import {el,button} from './primitives.js';
import {habitats,wildDay} from '../../wildlife_core.js';
import {parcel,relayAction,currents,cargoEffect,forecast} from '../../weather_relay_core.js';
import {trailName,fronts} from '../../weather_trails_core.js';
import {drawRelayMark} from '../../adventure/renderer/relay_art.js';

export function badge(r,size){
    const canvas=el('canvas','');
    canvas.width=canvas.height=2*size;
    const ctx=canvas.getContext('2d');
    ctx.scale(2,2);
    drawRelayMark(ctx,{...r,size,star:r.star??r.bright,now:0});
    return canvas;
}
const where=id=>habitats[id].name;
const next=r=>r.bright||r.stage===3?' · 过谷再多 1 点体力':'';
export function passage(r,day){
    const when=day-r.day===1?'昨天':(day-r.day)+' 天前';
    return el('div','river-story',
        el('b','',where(r.from)+' · '+fronts[r.fromType].land+' '+r.stage+'/3'),
        el('span','',when+'你选了「'+relayAction[r.mode]+'」。'+cargoEffect[r.mode]+next(r)+'。'),
        el('small','',r.hops>1?'从'+where(r.root)+'出发，已传到第 '+r.hops+' 站。':'这是它离开家后的第一站。'));
}
export function predictions(save,r,guide){
    const box=el('div','river-futures',el('b','','明天，哪儿会有动静？'));
    for(const mode of guide?['bank','deep','guide']:['bank','deep']){
        const p=forecast(save,r,mode);
        if(!p)return el('small','','还有许多来物在等你。这次只修这里，手帐里能看到各处的消息。');
        box.append(el('div','river-plan',el('span','',relayAction[mode]),el('strong','',p.cargo+' → '+p.place)));
    }
    return box;
}
export function sentLine(save,page){
    const to=page.to;
    if(to==null)return el('small','','别处已有来物在路上，可以在手帐里追过去。');
    const item=currents(save)[to];
    return el('div','river-sent',badge(item,42),el('div','',
        el('b','',parcel(item)+' → '+where(to)),
        el('span','','明天，去那里接住它。'+(item.bright||item.stage===3?'多带 1 点体力。':''))));
}
function card(key,label,fn,picture){
    const b=button([picture,label],fn,'wild-stop');
    b.dataset.weather=key;
    return b;
}
export function relayJournal(body,save,send){
    const day=wildDay(Date.now()),entries=Object.entries(currents(save));
    const album=Object.entries(save.wildlife?.weather?.keepsakes||{});
    if(!entries.length&&!album.length)return;
    const road=el('div','river-shelf');
    const ready=([id,r])=>r.day<day&&habitats[id].zone===save.zone;
    entries.sort((a,b)=>Number(ready(b))-Number(ready(a))||b[1].hops-a[1].hops||a[1].day-b[1].day);
    for(const entry of entries){
        const [id,r]=entry;
        const tip=ready(entry)?'追过去':r.day>=day?'明天抵达':habitats[id].zone==='camp'?'在魔法营地':'在哈奇岛';
        const label=el('div','',el('b','',where(r.from)+' → '+where(id)),
            el('span','',parcel(r)+' · '+tip+' · 第 '+r.hops+' 站'));
        const item=card('trace-'+id,label,()=>send('trace',Number(id)),badge(r,46));
        item.disabled=!ready(entry);
        road.append(item);
    }
    body.append(el('b','road-head','在路上 · '+entries.length+' 件'),road);
    if(album.length){
        const book=el('details','river-album',el('summary','','远方的珍藏 · '+album.length+'/27'));
        book.append(el('p','','两地的天气与当时的选择，合在一起才有这张画。相同的奇景留第一张，带星的优先。'));
        for(const [key,r] of album.reverse()){
            const label=el('div','',el('b','',trailName(r)+(r.relay.star?' · 带星':'')),
                el('span','',where(r.relay.from)+' → '+where(r.id)));
            book.append(card('keepsake-'+key,label,()=>send('keepsake',key),badge(r.relay,50)));
        }
        body.append(book);
    }
    body.append(el('b','road-head','各地最后一次发现'));
}
