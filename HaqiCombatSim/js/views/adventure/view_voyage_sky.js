import {shipParts} from './view_ship_art.js';
export {shipIcon} from './view_ship_art.js';

// Each voyage is a self-contained illustration. Scope all paint servers and
// symbols to this instance so two open panels never resolve each other's art.
let serial=0;
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const palettes={
    dock:['392a80','ac538e','ffb16f','fff7a8','9a82d2'],
    port:['504290','c56a9b','ff9564','ffdb84','fed9c0'],
    signal:['101640','1c3d86','1c91bd','9de7e5','3764bb'],
    storm:['140d35','442382','753eaf','ee72ae','3a236e'],
    charge:['121740','16457a','327ba1','a9faf2','5f7ec1'],
    won:['259ad6','70dbee','fffcba','ffc17b','f99389'],
};

function ribbon(id,colors) {
    return `<linearGradient id="@${id}" x2=".14" y2="1">${colors.map((c,i)=>
        `<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
}

function defs(phase,route) {
    const ice=['131441','323c96','11b2cc','82ffde','9bf4f8'];
    const fire=['491f58','bc315b','ff6929','ffd251','ff9356'];
    return `<defs>
        ${ribbon('sky',route===1?ice:route===2?fire:palettes[phase])}
        ${route===1?ribbon('glacier',['defff8','54dff6','3d76e2','30226c'])+ribbon('aurora',['164187','199aaa','49ffcb','b1ffad']):''}
        ${route===2?ribbon('magma',['ffad25','ffec89','ff541f','c92245']):''}
        ${ribbon('gold',['ffffcd','ffde6c','f79722','ffdf78'])}
        ${ribbon('silk',['fffed9','ffeb7d','ffba39','ef702d'])}
        ${ribbon('wood',['f57a42','a53a4c','432952'])}
        ${ribbon('cloud',['fffde1','ffc8ab','c593c8','8861b7'])}
        ${ribbon('mist',['91eafa','7684da','4946a1','352d67'])}
        ${ribbon('glass',['d4fffa','50fff1','0089c8','333694'])}
        ${ribbon('back',['b4fcff','42d7ff','197ce9','4145b4','6356b8'])}
        ${ribbon('cream',['e6fffe','abedff','6ec0e8'])}
        <radialGradient id="@glow"><stop stop-color="#fffdc7"/>
            <stop offset=".32" stop-color="#ffd970" stop-opacity=".8"/>
            <stop offset="1" stop-color="#ff992d" stop-opacity="0"/></radialGradient>
        <radialGradient id="@haze"><stop stop-color="white"/>
            <stop offset=".34" stop-color="#52fff7" stop-opacity=".6"/>
            <stop offset="1" stop-color="#498dff" stop-opacity="0"/></radialGradient>
        <path id="@star" d="M0 -16L5 -5L17 -4L8 4L10 16L0 10L-10 16L-8 4L-17 -4L-5 -5Z"/>
        <path id="@twinkle" d="M0 -13Q1 -2 10 0Q1 2 0 13Q-1 2 -10 0Q-1 -2 0 -13Z" fill="#ffffe8"/>
        <g id="@lamp">
            <circle r="39" fill="url(#@glow)"/>
            <circle r="18" fill="#fffcc5" stroke="#fff8a8" stroke-width="1.5"/>
            <use href="#@star" fill="url(#@gold)" stroke="#df6e18" stroke-width="1.6"/>
            <path d="M0 0V-12L-4 -3L-12 -2Z" fill="#fff"/>
        </g>
        <g id="@dark">
            <circle r="18" fill="#1c225c" stroke="#91b1da" stroke-width="2.4"/>
            <use href="#@star" fill="#46609d" stroke="#7792d1" stroke-width="1.8"/>
        </g>
        <g id="@bank">
            <path d="M-10 45Q-4 7 53 14C53 -34 141 -53 158 -8Q193 -24 214 12Q277 -1 286 55V130H-10Z"/>
            <path d="M39 18L56 17Q67 -24 122 -29Q68 -37 51 12Z M153 -9Q170 -17 196 -6Q185 -17 158 -12Z"
                fill="white" opacity=".52"/>
        </g>
    </defs>`;
}

function clouds(light=false) {
    return `<g fill="url(#@${light?'cloud':'mist'})">
        <use href="#@bank" transform="translate(379 185)scale(1.2 1)" opacity=".78"/>
        <use href="#@bank" transform="translate(-33 189)scale(1.9 .65)" opacity=".73"/>
        <use href="#@bank" transform="translate(153 209)scale(1.18 .62)"/>
        <use href="#@bank" transform="translate(-66 211)"/>
        <use href="#@bank" transform="translate(396 235)"/>
        <use href="#@bank" transform="translate(91 250)scale(1.27 .88)"/>
    </g>`;
}
function sky() {
    const stars=repeat(38,i=>`<circle cx="${(i*103+33)%600}" cy="${3+(i*i*21+56)%183}" r="${i%3*.54+.75}"/>`);
    const sparks=repeat(16,i=>`<use href="#@twinkle" transform="translate(${(i*167+79)%586} ${(i*i*23+99)%222+18})scale(${.22+(i%4)*.15})"/>`);
    return `<path fill="url(#@sky)" d="M0 0H600V260H0Z"/>
        <g fill="#fff" opacity=".83">${stars}</g><g class="voy-pulse">${sparks}</g>`;
}

function sunlight(x,y,s) {
    return `<g transform="translate(${x} ${y})scale(${s})">
        <g fill="#ffef9e" opacity=".28">${repeat(16,i=>`<path transform="rotate(${i*22.5})" d="M0 0L-22 -235L42 -190Z"/>`)}</g>
        <circle r="165" fill="url(#@glow)"/><circle r="48" fill="#fffed4" stroke="#fff2a0" stroke-width="5"/>
        <circle r="55" fill="none" stroke="#fff9b7" opacity=".54"/>
    </g>`;
}

export function sailboat(x,y,size,angle,{boost,parts},lamps,lit) {
    const [fabric,hull,bow,wake]=parts;
    const windows=lamps?repeat(lamps,i=>`<use href="#@${i<lit?'lamp':'dark'}"
        transform="translate(${(i-(lamps-1)*.5)*28} 54)scale(.56)"/>`):
        `<path d="M-66 47Q-18 68 67 45" fill="none" stroke="#ffe089" stroke-width="2.6"/>
        ${repeat(3,i=>`<circle cx="${(i-1)*33}" cy="${i===1?56:53}" r="6.6" fill="url(#@glass)" stroke="#ffdb76" stroke-width="2.6"/>`)}`;
    const wings=boost?`<path d="M-63 42Q-78 9 -126 18L-149 4Q-148 22 -126 31L-141 29Q-132 46 -110 43Q-114 56 -66 51Z"
        fill="url(#@cream)" stroke="#663774" stroke-width="3"/>
        <path d="M-64 44Q-98 26 -124 27Q-96 43 -65 49Z" fill="#669bea"/>`:'';
    return `<g transform="translate(${x} ${y})rotate(${angle})scale(${size})">
        <g class="voy-sail">
            ${wake}
            <path d="M-10 -70L-105 33M85 21L-10 -70L-10 49M43 -37V32M-75 -14L-79 34"
                stroke="#6f3b5d" stroke-width="5" fill="none"/>
            <path d="M-10 -70L-106 31M86 22L-10 -70M-9 -78L-9 39" stroke="#ffe089" stroke-width="2.4" fill="none"/>
            <g transform="translate(-9 -101)"><path class="voy-flag" d="M0 0Q-28 -7 -61 13L-48 17L-64 31Q-27 15 0 19Z"
                fill="#fe4260" stroke="#813356" stroke-width="3"/></g>
            <circle cx="-9" cy="-101" r="4.4" fill="#fff19d"/>
            ${fabric||`<g stroke="#943b46" stroke-width="3">
                <path d="M-2 -74Q71 -56 88 21Q47 5 7 28Q26 -35 -2 -74Z" fill="url(#@silk)"/>
                <path d="M-15 -73Q-68 -60 -88 9Q-44 -4 -23 15Q-43 -37 -15 -73Z" fill="url(#@silk)"/>
            </g>
            <path d="M8 -62Q40 -41 61 10L77 14Q67 -41 8 -62Z M-27 -63Q-59 -45 -79 4L-67 2Q-54 -35 -27 -63Z" fill="#fe6746"/>
            <path d="M4 -69Q28 -41 25 7L15 15Q27 -24 4 -69Z M-20 -65Q-36 -31 -29 6L-42 3Q-42 -31 -20 -65Z" fill="#fffcd9"/>
            <use href="#@star" transform="translate(40 -13)rotate(-8)" fill="#ff6846" stroke="#fff8bc" stroke-width="2.7"/>`}
            ${hull||`<path d="M-34 28Q-98 26 -120 11L-96 45Q-68 84 -8 80Q66 84 105 38L128 16L80 25Z"
                fill="url(#@wood)" stroke="#532453" stroke-width="4"/>
            <path d="M-112 16Q-7 54 124 16L98 36Q18 61 -96 39Z" stroke="#833246" stroke-width="2.5" fill="url(#@gold)"/>
            <path d="M-75 60Q-9 83 64 60Q8 91 -75 60Z" fill="#f79a39"/>`}
            <path d="M-48 32C-53 20 -52 4 -39 3Q-25 1 -21 17C-16 -9 -8 -9 -7 -5L-9 12Q4 2 6 8L0 18Q6 26 -2 37Z"
                fill="#fffde4" stroke="#8e4952" stroke-width="2.2"/>
            <path d="M-36 32Q-45 23 -64 22L-52 16L-70 9Q-51 4 -30 25Z" fill="#ff4855"/>
            <circle cx="-12" cy="22" r="3.1" fill="#3c2547"/><ellipse cx="-20" cy="27" rx="5" ry="3" fill="#f29189"/>
            ${windows}
            ${wings}
            ${bow||`<g transform="translate(94 22)">
                <path d="M-15 -3Q-3 -31 28 -36Q25 -24 16 -14L28 -16Q25 -2 15 4L20 11Q5 21 -10 10Z"
                    fill="url(#@gold)" stroke="#95414b" stroke-width="3"/>
                <circle r="16" fill="url(#@glass)" stroke="#ffe27c" stroke-width="4"/>
                <use href="#@twinkle" transform="translate(-3 -3)scale(.78)"/>
            </g>`}
            ${boost>=2?`<use href="#@lamp" transform="translate(-9 -86)scale(.6)"/>`:''}
            ${wake?'':'<path d="M-202 40Q-125 85 -70 70M-180 60Q-112 99 -7 86" opacity=".75" fill="none" stroke="#fff79f" stroke-width="3.2"/>'}
        </g>
    </g>`;
}

// The routes share a vanishing point so the ship can keep its course when
// players compare the different skies and swap pieces in the shipyard.
function frost() {
    const cliffs=repeat(2,i=>`<g transform="translate(${i*600} ${i?-14:0})scale(${i?-1:1} 1)">
        <path d="M-4 53L64 112L88 82L161 169L192 199L-4 215Z" fill="#2561a9"/>
        <path d="M-5 48L70 113L36 104L16 115L-3 99Z M51 130L88 78L134 137L92 110L86 124L78 111Z" fill="#cafff6"/>
        <path d="M5 198L36 71L67 143L88 131L124 207Z" fill="#713bba"/>
        <path d="M-6 189L36 75L46 149L59 136L87 168L101 150L154 214L0 233Z" fill="url(#@glacier)"/>
        <path d="M-5 186L35 75L17 175ZM38 82L66 156L51 129L43 138Z M62 142L84 177L68 165Z" fill="#b7fffe"/>
        <path d="M26 180L36 77L42 144L62 137L45 158Z" fill="#4f87d3"/>
        ${starIce(35,80)}${starIce(90,169)}
    </g>`);
    return `<g fill="url(#@aurora)" class="voy-curtain">
        <path d="M-85 -48H665V25C445 160 218 -14 -42 132Z"/>
        <path d="M-37 -31H625V48C364 -48 319 166 12 68Z" opacity=".44"/>
        <path d="M-6 86C247 137 367 -26 620 44" stroke="#bcffca" opacity=".63" stroke-width="3" fill="none"/>
        ${repeat(38,i=>`<path d="M${i*17} -14l18 0 2 ${40+Math.round(Math.cos(i*.55)*21+29)}-10 -8Z"
            fill="#8bfff3" opacity=".15"/>`)}
    </g>
    <circle cx="479" cy="53" r="69" fill="url(#@haze)"/>
    <path d="M489 17C445 10 436 82 492 79L509 68C470 73 461 32 489 17" fill="#f9ffe0"/>
    <path d="M-3 142L92 112L172 163L346 118L456 165L544 97L618 123V207H-4Z" fill="#4168be" opacity=".5"/>
    ${cliffs}
    <g fill="url(#@glacier)">
        <path d="M-4 204L604 185L608 268L-2 266Z"/>
        <path d="M14 220L252 210L194 222ZM375 208L566 196L421 214ZM112 242L385 226L198 242Z" fill="#ccfff8"/>
    </g>
    <g class="voy-snow" fill="#edffff">${repeat(32,i=>`<circle cx="${(81*i)%616}" cy="${(137*i)%228}" r="${i%4*.64+1}"/>`)}</g>`;
}
function starIce(x,y) {
    return `<use href="#@twinkle" transform="translate(${x} ${y})scale(.66)"/>`;
}

function caldera() {
    const island=`<g>
        <path d="M-130 182L-61 112L-33 37H26L69 114L149 189Z" fill="#592450"/>
        <path d="M-43 69L-61 109L-78 149L-23 104L-13 76L0 89L15 51L76 136L32 145L19 121L-4 150V45Z" fill="#982e4e"/>
        <path d="M-103 166L-48 89L-33 37H26L70 118L20 67L42 132L8 103L-11 161L-3 90L-15 68L-22 85L-34 71Z" fill="#ff6724"/>
        <path d="M-94 159L-35 63L-31 39H22L44 81L14 54L26 99L8 85L-5 135L3 74L-7 57L-18 66L-31 56Z" fill="#ffda4e"/>
        <ellipse cy="36" rx="31" ry="8" fill="#fffbbe"/>
        <circle cy="35" r="82" fill="url(#@glow)"/>
        <g stroke="#ffef89" fill="none" stroke-width="4" class="voy-pulse">
            <path d="M-7 32Q-47 -40 -65 20M11 34Q53 -31 71 19M5 27L-3 -2"/>
        </g>
    </g>`;
    return `<path d="M-4 141L85 103L120 123L221 85L279 166L432 103L532 147L603 78V233H-4Z" fill="#af335d"/>
        <g transform="translate(68 61)scale(.83)">${island}</g>
        <g transform="translate(523 25)scale(1.1)">${island}</g>
        <path d="M-5 171L95 145L76 163L279 151L416 165L558 125L622 157V206H-9Z" fill="#572247"/>
        <path d="M-5 187Q107 170 311 186L616 169V296H-5" fill="url(#@magma)"/>
        <path d="M14 199L191 182L122 195ZM371 207L562 180L484 200ZM128 236L435 209L355 224Z" fill="#ffef8b"/>
        <path d="M-5 155L80 187L48 207L119 207L181 249L301 268H-5ZM614 169L499 197L526 216L441 215L379 261H622" fill="#451945"/>
        <path d="M-4 184L42 204L29 212L98 220L148 244L45 223L-2 228L12 217ZM605 190L546 200L573 221L489 224L427 244L506 233L578 246L565 224L595 224L580 208Z" fill="#c44344"/>
        <g fill="#ffe369" class="voy-ember">${repeat(26,i=>`<path d="M${(91*i)%601} ${i*41%218+8}l4 -9 1 9 -4 3Z"/>`)}</g>`;
}

function backdrop(ship,light=false) {
    return ship.route===1?frost():ship.route===2?caldera():clouds(light);
}

function dock(count,lit,ship) {
    return `${ship.route?'':sunlight(490,83,.92)}
        ${backdrop(ship,true)}
        ${repeat(2,i=>`<g transform="translate(${i*600} 0)scale(${i?-1:1} 1)">
            <path d="M-2 166Q41 231 89 223M89 223Q132 257 184 247" fill="none" stroke="#38204d" stroke-width="5"/>
            <path d="M-3 210L78 227L160 265H-3ZM-4 99H23V210H-3Z M77 210H96V244H77Z" fill="#422352" stroke="#30164e" stroke-width="3"/>
            <path d="M-4 106H22M77 215H95M-4 217L62 231M86 239L119 251" stroke="#ffce73" stroke-width="4"/>
            <path d="M-3 99V63H21V99Z" fill="url(#@silk)" stroke="#462651" stroke-width="4"/>
            <path d="M-9 64L7 42L27 64Z" fill="#b54350" stroke="#4e275c" stroke-width="3"/>
            <circle cx="5" cy="85" r="39" fill="url(#@glow)"/>
        </g>`)}
        <ellipse cx="326" cy="247" rx="120" ry="7" fill="#2e1345" opacity=".29"/>
        ${sailboat(338,136,1.145,-3,ship,0,0)}`;
}

function port(count,lit,ship) {
    if (ship.route) return backdrop(ship)+sailboat(315,136,1.12,-6,ship,count,lit);
    return `${sunlight(480,93,.97)}
        <path d="M402 88L569 79L511 88Z M243 122L465 109L415 122Z M-11 97L112 82L48 97Z" fill="#ffefb3" opacity=".68"/>
        <path d="M91 62Q102 55 108 67Q109 54 126 52M539 33Q548 32 550 39Q555 29 563 32"
            fill="none" stroke="#6d3e77" stroke-width="3"/>
        <path d="M354 190L414 166L435 141L452 136L462 153L511 169L567 130H619V224H359Z" fill="#844775" opacity=".7"/>
        ${clouds(true)}
        <g stroke="#5a305c" stroke-width="3">
            <path d="M-7 167L68 126L136 151L157 171L103 192L82 226L30 204L-6 226" fill="#623161"/>
            <path d="M-3 151L85 128L145 151L131 168L34 178L-2 169" fill="#f3a151"/>
            <path d="M38 149L52 75H76L87 147Z" fill="#ffe3b6"/>
            <path d="M53 147V133Q62 117 71 133V146Z" fill="#54447a"/>
            <path d="M48 98L78 85L81 100L45 118Z M43 127L83 111L85 119L42 136Z" fill="#dd4963" stroke="none"/>
            <path d="M42 81H87V75H42Z M45 75V52H82V75Z M38 52L64 34L90 52Z" fill="#95355a"/>
            <path d="M53 58H75V70H53Z" fill="#fffca1" stroke="none"/>
            <circle cx="64" cy="63" r="45" fill="url(#@glow)" stroke="none"/>
        </g>
        <g fill="#382355">
            <path d="M-10 190L32 173L76 186L103 256L-15 272ZM492 266L527 208L625 186V268Z"/>
            <path d="M488 209L603 179V204L490 225Z M510 199V167H527V211ZM573 187V130H593V198Z"/>
            <path d="M588 132Q544 199 519 171" stroke="#382355" stroke-width="5" fill="none"/>
        </g>
        <path d="M510 177H528M574 142H594M493 210L607 181" stroke="#ffbe71" stroke-width="4"/>
        ${sailboat(298,140,1.12,-6,ship,count,lit)}`;
}

function signal(count,lit,ship) {
    const seats=count===3?[[283,115],[397,66],[508,131]]:[[260,115],[352,63],[442,130],[532,86]];
    const horizon=ship.route?backdrop(ship):`<g opacity=".5" class="voy-aurora">
        <path d="M-10 -32C121 131 226 128 436 -12L382 -37Q161 159 -10 -70" fill="#28f1a9"/>
        <path d="M140 -15C289 12 461 212 627 1L613 -31C461 210 279 -13 140 -15" fill="#af9dff"/>
        </g>
        <path d="M479 14C453 16 441 45 455 62C465 79 495 75 501 51C465 64 462 32 479 14" fill="#fff6ad"/>
        ${clouds()}`;
    return `${horizon}
        <polyline points="${seats.map(([x,y])=>x+','+y).join(' ')}" fill="none" stroke="#affffa" stroke-width="2.5" opacity=".74" stroke-dasharray="3 7"/>
        ${seats.map(([x,y],i)=>{
        const on=i<lit;
        return `<g transform="translate(${x} ${y})"><g class="voy-lantern" style="animation-delay:-${i*.7}s">
            <circle r="72" fill="url(#@${on?'glow':'haze'})" opacity="${on?1:.44}"/>
            <path d="M0 38V57" stroke="#ffd489" stroke-width="3"/>
            <path d="M0 47L6 55L0 65L-6 55Z" fill="url(#@gold)"/>
            <path d="M-19 -34Q-55 0 -19 34H19Q55 0 19 -34Z" fill="${on?'url(#@silk)':'#192966'}"
                stroke="${on?'#fff6ce':'#7ad0f0'}" stroke-width="3.5"/>
            <path d="M-24 -39H24V-30H-24Z M-20 28H20V36H-20Z" fill="url(#@gold)" stroke="#783054" stroke-width="2"/>
            <use href="#@${on?'lamp':'dark'}" transform="scale(1.1)"/>
        </g></g>`;
    }).join('')}
        ${sailboat(127,143,.8,-9,ship,0,0)}`;
}

function storm(count,lit,ship) {
    return `${backdrop(ship)}
        <g transform="translate(430 118)">
            <circle r="120" fill="#40116f"/><circle r="77" fill="#221551"/>
            <circle r="78" fill="none" stroke="#bcabff" stroke-width="2" stroke-dasharray="3 9"/>
            <g class="voy-vortex">
                ${repeat(6,i=>`<g transform="rotate(${i*60})">
                    <path fill="#ad5de6" d="M-45 -169Q69 -107 -41 0Q113 -90 -45 -169"/>
                    <path fill="#efa6fe" d="M-25 -132Q19 -61 -34 -10Q51 -69 -25 -132"/>
                </g>`)}
            </g>
            <circle r="64" fill="url(#@haze)"/>
            <circle r="40" stroke="#c4affe" stroke-width="4" fill="#241449"/>
            <use href="#@twinkle" transform="scale(1.8)"/>
            ${repeat(count,i=>`<use href="#@${i<lit?'lamp':'dark'}" transform="rotate(${360*i/count})translate(0 -78)rotate(${-360*i/count})scale(1.25)"/>`)}
        </g>
        <path d="M75 0L41 58H69L10 128L47 71H21L53 0Z M555 101L534 157L562 145L530 217L582 131L554 139L576 92Z"
            fill="#fff0b5" stroke="#ca95ff" stroke-width="3"/>
        <g fill="none" stroke="#ecb7ff" stroke-width="3" opacity=".64" class="voy-rain">
            ${repeat(17,i=>`<path d="M${(i*83)%648} ${(i*149)%268}l-54 19"/>`)}
        </g>
        ${sailboat(162+lit*14,138,1,-17+lit*6,ship,0,0)}`;
}

function whale(x,y,s,awake) {
    return `<g transform="translate(${x} ${y})scale(${s})rotate(${awake?9:0})">
        <g class="voy-whale">
            <path d="M-23 25Q-19 63 -79 72Q-67 52 -73 29Z" fill="#285cc1" stroke="#202951" stroke-width="3"/>
            <path d="M-145 9C-154 -70 -42 -94 12 -57Q45 -35 66 -18Q98 6 111 -26Q70 -40 89 -88Q96 -73 113 -71Q127 -69 132 -51Q144 -68 175 -61Q165 -25 136 -22C119 86 -121 108 -145 9Z"
                fill="url(#@back)" stroke="#202951" stroke-width="4"/>
            <path d="M-137 -8Q-121 -59 -57 -63Q-115 -51 -120 -20Z M91 -79Q102 -62 116 -65L108 -57Z" fill="#edffff"/>
            <path d="M-142 11C-87 66 -39 2 6 18Q79 44 118 10C72 73 -114 104 -142 11"
                fill="url(#@cream)"/>
            <path d="M-85 38Q-76 53 -56 60M-59 32Q-47 51 -24 60M-34 26Q-28 45 -1 57"
                fill="none" stroke="#55b2d4" stroke-width="3"/>
            <path d="M-142 13Q-132 31 -107 25" fill="none" stroke="#0f2152" stroke-width="4"/>
            ${awake?`<ellipse cx="-91" cy="2" rx="12" ry="14" fill="#13214c"/>
                <ellipse cx="-95" cy="-3" rx="4" ry="5" fill="#fff"/>
                <circle cx="-87" cy="8" r="2.6" fill="#80c9ff"/>`:
        '<path d="M-107 0Q-92 17 -77 -1" fill="none" stroke="#142758" stroke-width="5"/>'}
            <ellipse cx="-70" cy="17" rx="14" ry="6.4" fill="#ff9aad"/>
            <path class="voy-fin" d="M-10 21C-6 51 35 81 69 65Q41 49 30 12Q17 -5 3 0"
                fill="url(#@back)" stroke="#253a85" stroke-width="3.3"/>
            <path d="M-74 -69L-82 -98L-62 -87L-50 -106L-38 -85L-20 -94L-31 -65Z"
                fill="url(#@gold)" stroke="#8b4025" stroke-width="3"/>
            <path d="M-72 -75L-32 -71" stroke="#fff7c8" stroke-width="3"/>
            <use href="#@star" fill="url(#@gold)" stroke="#fffebc" stroke-width="2" transform="translate(-14 -25)rotate(12)"/>
            <use href="#@twinkle" x="16" y="-18"/><use href="#@twinkle" x="42" y="-3"/>
            <g fill="#a7f4ff"><circle cx="0" cy="-46" r="4"/><circle cx="24" cy="-5" r="3"/><circle cx="-41" cy="-24" r="4"/></g>
        </g>
    </g>`;
}

function charge(count,lit,ship) {
    const altars=count===3?[[112,171],[300,207],[488,171]]:[[92,147],[192,197],[408,197],[508,147]];
    return `${backdrop(ship)}
        <g transform="translate(300 110)">
            <circle r="194" fill="url(#@haze)"/>
            <g fill="none" stroke="#91fff6" stroke-width="2">
                <circle r="129"/><circle r="118" stroke-dasharray="2 9"/>
                <path d="M0 -106L106 0L0 106L-106 0Z"/>
            </g>
        </g>
        ${repeat(2,i=>`<g transform="translate(${i*600} 0)scale(${i?-1:1} 1)" fill="#202455" stroke="#75dce8" stroke-width="2">
            <path d="M8 197V71L32 0L58 71V197ZM14 71H53 M22 79V191M43 79V191"/>
            <path d="M82 157V51L96 17L114 51V157ZM84 53H113" opacity=".6"/>
            <path d="M0 181L300 218V264H0Z"/>
            <path d="M0 194L300 234M0 214L251 250M0 248L87 260" stroke="#5392ba"/>
            <path d="M20 83V169M46 83V169M28 95L34 83L40 95V164L34 174L28 164Z" fill="url(#@glass)" stroke="#58b8ef"/>
            <path d="M13 175H53V186H13Z M14 71H52V79H14Z" fill="url(#@gold)" stroke="none"/>
            <use href="#@twinkle" x="32" y="43"/>
        </g>`)}
        ${altars.map(([x,y],i)=>i<lit?`<path d="M${x} ${y}Q${x} 70 297 70" fill="none" stroke="#fff392" stroke-width="6" stroke-dasharray="3 10" class="voy-ray"/>`:'').join('')}
        ${whale(293,101,.82,false)}
        ${altars.map(([x,y],i)=>`<g transform="translate(${x} ${y})">
            <path d="M-29 28H29L13 50L21 85H-21L-13 50Z" fill="url(#@glass)" stroke="#fada84" stroke-width="3"/>
            <path d="M-16 49H16M0 57V88" stroke="#fada84" stroke-width="4"/>
            ${i<lit?'<path class="voy-pulse" d="M-14 8Q-33 -17 -17 -36L-10 -26Q9 -43 2 -64Q33 -40 19 -15L29 -23Q31 4 12 8Z" fill="url(#@silk)" stroke="#fffbcb" stroke-width="2"/>':''}
            <use href="#@${i<lit?'lamp':'dark'}" transform="scale(1.27)"/>
        </g>`).join('')}`;
}
function won(ship) {
    const colors=['#f84770','#ffee5d','#6a55cf','#fffde1','#29eee6'];
    return `${ship.route?backdrop(ship):sunlight(351,148,1.49)+clouds(true)}
        ${repeat(2,i=>`<g transform="translate(${i*600} 0)scale(${i?-1:1} 1)">
            <path d="M-30 261Q81 197 126 235Q163 223 230 250L283 270H-30" fill="#fffeda"/>
            <path d="M12 216Q42 245 122 235Q48 252 12 216" fill="#f4ac93"/>
        </g>`)}
        ${whale(371,128,1.05,true)}
        ${sailboat(116,145,.74,4,ship,0,0)}
        ${repeat(30,i=>`<g transform="translate(${(i*181)%590+5} ${(i*157)%219+12})rotate(${33*i})">
            <path d="M0 0L7 -2L9 12L2 12Z" fill="${colors[i%colors.length]}" opacity=".9"
                class="voy-fall" style="animation-delay:-${i*.47}s"/>
        </g>`)}
        ${repeat(7,i=>`<use href="#@twinkle" transform="translate(${(i*199)%539+45} ${(i*43)%200+25})scale(1.25)"/>`)}`;
}

const bounded=(n,max)=>Number.isInteger(n)?Math.max(0,Math.min(max,n)):0;

export function voyageSky({phase,count,lit,boost,route=0,gear,shine}={}) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    if (typeof phase!=='string' || !Object.hasOwn(palettes,phase)) phase='port';
    count=Math.max(phase==='port'?0:3,bounded(count,4));
    lit=bounded(lit,count);
    boost=bounded(boost,2);
    route=bounded(route,2);
    svg.setAttribute('viewBox','0 0 600 260');
    svg.setAttribute('aria-hidden','true');
    svg.classList.add('voyage-sky');
    Object.assign(svg.dataset,{phase,count,lit,boost,route});
    const ship={boost,parts:shipParts(gear,shine),route};
    const scene=phase==='won'?won(ship):({port,signal,storm,charge,dock})[phase](count,lit,ship);
    svg.innerHTML=(defs(phase,route)+sky()+scene).replaceAll('@','voyage-'+serial+++'-');
    return svg;
}
