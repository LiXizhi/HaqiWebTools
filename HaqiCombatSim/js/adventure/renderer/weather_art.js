// Logical CSS pixels throughout. The view owns the backing scale and clears
// its world overlays each frame. The print is opaque and entirely local.
import { wildlifeBrush } from './wildlife_art.js';
import { landmark, relic, landscape } from './weather_scenery.js';
import { drawRelayScene } from './relay_art.js';

const { path, oval, glint, glow, shade } = wildlifeBrush;
const inks = { flood: '#103e61', gust: '#6f302f', glow: '#281e58' };
const colors = { flood: '#51f5f6', gust: '#ffca3c', glow: '#bca1ff' };
const LIGHT = '#fff8d9';
const GOLD = '#ffcf5c';

function rain(c, w, h, t, count) {
    const spacing = w + 170;
    for (let row = 0; row < 2; row++) {
        c.beginPath();
        for (let i = row; i < count; i += 2) {
            const travel = t * (405 + row * 194 + i % 6 * 21);
            const x = ((i * 137 - travel * .34) % spacing + spacing) % spacing - 85;
            const y = (i * 71 + travel) % (h + 25) - 20;
            const length = row ? 20 : 12;
            c.moveTo(x, y);
            c.lineTo(x - .34 * length, y + length);
        }
        c.lineWidth = row ? 1.2 : .9;
        c.strokeStyle = row ? '#c4efffb8' : '#99dbff80';
        c.stroke();
    }
    for (let i = 0; i < count / 13; i++) {
        const cycle = t * 1.32 + i * .263;
        const f = cycle % 1, n = Math.floor(cycle);
        const x = (i * 175 + n * 147) % w, y = h * (.38 + .58 * ((n * 41 + i * 79) % 107) / 107);
        c.save();
        c.globalAlpha *= 1 - f;
        oval(c, x, y, 3 + 14 * f, 1.7 + 4 * f, '#8edeff52', '#d4ffff', 0, 1.1);
        for (const side of [-1, 1]) oval(c, x + side * 15 * f, y - 12 * Math.sin(f * Math.PI), 1.2, 2.4, '#deffff');
        c.restore();
    }
}

function breeze(c, w, h, t, count) {
    // Two opposing arcs per leaf give each gold fleck a shaded underside.
    for (let i = 0; i < count; i++) {
        const a = t * (1.4 + .35 * (i % 4)) + i * 2.38;
        const x = (149 * i + t * (85 + 33 * (i % 5))) % (w + 110) - 55;
        const y = h + 60 - ((i * 211 + t * 138) % (h + 120)) + 34 * Math.sin(a);
        c.save();
        c.translate(x, y);
        if (i % 6 === 0) {
            c.rotate(-.37 + .23 * Math.cos(a));
            path(c, 'M-48 3 Q-4 -17 22 -5 C40 4 40 -21 23 -15 Q19 -12 22 -9', null, '#fff8c380', 1.5);
            path(c, 'M-32 3 Q-5 -5 12 -3', null, '#fff5c763', 1.1);
        } else {
            c.rotate(a * 1.6);
            const s = .48 + (i % 6) * .11;
            c.scale(s, s * (.28 + .72 * Math.abs(Math.cos(a))));
            path(c, 'M-8 0 Q0 -8 10 -2 Q0 9 -8 0Z', i % 2 ? '#ffa329' : '#ffd95f', '#ffefa3', .8);
            path(c, 'M-7 0 Q0 -7 10 -2Z', '#ffffae');
        }
        c.restore();
    }
}

function lights(c, w, h, t, count, rare) {
    for (let i = 0; i < count; i++) {
        const a = t * (1.5 + i % 4 * .3) + i * 1.73;
        const x = ((i * 149.5 + t * 17) % (w + 90)) + 28 * Math.cos(a / 2) - 45;
        const y = h + 54 - (i * 231 + t * 34) % (h + 120) + 29 * Math.sin(a / 1.7);
        const size = 1.2 + .9 * Math.sin(a);
        const hue = i % 3 === 0 ? '#68ffef' : rare ? '#ffc455' : '#e3ff70';
        oval(c, x, y, size * 5.4, size * 5.4, hue + '27');
        oval(c, x, y, size * 2.3, size * 2.3, hue + '65');
        oval(c, x, y, size, size, '#fffee3');
        if (i % 7 === 0) glint(c, x, y, size * 3.6, hue);
    }
}

export function drawFront(c, { type, w, h, now = 0, rare = false, power = 1 }) {
    if (!Object.hasOwn(inks, type) || !(w > 0 && h > 0 && power > 0)) return;
    const t = now / 1000;
    c.save();
    c.lineCap = 'round';
    c.globalAlpha *= Math.min(1, power);
    const tint = c.createLinearGradient(0, 0, 0, h);
    const sky = type === 'flood' ? '#063a78' : type === 'gust' ? '#ffac33' : '#2a138b';
    tint.addColorStop(0, sky + (type === 'glow' ? 'a6' : '77'));
    tint.addColorStop(.45, sky + (type === 'glow' ? '39' : '13'));
    tint.addColorStop(1, sky + '47');
    c.fillStyle = tint;
    c.fillRect(0, 0, w, h);
    // Keep particle work bounded even on landscape screens and desktop.
    const count = Math.min(48, Math.ceil(w * h / 11500));
    if (type === 'flood') rain(c, w, h, t, count * 4);
    else if (type === 'gust') breeze(c, w, h, t, count);
    else lights(c, w, h, t, count * 2, rare);
    if (rare) {
        const x = w * (.71 + .1 * Math.sin(t * .6));
        const light = c.createLinearGradient(x, 0, x + w * .12, w * .08);
        light.addColorStop(0, '#fff79900');
        light.addColorStop(.6, '#fff8ae36');
        light.addColorStop(1, '#ffe79000');
        c.fillStyle = light;
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 7; i++) {
            const y = h - (t * 51 + i * 161) % h;
            glint(c, x - y * .67 + i * .02 * w, y, 4 + 2 * Math.cos(i + t * 3));
        }
    }
    c.restore();
}

export function drawBeacon(c, { type, now = 0, rare = false, size, restored = false }) {
    if (!Object.hasOwn(inks, type) || !(size > 0)) return;
    const t = now / 1000;
    c.save();
    c.scale(size / 100, size / 100);
    c.lineJoin = c.lineCap = 'round';
    c.translate(50, 47 + 2 * Math.sin(t * 2.5));
    path(c, 'M-12 33 H12 L0 49Z', GOLD, inks[type], 3);
    oval(c, 0, 0, 40, 40, rare ? '#f68938' : '#df8e42', inks[type], 0, 4);
    oval(c, 0, -2, 37, 37, shade(c, inks[type], colors[type], -31, 62), rare ? GOLD : LIGHT, 0, 3.5);
    if (restored) {
        c.scale(.8, .8);
        landmark(c, type, 3, t);
    } else {
        glow(c, 0, 0, 34, colors[type]);
        c.save();
        c.rotate(.12 * Math.cos(t * 2.7));
        c.scale(1.28, 1.28);
        relic(c, type, rare ? 2 : 1, rare);
        c.restore();
    }
    glint(c, -31, -26, 9 + 2 * Math.sin(t * 4), rare ? '#ffe13d' : '#ffffff');
    glint(c, 34, 17, 7 - Math.sin(t * 4));
    if (rare) {
        glint(c, 19, -32, 11);
        glint(c, -27, 31, 6);
    }
    c.restore();
}

function heading(c, { type, rare, depth, stage, name }) {
    c.fillStyle = LIGHT;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = 'bold 11px "Microsoft YaHei", sans-serif';
    c.fillText(rare ? '哈奇世界   /   重逢奇景' : '哈奇世界   /   旅途奇景', 24, 35, 178);
    c.font = 'bold 27px STSong, SimSun, serif';
    c.fillStyle = inks[type];
    c.fillText(name, 24, 69, 199);
    c.fillStyle = '#fff6cb';
    c.fillText(name, 24, 67, 199);
    // A fluted enamel pin. Stars mark depth, the three notches mark repairs.
    c.save();
    c.translate(265, 51);
    const gold = rare ? '#ffeb7b' : '#e5ad69';
    oval(c, 0, 2, 29.5, 29.5, inks[type], inks[type], 0, 3);
    for (let i = 0; i < 24; i++) {
        c.rotate(Math.PI / 12);
        oval(c, 0, -28, 4, 4, gold, inks[type], 0, .75);
    }
    oval(c, 0, 0, 29.5, 29.5, shade(c, '#ffedb2', gold, -30, 60));
    oval(c, 0, 0, 26, 26, inks[type]);
    oval(c, 0, 0, 23, 23, shade(c, colors[type], inks[type], -21, 44), '#fff5b2', 0, .9);
    c.save();
    c.scale(.84, .84);
    relic(c, type, depth, rare);
    c.restore();
    for (const x of depth === 2 ? [-7, 7] : [0]) glint(c, x, -26, 5.9, GOLD);
    for (let i = 0; i < 3; i++) {
        const a = (i - 1) * .34;
        oval(c, 26 * Math.sin(a), 26 * Math.cos(a), 3, 3, i < stage ? '#fff65d' : '#64405a', gold, 0, 1);
    }
    c.restore();
}

function lettering(c, { type, place, day, zh, en }) {
    const ink = inks[type];
    path(c, 'M-2 247 Q74 234 160 246 Q226 255 322 235 V402 H-2Z', ink);
    path(c, 'M-2 254 Q74 239 160 252 Q226 261 322 241 V402 H-2Z',
        shade(c, '#fffbed', '#f5e1b5', 247, 155), GOLD, 2);
    c.textAlign = 'center';
    c.fillStyle = ink;
    c.font = 'bold 16px "Kaiti SC", KaiTi, serif';
    const chars = Array.from(zh);
    if (chars.length <= 17) c.fillText(zh, 160, 293, 275);
    else {
        // Keep punctuation on the line it closes.
        const half = Math.ceil(chars.length / 2);
        let mid = half;
        for (let i = half - 3; i <= half + 3; i++) if ('，？。！、'.includes(chars[i])) mid = i + 1;
        c.fillText(chars.slice(0, mid).join(''), 160, 280, 275);
        c.fillText(chars.slice(mid).join(''), 160, 300, 275);
    }
    c.fillStyle = '#695239';
    c.font = 'italic 16px Georgia, serif';
    const words = en.trim().split(/\s+/);
    if (c.measureText(en).width < 270 || words.length < 2) c.fillText(en, 160, 331, 272);
    else {
        let mid = 1, width = Infinity;
        for (let i = 1; i < words.length; i++) {
            const l = c.measureText(words.slice(0, i).join(' ')).width;
            const r = c.measureText(words.slice(i).join(' ')).width;
            if (Math.max(l, r) < width) { mid = i; width = Math.max(l, r); }
        }
        c.fillText(words.slice(0, mid).join(' '), 160, 321, 272);
        c.fillText(words.slice(mid).join(' '), 160, 340, 272);
    }
    path(c, 'M25 353 H143 M177 353 H295', null, '#be884a', 1.1);
    glint(c, 160, 353, 8, '#bc752b');
    for (const x of [149, 171]) oval(c, x, 353, 1.8, 1.8, '#be884a');
    path(c, 'M30 379 C9 356 51 356 30 379Z', ink);
    oval(c, 30, 369, 2.8, 2.8, LIGHT);
    c.fillStyle = ink;
    c.textAlign = 'left';
    c.font = 'bold 13px "Microsoft YaHei", sans-serif';
    c.fillText(place, 44, 376, 143);
    c.textAlign = 'right';
    c.font = 'bold 14px Georgia, serif';
    const date = new Date(day * 86400000).toISOString().slice(0, 10).replaceAll('-', '.');
    c.fillText(date, 295, 376, 99);
}

/** An illustrated 320 × 400 souvenir. Callers can scale the canvas for export. */
export function drawFieldPrint(c, { type, depth = 1, rare = false, stage = 0, day = 0, place = '', name = '',
    zh = '', en = '', kind = 'hare', variant = 0, seed = 1, relay }) {
    if (!Object.hasOwn(inks, type)) return;
    c.save();
    c.lineJoin = c.lineCap = 'round';
    c.beginPath();
    c.rect(0, 0, 320, 400);
    c.clip();
    const linked = relay && Object.hasOwn(inks, relay.fromType);
    if (linked) {
        drawRelayScene(c, { type, name, stage, depth, kind, variant, seed, relay });
    } else {
        landscape(c, { type, depth, rare, stage, kind, variant, seed });
        heading(c, { type, rare, depth, stage, name });
    }
    const route = linked && relay.source ? relay.source + ' → ' + place : place;
    lettering(c, { type, day, place: route, zh, en });
    c.strokeStyle = inks[type];
    c.lineWidth = 6;
    c.strokeRect(3, 3, 314, 394);
    c.strokeStyle = rare ? GOLD : '#edbf79';
    c.lineWidth = 1.25;
    c.beginPath();
    c.roundRect(9, 9, 302, 382, 12);
    c.stroke();
    for (const [x, y] of [[13, 13], [307, 13], [13, 387], [307, 387]]) glint(c, x, y, 5.4, GOLD);
    c.restore();
}
