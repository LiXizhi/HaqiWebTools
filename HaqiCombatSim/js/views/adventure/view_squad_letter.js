const NS='http://www.w3.org/2000/svg';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
let serial=0;

const skies={
    waiting:['#111547','#2f4295','#8363c5','#fc95a7','#ffc38c'],
    sent:['#464494','#c881bc','#ffad91','#ffcf81','#fff6ba'],
    opened:['#3c769f','#65c8cd','#fff4ca','#ffbd82','#ff9490'],
    thanks:['#262654','#543599','#c352a4','#f89497','#ffb76b'],
};
const inks=[
    ['#ffe989','#ffa427','#df5035','#9a2547'],
    ['#adfff5','#44dbe4','#2675d3','#37237e'],
    ['#ffcadb','#ff719d','#e73576','#8d205e'],
];

function gradient(name,colors) {
    const stops=colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`);
    return `<linearGradient id="@${name}" x2="0" y2="1">${stops.join('')}</linearGradient>`;
}

function palette(phase,tone) {
    return `<defs>
        ${gradient('sky',skies[phase])}
        ${gradient('sea',['#fdb684','#cb76a2','#524a9e','#1b335e'])}
        ${gradient('paper',['#fffefa','#fff4bf','#ffcd7e'])}
        ${gradient('wing',['#fffef5','#ddeaff','#9ebafa'])}
        ${gradient('gold',['#fff7bb','#ffcd52','#ca6636','#ffd984'])}
        ${gradient('ink',inks[tone])}
        <radialGradient id="@glow">
            <stop stop-color="#fffdd7"/>
            <stop offset=".3" stop-color="#ffdf83" stop-opacity=".7"/>
            <stop offset="1" stop-color="#ffc658" stop-opacity="0"/>
        </radialGradient>
        <path id="@star" fill="#fffde3" d="M0 -12Q2 -2 10 0Q2 2 0 12Q-2 2 -10 0Q-2 -2 0 -12Z"/>
        <g id="@gem">
            <circle r="23" fill="url(#@glow)"/><use href="#@star"/>
        </g>
        <g id="@heart">
            <path d="M0 34C-7 28 -39 10 -39 -10C-39 -31 -16 -41 0 -22C15 -40 39 -31 39 -10C39 10 9 26 0 34Z"
                fill="url(#@ink)" stroke="#fff6ba" stroke-width="3.5"/>
            <path d="M-33 -4L-26 -21L-7 -17L-17 -6Z M10 -17L28 -22L33 -5Z" fill="#fff7df" opacity=".7"/>
            <path d="M-17 -6L0 -17L15 -6L0 19Z" fill="#fffef4" opacity=".27"/>
            <path d="M0 28L-27 2L-8 9Z M0 28L16 -5L33 -2Z" fill="#561948" opacity=".24"/>
        </g>
        <path id="@cloud" fill="#fffadc" d="M0 0Q9 -10 34 -8C35 -28 61 -31 76 -21Q102 -58 137 -12Q165 -13 175 -4L213 0Z"/>
        <g id="@beacon" stroke="#532959" stroke-width="2.4">
            <path d="M-20 -4L-13 -66H11L21 -4Z" fill="url(#@paper)"/>
            <path d="M-15 -51L12 -60L14 -47L-16 -36Z M-18 -21L16 -32L18 -19L-19 -8Z" fill="#eb5357" stroke="none"/>
            <path d="M2 -66H12L21 -4H5Z" fill="#683266" stroke="none" opacity=".34"/>
            <path d="M-19 -64H19L16 -58H-16ZM-13 -64V-82H13V-64Z" fill="#ffea84"/>
            <path d="M0 -100L19 -82H-19Z" fill="#ce3b64"/>
            <path d="M0 -103V-96M-2 -39V-34M-2 -52V-48" stroke-width="4"/>
            <circle cy="-73" r="30" fill="url(#@glow)" stroke="none"/><use href="#@star" y="-73" stroke="none"/>
        </g>
        <g id="@shore">
            <path d="M-6 -57L31 -47L83 -23L154 0H-6Z" fill="#45326f"/>
            <g fill="#372666"><path d="M16 -27V-66Q31 -84 36 -61V-26ZM36 -21L44 -72L56 -21ZM87 -11L104 -44L115 -11Z"/></g>
            <use href="#@beacon" x="67" y="-17"/>
            <path d="M-2 -27L42 -24L66 -31L115 -13L142 0H-4Z" fill="#281e52"/>
            <path d="M25 -14V-30L35 -40L46 -30V-14ZM72 -8V-28L83 -38L94 -28V-8Z" fill="#492b69" stroke="#301a4e" stroke-width="3"/>
            <path d="M33 -30H38V-21H33ZM81 -27H86V-17H81ZM13 -18H18V-14H13Z" fill="#ffd97b"/>
            <path d="M0 3H132L21 14Z" fill="#482963" opacity=".5"/>
        </g>
    </defs>`;
}

function bay(phase) {
    const night=phase==='waiting'||phase==='thanks';
    const dust=repeat(2,i=>`<path d="${repeat(47,j=>`M${(j*137+i*47)%600} ${(j*j*7+i*17)%157}h.1`)}"
        stroke-width="${i+1.5}" stroke="#fffdeb"/>`);
    return `<rect width="600" height="181" fill="url(#@sky)"/>
        <g class="sl-stars" opacity=".72">${dust}</g>
        <g transform="translate(${night?'495 50':'445 107'})" opacity="${phase==='thanks'?0:1}">
            <circle r="${night?54:109}" fill="url(#@glow)"/>
            ${night?
        '<path d="M10 -20A22 22 0 1 0 22 5A19 19 0 0 1 10 -20Z" fill="#ffefaa"/><use href="#@star" x="13" y="-9"/>':
        '<circle r="39" fill="#fffcc6"/>'}
        </g>
        <g opacity="${night ? .22 : .54}">
            <use href="#@cloud" transform="translate(-42 82)scale(1 .66)"/>
            <use href="#@cloud" transform="translate(633 118)scale(-1 .8)"/>
            <use href="#@cloud" transform="translate(396 53)scale(.57 .31)"/>
            <use href="#@cloud" transform="translate(80 144)scale(.8 .46)"/>
        </g>
        <path d="M0 130L82 113L172 162L256 151L310 178L445 150L476 160L580 111L600 107V187H0Z" fill="#985394" opacity=".55"/>
        <path d="M0 137L104 155L127 150L209 171L249 166L309 181L394 159L430 163L515 144L539 150L600 133V186H0Z" fill="#5d488b" opacity=".68"/>
        <rect y="181" width="600" height="64" fill="url(#@sea)"/>
        <path d="M0 181H600" stroke="#ffdda5" stroke-width="2"/>
        <g opacity=".62" stroke="#ffe894" stroke-width="2.2">
            <path d="${repeat(49,i=>`M${(113*i)%590} ${186+(i*17)%53}h${4+3*(i%7)}`)}"/>
            <path class="sl-water" d="${repeat(12,i=>`M${(night?485:425)+i%3*6-i*3} ${186+i*5}h${26+i*4}`)}"/>
        </g>
        <use href="#@shore" transform="translate(0 188)"/>
        <use href="#@shore" transform="translate(600 182)scale(-.79 .79)"/>
        <path d="M0 199L52 212L72 209L151 245H0Z M600 190L575 196L554 218L513 221L475 245H600Z" fill="#18204a"/>
        ${[0,1].map(i=>`<g transform="translate(${i*600} 0)scale(${i?-1:1} 1)">
            <path d="M5 241L8 183Q30 212 28 225Q39 198 48 201L43 228Q66 213 81 216L65 235L107 230L133 245H5Z" fill="#112044"/>
            <path d="M12 219Q4 202 11 198Q18 204 12 219 M37 236Q43 219 54 221Q51 230 37 236M61 241Q78 229 91 235Q84 242 61 241" fill="#45868d"/>
            <use href="#@gem" x="27" y="219"/><use href="#@star" x="79" y="226"/>
        </g>`).join('')}
        <ellipse cx="300" cy="122" rx="181" ry="127" fill="url(#@glow)" opacity=".65"/>`;
}

function stamp(x,y,scale) {
    return `<g transform="translate(${x} ${y})scale(${scale})" stroke="none">
        <path d="M-18 6L-35 42L-21 38L-13 51L0 15L12 49L21 38L34 43L16 5Z" fill="url(#@ink)" stroke="#973e49" stroke-width="2"/>
        <circle cy="4" r="30" fill="#9a4f36"/>
        <circle r="30" fill="url(#@ink)" stroke="#ffde7a" stroke-width="3.5"/>
        <circle r="24" fill="none" stroke="#fff6af" opacity=".6" stroke-width="1.5"/>
        <path d="M0 -20L6 -7L20 -5L10 5L12 18L0 11L-12 18L-10 5L-20 -5L-6 -7Z" fill="url(#@gold)" stroke="#fff9c9" stroke-width="2"/>
        <path d="M0 -16V0L-15 -4L-5 -5Z" fill="white"/>
        <use href="#@star" x="19" y="-19"/>
    </g>`;
}

function envelope(open) {
    const wings=[-1,1].map(side=>`<g transform="scale(${side} 1)">
        <g transform="translate(91 -18)">
            <g class="sl-feathers" fill="url(#@wing)" stroke="#78528b" stroke-width="2.6">
                <path d="M-9 37Q-7 6 27 0Q58 -3 82 -31Q90 -6 68 11Q59 22 40 24Q52 31 66 27Q57 45 34 45Q36 49 45 52Q20 68 -9 37Z"/>
                <path d="M9 27Q23 10 48 10Q26 18 9 27" fill="#aac8fe" stroke="none"/>
            </g>
        </g>
    </g>`).join('');
    const card=`<path d="M-104 -48L-7 -129Q0 -135 7 -129L104 -48V37H-104Z"
            fill="#c97e4d" stroke="#ffe7a0" stroke-width="5"/>
        <g transform="rotate(-5)">
            <rect x="-81" y="-109" width="162" height="126" rx="7" fill="#fffcdd" stroke="#b65d40" stroke-width="3"/>
            <rect x="-74" y="-102" width="148" height="113" rx="4" fill="none" stroke="#e7b262" stroke-width="2"/>
            <path d="M-57 -36H57M-51 -23H30" stroke="#d69567" stroke-width="5"/>
            <use href="#@heart" transform="translate(0 -70)scale(.81)"/>
            <path d="M-48 -82H-42M-50 -71H-37M48 -82H42M50 -71H37" stroke="#f6ab49" stroke-width="4"/>
        </g>`;
    return `<ellipse cx="300" cy="218" rx="100" ry="10" fill="#30154d" opacity=".25"/>
    <g transform="translate(${open?'312 158':'300 124'})rotate(${open?-1:-7})">
        <g class="sl-hover">
            ${open?card:wings}
            <path d="M-104 -48L0 22L104 -48V51Q104 59 95 59H-95Q-104 59 -104 51Z" fill="url(#@paper)" stroke="#95453e" stroke-width="3"/>
            <path d="M-99 -38L-30 5L-99 47Z M99 -38L30 5L99 47Z" fill="#ffdb8f"/>
            <path d="M-102 55L-12 -9Q-2 -17 12 -9L102 55Q101 59 95 59H-95Q-101 59 -102 55Z"
                fill="url(#@paper)" stroke="#c97a43" stroke-width="3"/>
            <path d="M-83 47H83" fill="none" stroke="#ecab51" stroke-width="2.5" stroke-dasharray="5 6"/>
            ${open?'':`<path d="M-104 -48Q-104 -59 -95 -59H95Q104 -59 104 -48V-39L11 23Q0 32 -11 23L-104 -39Z"
                    fill="#95453e" opacity=".36"/>
                <path d="M-104 -48Q-104 -59 -95 -59H95Q104 -59 104 -48L11 14Q0 23 -11 14Z"
                    fill="url(#@paper)" stroke="#9c543d" stroke-width="3"/>
                <path d="M-81 -48H81L0 6Z" fill="none" stroke="#df9a50" stroke-width="2" stroke-dasharray="5 5"/>`}
            ${stamp(0,open?15:3,open ? .75 : 1)}
        </g>
    </g>`;
}

function plane(x,y,scale,tilt) {
    return `<g transform="translate(${x} ${y})rotate(${tilt})scale(${scale} ${Math.abs(scale)})">
        <g class="sl-plane" stroke="#934d51" stroke-width="3.4">
            <path d="M-139 -31L126 -55L-31 73L-56 19Z" fill="url(#@paper)"/>
            <path d="M-56 19L126 -55L-49 63Z" fill="url(#@ink)"/>
            <path d="M-49 63L-19 38L126 -55Z" fill="#4d346d"/>
            <path d="M-42 30L126 -55L-12 79Z" fill="url(#@paper)"/>
            <path d="M-115 -27L69 -44L-80 -7Z" fill="#fffef5" stroke="none"/>
            <path d="M-77 2L-88 -5L60 -36Z M-33 44L-40 32L86 -34Z" fill="url(#@ink)" stroke="none"/>
            <path d="M-17 58L-11 68L53 9" fill="none" stroke="#f7a544" stroke-width="2" stroke-dasharray="4 6"/>
            ${stamp(4,26,.51)}
        </g>
    </g>`;
}

function crossing(thanks) {
    const trail=thanks?'M50 130C100 245 254 200 327 119S417 24 502 58 M539 126C547 16 359 53 288 109S178 203 99 173':
        'M13 146C113 250 239 176 186 127C123 62 52 199 230 139';
    return `<g fill="none" stroke-linecap="round">
        <path d="${trail}" stroke="#fa9833" stroke-width="13" opacity=".45"/>
        <path d="${trail}" stroke="#fff3a0" stroke-width="5"/>
        <path class="sl-trace" d="${trail}" stroke="#fff" stroke-width="7" stroke-dasharray="5 33"/>
    </g>
    ${thanks?`${plane(159,130,.66,23)}${plane(441,109,-.66,23)}
        <g transform="translate(300 123)"><g class="sl-hover">
            <circle r="77" fill="url(#@glow)"/><use href="#@heart" transform="scale(1.42)"/>
            <use href="#@star" x="-35" y="-31"/>
        </g></g>`:plane(304,105,1.12,-5)}`;
}

// Use local IDs so the album, weekly sky and this letter can coexist.
export function squadLetter({phase,tone}={}) {
    const svg=document.createElementNS(NS,'svg');
    if (!Object.hasOwn(skies,phase)) phase='waiting';
    if (!Number.isInteger(tone)||!inks[tone]) tone=0;
    svg.setAttribute('viewBox','0 0 600 245');
    svg.classList.add('squad-letter');
    svg.setAttribute('aria-hidden','true');
    svg.dataset.phase=phase;
    svg.dataset.tone=String(tone);
    const art=phase==='waiting'||phase==='opened'?envelope(phase==='opened'):crossing(phase==='thanks');
    const glints=[[117,121],[161,61],[205,168],[260,35],[367,177],[423,109],[488,160],[370,25],[117,202],[404,216]];
    const sparks=glints.map(([x,y],i)=>`<use href="#@gem" class="sl-glint" style="animation-delay:-${i*.32}s"
        transform="translate(${x} ${y})scale(${.42+i%4*.21})"/>`).join('');
    const hearts=phase==='opened'||phase==='thanks'?
        [[169,96,-17],[196,57,15],[410,77,22],[438,136,-8]].map(([x,y,a],i)=>
            `<g transform="translate(${x} ${y})rotate(${a})scale(${i%2 ? .31 : .46})">
                <use href="#@heart" class="sl-heart" style="animation-delay:-${i*.9}s"/>
            </g>`).join(''):'';
    svg.innerHTML=(palette(phase,tone)+bay(phase)+hearts+art+sparks).replaceAll('@','sq-letter-'+serial+++'-');
    return svg;
}
