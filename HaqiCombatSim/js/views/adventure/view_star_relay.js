import { setText, tr } from '../../locale_runtime.js';
import { button, el } from './primitives.js';

// In each chart the first five points are the sender's route. The next five
// continue from its tip. Each extra edge lights when both ends are lit.
const CHARTS = [
    {
        name: '纸飞机',
        points: [[48,103],[143,76],[245,51],[350,31],[153,127],[155,198],[212,157],[279,191],[303,137],[327,84]],
        seams: [[0,4],[4,6],[9,3],[5,3]],
        facets: `<path d="M48 103L350 31 153 127Z"/>
            <path class="sr-fold" d="M153 127L155 198 350 31Z"/>
            <path d="M155 198L212 157 350 31Z" opacity=".64"/>
            <path d="M153 127L279 191 350 31Z"/>
            <path class="sr-glass" d="M153 127L350 31 209 109Z M279 191L350 31 276 145Z"/>
            <path class="sr-ink" stroke-dasharray="4 6" d="M22 187Q63 211 94 190C132 164 83 151 92 178Q104 200 139 154"/>`,
    },
    {
        name: '鲸鱼',
        points: [[58,152],[51,92],[121,58],[196,79],[260,120],[293,67],[358,42],[343,123],[254,181],[132,193]],
        seams: [[9,0],[1,9],[3,9],[4,8],[4,7]],
        facets: `<path d="M58 152Q32 126 51 92Q76 52 121 58Q159 58 196 79L260 120Q282 116 293 67Q326 61 358 42Q360 84 323 94Q345 100 357 133L303 125Q280 161 254 181Q180 211 132 193Q82 181 58 152Z"/>
            <path class="sr-fold" d="M51 92L196 79 132 193Z M196 79L254 181 260 120Z M293 67L343 123 260 120Z"/>
            <path class="sr-glass" d="M58 152Q141 171 235 147L303 125Q262 189 206 192Q116 209 58 152Z"/>
            <path d="M154 134Q182 147 200 185Q154 177 140 148Z"/>
            <path class="sr-ink" d="M56 133Q80 151 99 137 M134 46Q120 19 99 34 M138 45Q140 16 164 23"/>
            <circle cx="93" cy="113" r="6" fill="#081e42" stroke="#defbff" stroke-width="2"/>
            <circle cx="95" cy="111" r="2" fill="white" stroke="none"/>`,
    },
    {
        name: '帆船',
        points: [[57,148],[111,93],[180,37],[180,95],[180,149],[109,198],[300,198],[346,149],[288,102],[229,55]],
        seams: [[0,4],[4,7],[5,0],[9,4]],
        facets: `<path d="M57 148Q131 95 180 37L180 149Z M229 55Q252 83 346 149H182Z"/>
            <path class="sr-glass" d="M57 148L180 95V149Z M229 55L222 149H182Z"/>
            <path class="sr-fold" d="M57 148L109 198H300L346 149Z"/>
            <path d="M109 198L180 149 300 198Z M180 37V16L133 23Z"/>
            <path class="sr-ink" d="M45 203Q96 210 146 205T266 207T361 203 M120 218Q196 214 253 219"/>`,
    },
];
const GLYPHS = [
    ['月亮', '#ffe283', 'M11 1.5C-3 4 0 22 12 22Q20 22 22.5 14C14 18 6 10 11 1.5Z'],
    ['桃心', '#ff9ab4', 'M12 21L3 12C-3 4 7 0 12 7C17 0 27 4 21 12Z'],
    ['星星', '#fff5b9', 'M12 1L15 8L23 9L17 14L19 22L12 18L5 22L7 14L1 9L9 8Z'],
    ['菱形', '#7df9f0', 'M12 1L21 12L12 23L3 12ZM12 7L8 12L12 17L16 12Z'],
    ['四叶草', '#b0f69d', 'M12 7C6 -5 -5 6 7 12C-5 18 6 29 12 17C18 29 29 18 17 12C29 6 18 -5 12 7Z'],
];
const NS = 'http://www.w3.org/2000/svg';
const HALF = 5;
const STAR = 'M0 -10 Q1 -1 9 0 Q1 1 0 10 Q-1 1 -9 0 Q-1 -1 0 -10Z';
let sequence = 0;

function svg(viewBox, drawing) {
    const node = document.createElementNS(NS, 'svg');
    node.setAttribute('viewBox', viewBox);
    node.innerHTML = drawing;
    return node;
}

function sky(id) {
    const dust = Array.from({length: 104}, (_, i) => {
        const x = (i * 173 + 13) % 401, y = (i * i * 13 + 5) % 211;
        if (i % 16 === 0) return `<path d="${STAR}" transform="translate(${x} ${y})scale(.52)" fill="#fff3bd"/>`;
        return `<circle cx="${x}" cy="${y}" r="${.45 + i % 4 * .26}" opacity="${.42 + i % 5 * .13}"/>`;
    }).join('');
    return `<defs>
        <linearGradient id="${id}sky" x2="0" y2="1">
            <stop stop-color="#07152f"/><stop offset=".55" stop-color="#192f69"/>
            <stop offset=".85" stop-color="#465090"/><stop offset="1" stop-color="#a574ad"/>
        </linearGradient>
        <radialGradient id="${id}mist">
            <stop stop-color="#5ce0fc" stop-opacity=".45"/><stop offset="1" stop-color="#1a96d3" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${id}jade" x1="0" y1="1" x2=".6" y2="0">
            <stop stop-color="#8261ff"/><stop offset=".55" stop-color="#70e7ff"/><stop offset="1" stop-color="#fff8bf"/>
        </linearGradient>
        <radialGradient id="${id}flare">
            <stop stop-color="#fffee2"/><stop offset=".24" stop-color="#ffd771" stop-opacity=".95"/>
            <stop offset="1" stop-color="#f9af27" stop-opacity="0"/>
        </radialGradient>
    </defs>
    <rect width="400" height="240" fill="url(#${id}sky)"/>
    <ellipse cx="173" cy="112" rx="292" ry="81" transform="rotate(-23 173 112)" fill="url(#${id}mist)"/>
    <path d="M0 85Q80 185 254 55T401 43V0Q256 15 202 67T0 85" fill="#78f2ff" opacity=".05"/>
    <g fill="#cfebff">${dust}</g>
    <path d="M0 184L28 202L52 199L99 222L145 215L197 229L272 212L315 216L365 184L400 198V240H0Z" fill="#1a2659"/>
    <path d="M0 200L50 224L128 225L170 238L245 228L311 224L400 203V240H0Z" fill="#0a1a3f"/>
    <g fill="#f9d396"><path d="M30 219h2v2h-2z M36 221h3v2h-3z M303 222h3v2h-3z M313 221h3v2h-3z M320 220h3v2h-3z"/></g>`;
}

function chartView(chart, count) {
    const id = 'relay' + sequence++;
    const points = chart.points;
    const pairs = points.slice(1).map((_, i) => [i, i + 1]).concat(chart.seams);
    const links = pairs.map(([a, b]) =>
        `<path d="M${points[a]}L${points[b]}" data-unlock="${Math.max(a, b) + 1}"/>`).join('');
    const stars = points.map(([x, y], i) => `<g transform="translate(${x} ${y})" data-unlock="${i + 1}">
        <circle r="23" fill="url(#${id}flare)"/>
        <path d="${STAR}" fill="#ffffec" stroke="#ffd569" stroke-width="1.3"/>
        <circle class="sr-pin" r="4" stroke="#90c1eb" fill="#182d5b" stroke-width="1.6"/>
    </g>`).join('');
    const art = svg('0 0 400 240', sky(id) +
        `<g class="sr-artwork" fill="url(#${id}jade)">${chart.facets}</g>
         <g class="sr-links" fill="none">${links}</g><g class="sr-stars">${stars}</g>`);
    art.classList.add('relay-art');
    art.setAttribute('role', 'img');
    art.setAttribute('aria-label', tr(chart.name));
    const pieces = art.querySelectorAll('[data-unlock]');
    function illuminate(n) {
        for (const p of pieces) p.classList.toggle('sr-lit', Number(p.dataset.unlock) <= n);
        art.classList.toggle('sr-complete', n === points.length);
    }
    illuminate(count);
    return {art, illuminate};
}

export function relayArt(pattern, progress = 2) {
    return chartView(CHARTS[pattern] || CHARTS[0], progress * HALF).art;
}

function symbol(index) {
    const [, color, d] = GLYPHS[index];
    const icon = svg('0 0 24 24', `<path d="${d}" fill="${color}" fill-rule="evenodd"/>`);
    icon.setAttribute('aria-hidden', 'true');
    return icon;
}

export function starRelay({pattern, half, onComplete}) {
    const chart = CHARTS[pattern] || CHARTS[0];
    const start = half === 2 ? HALF : 0;
    const {art, illuminate} = chartView(chart, start);
    const field = el('div', 'relay-field', art);
    const guide = el('div', 'relay-guide');
    const status = el('span', 'relay-status');
    status.setAttribute('role', 'status');
    const counter = el('strong', 'relay-count');
    const header = el('div', 'relay-instruction', status, counter);
    const root = el('div', 'star-relay', header, guide, field);
    const steps = [];
    let lit = 0;

    function update(missed = null) {
        const done = lit === HALF;
        root.dataset.state = done ? 'done' : missed ? 'retry' : 'playing';
        for (const [i, {chip, pick}] of steps.entries()) {
            chip.classList.toggle('sr-past', i < lit);
            if (i === lit) chip.setAttribute('aria-current', 'step');
            else chip.removeAttribute('aria-current');
            pick.classList.toggle('sr-miss', pick === missed);
            pick.hidden = i < lit;
        }
        illuminate(start + lit);
        counter.textContent = lit + ' / ' + HALF;
        if (done) {
            setText(status, start ? '你们一起点亮了整幅星图！' : '点亮一半啦，留给搭档接力！');
            onComplete();
        } else {
            const hint = missed ? '再试一次，找{shape}' : '在星图上点{shape}';
            setText(status, hint, {shape: GLYPHS[steps[lit].index][0]});
        }
    }

    chart.points.slice(start, start + HALF).forEach(([x, y], i) => {
        const index = (i * (start ? 3 : 2) + CHARTS.indexOf(chart) + (start ? 1 : 0)) % HALF;
        const label = tr(GLYPHS[index][0]);
        const chip = el('span', 'relay-step', symbol(index));
        chip.setAttribute('role', 'img');
        chip.setAttribute('aria-label', label);
        guide.append(chip);
        const pick = button(symbol(index), () => {
            if (i < lit) return;
            if (i !== lit) {
                pick.animate?.([{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'none'}],
                    {duration: globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 190});
                update(pick);
                return;
            }
            lit++;
            update();
        }, 'relay-pick');
        pick.style.left = x / 4 + '%';
        pick.style.top = y / 2.4 + '%';
        pick.setAttribute('aria-label', label);
        field.append(pick);
        steps.push({chip, pick, index});
    });
    update();
    return root;
}
