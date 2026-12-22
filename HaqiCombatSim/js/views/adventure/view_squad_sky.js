const NS='http://www.w3.org/2000/svg';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
let serial=0;

function svg(className,box,content) {
    const node=document.createElementNS(NS,'svg');
    node.setAttribute('viewBox',box);
    node.setAttribute('aria-hidden','true');
    node.classList.add(className);
    node.innerHTML=content.replaceAll('@','sq-art-'+serial+++'-');
    return node;
}

function gradient(id,colors,diagonal=false) {
    return `<linearGradient id="@${id}" x2="${diagonal ? .4 : 0}" y2="1">${colors.map((color,i)=>
        `<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
}

const symbols=[
    ['sun','#b14817',['#ffffc7','#ffdb40','#ff7040'],
        `<path d="${repeat(8,i=>{
            const a=i*Math.PI/4,pt=(r,angle)=>[20+Math.round(Math.sin(angle)*r),20+Math.round(Math.cos(angle)*r)];
            return `M${pt(12,a-.23)}L${pt(18.5,a)}L${pt(12,a+.23)}Z`;
        })}"/><circle cx="20" cy="20" r="10.4"/>
        <path d="M13 19Q14 12 21 13" fill="none" stroke="#fffed7" stroke-width="3"/>`],
    ['moon','#334b9c',['#fcffff','#a9f3ff','#737afb'],
        '<path d="M18 3A17 17 0 1 0 37 25Q25 31 18 20Q12 13 18 3Z"/><path d="M6 24Q4 16 10 11" stroke="white" fill="none" stroke-width="3"/><path d="M28 4L30 10L36 12L30 14L28 20L26 14L20 12L26 10Z" fill="#ffe169"/>'],
    ['star','#ad5b0c',['#fff9a3','#ffdc3b','#ff992c'],
        '<path d="M20 2L26 13L38 15L29 24L31 37L20 31L9 37L11 24L2 15L14 13Z"/><path d="M20 5V21L6 16L15 15Z" fill="#fffddd" stroke="none"/><path d="M20 21L29 33L27 23L34 17Z" fill="#eb7f22" stroke="none"/>'],
    ['heart','#a12646',['#ffb2c6','#ff617c','#dc254b'],
        '<path d="M20 36C14 31 2 24 2 14C2 3 15 1 20 11C25 1 38 3 38 14C38 23 26 31 20 36Z"/><path d="M7 15Q8 8 14 10" stroke="#ffeadd" fill="none" stroke-width="3.8"/>'],
    ['flower','#7f3698',['#ffc5e4','#f589db','#9e50f1'],
        '<path d="M13 12C6 -1 33 -1 27 12C40 6 43 29 29 24C39 34 19 44 20 30C20 44 1 34 11 24C-3 29 0 6 13 12Z"/><circle cx="20" cy="20" r="7.3" fill="#ffd24b"/><circle cx="18" cy="18" r="2.5" fill="#fff9cf" stroke="none"/>'],
];

export function squadSymbol(index) {
    const [name,ink,colors,art]=symbols[index]||symbols[0];
    const node=svg('squad-symbol','0 0 40 40',
        `<defs>${gradient('tone',colors)}</defs><g fill="url(#@tone)" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${art}</g>`);
    node.dataset.symbol=name;
    return node;
}

// Three linked stretches of the route reveal the matching sections of the illustration.


const whale={
    name:'whale', cuts:[110,206], colors:['#b9fff7','#4cd7ee','#4383dc','#7352ce'],
    stars:[[17,107],[61,63],[114,58],[97,126],[164,155],[201,117],[180,82],[251,105],[283,68],[312,24]],
    links:[[1,3],[2,5],[3,5],[5,7],[4,7],[7,9]],
    art:`
        <g fill="none" stroke="#95fffe" stroke-width="4">
            <path d="M89 47Q84 17 59 20Q40 22 52 35 M95 44Q99 16 123 15Q138 15 134 27"/>
            <path d="M98 46Q109 30 123 33" stroke-width="2.7"/>
        </g>
        <g fill="#8be9ff"><circle cx="53" cy="35" r="5"/><circle cx="134" cy="28" r="4"/>
            <circle cx="89" cy="15" r="4"/><circle cx="27" cy="62" r="5"/><circle cx="12" cy="76" r="2.6"/></g>
        <path d="M135 131Q117 180 77 186Q101 145 90 122Z" fill="#7c67e7"/>
        <path d="M16 115Q9 75 61 63Q136 44 180 82Q237 129 263 89Q250 51 270 36Q295 36 312 14Q317 53 288 66Q315 70 323 97Q283 103 274 105Q220 199 119 176Q44 169 16 115Z" fill="url(#@glass)"/>
        <path d="M17 113Q36 148 97 126Q163 115 198 132Q230 146 272 104Q215 194 123 177Q48 167 17 113Z" fill="#c8fff9"/>
        <path d="M211 134Q221 104 199 90L250 105L239 131Z M288 66L270 36L263 89Z" fill="#426ed1" opacity=".8"/>
        <path d="M19 114Q1 82 61 63L46 85Z M74 64L112 59L150 67L103 72Z M288 66L315 90L279 82Z" fill="#f7fff3" opacity=".7"/>
        <path d="M123 123L144 94Q175 134 202 191Q137 186 123 123Z" fill="url(#@glass)"/>
        <path d="M148 131Q158 163 202 191Q179 166 172 150Z" fill="#b6fbff"/>
        <g fill="none" stroke="#4487b9" stroke-width="2.5">
            <path d="M45 134Q59 147 80 151M73 134Q85 152 109 160M102 131Q115 151 140 169"/>
            <path d="M18 117Q35 141 66 128" stroke="#214573" stroke-width="3"/>
        </g>
        <ellipse cx="79" cy="116" rx="11" ry="5" stroke="none" fill="#ff93ac"/>
        <circle cx="64" cy="103" r="9" fill="#15245a"/><circle cx="66" cy="100" r="3" fill="#fff"/>
        <path d="M137 80L141 88L151 91L141 95L137 104L134 95L126 91L134 88Z" fill="#fff78e"/>
    `,
};

const pegasus={
    name:'pegasus',cuts:[111,196],colors:['#fffbd9','#fff9ff','#b5d4ff','#7d7ee7'],
    stars:[[12,144],[63,108],[96,61],[123,111],[150,53],[201,9],[182,113],[235,129],[260,87],[312,73]],
    links:[[0,3],[2,4],[3,6],[4,6],[5,6],[6,8]],
    art:`
        <path d="M123 101Q82 56 95 7Q108 29 130 33L156 73Z" fill="#a6b5ff"/>
        <path d="M219 121Q250 54 320 72Q303 83 284 84Q315 91 326 113Q305 101 288 112Q310 117 313 143Q270 103 231 140Z" fill="url(#@plume)"/>
        <path d="M228 127Q265 72 300 78M264 102Q284 91 309 103" fill="none" stroke="#fffdb3" stroke-width="3"/>
        <path d="M109 130L77 163L21 183L12 176L62 150L80 119Z M203 133L202 151L245 174L278 183L280 192L241 190L178 157L170 137Z" fill="#91a4f5"/>
        <path d="M84 64Q95 32 127 50L147 96Q90 122 86 70Z" fill="url(#@plume)"/>
        <path d="M59 57L47 34L72 46L91 31L89 52Q109 58 126 89Q137 103 169 100Q233 87 243 127L252 155L292 159L295 171L244 173L212 145L200 134Q160 163 110 147L63 123L16 151L6 145L50 107Q55 104 78 103L82 81L51 90L28 103Q15 108 11 93Q10 86 32 75L44 55Z" fill="url(#@glass)"/>
        <path d="M91 66Q103 92 124 105L112 130L83 113Z M171 101L213 111L182 138L130 137Z M214 124L243 129L252 155Z" fill="#98b4ff"/>
        <path d="M94 53Q73 35 33 59Q35 39 77 44Z M91 50Q136 47 143 79L121 74L142 96Q101 85 91 50Z" fill="url(#@plume)"/>
        <path d="M15 148L6 145L13 137L23 143Z M21 183L12 176L20 172L29 181Z M283 158L292 159L295 171L285 171Z M269 183L278 183L280 192L269 191Z" fill="#df9c52"/>
        <path d="M119 97Q115 49 151 35Q183 24 202 5Q201 34 186 46Q224 36 242 19Q238 56 200 68Q219 71 241 57Q230 93 180 95Q195 103 206 98Q187 125 137 119Z" fill="url(#@plume)"/>
        <path d="M136 97Q137 48 181 37Q152 60 154 76Q188 68 226 41Q212 70 171 80Q191 85 223 73Q197 98 159 96Q167 110 187 109Q149 125 136 97Z" fill="url(#@glass)"/>
        <path d="M78 95Q108 107 122 93L118 109Q98 119 78 108Z" fill="#ffac4e"/>
        <path d="M100 96L110 107L101 120L91 107Z" fill="#67fff0"/>
        <circle cx="51" cy="70" r="6.2" fill="#35224e"/><circle cx="52" cy="68" r="2.1" fill="#fff" stroke="none"/>
        <path d="M20 90L22 89M21 100Q30 101 33 95" fill="none" stroke="#684260" stroke-width="3"/>
        <ellipse cx="63" cy="79" rx="8" ry="3.5" fill="#ff99ac" stroke="none"/>
    `,
};

const sailboat={
    name:'sailboat',cuts:[110,214],colors:['#fffee8','#ffe987','#ff9b55','#e95767'],
    stars:[[26,133],[69,84],[129,32],[99,139],[151,137],[172,56],[213,139],[259,89],[312,131],[251,178]],
    links:[[0,3],[1,3],[2,4],[3,9],[4,6],[4,9],[6,8],[6,9]],
    art:`
        <path d="M137 150V8M221 155V46M50 111L137 26L221 60L294 122" stroke="#ffe2a2" stroke-width="4" fill="none"/>
        <path d="M137 8Q99 -3 65 20L84 24L66 39Q120 17 137 32Z M220 44Q244 34 268 49L255 53L268 66Q238 54 220 62Z" fill="#ff5473"/>
        <path d="M24 133Q92 116 129 32L122 133Q82 117 24 133Z" fill="url(#@plume)"/>
        <path d="M16 114Q48 72 112 42L66 91Z" fill="url(#@glass)"/>
        <path d="M146 134Q161 83 145 32Q201 72 215 139Q177 124 146 134Z" fill="url(#@glass)"/>
        <path d="M155 46Q193 88 188 126L207 131Q205 87 155 46Z" fill="#f05b69"/>
        <path d="M224 138Q231 87 218 63Q258 72 301 125Q254 104 224 138Z" fill="url(#@plume)"/>
        <path d="M163 86L172 70L180 86L195 91L181 98L174 113L167 100L154 92Z" fill="#e54b54"/>
        <path d="M9 130L51 151L245 143L318 116Q301 143 278 151L256 177Q173 198 68 178Z" fill="#8f3e69"/>
        <path d="M11 130L44 135L55 144L246 134L245 127L318 116L274 147L60 158Z" fill="url(#@glass)"/>
        <path d="M67 165Q148 177 256 159L250 171Q152 190 76 176Z" fill="#fa9d51"/>
        <g fill="#fffba5">${repeat(6,i=>`<circle cx="${77+31*i}" cy="${157-i*1.5}" r="4.8"/>`)}</g>
        <path d="M25 178Q66 169 101 185T190 186T294 178 M16 191Q63 180 112 195M224 194Q263 181 314 190" stroke="#75fff6" stroke-width="4" fill="none"/>
    `,
};

function palette(theme) {
    return `<defs>
        ${gradient('sky',['#080e37','#173268','#4461a9','#a466a5','#ffb376'])}
        ${gradient('water',['#fb9f75','#ae6494','#523684','#22284d'])}
        ${gradient('gold',['#fffed2','#ffce59','#e98126','#ffe799'])}
        ${gradient('glass',theme.colors,true)}
        ${gradient('plume',['#fffaad','#ffabae','#df79d9','#7446bb'],true)}
        ${gradient('silk',['#dd86f5','#78e7ef','#64ffbc','#fffaa6'])}
        <radialGradient id="@glow">
            <stop stop-color="#fffac5"/><stop offset=".25" stop-color="#ffcc65" stop-opacity=".8"/>
            <stop offset="1" stop-color="#ffac37" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="@nebula">
            <stop stop-color="#c0bbfe" stop-opacity=".72"/>
            <stop offset="1" stop-color="#7862ea" stop-opacity="0"/>
        </radialGradient>
        <path id="@spark" fill="#fffedc" d="M0 -10Q2 -2 9 0Q2 2 0 10Q-2 2 -9 0Q-2 -2 0 -10Z"/>
        <path id="@star" d="M0 -13L4 -4L13 -4L7 3L8 12L0 8L-8 12L-7 3L-13 -4L-4 -4Z"/>
        <g id="@bead"><circle r="19" fill="url(#@glow)"/><use href="#@spark"/><circle r="3" fill="white"/></g>
        <g id="@isle">
            <path d="M-8 0Q34 -39 69 -24L125 -3L153 0Z" fill="#43366a"/>
            <path d="M-5 -19Q42 -33 84 -9L131 1H0Z" fill="#211f4b"/>
            <path d="M30 -12L40 -70H53L61 -12Z" fill="#ffdbaf"/>
            <path d="M34 -36L56 -48L58 -36L32 -24Z M28 -58V-62H64V-58Z" fill="#c74a60"/>
            <path d="M34 -62V-77H58V-62Z" fill="#ffed9d" stroke="#663155" stroke-width="3"/>
            <path d="M46 -96L65 -77H27Z" fill="#e6526e" stroke="#5f3058" stroke-width="3"/>
            <circle cx="46" cy="-69" r="28" fill="url(#@glow)"/><use href="#@spark" x="46" y="-69"/>
            <path d="M49 -74L179 -122L160 -77L49 -65Z" fill="#fffcaa" opacity=".18"/>
            <path d="M15 -12V-27L26 -38L39 -27L53 -47L74 -27V-12Z" fill="#24214e"/>
            <path d="M55 -31H61V-24H55Z M24 -26H28V-21H24Z" fill="#ffcc78"/>
        </g>
    </defs>`;
}

function backdrop(level) {
    const dust=repeat(3,i=>`<path d="${repeat(83,j=>
        `M${(j*149+i*82)%600} ${(j*j*7+i*91)%206}h.1`)}" stroke-width="${i+.9}" stroke="${['#98ceff','#fffed2','#cbf1ff'][i]}"/>`);
    return `<rect width="600" height="228" fill="url(#@sky)"/>
        <ellipse cx="298" cy="122" rx="339" ry="90" transform="rotate(-13 298 122)" fill="url(#@nebula)"/>
        ${level>=4?`<g class="sq-aurora">
            <path d="M-28 12Q47 104 171 48T398 40T634 -62V104Q490 136 370 73T159 92T-30 122Z" fill="url(#@silk)" opacity=".65"/>
            <path d="M-24 68Q63 162 173 71T396 56T624 18" fill="none" stroke="#81ffe7" stroke-width="8" opacity=".71"/>
            <path d="M-40 151Q97 138 179 69T424 78T629 21" fill="none" stroke="#ffc9fa" stroke-width="12" opacity=".4"/>
        </g>`:''}
        <g class="sq-dust">${dust}</g>
        ${level>=3?`<g class="sq-meteors">${repeat(6,i=>`
            <g transform="translate(${96+i*94} ${29+(i*43)%121})rotate(-22)">
                <g class="sq-meteor" style="animation-delay:-${i*.83}s"><path d="M0 2L114 0L0 -2Z" fill="#ffefbe"/><use href="#@spark" transform="scale(.68)"/></g>
            </g>`)}</g>`:''}
        <circle cx="300" cy="122" r="106" fill="#17134e" opacity=".23"/>
        <g fill="none" stroke="#fff5ae" opacity=".6">
            <circle cx="300" cy="122" r="108" stroke-dasharray="2 7" stroke-width="4"/>
            <ellipse cx="300" cy="122" rx="205" ry="91" transform="rotate(-7 300 122)" stroke-width="1.4"/>
        </g>
        <path d="M0 178Q87 180 142 209L170 200L229 222H369L420 205L454 207L545 178L600 187V229H0Z" fill="#574689"/>
        <rect y="222" width="600" height="54" fill="url(#@water)"/>
        <use href="#@isle" transform="translate(0 224)"/>
        <use href="#@isle" transform="translate(600 224)scale(-.75 .75)"/>
        <path d="M0 224H600" stroke="#ffdfb9" stroke-width="2"/>
        <path class="sq-ripples" d="${repeat(62,i=>`M${(i*113)%600} ${228+(i*13)%44}h${6+i%8*3}`)}" stroke="#ffd6a6" stroke-width="1.9"/>
        <path d="M0 238L48 245L112 276H0Z M600 228L558 247L473 276H600Z" fill="#221f4c"/>
        ${repeat(16,i=>`<use href="#@spark" transform="translate(${(13+i*89)%600} ${(38+i*47)%197})scale(${.35+(i%5)*.12})"/>`)}`;
}


function constellation(theme,progress) {
    const {stars,cuts,links,art}=theme;
    const lit=3*progress;
    const width=[0,...cuts,332][progress];
    const route=stars.slice(1).map((_,i)=>[i,i+1]);
    const line=([a,b])=>`M${stars[a]}L${stars[b]}`;
    return `<g transform="translate(135 23)">
        <defs>
            <linearGradient id="@edge" gradientUnits="userSpaceOnUse" x1="${width-5}" x2="${width+21}">
                <stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/>
            </linearGradient>
            <mask id="@pane"><rect x="-10" y="-5" width="344" height="220" fill="url(#@edge)"/></mask>
            <g id="@design" stroke="#fff2b7" stroke-width="1.8">${art}</g>
        </defs>
        <use href="#@design" opacity=".43"/>
        ${progress?`<g mask="url(#@pane)" class="sq-lit"><use href="#@design"/></g>`:''}
        <g fill="none">
            <path d="${[...route,...links].map(line).join('')}" stroke="#d6f8ff" stroke-dasharray="3 6" stroke-width="2.2"/>
            <path d="${[...route.slice(0,lit),...links.filter(([a,b])=>a<=lit&&b<=lit)].map(line).join('')}" stroke="#fff4a9" stroke-width="3"/>
        </g>
        ${stars.map(([x,y],i)=>progress && i<=lit ?
            `<use href="#@bead" x="${x}" y="${y}" class="sq-pearl"/>` :
            `<circle cx="${x}" cy="${y}" r="4.6" fill="#223265" stroke="#e0f9ff" stroke-width="2"/>`).join('')}
    </g>`;
}

function ornaments(level,progress) {
    const wings=[1,-1].map(sign=>`<g transform="translate(${sign>0?0:600} 0)scale(${sign} 1)">
        <path d="M9 56V23Q23 23 23 9H117 M9 222V253Q23 253 23 267H113" fill="none" stroke="#ffdb8c" stroke-width="2"/>
        <use href="#@spark" x="18" y="18"/>
        ${level>=2?`<g transform="translate(57 4)"><g class="sq-lamp">
            <path d="M0 0V98" stroke="#ffea99" stroke-width="2"/>
            <circle cy="57" r="36" fill="url(#@glow)"/>
            <circle cy="30" r="4" fill="#ffcc52"/>
            <path d="M0 34L19 57L0 80L-19 57Z" fill="#984480" stroke="#ffcf57" stroke-width="3"/>
            <use href="#@star" y="56" fill="url(#@gold)" stroke="#fffed0" stroke-width="2"/>
            <use href="#@spark" y="94"/>
        </g></g>`:''}
        ${level>=5?`<g transform="translate(300 8)">
            <path d="M-26 11Q-50 22 -100 4Q-72 22 -42 19L-26 17Z" fill="url(#@gold)"/>
            <path d="M-45 11Q-50 -3 -68 2Q-63 14 -45 11Z M-64 17Q-83 14 -91 23Q-78 26 -64 17Z" fill="#ffd87b"/>
            <use href="#@spark" x="-111"/>
        </g>`:''}
    </g>`).join('');
    return wings+(level>=5?`<g class="sq-crown" transform="translate(300 5)">
        <path d="M-24 22L-31 2L-12 13L0 -1L12 13L31 2L24 22Z" fill="url(#@gold)" stroke="#fff1b2" stroke-width="2"/>
        <path d="M0 4L6 13L0 21L-6 13Z" fill="#d13271" stroke="#ffe36c" stroke-width="2"/>
        <path d="M-22 25H22" stroke="#ffda79" stroke-width="3"/>
    </g>`:'')+`<g transform="translate(300 246)">
        <path d="M-122 0H122" stroke="#ffe489" stroke-width="2"/>
        <use href="#@spark" x="-127"/><use href="#@spark" x="127"/>
        ${repeat(3,i=>`<g transform="translate(${(i-1)*58} 0)">
            <circle r="20" fill="#241f54" stroke="#ffd793" stroke-width="3"/>
            ${i<progress?'<circle r="25" fill="url(#@glow)"/><use href="#@star" fill="url(#@gold)" stroke="#fffbbe" stroke-width="2"/>':
                '<use href="#@star" fill="#473f77" stroke="#c4cbee" stroke-width="1.8"/>'}
        </g>`)}
    </g>`;
}

function fireworks() {
    return `<g class="sq-fireworks">${[[113,99,'#ffbf64'],[482,86,'#ff89bc'],[519,158,'#72fff8'],[85,166,'#ffe478']].map(([x,y,c],i)=>{
        const rays=repeat(14,j=>{
            const a=Math.PI*j/7, point=r=>[Math.round(r*Math.cos(a)),Math.round(r*Math.sin(a))];
            return `M${point(8)}L${point(j%2?28:39)}`;
        });
        return `<g transform="translate(${x} ${y})scale(${i<2?1.12:.68})">
            <g class="sq-burst" style="animation-delay:-${i*.87+.6}s">
                <path d="${rays}" stroke="${c}" stroke-width="3.2"/>
                <path d="${rays}" stroke="#fffecc" stroke-width="3" stroke-dasharray="1 7"/>
                <use href="#@bead"/>
            </g>
        </g>`;
    }).join('')}</g>`;
}

export function squadSky({theme,progress=0,level=1}) {
    const design=[whale,pegasus,sailboat][theme]||whale;
    const node=svg('squad-sky','0 0 600 276',palette(design)+backdrop(level)
        +(progress===3?fireworks():'')+constellation(design,progress)+ornaments(level,progress));
    node.dataset.theme=design.name;
    node.dataset.progress=String(progress);
    node.dataset.level=String(level);
    return node;
}
