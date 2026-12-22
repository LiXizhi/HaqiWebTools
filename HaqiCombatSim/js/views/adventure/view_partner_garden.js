import { relayArt } from './view_star_relay.js';

const NS = 'http://www.w3.org/2000/svg';
let serial = 0;
const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('');
const use = (id, x, y, s = 1) => `<use href="#@${id}" transform="translate(${x} ${y}) scale(${s})"/>`;

// All references are scoped at mount time. This also keeps the thumbnail
// independent when an editor and its preview are both on screen.
function gradient(name, colors, axis = 'x2="0" y2="1"') {
    return `<linearGradient id="@${name}" ${axis}>` + colors.map((color, i) =>
        `<stop offset="${i / (colors.length - 1)}" stop-color="#${color}"/>`).join('') + '</linearGradient>';
}
function glow(name, color) {
    return `<radialGradient id="@${name}">
        <stop stop-color="#fff9ca"/><stop offset=".24" stop-color="#${color}" stop-opacity=".69"/>
        <stop offset="1" stop-color="#${color}" stop-opacity="0"/>
    </radialGradient>`;
}

function palette(lit) {
    return `<defs>
        ${gradient('sky', ['0a1236','182e68','355195','8369a9','ffaf98'])}
        ${gradient('sea', ['7392c0','3487a6','206088','163c6a','172956'])}
        ${gradient('grass', ['4b9690','63b17c','508d52','205b57'])}
        ${gradient('cliff', ['367e70','224668','132742'])}
        ${gradient('roof', ['ffac74','e96c57','b74a58','632b53'])}
        ${gradient('wood', ['914353','c76d45','eeab62','c36c43'])}
        ${gradient('glass', lit ? ['ff9333','ffda56','fffed1'] : ['23386a','395d8c','7caad2'])}
        ${gradient('pine', ['359889','206471','162f56'])}
        ${gradient('hedge', ['8ec365','36905c','17605a','16495b'])}
        ${gradient('sail', ['fffac4','ffd78a','f99e56'])}
        ${glow('honey','ffb12d')}${glow('aqua','52fff2')}${glow('flame','ff7953')}
        <radialGradient id="@aurora">
            <stop stop-color="#43effd" stop-opacity=".46"/><stop offset="1" stop-color="#31c5e0" stop-opacity="0"/>
        </radialGradient>
        <path id="@spark" fill="#fff9c1" d="M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7"/>
        <path id="@star" fill="#ffe978" stroke="#ffb14d" stroke-width="1.5"
            d="M0 -10L3 -3L10 -2L5 3L6 10L0 7L-6 10L-5 3L-10 -2L-3 -3Z"/>
        <path id="@shingles" d="M186 101L309 107Q344 159 385 183L259 198Z"/>
        <clipPath id="@gable"><use href="#@shingles"/></clipPath>
        <path id="@cloud" fill="#bfbcf8"
            d="M-80 0Q-75 -6 -42 -4Q-37 -17 -20 -12Q-3 -39 21 -14Q46 -19 50 -6Q80 -8 92 0Z"/>
        <g id="@fir">
            <path d="M-3 0L-1 -85H2L4 0" fill="#633753"/>
            ${repeat(4, i => `<g transform="translate(0 ${-10-i*21}) scale(${1-i*.14})">
                <path d="M0 -60Q-11 -25 -34 -7L-23 -8L-30 -1Q-14 0 -7 -3L-9 2L9 -1L25 0L21 -5L35 -4Q10 -27 0 -60Z" fill="url(#@pine)" stroke="#133452" stroke-width="2"/>
                <path d="M0 -55Q12 -19 29 -8Q16 -12 10 -17L13 -9L4 -17Z" fill="#a3deb0" opacity=".35"/>
            </g>`)}
        </g>
        <g id="@shrub">
            <path d="M-35 3Q-41 -20 -22 -19Q-19 -36 -2 -30Q11 -40 21 -22Q38 -23 36 -2Q7 10 -35 3Z"
                fill="url(#@hedge)" stroke="#1f514a" stroke-width="2"/>
            <path d="M-24 -16Q-16 -16 -16 -8Q-22 -9 -24 -16M-13 -21Q-7 -26 -3 -21Q-8 -16 -13 -21M7 -13Q6 -23 16 -20Q15 -14 7 -13M13 -7Q18 -15 24 -12Q21 -7 13 -7" fill="#98d983"/>
        </g>
    </defs>`;
}

function night() {
    const stars = repeat(108, i => {
        const x = (i * 167 + 14) % 592, y = (i * i * 17 + 23) % 157;
        return i % 10 ? `<circle cx="${x}" cy="${y}" r="${.55 + i%4*.29}" opacity="${.42+i%6*.1}"/>` : use('spark', x, y, .85);
    });
    return `<rect width="592" height="218" fill="url(#@sky)"/>
        <ellipse cx="260" cy="91" rx="310" ry="60" transform="rotate(-21 260 91)" fill="url(#@aurora)"/>
        <path d="M0 115C160 164 252 11 416 0Q285 4 131 68Q54 107 0 94Z" fill="#69ffff" opacity=".09"/>
        <g fill="#eefaff" class="pg-twinkle">${stars}</g>
        <circle cx="78" cy="62" r="68" fill="url(#@honey)" opacity=".52"/>
        <path d="M78 28A34 34 0 1 0 110 76A30 30 0 0 1 78 28Z" fill="#fff3ac"/>
        ${use('spark',95,48,1.3)}${use('spark',111,33,.7)}
        <g opacity=".19" class="pg-drift">${use('cloud',45,109,.93)}${use('cloud',201,73,.48)}${use('cloud',537,139,.73)}</g>
        <path d="M0 191L78 148L133 181L285 155L386 189L429 162L457 176L505 158L592 117V230H0Z" fill="#61578e"/>
        <path d="M0 184Q130 146 223 194L374 201Q420 177 451 190Q494 164 518 178Q540 143 592 150V227H0Z" fill="#373f76"/>
        <path d="M438 211Q456 192 508 186Q538 159 592 171V215Z" fill="#1d315e"/>
        <g transform="translate(36 2)">
        <path d="M516 189L520 141H531L538 187Z" fill="#ffe5bf" stroke="#3d385a" stroke-width="2"/>
        <path d="M518 159L533 155L535 167L517 171Z M512 135L525 125L538 135Z" fill="#e06b65"/>
        <path d="M517 135H534V144H517Z" fill="#fff9b2" stroke="#573956" stroke-width="2"/>
        <path d="M523 141L389 130L394 161Z" fill="#ffffb9" opacity=".18"/>
        <circle cx="525" cy="140" r="24" fill="url(#@honey)" class="pg-twinkle"/></g>
        ${repeat(3, i=>use('fir',578+i*10,185-(i%2)*5,.21+(i%3)*.11))}
        <rect y="210" width="592" height="190" fill="url(#@sea)"/>
        <path d="M0 210H592" stroke="#ffa990"/>
        <g class="pg-current" stroke="#8beafa" stroke-linecap="round" opacity=".6">
            ${repeat(68,i=>`<path d="M${(i*117)%592} ${213+(i*47)%185}h${6+i%7*4}" stroke-width="${1+i%3*.45}"/>`)}
        </g>
        <g stroke="#ffe49c" stroke-linecap="round" class="pg-twinkle">
            ${repeat(11,i=>`<path d="M${549+(i*5)%19} ${213+i*3}h${4+i%4*5}"/>`)}
        </g>
        <g class="pg-chart relay-art sr-complete" transform="translate(316 3) scale(.62)"/>`;
}

function island() {
    return `<ellipse cx="296" cy="320" rx="262" ry="53" fill="#0a2249" opacity=".49"/>
        <path d="M33 294Q34 252 109 243Q190 198 328 230Q463 213 525 257Q587 311 517 343Q441 364 314 362Q210 363 91 345Q25 324 33 294Z" fill="url(#@cliff)" stroke="#15294b" stroke-width="5"/>
        <path d="M35 286Q38 247 131 237Q219 208 330 226Q443 212 526 256Q566 292 531 312Q480 345 309 343Q79 342 42 310Q34 300 35 286Z" fill="url(#@grass)" stroke="#61b8a1" stroke-width="3"/>
        <path d="M46 301Q92 322 176 320Q236 342 321 334Q478 332 528 302Q498 349 298 344Q96 341 46 301Z" fill="#1c5950"/>
        <path d="M543 325Q488 361 373 360M206 357Q86 357 44 324M65 349Q76 354 106 357M388 366L456 362" fill="none" stroke="#92ddd6" stroke-width="2" opacity=".7"/>
        ${repeat(15,i => `<ellipse cx="${i*31+76}" cy="${335+18*Math.sin((i+1)*.19)}" rx="${9+i%3*4}" ry="${6+i%5}" fill="${['#28495c','#356071','#385880'][i%3]}" stroke="#152c49" stroke-width="2"/>`)}
        ${use('fir',54,259,1.07)}${use('fir',98,249,1.30)}${use('fir',33,267,.77)}
        ${use('fir',386,244,.75)}${use('fir',433,249,.53)}
        ${use('shrub',76,270,1.15)}${use('shrub',106,263,.78)}${use('shrub',391,249,.84)}${use('shrub',496,265,.99)}
        <path d="M166 269Q170 311 246 331L357 333Q256 298 229 264Z" fill="#d6a068" opacity=".81"/>
        ${repeat(6, i => `<ellipse cx="${192+i*17+(i%2)*19}" cy="${275+i*9}" rx="${16+i*2}" ry="5" fill="#ffe1a4" opacity=".62"/>`)}`;
}

function windowPane(x, y, lit) {
    return `<g transform="translate(${x} ${y})">
        ${lit ? '<circle r="61" fill="url(#@honey)" opacity=".61"/>' : ''}
        <rect x="-29" y="-19" width="58" height="41" rx="3" fill="#673145"/>
        <rect x="-20" y="-21" width="40" height="43" rx="3" fill="url(#@glass)" stroke="#593149" stroke-width="4"/>
        <path d="M-16 -18V1Q-6 -3 -3 -18ZM16 -18V1Q6 -3 3 -18Z" fill="#f67652"/>
        <path d="M0 -20V22M-18 -1H18" stroke="#823d36" stroke-width="3"/>
        <path d="M-26 -21L-21 -27H21L26 -21Z M-25 20H25V26H-25Z" fill="#ffd680" stroke="#703242" stroke-width="3"/>
        <path d="M-26 -13V14M26 -13V14" stroke="#a85142" stroke-width="3"/>
    </g>`;
}

function rooftop(kind) {
    if (kind === 0) return `<g transform="translate(277 78)">
        <path d="M-5 41L0 0L5 41Z" stroke="#6b3348" stroke-width="4" fill="#ffc979"/>
        <g class="pg-windmill">
            ${repeat(4,i=>`<path transform="rotate(${i*90})" d="M-4 0L-14 -34L2 -41L4 0Z" fill="url(#@sail)" stroke="#853f3c" stroke-width="2.5"/>`)}
            <circle r="8" fill="#cb5251" stroke="#ffec9a" stroke-width="3"/>
        </g>
    </g>`;
    if (kind === 1) return `<g transform="translate(278 82)">
        <g class="pg-smoke" fill="#fce7cb" opacity=".5"><circle cy="-16" r="9"/><circle cx="9" cy="-28" r="13"/><circle cx="24" cy="-35" r="15"/></g>
        <path d="M-14 38V3H14V38Z" fill="#c66555" stroke="#633349" stroke-width="4"/>
        <path d="M-13 17H14M-12 27H14M3 7V17M-5 17V27M7 27V38" stroke="#f3ac73" stroke-width="2"/>
        <rect x="-19" y="-3" width="38" height="12" rx="3" fill="#ffad72" stroke="#75394c" stroke-width="4"/>
    </g>`;
    if (kind === 2) return `<g transform="translate(186 101)">
        ${[-1,1].map(s=>`<g transform="scale(${s} 1)">
            <path d="M11 14Q47 -37 56 -23Q60 -9 49 47Z" fill="#bd5d55" stroke="#5a2c48" stroke-width="5"/>
            <path d="M23 14Q46 -17 48 -11L44 32Z" fill="#ffbd99"/>
        </g>`).join('')}
    </g>`;
    return '';
}

function cottage(kind, days) {
    const lit = days >= 1;
    return `<ellipse cx="231" cy="263" rx="151" ry="16" fill="#15374d" opacity=".6"/>
        <path d="M116 261V184L186 107L257 180H358V255L252 269Z" fill="url(#@wood)" stroke="#472741" stroke-width="6"/>
        <path d="M253 179H358V256L253 267Z" fill="#5d2543" opacity=".35"/>
        <path d="${repeat(7,i=>`M118 ${192+i*10}l136 5l102 -11`)}" fill="none" stroke="#74363a" stroke-width="2" opacity=".57"/>
        <path d="M116 189V261M255 187V265M352 185V255" stroke="#683046" stroke-width="9"/>
        <path d="M112 262L255 269L359 256" fill="none" stroke="#643749" stroke-width="9"/>
        ${rooftop(kind)}
        <use href="#@shingles" fill="url(#@roof)" stroke="#4f2245" stroke-width="6"/>
        <g clip-path="url(#@gable)">
            ${repeat(6, i=>`<g transform="translate(${180+i*9+(i%2)*10} ${103+i*16})rotate(${1-i*1.6})" fill="none">
                <path d="${repeat(8,j=>`M${j*23} 0l11 15q12 5 23 0`)}" stroke="#733047" stroke-width="2.6" opacity=".69"/>
                <path d="${repeat(8,j=>`M${j*23+13} 13q6 3 13 1`)}" stroke="#ffab71" stroke-width="1.6" opacity=".64"/>
            </g>`)}
        </g>
        <path d="M188 101L310 107M259 196L382 182" stroke="#ffb56e" stroke-width="6"/>
        <path d="M111 191L186 110L260 195L186 189Z" fill="#e19454"/>
        <path d="M99 195Q122 171 186 100Q233 162 272 197" fill="none" stroke="#572844" stroke-width="24"/>
        <path d="M99 193Q122 170 186 99Q233 161 272 195" fill="none" stroke="url(#@roof)" stroke-width="15"/>
        <path d="M95 186Q122 161 186 91Q231 151 276 190" fill="none" stroke="#ffc178" stroke-width="4"/>
        <path d="M131 190H242M186 123V187" stroke="#853c3b" stroke-width="5"/>
        <circle cx="186" cy="159" r="22" fill="#633149" stroke="#ffe294" stroke-width="3"/>
        <circle cx="186" cy="159" r="16" fill="url(#@glass)"/>
        <path d="M170 159H202M186 143V175" stroke="#863d3d" stroke-width="3.5"/>
        ${kind === 2 ? '<path d="M144 167q6 8 12 0M217 167q6 8 12 0" fill="none" stroke="#653044" stroke-width="4"/>' : ''}
        ${use('star',186,105,1.07)}
        <path d="M163 263V221A24 24 0 0 1 211 221V265Z" stroke="#54243c" stroke-width="6" fill="#225765"/>
        <path d="M169 223A18 18 0 0 1 205 223Z" fill="#ffdb75"/>
        <path d="M177 225V261M188 225V261M199 225V262" stroke="#103851" stroke-width="2"/>
        <circle cx="202" cy="239" r="4" fill="#ffe386" stroke="#6b4729" stroke-width="1.5"/>
        <path d="M159 262H215L224 273H151Z" fill="#f0b072" stroke="#743f45" stroke-width="4"/>
        ${windowPane(308,222,lit)}
        <g transform="translate(140 228)scale(.62 .83)">${windowPane(0,0,lit)}</g>
        <g transform="translate(233 229)scale(.58 .83)">${windowPane(0,0,lit)}</g>
        ${lit ? '<ellipse cx="189" cy="274" rx="75" ry="22" fill="url(#@honey)" opacity=".49"/>' : ''}
        ${days>=3 ? `<g>
            <path d="M355 252Q347 234 353 214T326 194" stroke="#28604a" stroke-width="3.4" fill="none"/>
            ${repeat(7,i=>use('shrub',i<3?329+i*12:350+i%2*6,i<3?199:188+i*10,.26))}
            ${repeat(6,i=>`<circle cx="${i?350+i%2*5:336}" cy="${i?193+i*9:195}" r="3.7" fill="${i%2?'#fff093':'#ff8ea3'}"/>`)}
            <path d="M189 244Q168 228 185 228L189 231Q193 226 197 229Q202 235 189 244Z" fill="#ff9678" stroke="#ffda88" stroke-width="1.6"/>
        </g>` : ''}
        ${days>=7 ? `<g>${repeat(7,i=>use('shrub',221+i*14,121+Math.sin(i*.55)*5,.32))}
            ${repeat(13,i=>`<circle cx="${222+i*7.3}" cy="${115+Math.sin(i*.28)*6+i%2*3}" r="3.3" fill="${i%2?'#ff95a2':'#fff29c'}"/>`)}</g>` : ''}`;
}

function flower(kind, x, y, scale) {
    const petals = kind === 2 ? 11 : 7;
    return `<g transform="translate(${x} ${y}) scale(${scale})">
        <path d="M0 29V2M0 21Q-11 21 -13 11Q-4 12 0 21M0 27Q2 14 13 14Q11 24 0 27" fill="#91cb57" stroke="#296747" stroke-width="2"/>
        ${kind === 1 ? `<path d="M-10 -11L-4 -6L1 -13L5 -6L11 -10Q12 10 0 10Q-11 10 -10 -11Z" fill="#ff737b" stroke="#9b374d" stroke-width="2"/>
            <path d="M-8 -6Q-6 7 0 7L-2 -1Z" fill="#ffce91"/>` :
            `<g fill="${kind===2?'#ffc72a':'#fff6da'}">${repeat(petals,i=>`<ellipse cy="-8" rx="3.5" ry="6" transform="rotate(${i*360/petals})"/>`)}</g>
            <circle r="${kind===2?7:5}" fill="${kind===2?'#91422a':'#fdb830'}"/>`}
    </g>`;
}

function garden(kind, days) {
    const plant = kind >= 0 ? kind : 0;
    const main = repeat(kind >= 0 ? 7 : days ? 3 : 0, i =>
        flower(plant, 403 + i * 19, 278 + (i%2)*14 - (plant===2?6:0), kind >= 0 ? .96 : .55));
    return `<g>
        ${use('shrub',92,308,1.4)}${use('shrub',139,314,.85)}${use('shrub',403,303,.85)}
        ${use('shrub',451,306,1.22)}${use('shrub',494,303,1.1)}${use('shrub',525,307,.62)}
        <g class="pg-breeze">${main}
            ${days >= 1 ? repeat(days>=3?6:3,i=>flower(plant,65+i*16,285+i%2*13,.65)) : ''}
            ${days >= 3 ? repeat(5,i=>flower(plant,279+i*14,248+i%2*5,.56)) : ''}
        </g>
        <path d="M388 305Q460 323 532 308" fill="none" stroke="#5a3742" stroke-width="12"/>
        <path d="M389 303Q459 321 532 306" fill="none" stroke="#ffbe77" stroke-width="5"/>
        ${repeat(7,i=>`<path d="M${395+i*22} ${300+Math.sin(i*.5)*10}l2 11" stroke="#91453a" stroke-width="3"/>`)}
        ${days>=7?repeat(8,i=>flower(i%2===0?1:plant,92+i*16,314+i%3*4,.59)):''}
    </g>`;
}

function garland(kind) {
    if (kind < 0) return '';
    const pendant = [
        use('star',0,0,1.02),
        '<ellipse rx="11" ry="9" fill="#ff8e27" stroke="#e46421" stroke-width="2"/><ellipse rx="5" ry="9" stroke="#ef7312" fill="#ffc441" stroke-width="2"/><path d="M-6 0L-4 -4L-2 0M2 0L4 -4L6 0M-4 2Q0 7 4 2" fill="#763047"/>',
        '<path d="M-8 -11H8L0 7Z" stroke="#fff6bb" stroke-width="1.4"/>',
    ][kind];
    return `<path d="M508 259L516 168" stroke="#663945" stroke-width="9"/>
        <path d="M511 255L519 168" stroke="#ebb465" stroke-width="3"/>
        <path d="M369 180Q442 226 516 171" stroke="#5f3655" fill="none" stroke-width="3"/>
        ${use('star',516,167,1.1)}
        ${repeat(5,i=>{
            const t=(i+1)/6;
            const y=180+92*t-101*t*t;
            return `<g transform="translate(${369+147*t} ${y})" fill="${['#fa8171','#80ffff','#fede79'][i%3]}">
                <g class="pg-pendant"><circle cy="11" r="23" fill="url(#@honey)"/>
                <path d="M0 0V9" stroke="#74424c" stroke-width="2"/>
                <g transform="translate(0 12)">${pendant}</g></g></g>`;
        })}`;
}

function lantern(x, side, lit, mine) {
    const color = side ? '#60f3f7' : '#ffbf64';
    return `<g transform="translate(${x} 313)" class="pg-lantern" data-lit="${lit}">
        <path d="M-7 4H7V35L-7 34Z" fill="#985446" stroke="#462542" stroke-width="3"/>
        <path d="M-2 8V31" stroke="#eb9b53" stroke-width="3"/>
        <path d="M-12 9H12V14H-12Z" fill="${color}" stroke="#4f314a" stroke-width="2"/>
        ${lit ? `<ellipse cy="28" rx="51" ry="16" fill="url(#@${side?'aqua':'honey'})" opacity=".54"/>
            <circle cy="-11" r="54" fill="url(#@${side?'aqua':'honey'})" class="pg-twinkle"/>` : ''}
        <path d="M-15 -22H15L12 4H-12Z" fill="${lit?color:'#233b62'}" stroke="#51293a" stroke-width="4"/>
        <path d="M-18 -23Q-6 -23 0 -37Q7 -23 18 -23Z M-15 3H15V8H-15Z" fill="#f7b461" stroke="#562e44" stroke-width="3"/>
        <circle cy="-37" r="4.5" fill="${mine?'#fff5cf':'#a45935'}" stroke="#65334b" stroke-width="2"/>
        <g opacity="${lit?1:.42}" fill="#fffbe1">
            ${side?'<path d="M-1 -18C-15 -13 -5 6 8 -6Q-4 -4 -1 -18Z"/>':use('spark',0,-9,1.28)}
        </g>
    </g>`;
}

function moonCrest() {
    return `<g transform="translate(186 96)">
        <circle cy="-14" r="43" fill="url(#@honey)" class="pg-twinkle"/>
        <path d="M-23 -17L-12 -8L0 -25L12 -8L23 -17L16 2Q0 -3 -16 2Z"
            fill="url(#@sail)" stroke="#803c43" stroke-width="3"/>
        ${use('star',0,-24,.85)}${use('spark',-23,-19)}${use('spark',23,-19)}
        <path d="M0 -17L6 -9L0 -3L-6 -9Z" fill="#29bad1" stroke="#fffbb7" stroke-width="2"/>
        <path d="M-64 62L-12 6M15 5L67 66" stroke="#ffdc88" stroke-width="3"/>
    </g>
    <g class="pg-twinkle">
        ${repeat(14,i=>use('spark',i%2?49+i*12:398+i*14,365+(i*7)%33,.6+i%4*.17))}
    </g>`;
}

function pier(done, seat) {
    return `<path d="M242 325H334L387 402H218Z" fill="#422743" stroke="#291f3d" stroke-width="6"/>
        ${repeat(6,i=>`<path d="M${243-4*i} ${326+i*13}h${94+i*11}l6 11H${238-4*i}Z" fill="${['#b76b52','#d58954','#bb6550'][i%3]}" stroke="#542f41" stroke-width="2"/>
            <path d="M${245-4*i} ${329+i*13}h${81+i*11}" stroke="#ffbf81" stroke-width="1.5"/>`)}
        ${lantern(237,0,!!(done&1),seat===1)}${lantern(341,1,!!(done&2),seat===2)}
        ${[0,1].map(side=>`<g transform="translate(${side?313:274} 367)rotate(${side?-8:10})">
            <ellipse cy="10" rx="16" ry="5" fill="#532844" opacity=".49"/>
            <path d="M9 -3Q24 -6 17 4L8 7" fill="none" stroke="#ffdf9d" stroke-width="4"/>
            <path d="M-10 -6H10L8 9Q0 13 -8 9Z" fill="${side?'#48c7c0':'#f47757'}" stroke="#6c3942" stroke-width="2"/>
            <ellipse cy="-6" rx="10" ry="4" fill="#6b3536" stroke="#ffdeae" stroke-width="2"/>
            <path class="pg-smoke" d="M0 -13q5 -5 1 -9q-4 -4 0 -8" fill="none" stroke="#fff6d9" stroke-width="2" opacity=".64"/>
        </g>`).join('')}`;
}

export function gardenScene({decor = [], days = 0, done = 0, seat = 0} = {}) {
    const [sky, plant, lights, roof] = Array.from({length:4}, (_, i) =>
        [0,1,2].includes(decor[i]) ? decor[i] : -1);
    const scene = document.createElementNS(NS, 'svg');
    scene.classList.add('partner-garden-scene');
    scene.setAttribute('viewBox', '0 0 592 400');
    scene.setAttribute('aria-hidden', 'true');
    const fireflies = repeat(days >= 7 ? 17 : 7, i =>
        `<circle class="pg-firefly" cx="${51+i*179%498}" cy="${213+i*41%110}" r="8" fill="url(#@honey)"/>`);
    scene.innerHTML = [palette(days >= 1), night(), island(), cottage(roof,days), days>=30?moonCrest():'', garland(lights),
        garden(plant,days), pier(done,seat), fireflies].join('').replaceAll('@', 'pg' + serial++ + '-');
    if (sky >= 0) {
        // Reuse the earned chart itself, without a second horizon behind it.
        const chart = relayArt(sky);
        scene.querySelector('.pg-chart').append(...chart.querySelectorAll('defs,.sr-artwork,.sr-links,.sr-stars'));
    }
    return scene;
}
