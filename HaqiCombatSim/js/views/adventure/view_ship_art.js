// The catalogue and the assembled ship share the same part drawings. Each
// part is in ship coordinates and needs no external texture or sprite.
let iconId=0;
const themes=[
    ['49c3ff','5951df','2c1b7c','ffe370'],
    ['c6fffa','24dec9','1666ac','ffffff'],
    ['ffbf27','fc3e25','a00e54','ffec7a'],
];
const slotNames=['fabric','hull','bow','wake'];
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const star=(x,y,s=1)=>`<path transform="translate(${x} ${y})scale(${s})" d="M0 -11Q2 -2 9 0Q2 2 0 11Q-2 2 -9 0Q-2 -2 0 -11" fill="#ffffef"/>`;
const ring=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;

function snow(x,y,size) {
    return `<g transform="translate(${x} ${y})scale(${size})" stroke="#ebffff" stroke-width="3" fill="none">
        ${repeat(6,i=>`<path transform="rotate(${60*i})" d="M0 0V-18M-5 -13L0 -9L5 -13"/>`)}
    </g>`;
}
function fabric(theme) {
    const left=[
        'M-14 -78Q-65 -71 -96 14Q-70 -6 -56 8Q-38 -2 -20 11Q-40 -44 -14 -78Z',
        'M-16 -77Q-59 -66 -91 15L-58 -6L-61 7L-37 -4L-26 15Q-42 -41 -16 -77Z',
        'M-14 -77Q-46 -71 -75 -35L-63 -38Q-90 -15 -98 22L-71 2L-69 15Q-52 -5 -20 12Q-44 -46 -14 -77Z',
    ];
    const right=[
        'M-3 -78Q76 -64 97 20Q72 4 59 20Q46 6 31 20Q19 12 4 26Q27 -32 -3 -78Z',
        'M-2 -78Q66 -68 93 30L68 8L56 28L34 11L5 24Q27 -27 -2 -78Z',
        'M-2 -78Q49 -74 75 -33L59 -39Q90 -22 99 24L78 9L80 25Q51 1 34 20L39 10L7 28Q25 -41 -2 -78Z',
    ];
    const [light,mid,deep,trim]=themes[theme];
    const design=[
        `<path d="M-29 -68Q-63 -41 -82 4L-65 -1Q-55 -37 -29 -68M11 -67Q54 -37 67 12L84 13Q66 -44 11 -67" fill="#2443ac"/>
        <path d="M36 -37C14 -28 21 9 48 4Q59 2 62 -12C46 0 29 -15 36 -37Z" fill="#ffda42" stroke="#fff7bc" stroke-width="2.5"/>
        ${star(46,-24,.88)}${star(-48,-27,1.26)}${star(-63,-12,.72)}
        <path d="M-72 -11L-49 -26L-36 -14" stroke="#fff7bc" stroke-width="1.8" opacity=".75" fill="none"/>`,
        `<path d="M-22 -70L-81 4L-58 -9L-59 1L-38 -19Z M6 -70L75 11L57 -3L50 10L20 -11Z" fill="#9effbf"/>
        <path d="M-41 -52L-55 -6L-25 -35Z M25 -55L90 21L60 -16L51 -39Z M17 -29L10 15L31 6Z" fill="#7195f0"/>
        <path d="M8 -65L58 -34L55 -29L23 -42Z M-32 -41L-72 -10L-52 -31Z" fill="#fbffff"/>
        <path d="M35 -37L56 -14L40 9L21 -12Z" fill="#3468be"/>
        ${snow(39,-14,.87)}${star(-49,-17,1)}`,
        `<path d="M-25 -65Q-56 -48 -63 -17L-46 -36Q-54 -18 -74 -3Q-51 -8 -39 -22L-44 -10Q-25 -18 -25 -65" fill="#ffcc57"/>
        <path d="M18 -64Q54 -58 74 -10L55 -31Q64 1 86 9L65 5L76 15L35 5Z" fill="#ff811e"/>
        <path d="M16 -51Q32 -45 37 -19L46 -34Q60 -5 52 4Q32 12 19 5Q32 -9 16 -51Z" fill="#ffdf52"/>
        <path d="M36 -16Q43 0 41 4L27 5Z M-47 -51L-59 -35L-42 -44Z" fill="#fff7cb"/>`,
    ];
    return `<g fill="url(#@paint0)" stroke="#302353" stroke-width="4">
        <path d="${left[theme]}"/><path d="${right[theme]}"/>
    </g>
    <path d="M-29 -65Q-65 -34 -80 4L-58 -2L-51 -8L-42 -6L-24 4Q-53 -33 -29 -65" opacity=".36" fill="#${deep}"/>
    <path d="M-15 -74Q-55 -63 -79 -15M-1 -75Q48 -66 76 -27" fill="none" stroke="#${trim}" stroke-width="4"/>
    <path d="M6 -64Q23 -38 13 11L22 6Q31 -25 6 -64" fill="#${light}" opacity=".75"/>
    <path d="M16 -24Q35 -34 71 -32Q45 -63 12 -69Z" opacity=".32" fill="#${mid}"/>
    ${design[theme]}`;
}

function hull(theme) {
    const [light,shade,deep,trim]=themes[theme];
    const style=[
        `<path d="M-98 37Q-85 62 -72 42L-66 60Q-60 45 -49 60Q-85 76 -98 37M63 51Q88 63 98 35Q90 48 76 37Z" fill="#43d8fb"/>
        <path d="M-70 64Q-12 88 66 61Q12 97 -70 64" fill="#a785f7"/>
        ${star(79,46,.9)}${star(-77,49,.92)}
        <path d="M-20 79L-3 90L15 77L-3 72Z" fill="#ffd65f" stroke="#513372" stroke-width="3"/>`,
        `<path d="M-84 55L-64 82L-56 73L-29 91L-22 83L-2 100L25 81L40 89L66 66L80 70L98 33Z"
            fill="#62e7ec" stroke="#27559e" stroke-width="3"/>
        <path d="M-84 56L-64 78L-68 56L-28 87L-37 61L-3 95L-7 64L39 84L41 58L80 67L90 39Z" fill="#497dd8"/>
        <path d="M-2 96L9 62L20 78Z M-30 86L-22 68L-37 62Z M49 71L63 49L78 65Z" fill="#c5fffa"/>
        <path d="M-103 33L-77 58L-52 46L-10 70L35 44L66 55L95 33" fill="#455cc1"/>`,
        `<path d="M-113 20L-128 6L-103 12L-105 -2L-64 26L-81 24L-56 39L-97 34Z" fill="#ff7d25" stroke="#9c2738" stroke-width="3"/>
        <path d="M-85 52L-96 56L-67 67L-73 73L-37 77L-48 84L-8 86L-18 92L42 83L69 68L64 59Z" fill="#921f37"/>
        <path d="M-95 32L-66 55L-80 52L-53 68L-28 74L-52 55L-39 57L-62 40Z M58 50L88 29L78 45L99 32L75 55L84 54L55 67L18 76Z" fill="#ffce3b"/>
        <path d="M-40 68L-6 88L30 66L-6 76Z" fill="#ffb02c"/>`,
    ];
    return `<path d="M-34 28Q-98 26 -120 11L-96 45Q-68 84 -8 80Q66 84 105 38L128 16L80 25Z"
        fill="url(#@paint1)" stroke="#26214d" stroke-width="4"/>
    ${style[theme]}
    <path d="M-112 16Q-7 54 124 16L98 36Q18 61 -96 39Z" stroke="#${deep}" stroke-width="2.5" fill="#${trim}"/>
    <path d="M-95 24Q-7 54 100 24L64 38Q-22 53 -91 33Z" fill="#${shade}"/>
    <path d="M-52 42Q-3 51 51 41" fill="none" stroke="#${light}" stroke-width="2"/>`;
}

function bow(theme) {
    const form=[
        `<path d="M-30 -5L-50 -19L-39 1Q-28 17 -5 24Q32 33 39 9C47 -29 1 -42 -22 -15Z" fill="url(#@paint2)"/>
        <path d="M-36 -6L-39 -24L-31 -17L-21 -26L-23 -7Z" fill="#ffdc59" stroke-width="2.5"/>
        <path d="M-22 0C-17 18 21 23 39 6Q35 29 3 24Q-12 20 -22 0Z" fill="#e5f7ff" stroke="none"/>
        <path d="M-7 4Q-32 -11 -30 13Q-17 8 -10 16" fill="#5fc6ff" stroke-width="2.4"/>
        <path d="M15 -26L22 -40L9 -36L2 -47L-6 -37L-17 -42L-14 -26Z" fill="#ffce40" stroke-width="2.7"/>
        <path d="M25 10Q31 14 37 7" stroke-width="2.4" fill="none"/>`,
        `<path d="M-31 0L-47 -10L-31 8L-42 13C-18 36 26 33 36 1L29 -14L33 -46L11 -30L-12 -26L-38 -47L-33 -10Z" fill="url(#@paint2)"/>
        <path d="M-26 -16L-31 -35L-13 -21ZM18 -21L28 -35L24 -17Z" fill="#7d85d8" stroke="none"/>
        <path d="M-29 10Q-19 -6 0 9Q15 1 18 13L30 7Q8 40 -29 10" fill="#ffffff" stroke="none"/>
        <path d="M-3 8L7 8L3 13Z M-5 -18L2 -25L9 -18L2 -8Z" fill="#225987" stroke="none"/>
        ${snow(1,-18,.33)}`,
        `<path d="M-23 10Q-45 -4 -42 -30L-26 -17L-28 -31L-14 -26L-1 -49L10 -29L23 -33L22 -17L34 -6L40 -1L38 18L18 24L-3 15L-21 25L-35 18Z"
            fill="url(#@paint2)"/>
        <path d="M-15 -18L-26 -51L-5 -25L-12 -33L-5 -31L4 -17" fill="#fff1b0" stroke-width="2.3"/>
        <path d="M-17 -7L-41 -20L-32 -4L-43 -3L-30 9L-16 3" fill="#ffbb28" stroke-width="2.7"/>
        <path d="M9 7Q22 -3 39 6L37 14L21 20L-5 9L-17 17L-11 6" fill="#ffd96c" stroke="none"/>
        <path d="M9 5Q25 17 38 9 M29 2L30 1" stroke-width="3" fill="none"/>
        <path d="M18 9L23 17L26 11Z" fill="#fff" stroke="none"/>`,
    ];
    const x=[17,16,5][theme],y=[-6,-3,-8][theme];
    const eye=(x,y)=>ring(x,y,5.6,'#1b1942')+ring(x+1.4,y-1.6,2.2,'#fff');
    return `<g transform="translate(112 9)">
        <g stroke="#2f2157" stroke-width="3.6">${form[theme]}</g>
        ${eye(x,y)}${theme===1?eye(-13,-2):star(-10,-11,.73)}
        ${ring(x-7,y+8,3.3,'#ff91b3')}
    </g>`;
}

function wake(theme) {
    const [light,mid,deep,trim]=themes[theme];
    const paths=[
        `M-100 64Q-165 46 -226 -15Q-161 35 -110 37Z`,
        `M-73 69Q-169 89 -247 18Q-182 55 -90 42Z`,
        `M-22 75Q-126 121 -226 61Q-130 91 -65 54Z`,
    ];
    const effect=[
        `<path d="M-252 8Q-190 98 -40 72M-205 -4Q-144 49 -63 50" stroke="#fff5ae" stroke-width="3" fill="none"/>
        ${repeat(3,i=>`<path d="M0 -15L4 -5L15 -4L8 3L10 14L0 9L-10 14L-8 3L-15 -4L-4 -5Z" stroke="#a95c20" stroke-width="2.4" fill="#ffdf59"
            transform="translate(${-215+44*i} ${10+33*i})rotate(-15)"/>`)}`,
        `<path d="M-60 63C-172 41 -193 -20 -227 17Q-248 60 -198 52Q-176 44 -194 30"
            fill="none" stroke="#9cffff" stroke-width="6"/>
        ${snow(-218,32,.84)}${snow(-180,67,1.22)}${snow(-129,76,.6)}`,
        `<path d="M-163 44L-194 4L-185 23L-237 -9Q-210 35 -163 44M-135 73L-178 53L-156 56L-240 30Q-198 74 -135 73M-77 74L-148 74L-138 80L-223 71Q-175 118 -77 74"
            fill="#ff8c2d" stroke="#ae2043" stroke-width="2"/>
        <path d="M-214 9L-172 38L-199 26ZM-214 47L-162 64L-193 60ZM-183 81L-126 83L-154 89Z" fill="#ffed92"/>`,
    ];
    return `<g opacity=".9">
        ${paths.map((d,i)=>`<path d="${d}" fill="#${[light,mid,deep][i]}" stroke="#${trim}" stroke-width="2"/>`).join('')}
        <g class="voy-stream">${effect[theme]}</g>
        ${star(-217,67,.78)}${star(-231,6,.57)}${star(-149,25,.53)}
    </g>`;
}

const drawers=[fabric,hull,bow,wake];
const shineAt=[[43,-37],[-61,59],[106,-18],[-174,54]];
function part(id,level) {
    const slot=id%4,theme=Math.floor(id/4);
    const [x,y]=shineAt[slot];
    const [light,mid,deep]=themes[theme];
    const paint=`<linearGradient id="@paint${slot}" x2=".46" y2="1">
        <stop stop-color="#${light}"/><stop offset=".48" stop-color="#${mid}"/><stop offset="1" stop-color="#${deep}"/>
    </linearGradient>`;
    return `<g class="voy-${slotNames[slot]}" data-piece="${id}" data-shine="${level}">
        ${slot===3?'':'<defs>'+paint+'</defs>'}
        ${drawers[slot](theme)}
        ${level?`<g class="voy-pulse">${repeat(level*2,i=>star(x+24*(i%2)-35*Math.floor(i/2),y+11*(i%2)-8,.75+i%2*.3))}</g>`:''}
    </g>`;
}

export function shipParts(gear,shine) {
    return slotNames.map((_,slot)=>{
        const id=gear?.[slot];
        if (!Number.isInteger(id) || id<0 || id>11 || id%4!==slot) return '';
        const n=shine?.[slot];
        return part(id,n===1 || n===2?n:0);
    });
}

// Reframe the silhouette of each part into its own square. Window lights on the
// assembled hull are driven by the live crew, so supply static portholes here.
const fit=['translate(48 74)scale(.47 .78)','translate(48 13)scale(.36 .73)',
    'translate(-62 53)','translate(98 16)rotate(-12)scale(.38 .6)'];
export function shipIcon(id) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.classList.add('ship-icon');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('viewBox','0 0 100 100');
    if (Number.isInteger(id) && id>=0 && id<12) {
        svg.dataset.item=id;
        const slot=id%4;
        const windows=slot===1?repeat(3,i=>`<ellipse fill="#143575" stroke="#ffef95" stroke-width="3" cx="${(i-1)*36}" cy="55" rx="11" ry="6"/>`):'';
        svg.innerHTML=`<g transform="${fit[slot]}">${part(id,0)}${windows}</g>`.replaceAll('@','ship-icon-'+iconId+++'-');
    }
    return svg;
}
