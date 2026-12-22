// The crew can prepare the prism before the masonry arrives. The same
// lantern, crown and rotating beam appear in miniature back at the port.
const star=(x,y,k=1)=>`<use href="#@star" transform="translate(${x} ${y})scale(${k})"
    fill="url(#@gold)" stroke="#fffad0" stroke-width="2"/>`;
function prism(on) {
    return `<g stroke-linejoin="round" stroke-width="4" stroke="#3a2958">
        <path d="M-30 16V-23H30V16" fill="${on?'#fffaa7':'#82f6ff'}"/>
        <path d="M0 -22L17 -3L0 18L-17 -3Z" fill="url(#@gold)"/>
        <path d="M-38 -21Q-30 -46 0 -49Q30 -46 38 -21Z" fill="#e54464"/>
        <path d="M-9 -46L-20 -22H2L-1 -48" fill="#ff9363" stroke="none"/>
        <path d="M0 -46V-62M-37 16H37L29 26H-29Z" fill="url(#@gold)"/>
        ${star(0,-60,.85)}
    </g>`;
}
function cottage(k) {
    return `<g transform="translate(${k?503:217} 225)scale(${k?-.91:1} .93)" stroke="#3c2859" stroke-width="4">
        <path d="M-36 -4V-50L0 -75L35 -44V-4Z" fill="#f8cc93"/>
        <path d="M14 -68V-84H26V-48" fill="#ff774c"/>
        <path d="M-48 -38L-1 -86L46 -38L14 -48L0 -63L-20 -45Z" fill="${k?'#f06280':'#4fb6cb'}"/>
        <path d="M-28 -6V-32H-14V-6ZM0 -34H22V-16H0Z" fill="#fff18d"/>
        <path d="M11 -32V-17" stroke-width="2"/>
    </g>`;
}
function pine(x,y,k) {
    return `<g transform="translate(${x} ${y})scale(${k})" stroke="#24274c" stroke-width="4">
        <path d="M0 -30V3"/><path d="M-33 -16L-16 -43H-25L-8 -67H-15L0 -95L20 -63H13L30 -37H20L36 -16Z" fill="#237c89"/>
        <path d="M-27 -19L-12 -44L-20 -44L-4 -69L0 -88L2 -53L-4 -36L2 -36L-6 -18Z" fill="#72d8b4" stroke="none"/>
    </g>`;
}
function lantern(j,n) {
    const x=j?465+47*n:255-47*n,y=127-46*Math.sin(n*1.08)+n*5;
    return `<g transform="translate(${x} ${y})"><g class="ha-spark" style="animation-delay:${-n*.7}s">
        <circle r="32" fill="url(#@glow)"/>
        <path d="M0 6V22M-11 -13H11L8 10H-8Z" fill="${j?'#ff7283':'#3edacb'}" stroke="#76375b" stroke-width="2"/>
        ${star(0,-1,.5)}
    </g></g>`;
}
export function beaconArt([body,wick],sailed,coast) {
    const lit=body && wick;
    const outline=`<path d="M-52 0L-32 -99H32L52 0Z" fill="#fffbd931" stroke="#fff5ae" stroke-width="4" stroke-dasharray="8 6"/>
        <g stroke="#7c4154" stroke-width="8"><path d="M-48 0V-86M46 0V-86M-56 -72H57M-56 -37H57M-40 -4L40 -70"/></g>
        <path d="M-63 -4V-21H-19V-36H13V-21H31V-4Z" fill="#ffa981" stroke="#653452" stroke-width="4"/>`;
    const tower=`<path d="M-48 0L-32 -102H32L48 0Z" fill="#fff1ce" stroke="#3a285b" stroke-width="5"/>
        <path d="M-32 -86L32 -98L36 -77L-36 -58ZM-39 -40L39 -60L43 -37L-43 -16Z" fill="#ec4e60"/>
        <path d="M-43 -3L-29 -99H-12L-23 -2Z" fill="#624281" opacity=".35"/>
        <path d="M-13 -1V-27Q0 -43 13 -27V-1ZM-7 -54V-65Q0 -77 7 -65V-54Z" fill="#ffe86b" stroke="#4c2d67" stroke-width="5"/>
        <path d="M-46 -106H46L34 -93H-34Z" fill="#feb94a" stroke="#5c3250" stroke-width="5"/>`;
    return `<g>
        <circle cx="168" cy="83" r="105" fill="url(#@glow)"/>
        <path d="M161 47A36 36 0 1 0 194 97A44 44 0 0 1 161 47" fill="#fffaca"/>
        <path d="M-4 117L25 143L51 119L85 151L121 136L151 177H-5ZM562 177L614 139L633 151L687 108L726 146V177Z" fill="#473975"/>
        ${coast}
        <ellipse cx="360" cy="259" rx="301" ry="44" fill="#201958" opacity=".59"/>
        <ellipse cx="360" cy="277" rx="272" ry="36" fill="none" stroke="#adfffa" stroke-width="3" stroke-dasharray="79 22 38 14"/>
        <path d="M82 238L130 203H581L636 240L551 276L441 290L297 287L164 272Z" fill="#582e66" stroke="#342152" stroke-width="6"/>
        <path d="M95 238L139 198L282 188H538L624 236L527 263L362 277L207 267Z" fill="#d99a83"/>
        <path d="M98 232L179 190L326 173L500 181L612 229L561 241L404 260L216 250Z" fill="#48bd9b" stroke="#206276" stroke-width="5"/>
        <path d="M320 223Q398 232 338 250L299 264L404 264Q461 233 382 216Z" fill="#ffdd96"/>
        ${pine(151,220,1.12)}${pine(185,216,1.35)}${pine(544,217,1.48)}${pine(587,222,.92)}
        ${cottage(0)}${cottage(1)}
        <g transform="translate(360 225)">
            ${body?tower:outline}
            ${wick?`<g transform="translate(${body?'0 -127':'78 -26'})">${prism(lit)}</g>`:''}
        </g>
        ${lit?`<g class="ha-shine">
            <path d="M360 98L23 61L36 136Z M360 98L689 50L674 133Z" fill="#fffbad" opacity=".53"/>
            <circle cx="360" cy="98" r="102" fill="url(#@glow)"/>
            <use href="#@twinkle" transform="translate(360 98)scale(1.5)"/>
        </g>`:''}
        ${sailed?`<circle cx="360" cy="161" r="28" fill="#522974" stroke="#ffdf60" stroke-width="4"/>${star(360,161,1.31)}`:''}
        ${[body,wick].map((n,j)=>Array.from({length:n},(_,idx)=>lantern(j,idx)).join('')).join('')}
    </g>`;
}

export function harborCrown() {
    return `<circle cy="65" r="78" fill="url(#@glow)"/>
        <path d="M-28 90L-42 47L-16 59L0 29L16 59L42 47L28 90Z" fill="url(#@gold)" stroke="#562251" stroke-width="4"/>
        ${star(0,68,1.3)}${star(-54,37,.62)}${star(53,30,.53)}`;
}
