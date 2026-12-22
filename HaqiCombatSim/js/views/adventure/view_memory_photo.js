import {tr} from '../../locale_runtime.js';
import {partySky} from './view_party_sky.js';

const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const pct=(value,span=600)=>100*value/span+'%';
const ns='http://www.w3.org/2000/svg';
let serial=0;

function element(tag,cls) {
    const node=document.createElement(tag);
    node.className=cls;
    return node;
}

function overlay(height) {
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox',`0 0 600 ${height}`);
    svg.setAttribute('aria-hidden','true');
    svg.classList.add('memory-pier');
    const id='memory-pier-'+serial+++'-';
    svg.innerHTML=`
        <defs>
            <linearGradient id="@wood" x2="0" y2="1">
                <stop stop-color="#ffc584"/><stop offset=".14" stop-color="#c3755b"/>
                <stop offset=".54" stop-color="#783452"/><stop offset="1" stop-color="#361c41"/>
            </linearGradient>
            <radialGradient id="@pool">
                <stop stop-color="#ffefad" stop-opacity=".85"/><stop offset="1" stop-color="#ffbb67" stop-opacity="0"/>
            </radialGradient>
            <g id="@post">
                <rect x="-8" y="0" width="16" height="61" rx="3" fill="#5c3447" stroke="#482237" stroke-width="3"/>
                <path d="M-4 0V56" stroke="#b66b55" stroke-width="4"/>
                <path d="M-9 12H9M-9 16H9" stroke="#ffba71" stroke-width="3"/>
                <circle r="29" fill="url(#@pool)"/>
                <circle r="8" fill="#fff3a6" stroke="#e78943" stroke-width="2"/>
                <circle cx="-2" cy="-3" r="3.5" fill="#fff"/>
            </g>
            <path id="@glint" d="M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9" fill="#ffffb8"/>
            <g id="@inlay" fill="none" stroke="#ffe8a0" stroke-width="1.8">
                <path d="M5 81V31Q31 31 31 5H108M11 46V11H46"/>
                <path d="M11 1L19 11L11 21L3 11Z" fill="#edaa45"/>
                <circle cx="11" cy="11" r="2.5" fill="#fff"/>
                <use href="#@glint" transform="translate(34 34)scale(.8)"/>
            </g>
        </defs>
        <g fill="none">
            <path d="M0 267Q70 337 160 294Q213 325 300 321Q387 325 440 294Q530 337 600 267" stroke="#72334a" stroke-width="7"/>
            <path d="M0 265Q70 335 160 292Q213 323 300 319Q387 323 440 292Q530 335 600 265" stroke="#ffdc8b" stroke-width="4"/>
        </g>
        ${[13,160,440,587].map((x,i)=>`<use href="#@post" x="${x}" y="${i%3?277:255}"/>`).join('')}
        <path d="M0 315Q300 338 600 315V${height}H0Z" fill="url(#@wood)" stroke="#532941" stroke-width="4"/>
        ${repeat(12,i=>`<path d="M${i*55} 322L${(i-6)*128+332} ${height}" stroke="#542441" opacity=".53" stroke-width="3"/>`)}
        ${[315,336,364,401,452,518].map(y=>`<path d="M0 ${y}Q300 ${y+23} 600 ${y}" fill="none" stroke="#ffca82" stroke-width="2"/>
            <path d="M0 ${y+4}Q300 ${y+27} 600 ${y+4}" fill="none" stroke="#512041" stroke-width="2"/>`).join('')}
        <ellipse cx="300" cy="346" rx="257" ry="58" fill="url(#@pool)" opacity=".52"/>
        ${repeat(20,i=>`<use href="#@glint" transform="translate(${(31+173*i)%600} ${216+(i*19)%135})scale(${.4+i%4*.19})"/>`)}
        <use href="#@inlay"/><use href="#@inlay" transform="translate(600 0)scale(-1 1)"/>
    `.replaceAll('@',id);
    return svg;
}

// Paint the already-loaded outfit synchronously when reopening a photo. A late
// atlas can only update its own canvas. No animation loop or shared DOM state.
async function portrait(node,look,assets) {
    const hero=assets?.hero;
    const size=288;
    const canvas=element('canvas','memory-actor');
    canvas.width=canvas.height=size;
    const c=canvas.getContext('2d');
    const draw=(appearance,prepared=false)=>{
        c.clearRect(0,0,size,size);
        const result=hero.draw(c,appearance,{facing:0,portraitFrame:{w:size,h:size,padding:0},reducedMotion:true});
        // Older character atlases can show the original sprite even before
        // the selected outfit is ready. Wait for the outfit in this case.
        if (!result?.ready || (!prepared && result.split===false)) return false;
        node.replaceChildren(canvas);
        return true;
    };
    if (hero && c) {
        try {
            const appearance=hero.appearance(look,{mounted:false});
            if (draw(appearance)) return;
            await hero.ensure(appearance);
            if (draw(appearance,true)) return;
        } catch { /* Try the base character if this cosmetic is unavailable. */ }
        try {
            const base=hero.appearance({appearance:look.appearance},{mounted:false});
            await hero.ensure(base);
            if (draw(base,true)) return;
        } catch { /* Older installations can use the original sprite sheet. */ }
    }
    if (c && assets?.tile && assets.images?.has('sprites')) {
        try {
            c.clearRect(0,0,size,size);
            assets.tile(c,'sprites',look.appearance==='girl'?12:8,0,0,size,size);
            node.replaceChildren(canvas);
        } catch { /* The illustrated placeholder remains visible offline. */ }
    }
}

const places={
    3:[92,232,499],
    4:[76,204,396,524],
    5:[63,178,300,422,537],
};

function seat(member,index,count,row,height,assets) {
    const booth=element('div','memory-seat');
    const person=element('div','memory-person');
    const label=element('span','memory-name');
    const name=element('bdi','');
    name.textContent=member.name||tr('队友');
    label.title=name.textContent;
    label.append(name);
    if (member.owner) booth.classList.add('memory-host');
    const x=row && count<5 ? (index+.5)*600/count : places[count][index];
    const feet=(row?522:358)-Math.round(Math.abs(x-300)/18);
    const size=height>408?(row?123:110):count===5?147:168;
    booth.style.left=pct(x);
    booth.style.top=pct(feet,height);
    booth.style.width=pct(size);
    label.style.maxWidth=pct(count===5?110:count===4?124:138,size);
    booth.append(person,label);
    return {booth,ready:portrait(person,member.look||{},assets)};
}

export function memoryPhoto({photo,assets}) {
    const frame=element('figure','memory-photo');
    frame.dataset.ready='false';
    const image=element('div','memory-print');
    const {members,home,theme}=photo;
    const twoRows=members.length>5;
    const height=twoRows?574:408;
    image.style.aspectRatio='600/'+height;
    const sky=partySky({party:{members,theme,phase:'won'},home});
    // Raise the island above the pier. Leave a gap between the inner pair
    // so the house and its decorations remain visible between their heads.
    sky.querySelector('.partner-garden-scene').setAttribute('transform',
        `translate(${members.length===3?261:members.length===5?155:196} 174)scale(.35)`);
    image.append(sky,overlay(height));
    const rows=twoRows?[members.slice(0,members.length>>1),members.slice(members.length>>1)]:[members];
    const seats=rows.flatMap((group,row)=>group.map((m,i)=>seat(m,i,group.length,row,height,assets)));
    image.append(...seats.map(s=>s.booth));
    const caption=element('figcaption','memory-date');
    // The stored day already includes Beijing's offset, even abroad.
    const day=new Date(photo.day*86400000);
    if (Number.isFinite(day.getTime())) {
        const date=element('time','');
        date.dateTime=day.toISOString().slice(0,10);
        date.textContent=date.dateTime.replaceAll('-',' · ');
        caption.append(date);
    }
    frame.append(image,caption);
    if (photo.reunion) {
        const stamp=element('strong','ma-stamp');
        stamp.textContent=tr('如约重聚');
        frame.append(stamp);
    }
    Promise.allSettled(seats.map(s=>s.ready)).then(()=>{frame.dataset.ready='true';});
    return frame;
}
