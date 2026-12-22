import { gardenScene } from './view_partner_garden.js';

const NS = 'http://www.w3.org/2000/svg';
const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('');
const clamp = x => Math.max(0, Math.min(1, x));
let serial = 0;

// Each design fits a 300 × 180 sky. The illuminated route follows the seams
// of the illustration, rather than a decorative progress bar below it.
const kite = {
    name:'kite', colors:['#fff69b','#fc8133','#da338a','#763cc6'],
    stars:[[16,146],[65,133],[125,148],[77,46],[184,14],[254,80],[125,148],[157,62],[184,14]],
    chords:[[3,7],[5,7]],
    art:`
        <g fill="none" stroke="url(#@silk)" stroke-width="6">
            <path d="M127 145C80 189 66 85 16 146Q12 151 3 149"/>
            <path d="M77 46C34 45 70 103 23 90" stroke-width="3"/>
            <path d="M254 80C288 105 235 137 290 144" stroke-width="3"/>
        </g>
        <g fill="#ff9878">
            <path d="M39 118L50 127L63 117L62 135L50 129L42 137Z M83 134L89 150L105 146L92 164L88 151L72 151Z"/>
            <path d="M24 90L9 79L14 93L4 100Z M286 144L297 134L294 147L298 157Z"/>
        </g>
        <path d="M77 46Q116 17 184 14Q228 37 254 80L125 148Z" fill="url(#@silk)"/>
        <path d="M77 46L157 62L125 148Z" fill="#59d9ef"/>
        <path d="M184 14L254 80L157 62Z" fill="#ff6582"/>
        <path d="M125 148L157 62L191 73Z" fill="#ffaf43"/>
        <path d="M77 46L133 49L184 14L157 62Z" fill="#fff0a1"/>
        <path d="M77 46L102 73Q126 72 139 87Q110 82 125 148Z M254 80L207 79Q183 115 155 112Q175 116 125 148Z" fill="#24427e"/>
        <path d="M93 47Q114 34 164 24L138 43Z M200 35L237 70L185 60Z" fill="#fafbce" opacity=".72"/>
        <g transform="translate(157 62)rotate(16)">
            <path d="M0 -24Q6 -9 22 0Q8 6 0 27Q-5 8 -22 0Q-6 -8 0 -24Z" fill="#3a5987"/>
            <path d="M0 -14L9 0L0 14L-9 0Z" fill="#ffda6d"/>
        </g>
    `,
};

const stag = {
    name:'stag', colors:['#ffffbd','#67f8f3','#408be2','#8154df'],
    stars:[[28,120],[90,96],[77,52],[112,19],[96,56],[137,84],[203,71],[233,108],[277,133],[221,119],[215,158]],
    chords:[[1,5],[1,4],[5,7],[6,8]],
    art:`
        <g fill="none" stroke="#ffdd8b" stroke-width="4.2">
            <path d="M70 58Q27 43 35 12M46 43L23 35L16 22M39 31L52 13M73 56Q111 41 112 10M92 46Q89 22 79 13M101 35L128 28L141 16M117 30L126 11"/>
            <path d="M35 23L24 12M86 30L94 16M107 24L102 10" stroke-width="2.3"/>
        </g>
        <path d="M115 101L88 128L68 157L90 151L85 146L110 125L147 104Z M195 100L202 129L217 158L238 157L221 149L222 117L205 81Z" fill="#77b9ff"/>
        <path d="M194 80Q226 73 249 48Q249 80 213 92Z" fill="#9affed"/>
        <path d="M48 81L66 56L89 50L117 74Q133 82 156 76Q206 57 218 83L233 110L264 125L282 123L277 133L263 135L224 121L193 102Q150 102 125 115Q105 122 90 106L62 107L28 120L17 115L31 109L58 97L86 93L77 76L59 86Z" fill="url(#@silk)"/>
        <path d="M88 55Q98 39 119 44Q113 58 93 62Z M69 57L60 43L82 52Z" fill="#80edd7"/>
        <path d="M85 59L91 96L113 110L94 73Z M111 74L139 84L124 111Z M194 102L217 84L203 71Z M225 118L233 110L263 132Z" fill="#bbfffe" opacity=".77"/>
        <path d="M89 96L137 84L122 114ZM137 84L203 71L182 102Z M200 88L215 90L225 117Z" fill="#4557ba" opacity=".83"/>
        <path d="M51 80L64 77L59 85Z" fill="#3c458f"/>
        <circle cx="68" cy="67" r="4.7" fill="#07153e"/><circle cx="69" cy="66" r="1.7" fill="white" stroke="none"/>
        <path d="M102 113Q122 117 148 110M190 100Q174 97 161 108" fill="none" stroke-width="2.6"/>
        <g fill="#fffac0" stroke="none">
            <circle cx="154" cy="87" r="3.1"/><circle cx="164" cy="93" r="2.2"/>
            <circle cx="172" cy="83" r="3.3"/><circle cx="183" cy="88" r="2"/>
        </g>
    `,
};

const phoenix = {
    name:'phoenix', colors:['#fffe9a','#ffa426','#f94f65','#9e37be'],
    stars:[[30,135],[103,113],[150,88],[94,40],[24,15],[78,82],[150,88],[211,50],[283,14],[232,77],[159,111],[128,170]],
    chords:[[3,5],[2,7],[7,9],[6,10]],
    art:`
        <path d="M159 77Q138 38 24 15Q42 42 77 52L30 43Q56 74 96 74L61 75Q80 101 134 89Z" fill="url(#@silk)"/>
        <path d="M154 89Q196 64 205 47Q229 22 283 14Q264 45 235 51L278 42Q259 64 224 71L254 66Q228 90 184 88Z" fill="url(#@silk)"/>
        <path d="M24 15Q99 29 150 88L88 53Z M73 50L114 81L45 52L104 69Z M282 15L218 57L191 81L225 39Z M224 70L266 50L208 67Z" fill="#ffe784"/>
        <path d="M145 90C117 122 66 94 30 135Q17 151 8 146Q17 165 54 137Q82 117 125 125Q95 125 72 165Q98 147 118 148Q155 145 158 119Q171 147 129 172Q190 164 187 124Q197 133 242 135Q179 111 170 88Z" fill="url(#@silk)"/>
        <path d="M34 140Q72 97 139 109L90 117Z M85 153L152 112Q150 143 85 153Z M159 111Q191 138 142 167Q167 149 159 111Z" fill="#f75e96"/>
        <path d="M162 55Q119 86 142 111Q167 132 188 81Q193 46 215 50Q209 32 189 33Q174 28 171 15L169 33Q154 24 139 30L168 42Z" fill="url(#@silk)"/>
        <path d="M138 92L166 48L151 82L167 107L180 75Q171 118 155 115Z M191 53L200 43L216 50Z" fill="#fff395"/>
        <circle cx="191" cy="41" r="4.4" fill="#491840"/><circle cx="192" cy="40" r="1.4" fill="white" stroke="none"/>
        <path d="M106 104Q117 99 119 85M185 108Q203 115 217 107L204 113" fill="none" stroke-width="3"/>
    `,
};
const themes = [kite, stag, phoenix];

function linear(name, colors, axis = 'x2="0" y2="1"') {
    return `<linearGradient id="@${name}" ${axis}>` +
        colors.map((color, i) => `<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('') +
        '</linearGradient>';
}

function defs(theme) {
    return `<defs>
        ${linear('night',['#080d32','#131f56','#38347d','#793f91','#fd9a84'])}
        ${linear('sea',['#b779a8','#674693','#364081','#192f68','#091939'])}
        ${linear('silk',theme.colors,'x1=".36" y1="0" x2=".7" y2="1"')}
        ${linear('gold',['#fff799','#fffdeb','#f9a434'])}
        <radialGradient id="@glow">
            <stop stop-color="#fffde1"/><stop offset=".2" stop-color="#ffc855" stop-opacity=".91"/>
            <stop offset="1" stop-color="#ffb748" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="@haze">
            <stop stop-color="#99f8ff" stop-opacity=".51"/><stop offset=".42" stop-color="#5687ff" stop-opacity=".44"/>
            <stop offset="1" stop-color="#a55af9" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="@tail"><stop stop-color="#fffedc"/><stop offset="1" stop-color="#4ff2fc" stop-opacity="0"/></linearGradient>
        <path id="@spark" fill="#fffbd2" d="M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9Z"/>
        <g id="@pearl"><circle r="17" fill="url(#@glow)"/><use href="#@spark"/></g>
        <g id="@comet"><path d="M0 1.4L115 -42L0 -1.4Z" fill="url(#@tail)"/><use href="#@spark" transform="scale(.5)"/></g>
        <path id="@pine" d="M0 0L-18 0L-7 -16L-14 -14L-5 -30L-9 -27L0 -57L9 -27L5 -30L14 -14L7 -16L18 0Z"/>
    </defs>`;
}

function galaxy(y, count) {
    // Individual stars share a handful of paths, including in a full party.
    const dust = repeat(3, layer => {
        const dots = repeat(58 + count*11, i => {
            const x = (i*179 + layer*127) % 600;
            const h = layer === 0 ? ((i*i*11+23) % y)
                : (y*.67 - x*.21 + ((i*i*13+i*83+layer*47)%97 - 48)*(2-layer*.58));
            return `M${x} ${Math.round(h)}h.2`;
        });
        return `<path d="${dots}" stroke="${['#fffdd0','#acf9ff','#fff6ff'][layer]}" stroke-width="${[1.95,1.4,.88][layer]}" opacity=".72"/>`;
    });
    return `<rect width="600" height="${y+4}" fill="url(#@night)"/>
        <g transform="translate(300 ${y*.46}) rotate(-13)">
            <ellipse rx="470" ry="${58+count*4}" fill="url(#@haze)"/>
            <path d="M-370 30Q-270 -54 -103 -16T124 -22Q275 -84 382 -14Q280 -61 168 -8T-110 7T-360 52" fill="#9ee5ff" opacity=".08"/>
            <ellipse rx="328" ry="12" fill="url(#@haze)" opacity=".59"/>
        </g>
        <g class="party-dust">${dust}</g>
        ${repeat(10+count*2,i=>`<use href="#@spark" transform="translate(${(i*137+29)%600} ${(i*i*19+16)%Math.round(y*.87)})scale(${.28+i%4*.11})"/>`)}
        <g transform="translate(48 37)">
            <circle r="32" fill="url(#@glow)" opacity=".65"/>
            <path d="M-3 -15A16 16 0 1 0 16 6A14 14 0 0 1 -3 -15" fill="#fff7b6"/>
            <use href="#@spark" transform="translate(10 -9)scale(.7)"/>
        </g>
        <g class="party-meteor"><use href="#@comet" x="426" y="32"/></g>
        ${count >= 4 ? `<g class="party-rainbow" fill="none">
            ${['#ff6684','#ffad4f','#fff39e','#6cf5aa','#58d7ff','#ab7ffc'].map((c,i)=>
                `<path d="M${73+4*i} ${y}C${127+i*4} ${-50+5*i} ${473-i*4} ${-50+5*i} ${527-i*4} ${y}" stroke="${c}" stroke-width="4.6"/>`).join('')}
        </g>` : ''}
        ${count >= 5 ? `<g class="party-star-rain">${repeat(count+2, i=>
            `<g transform="translate(${40+(i*137)%690} ${(i*i*13)%Math.floor(y*.76)})scale(${.5+(i%4)*.12})">
                <g class="party-drop" style="animation-delay:-${.51*i}s"><use href="#@comet"/></g>
            </g>`)}
        </g>` : ''}`;
}

function coastline(y, h) {
    return `<g transform="translate(0 ${y})">
        <path d="M0 -86L28 -73L57 -74L86 -51L106 -52L185 -15L330 -18L403 -7L492 -44L523 -40L589 -89H600V6H0Z" fill="#514280"/>
        <path d="M0 -62L55 -37L92 -33L133 -12L224 -5L341 -10L461 -7L515 -24L600 -57V4H0Z" fill="#2c305f"/>
        <g fill="#17234d">${repeat(14,i=>{
            const x=i*12, k=(i%3 + 1)*.145 + (14-i)*.048;
            return `<use href="#@pine" transform="translate(${x} 0)scale(${k})"/>
                <use href="#@pine" transform="translate(${600-x} 0)scale(${k*.8})"/>`;
        })}</g>
        <rect width="600" height="${h}" fill="url(#@sea)"/>
        <path d="M0 0H600" stroke="#ffb997"/>
        <g fill="#ffde9b">${repeat(16, i=>`<circle cx="${i*7+86}" cy="${-2-i%4}" r="1.3"/>
            <circle cx="${514-i*7}" cy="${-2-i%3}" r="1.2"/>`)}</g>
        <g class="party-ripples">
            ${repeat(3,i=>`<path d="${repeat(24,j=>`M${(j*179+37*i)%595} ${(j*23+9*i)%h+2}h${5+j%8*3}`)}"
                stroke="${['#91c3ff','#ffb8d8','#ffeaac'][i]}" stroke-width="1.5"/>`)}
        </g>
        <path d="M0 ${h}v-42q103 13 160 42M600 ${h}v-54q-72 34 -161 54Z" fill="#131a42"/>
        ${repeat(7,i=>`<g fill="#0d1737"><use href="#@pine" transform="translate(${i*22} ${h+4})scale(${(8-i)*.19})"/>
            <use href="#@pine" transform="translate(${600-i*20} ${h+10})scale(${(10-i)*.17})"/></g>`)}
    </g>`;
}

function brightness({phase, round, members}) {
    if (phase === 'won') return 1;
    if (phase === 'lobby' || !members.length) return 0;
    // Each player contributes one call and one or two answers per round,
    // followed by the shared lighting step. No private cues enter the SVG.
    const total = members.reduce((n, m) => {
        if (phase === 'light') return n + 5 + Number(!!m.lit);
        return n + (round === 2 ? 2 : 0) + Number(!!m.sent) + (m.step || 0);
    }, 0);
    return clamp(total / (6 * members.length));
}

function constellation(theme, progress, won) {
    const {art, stars, chords} = theme;
    const segments = stars.slice(1).map((_, i) => [i, i+1]);
    const path = ([a,b]) => `M${stars[a]}L${stars[b]}`;
    const route = segments.map(path).join('');
    const lit = Math.floor(progress * segments.length);
    const size = won ? 1.16 : .86;
    const complete = progress * segments.length;
    return `<g transform="translate(${300-150*size} ${won?8:4})scale(${size})" class="party-constellation">
        <ellipse cx="150" cy="90" rx="181" ry="104" fill="url(#@haze)"/>
        <g stroke="#fff2a3" stroke-width="1.7" opacity="${.52+progress*.48}">${art}</g>
        <path d="${route+chords.map(path).join('')}" fill="none" stroke="#cceefe" stroke-dasharray="3 6" stroke-width="1.5"/>
        <g stroke="url(#@gold)" stroke-width="2.5" fill="none" class="party-trace">
            ${segments.map((pair,i)=>`<path d="${path(pair)}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1-clamp(complete-i)}"/>`).join('')}
            ${chords.filter(([a,b])=>Math.max(a,b)<=lit).map(pair=>`<path d="${path(pair)}"/>`).join('')}
        </g>
        ${stars.slice(lit+1).map(([x,y])=>
            `<circle cx="${x}" cy="${y}" r="4.2" fill="#1d315e" stroke="#a2d5f8" stroke-width="2"/>`).join('')}
        ${stars.slice(0,lit+1).map(([x,y])=>
            `<use href="#@pearl" x="${x}" y="${y}" class="party-lit"/>`).join('')}
    </g>`;
}

function fireworks(count) {
    const sites = [[80,116,1.22],[507,78,1.16],[490,196,.83],[115,36,.58],[36,208,.63],
        [563,158,.69],[134,194,.6],[398,31,.48],[570,41,.55],[93,244,.48]];
    const colors = ['#ffae49','#ff6db3','#5cfcff','#fff093','#c496ff'];
    return `<g class="party-fireworks">${sites.slice(0,count).map(([x,y,s],i)=>{
        const rays = 16+count*2;
        const jets = repeat(rays, j=>{
            const angle = 2*Math.PI*j/rays;
            const r = j%2 ? 42 : 57;
            const dx = Math.round(r*Math.sin(angle)), dy = Math.round(r*Math.cos(angle));
            return `M${dx*.27} ${dy*.27}Q${dx*.65} ${dy*.65-5} ${dx} ${dy+5}`;
        });
        return `<g transform="translate(${x} ${y})scale(${s})" style="color:${colors[i%colors.length]};--when:-${.68+i*.87}s">
            <g class="party-burst">
                <circle r="47" fill="url(#@glow)" opacity=".54"/>
                <path d="${jets}" fill="none" stroke="currentColor" stroke-width="2.4"/>
                <path d="${jets}" fill="none" stroke="#ffffcd" stroke-dasharray=".01 9" stroke-width="3.2"/>
                <use href="#@pearl"/>
            </g>
        </g>`;
    }).join('')}</g>`;
}

function foreground(home, scale, h) {
    const scene = gardenScene({...home, seat:0});
    const chart = scene.querySelector('.pg-chart');
    // Keep the shared definitions, earned constellation and everything on
    // the island. Replace only the old, much shorter sky and sea.
    for (const child of [...scene.children]) {
        if (child === chart) break;
        if (child.localName !== 'defs') child.remove();
    }
    chart.setAttribute('transform','translate(386 45)scale(.4)');
    const island = document.createElementNS(NS,'g');
    island.setAttribute('transform',`translate(${300-296*scale} ${h-400*scale})scale(${scale})`);
    island.classList.add('partner-garden-scene');
    island.append(...scene.children);
    return island;
}

export function partySky({party,home}) {
    const theme = themes[party.theme] || kite;
    const count = party.members.length;
    const won = party.phase === 'won';
    const h = won ? 408 : 300;
    const scale = won ? .52 : .4;
    const sea = Math.round(190 * scale);
    const sky = document.createElementNS(NS,'svg');
    sky.classList.add('party-sky');
    sky.dataset.theme = theme.name;
    sky.dataset.phase = party.phase;
    sky.dataset.members = String(count);
    sky.setAttribute('viewBox',`0 0 600 ${h}`);
    sky.setAttribute('aria-hidden','true');
    sky.innerHTML = [defs(theme), galaxy(h-sea,count), coastline(h-sea,sea),
        won ? fireworks(count) : '', constellation(theme,brightness(party),won)]
        .join('').replaceAll('@','party-sky-'+serial+++'-');
    sky.append(foreground(home,scale,h));
    return sky;
}
