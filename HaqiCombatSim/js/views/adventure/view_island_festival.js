import { setText, tr } from '../../locale_runtime.js';
import { button, el } from './primitives.js';
import { gardenScene } from './view_partner_garden.js';

const NS = 'http://www.w3.org/2000/svg';
const palettes = [
    ['#fff9c9', '#ffbf3e', '#f14b1a'],
    ['#ffe6dc', '#ff80a7', '#bc246e'],
    ['#dbfffa', '#49edfb', '#375bbd'],
];
// In the garden's 592 × 400 coordinate system. The three destinations leave
// room for the moon, the tallest roof decoration and the earned chart.
const flights = [
    {from:[84,214], to:[37,107], radius:31},
    {from:[285,272], to:[169,44], radius:43},
    {from:[462,225], to:[312,34], radius:30},
];
const spark = 'M0 -7 Q1 -1 6 0 Q1 1 0 7 Q-1 1 -6 0 Q-1 -1 0 -7';
const repeat = (n, fn) => Array.from({length:n}, (_, i) => fn(i)).join('');
let serial = 0;

function group(className, drawing) {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', className);
    g.innerHTML = drawing;
    return g;
}

function lantern(id, i) {
    const [light, hue, shade] = palettes[i];
    const crest = [
        'M0 -17L4 -8L14 -7L7 0L9 10L0 5L-9 10L-7 0L-14 -7L-4 -8Z',
        'M0 10L-12 -2C-21 -14 -7 -21 0 -12C7 -21 21 -14 12 -2Z',
        'M-2 -18C-21 -13 -15 12 1 11Q12 11 15 1C1 8 -10 -6 -2 -18Z',
    ][i];
    return `<radialGradient id="${id}glow">
            <stop stop-color="${light}"/><stop offset=".44" stop-color="${hue}" stop-opacity=".79"/>
            <stop offset="1" stop-color="${hue}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${id}silk" cy=".62" r=".62">
            <stop stop-color="${light}"/><stop offset=".54" stop-color="${hue}"/>
            <stop offset="1" stop-color="${shade}"/>
        </radialGradient>
        <g id="${id}lamp" stroke-linejoin="round" stroke-linecap="round">
            <circle cy="-4" r="53" fill="url(#${id}glow)"/>
            <path d="M-10 -35Q-11 -60 0 -58Q11 -56 10 -35" fill="none" stroke="#ffde8d" stroke-width="3"/>
            <path d="M-18 -36C-40 -34 -38 20 -16 27H16C38 20 40 -34 18 -36Z"
                fill="url(#${id}silk)" stroke="#fff0af" stroke-width="2.7"/>
            <path d="M-12 -35C-27 -25 -26 11 -11 25M12 -35C27 -25 26 11 11 25
                M-29 -24Q0 -32 29 -24M-29 13Q0 22 29 13" stroke="#fffcce" stroke-width="1.8" opacity=".68" fill="none"/>
            <path d="M-18 -39H18V-33H-18Z M-16 24H16V31H-16Z" fill="#994628" stroke="#ffc968" stroke-width="2.5"/>
            <path d="M-12 -36H10M-10 27H10" stroke="#ffdda1" stroke-width="2"/>
            <path d="${crest}" stroke="${shade}" stroke-width="2" fill="#fffad6"/>
            <path d="M-6 31Q-4 47 -16 51L-10 52L-8 58Q3 46 -1 31M5 31Q4 42 15 45L10 48L10 53Q1 49 1 31"
                stroke="${light}" stroke-width="1.2" fill="${hue}"/>
            <circle cy="36" r="4" fill="#fff7ad" stroke="#d4792c" stroke-width="1.5"/>
            <path transform="translate(-34 -22)" d="${spark}" fill="#fffef0"/>
            <path transform="translate(36 14) scale(.74)" d="${spark}" fill="#fffef0"/>
        </g>`;
}

// Layer fine curling trails, a ring of comets and a sparkling inner rosette.
// The last frame remains as a small blessing, including in reduced motion.
function burst(flight, index, id, theme) {
    const [light, hue] = palettes[theme];
    const [x,y] = flight.to;
    const rays = repeat(16, i => {
        const end = i % 2 ? 38 : 50;
        return `<g transform="rotate(${i*22.5})">
            <path d="M0 -12Q-4 -29 0 -${end}" stroke="${i%2 ? light : hue}" stroke-width="${i%2 ? 1.4 : 2.2}" fill="none"/>
            <circle cy="-${end}" r="${i%2 ? 1.6 : 2.3}" fill="${light}"/>
            <path transform="translate(2 -${end + 7}) scale(${i%2 ? .34 : .62})" d="${spark}" fill="${i%2 ? hue : light}"/>
        </g>`;
    });
    return `<g transform="translate(${x} ${y}) scale(${flight.radius/57})" style="--burst-delay:${[.55,.72,.92][index]}s">
        <g class="festival-burst">
            <circle r="62" fill="url(#${id}glow)" opacity=".59"/>
            <g class="festival-ring">${rays}</g>
            <g fill="#fff9e7">${repeat(8, j=>`<ellipse transform="rotate(${j*45+10})" cy="-19" rx="1.7" ry="6"/>`)}</g>
        </g>
    </g>`;
}

function thread(i) {
    const curve = i === 0 ? 'C90 116 137 92' : 'C208 12 263 14';
    const d = `M${flights[i].to} ${curve} ${flights[i+1].to}`;
    return group('festival-thread', `<path d="${d}" pathLength="1"/>
        <path class="festival-beads" d="${d}" pathLength="1"/>`);
}

export function festivalScene({days, done, decor, cheer = -1, interactive, onComplete}) {
    const stage = el('div', 'festival-stage', gardenScene({days, done, decor, seat:0}));
    const root = el('div', 'festival-scene', stage);
    const play = interactive && cheer === -1;
    if (!play && !palettes[cheer]) return root;

    const id = 'festival' + serial++ + '-';
    const theme = i => play ? i : cheer;
    const sky = document.createElementNS(NS, 'svg');
    sky.setAttribute('viewBox','0 0 592 400');
    sky.setAttribute('aria-hidden','true');
    sky.classList.add('festival-sky');
    sky.innerHTML = '<defs>' + repeat(3, i=>lantern(id+i,i)) + '</defs>';
    const links = group('festival-links', '');
    const fireworks = group('festival-fireworks', '');
    const lamps = group('festival-lamps', '');
    sky.append(links, fireworks, lamps);
    stage.append(sky);

    const released = new Set();
    const connected = new Set();
    function release(i) {
        const {from:[sx,sy], to:[x,y]} = flights[i];
        released.add(i);
        // Even the two outside lanterns can go first, in either order.
        for (let j = Math.min(...released); j < Math.max(...released); j++) {
            if (connected.has(j)) continue;
            connected.add(j);
            links.append(thread(j));
        }
        if (play) {
            const d = `M${sx} ${sy} Q${x+35} ${sy-56} ${x} ${y}`;
            links.append(group('festival-wake',
                `<path d="${d}" stroke="${palettes[i][1]}" stroke-width="4" pathLength="1"/>`));
        }
        lamps.append(group('festival-arrival', `<g transform="translate(${x} ${y})">
            <g class="festival-flight" style="--from-x:${sx-x}px;--from-y:${sy-y}px">
                <g class="festival-float"><use href="#${id}${theme(i)}lamp" transform="scale(.45)"/></g>
            </g>
        </g>`));
        if (released.size === flights.length) {
            fireworks.innerHTML = flights.map((flight,j)=>burst(flight,j,id+theme(j),theme(j))).join('');
            root.classList.add('festival-complete');
        }
    }

    if (!play) {
        flights.forEach((_,i)=>release(i));
        return root;
    }
    root.classList.add('festival-playing');
    const count = el('b','festival-count','0 / 3');
    const hint = el('span','','点亮三盏许愿灯，放飞花火');
    const prompt = el('div','festival-prompt',hint,count);
    prompt.setAttribute('role','status');
    root.append(prompt);
    flights.forEach(({from:[x,y]}, i) => {
        const icon = document.createElementNS(NS,'svg');
        icon.setAttribute('viewBox','-53 -62 106 124');
        icon.setAttribute('aria-hidden','true');
        icon.innerHTML = `<use href="#${id}${i}lamp"/>`;
        const pick = button(icon, () => {
            if (released.has(i)) return;
            pick.remove();
            release(i);
            setText(count, released.size + ' / 3');
            if (released.size === flights.length) {
                setText(hint, '花火升空啦！');
                onComplete();
            }
        }, 'festival-pick');
        pick.setAttribute('aria-label',tr('放飞许愿灯')+' '+(i+1));
        pick.style.left = (x/592*100) + '%';
        pick.style.top = (y/400*100) + '%';
        pick.style.setProperty('--sway-delay',(-i * .67)+'s');
        stage.append(pick);
    });
    return root;
}
