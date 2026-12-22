import {shipParts} from './view_ship_art.js';
import {sailboat} from './view_voyage_sky.js';
import {beaconArt,harborCrown} from './view_beacon_art.js';

// Every view, gift and ship needs its own paint namespace. Two identical sails
// can share a design but must be free to use different colours in the same SVG.
let serial=0;
function illustration(name,box,markup) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox',box);
    svg.setAttribute('aria-hidden','true');
    svg.classList.add(name);
    svg.innerHTML=markup.replaceAll('@','harbor-'+serial+++'-');
    return svg;
}

const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const mirror=draw=>repeat(2,i=>`<g transform="translate(${i*720} 0)scale(${i?-1:1} 1)">${draw(i)}</g>`);
const use=(name,x,y,k=1)=>`<use href="#@${name}" transform="translate(${x} ${y})scale(${k})"/>`;
function dye(name,...colors) {
    return `<linearGradient id="@${name}" x2=".1" y2="1">${colors.map((c,i)=>
        `<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
}

function gems() {
    return `${dye('gold','fffdb5','ffdf4e','ff9925','fff48a')}
        ${dye('glass','dafffd','79fff3','11bad3','4268cc')}
        ${dye('pink','fff2ca','ff8eb7','df4278','77449d')}
        <radialGradient id="@glow">
            <stop stop-color="#ffffde"/><stop offset=".32" stop-color="#ffe468" stop-opacity=".87"/>
            <stop offset="1" stop-color="#ff9930" stop-opacity="0"/>
        </radialGradient>
        <path id="@star" d="M0 -17L5 -6L17 -4L8 4L10 15L0 10L-10 15L-8 4L-17 -4L-5 -6Z"/>
        <path id="@twinkle" d="M0 -13Q2 -2 11 0Q2 2 0 13Q-2 2 -11 0Q-2 -2 0 -13" fill="#fffde3"/>`;
}

// The pieces are earned by the squad. Draw the same shell, bottle and lantern
// in the collection and on the exchange bridge.
function trinket(id) {
    const pearl=`<path d="M-35 14Q-49 2 -37 -9Q-37 -27 -22 -25Q-14 -41 0 -34Q14 -41 22 -25Q37 -27 37 -9Q49 2 35 14L6 27H-6Z"
            fill="url(#@pink)" stroke="#923359" stroke-width="3"/>
        <path d="M-34 -8Q-25 8 0 20L-20 -24L-7 2L0 -33L6 2L20 -24L12 9Q27 4 34 -8"
            fill="#ffd9bf" stroke="#ffefd0" stroke-width="3"/>
        <circle r="15" cy="7" stroke="#b15c89" stroke-width="3" fill="url(#@glass)"/>
        <path d="M-34 12Q0 27 34 12Q27 42 0 35Q-27 42 -34 12Z" fill="url(#@pink)" stroke="#9a3759" stroke-width="3"/>
        <path d="M-32 13Q0 28 32 13" stroke="#fffcd6" stroke-width="4" fill="none"/>
        <path d="M9 20C-6 17 -11 35 4 37Q12 38 16 30Q2 30 9 20" fill="#ffed64" stroke="#803359" stroke-width="2"/>
        ${use('twinkle',-6,1,.72)}${use('twinkle',21,-17,.6)}`;
    const bottle=`<g transform="rotate(17)" stroke="#263a70" stroke-width="3">
        <path d="M-11 -41H11L8 -26H-8Z" fill="#eaa155"/>
        <path d="M-13 -30H13L11 -15Q37 -6 30 22Q26 38 0 39Q-26 38 -30 22Q-37 -6 -11 -15Z" fill="url(#@glass)"/>
        <path d="M-28 4Q-22 -2 -4 7Q15 18 27 4Q31 32 1 34Q-28 34 -28 4" fill="#3255af" stroke="none"/>
        <path d="M-25 5Q-14 2 2 11Q18 19 26 6 M-21 -2L-16 -8" stroke="#eaffff" stroke-width="4" fill="none"/>
        <path d="M-16 -32H16V-24H-16Z" fill="url(#@gold)"/>
        <path d="M-10 -18Q4 -24 11 -16L26 -29L22 -19L37 -16L17 -12L30 1L13 -4L10 -13" fill="#fe5961" stroke="#ab3851"/>
        <use href="#@star" transform="translate(0 14)scale(.8)" fill="url(#@gold)" stroke="#fefdc7"/>
        </g>`;
    const lamp=`<g stroke="#523662" stroke-width="3">
        <path d="M-11 -25C-19 -46 19 -46 11 -25 M0 26V40" stroke-width="5" fill="none"/>
        <path d="M-18 -23H18Q44 0 18 25H-18Q-44 0 -18 -23" fill="#218b81"/>
        <path d="M-10 -24H10Q28 0 10 25H-10Q-28 0 -10 -24" fill="#cfff74"/>
        <circle r="32" fill="url(#@glow)" stroke="none"/>
        <path d="M-23 -20L-14 -29H14L23 -20Z M-22 23H22L15 31H-15Z M-6 39L0 32L6 39L0 45Z" fill="url(#@gold)"/>
        ${use('twinkle',0,1,1.35)}
        </g>${use('twinkle',-30,-18,.61)}${use('twinkle',29,17,.76)}`;
    const heart=`<path d="M0 33C-8 24 -44 6 -37 -18Q-25 -42 0 -20Q22 -44 36 -19C46 6 11 24 0 33Z"
        stroke="#ffdfac" stroke-width="4" fill="url(#@pink)"/>${use('twinkle',-17,-12,.7)}`;
    return [pearl,bottle,lamp][id]??heart;
}

export function harborGift(id) {
    return illustration('harbor-gift','-48 -48 96 96',`<defs>${gems()}</defs>${trinket(id)}`);
}

function ship(team,index,x,y,k,angle,lamps=[]) {
    // Distinguish each boat's set of paint ids, even for identical outfits.
    const parts=shipParts(team.gear,team.shine).map(part=>part.replaceAll('@','@s'+index+'-'));
    return `<g class="harbor-ship" data-side="${index}" transform="translate(${720*index} 0)scale(${index?-1:1} 1)">
        <ellipse cx="${x-12}" cy="${y+92*k}" rx="${145*k}" ry="11" fill="#201b5f" opacity=".48"/>
        ${sailboat(x,y,k,angle,{boost:0,parts},lamps.length,lamps.filter(Boolean).length)}
    </g>`;
}

const haze=`<path id="@cloud" d="M-108 0Q-87 -20 -63 -13Q-29 -75 7 -34Q41 -51 53 -16Q82 -18 104 0Z" fill="url(#@fog)"/>`;
const waters={
    port:['6854b7','ef6d8c','ffc75c','fff3a9','74ecde','278cb2','21408a'],
    visit:['413395','a24abe','ff7c99','ffc56b','ffa595','7c6cbc','322982'],
    storm:['140d3e','282572','446bc1','52f3ec','30c3eb','1660af','170d55'],
    won:['28247a','5963db','6adffd','fcffb7','62dfeb','2577c6','392687'],
};
function background(tone) {
    const colors=waters[tone];
    return `<defs>
        ${gems()}
        ${dye('sky',...colors.slice(0,4))}
        ${dye('sea',...colors.slice(4))}
        ${dye('silk','fffbd9','ffe08a','ffb239','ff6741')}
        ${dye('wood','fe9b3a','cd5352','41276d')}
        ${dye('fog',...(tone==='storm'?['477bc9','22529d','292469']:['fff6c6','ffbad3','ad65b4']))}
        <g id="@lamp">
            <circle r="34" fill="url(#@glow)"/>
            <circle r="20" fill="#ffb120" stroke="#fff898" stroke-width="3"/>
            <use href="#@star" fill="#fff9d4"/>
        </g>
        <circle id="@dark" r="18" fill="#28215b" stroke="#8fd6ff" stroke-width="4"/>
        ${haze}
    </defs>
    <path fill="url(#@sky)" d="M0 0H720V177H0Z"/>
    <g class="tide-glint">${repeat(17,i=>use('twinkle',(167*i+22)%710,(139*i+31)%148,.2+i%4*.13))}</g>
    <path fill="url(#@sea)" d="M0 176H720V330H0Z"/>
    <path d="M0 177H720" stroke="#feedd9" stroke-width="3" opacity=".76"/>
    <g opacity=".42">
        ${use('cloud',68,99,1.6)}${use('cloud',226,121,.98)}${use('cloud',517,97,1.33)}${use('cloud',707,70,1.6)}
    </g>
    <g stroke="#defdff" opacity=".41">
        ${repeat(27,i=>`<path stroke-width="${2+i%3}" d="M${(179*i+33)%723-19} ${(71*i+29)%141+184}h${10+i%4*11}"/>`)}
    </g>`;
}

function islet() {
    return `<path fill="#613372" d="M-40 174L-36 103L-24 81H24L36 103L40 174Z" stroke="#442261" stroke-width="4"/>
        <path fill="#ffedc7" d="M-35 168L-28 97H28L35 168ZM-26 83V52H26V83Z"/>
        <path fill="#ec4b50" d="M-29 102L29 94L31 113L-31 125ZM-33 142L33 128L35 148L-35 163Z"/>
        <path fill="#63236b" opacity=".42" d="M-20 99L-10 167H-37L-27 99Z"/>
        <path fill="#432560" d="M-16 174V153Q-2 130 13 153V174Z M-8 115V105Q-1 94 5 105V115Z"/>
        <path fill="#ffdd5f" d="M-8 174V154Q-2 143 6 154V174Z"/>
        <g stroke="#412461" stroke-width="5">
            <path d="M0 58V16M-23 82V51H23V82Z" fill="#fff4a9"/>
            <path d="M-31 55Q-25 36 -1 32Q26 36 31 55Z M-35 78H35L30 93H-30Z" fill="#ff5250"/>
            <path d="M-23 87H23M-10 54V78M10 55V78" stroke-width="3"/>
        </g>
        <path fill="#fd426a" stroke="#793048" stroke-width="2" d="M2 15Q18 17 39 26L24 28L31 35L2 28Z"/>
        <g class="tide-glint">
            <path d="M0 65L-176 45L-136 87Z M0 65L150 31L140 67Z" fill="#fff2ae" opacity=".46"/>
            <circle cy="66" r="66" fill="url(#@glow)"/>${use('twinkle',0,65,1.12)}
        </g>
        <path fill="#392766" d="M-77 177L-56 157L-36 149L-18 168L9 156L22 166L40 149L74 175Z"/>`;
}

function sunset(paired,beacon) {
    const village=`<path fill="#985085" d="M-5 165V54L44 103L61 89L115 128L158 100L231 164L306 157L312 176H-5Z"/>
        <path fill="#58357e" d="M-5 175V82L43 138L84 124L114 159L186 121L230 172Z"/>
        ${repeat(4,i=>`<g transform="translate(${8+39*i} 175)scale(${1-i*.13})">
            <path d="M-24 0V-41L0 -64L24 -41V0Z" fill="#413468" stroke="#5c214b" stroke-width="3"/>
            <path d="M-30 -39L-4 -69L31 -39L13 -41L0 -56L-19 -39Z" fill="#ff7856" stroke="#763158" stroke-width="3"/>
            <path d="M-15 -18V-31H-8V-18ZM8 -17V-31H15V-17Z" fill="#ffdd6b"/>
        </g>`)}
        <path d="M-10 164H151L198 179H-10Z" fill="#242952"/>`;
    return `<g transform="translate(${paired?302:228} 94)">
        <circle r="171" fill="url(#@glow)"/>
        <g fill="#ffe198" opacity=".34">${repeat(13,i=>`<path transform="rotate(${i*27.7})" d="M0 0L-16 -126L29 -187Z"/>`)}</g>
        <circle r="54" fill="none" stroke="#ffef95" stroke-width="2"/>
        <circle r="47" fill="#fffbc5"/>
    </g>
    <g stroke="#894267" stroke-width="3.2" fill="none">
        <path d="M164 65Q175 60 180 76Q187 63 199 66M227 45Q235 43 241 53Q242 44 253 42M498 77Q506 72 514 83Q516 77 523 74"/>
    </g>
    ${mirror(i=>`<g transform="scale(${1-i*.17} 1)">${village}</g>
        <path d="M247 170L274 138V168L295 168L287 176H247L237 170Z" fill="#913f78"/>
        <path d="M254 164L271 140V162Z M278 147L288 164H278Z" fill="#ffedc1"/>`)}
    <g transform="translate(${paired?360:559} 0)scale(.9 1)">${islet()}${beacon?harborCrown():''}</g>
    <g fill="#fff3ab" opacity=".69" class="tide-glint">
        ${repeat(12,i=>`<path d="M${300+(i*43)%88} ${184+i*13}h${19+i%3*19}l6 5h${-25-i%3*19}Z"/>`)}
    </g>`;
}

function pier() {
    return mirror(()=>`<path d="M-6 259L179 311L211 337H-6Z" fill="#342252"/>
        <path d="M-6 266L180 316L186 324L-6 277Z" fill="#99526a"/>
        <path d="M0 259L178 309" stroke="#ffb858" stroke-width="4"/>
        <path d="M6 285V219H26V298ZM119 310V282H136V315Z" fill="#342252" stroke="#2f1e48" stroke-width="4"/>
        <path d="M16 251Q72 301 125 283" stroke="#392351" stroke-width="7" fill="none"/>
        <path d="M9 225H24M9 235H24M121 287H135" stroke="#ffc169" stroke-width="4"/>
        <g transform="translate(-23 0)">
        <path d="M24 220V190H54V220Z" fill="url(#@gold)" stroke="#271240" stroke-width="4"/>
        <path d="M20 191L39 173L59 191Z" fill="#43235a"/>
        <circle cx="39" cy="205" r="41" fill="url(#@glow)"/>
        ${use('twinkle',39,205,.72)}</g>`);
}

function welcome(gift) {
    return `<path d="M218 231Q360 315 502 231" fill="none" stroke="#302c81" stroke-width="13"/>
        <path d="M218 231Q360 315 502 231" fill="none" stroke="#ffc048" stroke-width="7"/>
        <path d="M218 231Q360 315 502 231" fill="none" stroke="#fffacc" stroke-width="5" stroke-dasharray="4 10" class="tide-beam"/>
        <g transform="translate(360 229)"><g class="tide-bob">
            <circle r="83" fill="url(#@glow)"/>
            <circle r="41" fill="#532a84" stroke="url(#@gold)" stroke-width="4"/>
            <g transform="scale(.76)">${trinket(gift)}</g>
            ${use('twinkle',-37,22,.95)}${use('twinkle',34,-23,.77)}
        </g></g>`;
}

function fireworks() {
    return mirror(i=>`<g transform="translate(${i?166:187} ${i?89:76})">
        <g class="tide-burst" style="animation-delay:-${i*1.25}s">
            <circle r="67" fill="url(#@glow)" opacity=".72"/>
            ${repeat(14,j=>`<g transform="rotate(${j*360/14})">
                <path d="M0 -17L-3 -64L3 -66Z" fill="${j%2?'#fff4bf':i?'#65ffdd':'#ff8e99'}"/>
                <circle cy="-74" r="4" fill="#fffb86"/>
            </g>`)}
        </g>
    </g>`);
}

function whale(awake) {
    return `<g transform="translate(357 ${awake?107:133})rotate(${awake?-10:0})scale(${awake?1.02:.66})">
        <g class="tide-bob">
            <path d="M-34 20Q-38 65 -65 67Q-51 48 -64 14Z" stroke="#5a285a" stroke-width="4" fill="#db642c"/>
            <path d="M-119 11C-135 -56 -44 -88 14 -41Q45 -16 67 -14Q86 -12 93 -30Q50 -35 57 -75Q66 -65 85 -65Q109 -65 114 -44Q128 -63 154 -57Q150 -26 118 -24C103 50 -86 104 -119 11Z"
                stroke="#592359" stroke-width="5" fill="url(#@gold)"/>
            <path d="M-106 -20Q-89 -47 -47 -50Q-85 -41 -91 -23Z M60 -68L94 -53L82 -48Z" fill="#ffffed"/>
            <path d="M-114 17Q-72 41 -26 16T99 2C60 44 -76 86 -114 17" fill="#fffcdc"/>
            <path d="M-70 33L-62 44M-47 30L-33 45M-23 24L-10 41" stroke="#ffb058" stroke-width="3"/>
            <path d="M-111 12Q-91 22 -88 7" stroke="#5d285e" stroke-width="4" fill="none"/>
            ${awake?`<ellipse cx="-71" cy="-3" rx="10.5" ry="13" fill="#311e5d"/>
                <circle cx="-75" cy="-7" r="4.5" fill="white"/><circle cx="-68" cy="3" r="2.7" fill="#79e6fe"/>`:
        '<path d="M-85 -4Q-70 14 -59 -6" stroke="#532559" stroke-width="5" fill="none"/>'}
            <ellipse cx="-52" cy="12" rx="10" ry="6" fill="#ff8b77"/>
            <path d="M-22 -53L-34 -81L-14 -74L-2 -92L4 -69L24 -73L8 -45Z" fill="url(#@glass)" stroke="#4b306b" stroke-width="4"/>
            ${use('twinkle',-4,-64,.82)}
            <g class="tide-fin">
                <path d="M-8 21Q7 61 58 50Q35 41 25 6Q21 -5 9 1" fill="url(#@gold)" stroke="#713053" stroke-width="4"/>
                <path d="M5 27L34 44L21 31Z" fill="#ff9040"/>
            </g>
            <use href="#@star" transform="translate(-16 -20)rotate(14)scale(.84)" fill="#fff7a7" stroke="#be611a" stroke-width="2"/>
            ${use('twinkle',16,-12,.7)}${use('twinkle',42,-3,.54)}
        </g>
    </g>`;
}

function tower(i,lights) {
    const ready=lights.length>0 && lights.every(Boolean);
    const lamps=lights.map((lit,j)=>use(lit?'lamp':'dark',j*16-8*(lights.length-1),48,.34)).join('');
    return `<g transform="translate(282 210)">
        <path d="M-13 54L-16 -4H16L13 54L31 64L20 72H-20L-31 64Z" fill="url(#@glass)" stroke="#24205e" stroke-width="5"/>
        <path d="M0 21V50M-22 62H22" stroke="#ffe379" stroke-width="5"/>
        <circle r="${ready?80:49}" fill="url(#@glow)" opacity="${ready?1:.32}"/>
        <path d="M0 -41L24 -4L0 31L-24 -4Z" fill="url(#@${ready?'gold':i?'pink':'glass'})" stroke="#fff19e" stroke-width="4"/>
        ${use('twinkle',0,-4,ready?1.8:.95)}
        ${lamps?`<rect x="-36" y="36" rx="11" width="72" height="23" fill="#30275a" stroke="#82e1ff" stroke-width="2"/>${lamps}`:''}
    </g>`;
}

function storm(phase,progress,lights) {
    const bright=phase==='light';
    const colors=bright?['#976af2','#ff9e96','#fced98']:phase==='match'?['#5346ec','#ab95ff','#d0e8ff']:['#1c53bb','#19d9ef','#acfff9'];
    return `<g transform="translate(360 126)">
        <circle r="117" fill="#19103e" stroke="${colors[1]}" stroke-width="2"/>
        <g class="tide-swirl">
            ${repeat(6,i=>`<g transform="rotate(${i*60})">
                <path d="M-16 -37Q147 -62 47 -144Q184 -88 79 11Q69 -56 -16 -37" fill="${colors[0]}"/>
                <path d="M-19 -44Q119 -75 66 -128Q153 -66 -19 -44" fill="${colors[1]}"/>
                <path d="M1 -54Q85 -74 69 -103Q106 -68 1 -54" fill="${colors[2]}"/>
                <circle cx="30" cy="-144" r="4" fill="${colors[2]}"/>
            </g>`)}
        </g>
        <circle r="88" fill="none" stroke="#9ad9ee" stroke-width="4" stroke-dasharray="1 13"/>
        <circle r="88" fill="none" stroke="#ffef81" stroke-width="6" transform="rotate(-90)" pathLength="100"
            stroke-dasharray="${100*progress} 100"/>
    </g>
    ${mirror(i=>`<path fill="#b0fbff" opacity=".84" d="M186 33L144 90L168 89L135 147L193 77L165 81Z"/>
        ${tower(i,lights[i]||[])}
        <path d="M282 190Q271 132 344 130" fill="none" stroke="#fff79d" stroke-width="5" stroke-dasharray="5 13" opacity="${.16+.84*progress}" class="tide-beam"/>`)}
    ${whale(false)}`;
}

function surf() {
    return mirror(i=>`<path d="M0 281Q79 328 148 289Q224 254 289 292Q260 283 260 309Q285 291 360 311V332H-12Z" fill="#65f4fd" opacity=".76"/>
        <path d="M40 303Q95 321 155 295Q208 271 252 288Q216 284 213 303Q184 293 105 324Z M257 312Q285 289 322 308L297 303L279 318Z" fill="#d1ffff"/>
        ${repeat(5,j=>use('twinkle',29+67*j,285+(j*13+i*7)%31,.4+j%2*.5))}`);
}

function guidingLights(mine,step) {
    const done=step===3;
    const scale=[.62,.75,.9,1][step];
    const x=[590,510,430,353][step];
    const buoys=repeat(3,i=>{
        const lit=i<step;
        return `<g transform="translate(${563-i*123} ${i===1?262:231})">
            <ellipse rx="52" ry="10" fill="#2c3873" opacity=".59"/>
            <path d="M-33 -10H33L20 3H-20Z" fill="url(#@silk)" stroke="#503270" stroke-width="4"/>
            ${lit?'<circle cy="-31" r="57" fill="url(#@glow)"/>':''}
            ${use(lit?'lamp':'dark',0,-30,1.23)}
            ${lit?use('twinkle',20,-52,.9):''}
        </g>`;
    });
    return background(done?'won':'visit')+sunset(true,true)+(done?fireworks():'')+
        `<path d="M660 197Q569 181 491 235T303 207L193 230" fill="none" stroke="#ffefa0"
            stroke-width="6" stroke-dasharray="2 16" stroke-linecap="round" class="tide-beam"/>
        <g transform="translate(${x} 110) scale(${scale}) translate(-357 -107)">${whale(true)}</g>`+
        ship(mine,0,153,211,.81,-6,[])+buoys+surf();
}

function shoreSignals(cheer) {
    const heart=`<path d="M0 21C-49 -10 -9 -35 0 -13C12 -36 47 -11 0 21Z" fill="url(#@pink)"
        stroke="#fff3a6" stroke-width="3"/>`;
    const star='<use href="#@star" fill="url(#@gold)" stroke="#fffeda" stroke-width="3"/>';
    return mirror(()=>`<path d="M82 151Q142 26 262 70" stroke="#ffe6a7" stroke-dasharray="2 12"
        stroke-linecap="round" stroke-width="4" fill="none" class="tide-beam"/>
        ${repeat(3,i=>`<g transform="translate(${[101,166,228][i]} ${[112,70,63][i]}) scale(${i===1?1:.63})">
            <g class="hw-spark">
                <circle r="42" fill="url(#@glow)"/>${cheer===2?star:heart}${use('twinkle',-19,-14,.85)}
            </g></g>`)}`);
}

export function harborSky({mine,other,phase='port',progress=0,gift=-1,lights=[],build,sailed,beacon,past,trail,cheer}) {
    if (phase==='meeting' && trail!==undefined) {
        const svg=illustration('harbor-sky','0 0 720 330',guidingLights(mine,trail));
        svg.dataset.phase=phase;
        return svg;
    }
    if (phase==='alliance' && build) {
        const coast=past?repeat(Math.min(past.lights,2),j=>
            `<g transform="translate(${j?660:60} 93)scale(.54)">${islet()}${past.escorts>j?harborCrown():''}</g>`):'';
        const art=background(build.every(Boolean)?'won':'visit')+beaconArt(build,sailed,coast);
        const svg=illustration('harbor-sky','0 0 720 330',art);
        svg.dataset.phase=phase;
        return svg;
    }
    const paired=!!other;
    const stormy=['signal','match','light'].includes(phase),won=phase==='won';
    const visit=phase==='visit' && paired;
    const tone=stormy?'storm':won?'won':visit?'visit':'port';
    const level=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0;
    const lamps=phase==='light'||won?lights:[];
    const horizon=stormy?storm(phase,level,lamps):won?fireworks()+whale(true):sunset(paired,beacon);
    const x=stormy?161:won?179:paired?204:348;
    const y=stormy?205:won?209:paired?196:172;
    const k=stormy?0.62:won?0.68:paired?0.77:1.25;
    const angle=stormy?-10:won?-6:-2;
    const ships=ship(mine,0,x,y,k,angle,lamps[0])+(paired?ship(other,1,x,y,k,angle,lamps[1]):'');
    const scene=background(tone)+horizon+ships+(stormy||won?surf():pier())+(visit?welcome(gift):'')+
        (stormy && cheer?shoreSignals(cheer):'');
    const svg=illustration('harbor-sky','0 0 720 330',scene);
    svg.dataset.phase=phase;
    return svg;
}
