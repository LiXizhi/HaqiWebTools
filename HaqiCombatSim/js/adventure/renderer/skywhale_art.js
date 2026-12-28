// The same little landmark rides the whale on the road, in the sky and in the photograph.
// Only shapes are cached by wildlifeBrush. Animation changes transforms, never cached path strings.
import { createRng } from '../../rng_core.js';
import { wildlifeBrush } from './wildlife_art.js';
import { landmark } from './weather_scenery.js';

const { oval, path, shade, glow, glint } = wildlifeBrush;
const INK = '#202855', WHITE = '#fffdea', GOLD = '#ffc949', AQUA = '#85fff1';
const { PI, sin, cos } = Math;
const skyName = sky => sky === 'glow' || sky === 'gust' ? sky : 'flood';

function place(c, x, y, scale = 1, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
}

function gem(c, x, y, scale) {
    place(c, x, y, scale);
    path(c, 'M0-8 Q1-2 6 0 Q1 2 0 8 Q-1 2-6 0 Q-1-2 0-8Z', GOLD, '#fff7bc', 1.5);
    c.restore();
}

function pine(c, x, y, scale, shade, edge) {
    place(c, x, y, scale);
    path(c, 'M0-24 L7-12 H4 L9-6 H6 L11 0 H-10 L-6-6 H-9 L-4-12 H-7Z', shade, edge, 2);
    path(c, 'M0-22 L-1-11-5-11-1-8-8-6-2-5-4-1-9-1-5-7-8-7-3-13-6-13Z', '#fff9bc66');
    c.restore();
}

function island(c, sky, t, tiny) {
    place(c, 0, -32 + 1.1 * sin(t * 1.8));
    // A ledge of suspended earth and a little cascade tie the travelling landmark to its host.
    path(c, 'M-30 1 Q-26-5-18-4 Q-11-10-1-6 Q4-11 16-6 Q24-7 29 1 L21 6 10 7 4 13-6 11-10 7-24 6Z',
        shade(c, '#feb658', '#8b4660', 0, 10), INK, 2.6);
    path(c, 'M-29 1 Q-24-6-15-4 Q-10-9-2-6 Q6-10 17-6 Q26-6 29 1 Q-3 8-29 1Z',
        shade(c, '#f3ff95', '#24bb75', -6, 9), '#295e51', 1.4);
    if (!tiny) {
        pine(c, -20, -3, .71, '#308677', '#2b3958');
        pine(c, -25, 0, .45, '#68bc68', '#2b3958');
        pine(c, 21, -2, .55, '#66bc66', '#2b3958');
    }
    place(c, -1, -15, .51);
    landmark(c, sky, 3, t * .7);
    c.restore();
    path(c, 'M-16 1 H-9 Q-11 10-15 11 L-16 7-21 9 Q-17 6-16 1Z', '#67eef9', INK, 1);
    path(c, 'M-14 2 Q-14 5-17 7', null, WHITE, 1.4);
    path(c, 'M-7 4 Q8 5 24 2', null, '#fffac0', 1.8);
    c.restore();
}

function tail(c, t, blue) {
    place(c, -53, 1, 1, sin(t * 2 - .8) * .23);
    path(c, 'M9 9 Q-6 15-15-3 C-19-12-31-8-33-29 Q-20-30-12-20 C-13-31-4-37 6-40 Q9-21-4-13 Q-7-6 10-3Z',
        shade(c, '#54fbdc', blue, -36, 40), INK, 3);
    path(c, 'M-30-26 Q-14-24-11-10 Q-10-31 3-36 Q0-24-7-17 Q-11-12-9-5 Q-25-11-30-26Z', '#c5fffc');
    path(c, 'M-29-26 Q-20-25-12-15 M2-35 Q-5-31-7-24', null, '#fff8be', 2);
    path(c, 'M-13 0 L-6-5 M-10 4 L-2-2', null, GOLD, 2.3);
    c.restore();
}

function flipper(c, t, blue) {
    place(c, 4, 31, 1, -.08 + sin(t * 2 + .75) * .21);
    path(c, 'M-7-6 Q-13 4-38 17 C-44 21-39 25-32 26 Q-8 28 6 11 Q11 5 9-1',
        shade(c, '#376bdd', '#34f3dc', 1, 23), INK, 3);
    path(c, 'M-32 22 Q-12 22 5 4 Q-4 20-23 23Z', WHITE);
    path(c, 'M-22 10 Q-21 17-15 18 L-12 16 Q-17 12-16 6Z', GOLD);
    oval(c, -7, 9, 2.7, 2, blue);
    c.restore();
}

function face(c, t) {
    // The highlight, iris and eyelid close together; the blush stays put.
    const blink = Math.max(.04, Math.min(1, (1 - cos(t * 1.65 + 2.1)) * 28));
    oval(c, 38, 20, 9, 4, '#fb8ca0', null, -.1);
    path(c, 'M34 19 L33 21 M39 18 L38 20', null, '#ffd5b8', 1.3);
    place(c, 45, 7);
    if (blink < .19) path(c, 'M-7 1 Q0-6 7 0', null, INK, 3.8);
    else {
        c.scale(1, blink);
        oval(c, 0, 0, 8.7, 10, '#fffcea', INK, 0, 2.4);
        oval(c, 1, .1, 7, 9, '#191a46');
        oval(c, 1, 5, 4.6, 2.5, '#7465be');
        oval(c, 3, -3, 3.1, 3.2, 'white');
        oval(c, -2.3, 2, 1.4, 1.5, AQUA);
    }
    c.restore();
    path(c, 'M40-7 Q45-11 51-9', null, '#c0ffff', 2);
    path(c, 'M59 14 C64 23 78 22 84 13', null, INK, 3);
    oval(c, 59, 14, 1.9, 1.9, INK);
}

// A 180-unit design cell includes both the tail and the horn. Small signs retain their landmark.
export function drawWhale(c, x, y, size, ms = 0, opts = {}) {
    if (!(size > 0)) return;
    const { seed = 1, flip, small, calf, reduce } = opts;
    const sky = skyName(opts.sky);
    const tiny = small || size < 90;
    const t = reduce ? 0 : ms * .001 + ((seed >>> 0) % 157) / 25;
    const wave = sin(t * 2);
    const blue = calf ? '#5650bf' : '#215ac7';
    place(c, x, y, size / 190);
    if (flip) c.scale(-1, 1);
    c.lineJoin = c.lineCap = 'round';
    c.translate(0, (calf ? -10 : 3) + 2.4 * sin(t * 1.65));
    c.rotate(.035 * wave);
    if (!tiny) {
        for (let i = 0; i < 6; i++) {
            const u = (t * .36 + i / 6) % 1;
            const a = -40 - 44 * u, b = 14 + 8 * sin(i * 5 + 2 * u) - u * 14;
            const r = (1 - u) * 3.4 + .85;
            glow(c, a, b, r * 2.2, '#6fefee');
            oval(c, a, b, r * .66, r * .66, WHITE);
        }
    }
    if (!calf && !small) {
        for (let i = 0; i < Math.min(3, opts.bond || 0); i++) {
            const radius = (tiny ? 6 : 4.5) + sin(t * 2 + i);
            const px = -75 + 14 * i, py = 18 + 4 * sin(t + i * 2);
            glow(c, px, py, radius * 1.7, '#ffc83f');
            glint(c, px, py, radius, GOLD);
        }
    }
    tail(c, t, blue);
    place(c, 36, 30, .82, -.35 + sin(t * 2 + 1.15) * .18);
    path(c, 'M-6 5 Q8 23 28 24 Q29 12 11-3Z', blue, INK, 3);
    c.restore();
    c.scale(1, 1 + wave * .016);
    // Reflected light from the clouds on the ventral side.
    const body = 'M-54-3 C-27-2-22-29 14-30 C55-33 85-20 87 4 C90 34 56 53 22 50 C-25 48-27 19-57 10';
    path(c, body, shade(c, calf ? '#cdaaff' : '#1ce9de', blue, -23, 45), INK, 3);
    path(c, 'M-49-1 Q-30-1-8-16 Q2-22 27-21 C51-23 62-14 75-11 Q65-25 31-28 Q-1-32-14-18 Q-32-4-49-1Z', '#c4fffb');
    path(c, 'M-49 10 Q-23 9-2 24 Q25 43 60 23 Q74 26 85 13 Q79 43 37 48 Q7 53-14 36 Q-33 17-49 10Z',
        shade(c, WHITE, '#8ce8ed', 23, 28));
    if (!tiny) {
        path(c, 'M67 25 Q63 34 53 38 M59 28 Q53 37 43 41 M50 32 Q44 39 35 42', null, '#5ea5be', 1.7);
        path(c, 'M-18 2 Q-3-15 17-10 M56-10 L60-8', null, '#c3ffff', 2.9);
        oval(c, 31, -15, 7, 2, '#ffffffbb', null, .1);
    }
    path(c, 'M-38 6 Q-31 8-22 4 C-7-3 6 18 16 7 Q21 1 13 0 Q8 0 10 5', null, '#fec14b', 2.15);
    gem(c, -23, 5, .77);
    gem(c, 26, 0, .89);
    // Keep the markings stable in saved prints, including reduced-motion captures.
    const markings = seed >>> 0;
    if (!tiny) {
        for (let i = 0; i < 5; i++) {
            const bits = (markings >>> (5 * i)) & 31;
            oval(c, -14 + i * 7, 12 + i * 1.3 + (bits & 7) * .6, 1 + bits / 22, 1.12, '#9cfffbd4', null, -.5);
        }
    }
    oval(c, 23, 11, 2, 2, WHITE);
    oval(c, -9, -4, 1.8, 1.8, WHITE);
    if (!calf) island(c, sky, t, tiny);
    path(c, 'M55-21 Q67-33 80-35 L69-14 Q60-12 55-21Z', shade(c, WHITE, '#ffad25', -33, 20), INK, 2.4);
    path(c, 'M65-27 Q67-23 73-22 M71-31 L75-28', null, '#d67832', 2);
    if (!tiny) glint(c, 79, -34, 5 + wave, WHITE);
    face(c, t);
    flipper(c, t, blue);
    c.restore();
}

function flyingFish(c, x, y, scale, turn) {
    place(c, x, y, scale, turn);
    path(c, 'M-7 0 L-15-6 Q-16 1-13 6 L-7 2 Q0 10 10-1 Q2-8-7 0', GOLD, '#7a3342', 1.5);
    path(c, 'M-1 0 Q-9-11-13-9 Q-13-2-1 1 M-3 3 Q-5 10-10 10 Q-8 5-3 3', '#fcffcd', '#fc8954', 1.2);
    oval(c, 5, -1, 1.5, 1.5, INK);
    c.restore();
}

// Thin luminous currents and droplets break the pod's outline without a rectangular backing.
function current(c, w, h, t, bond) {
    place(c, 0, 0);
    c.scale(w / 400, h / 200);
    path(c, 'M-6 121 Q63 88 164 139 C260 190 301 171 410 101 Q298 193 168 149 Q73 99-6 121Z',
        '#7bfafa80');
    path(c, 'M-6 126 Q84 91 167 148 T411 106 M-8 105 Q54 81 112 111', null, '#fffac395', 1.75);
    if (bond >= 2) {
        path(c, 'M35 61 Q124-7 268 45 T390 55 M282 187 Q336 195 395 149', null, '#fff2a0aa', 2.3);
        path(c, 'M41 47 Q105-8 212 23 Q95 5 41 47Z', '#88ffff9e');
    }
    for (let i = 0; i < 10 + 3 * bond; i++) {
        const progress = i * .618 - t * .14, a = progress - Math.floor(progress), x = 400 * a;
        const y = 122 - 32 * sin(a * 6.3 + .55) + 16 * sin(i * 11 + a * 3);
        if (i % 3) oval(c, x, y, 1.7, 1.7, WHITE);
        else glint(c, x, y, 4 + sin(2 * t + i) * 2);
    }
    c.restore();
}

function traces(c, w, h, t, style, seed) {
    place(c, 0, 0);
    c.scale(w / 400, h / 200);
    if (style === 'wild') {
        const rand = createRng(seed);
        for (let i = 0; i < 15; i++) {
            const u = (t * .21 + rand.float()) % 1;
            const x = rand.int(6, 443) - 45 * u, y = u * 197;
            if (x < 4 || x > 396) continue;
            place(c, x, y, .1 + sin(PI * u), .25);
            path(c, 'M0 0 L-1-4 1-32 2-5Z', '#ffcf60a0');
            glint(c, 0, 0, 6.1, GOLD);
            c.restore();
        }
    } else if (style === 'calm') {
        c.translate(8 * sin(t), 3 * sin(2 * t));
        path(c, 'M7 97 C42 99 120 45 131 64 C143 86 103 86 121 69 M283 161 C325 164 386 144 383 119 C382 97 347 107 362 121',
            null, '#ceffeb', 2.7);
        path(c, 'M8 102 Q47 104 91 80 Q58 107 8 102 M341 159 Q385 144 387 126 Q387 145 341 159', AQUA);
    } else if (style === 'lost') {
        const y = 53 + 4 * sin(t * 2);
        glow(c, 327, y, 36, '#ffad1e');
        glint(c, 327, y, 20, GOLD);
        glint(c, 349, y + 13, 6, WHITE);
    } else if (style === 'rest') {
        for (let i = 0; i < 3; i++) {
            const u = (i / 3 + .25 * t + .18) % 1;
            const x = 311 + 40 * u + 5 * cos(t + i), y = 119 - 75 * u;
            const r = 2 + sin(PI * u) * 8;
            oval(c, x, y, r, r, '#b6ffff51', '#eaffff', 0, 1.35);
            oval(c, x - .28 * r, y - .45 * r, .34 * r, .20 * r, WHITE, null, -.6);
        }
    }
    c.restore();
}

function frame(c, x, y, w, h, flip) {
    place(c, x, y);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    if (flip) { c.translate(w, 0); c.scale(-1, 1); }
    c.lineJoin = c.lineCap = 'round';
}

export function drawPod(c, x, y, w, h, ms = 0, opts = {}) {
    if (!(w > 0 && h > 0)) return;
    frame(c, x, y, w, h, opts.flip);
    const { seed = 1, sky, reduce } = opts;
    const t = reduce ? 0 : ms * .001;
    const bond = Math.min(3, Math.max(0, Math.floor(opts.bond || 0)));
    const size = Math.min(.61 * w, 1.13 * h);
    const heroX = (.49 + .014 * cos(t * .9) + .014 * bond) * w;
    const heroY = h * (.515 + .018 * sin(t * 1.1));
    const compact = opts.small || size < 100;
    if (!compact) current(c, w, h, t, bond);
    if (!compact && opts.style) traces(c, w, h, t, opts.style, seed);
    if (!compact && bond && opts.style !== 'rest' && opts.style !== 'lost') {
        place(c, heroX + size * .19, heroY - size * .095, size / 200);
        path(c, 'M0 0 Q-8-37 20-42 Q-4-26 4 0 M3-2 Q13-34 45-23 Q14-25 5 2Z', '#a9ffff', '#fffecb', 1.4);
        for (let i = 0; i < bond * 4; i++) {
            const q = (i / (bond * 4) + t * .73) % 1;
            const x = (45 + 13 * sin(i * 17)) * q, y = -(160 + 48 * sin(i * 5)) * q * (1 - q);
            oval(c, x, y, 1.8, 3.1, AQUA, WHITE, q * PI, 1.1);
        }
        c.restore();
    }
    const calves = [[.147, .24, .35], [.881, .78, .29], [.298, .84, .31]];
    for (let i = 0; i < bond; i++) {
        const [u, v, ratio] = calves[i];
        const x = (u + .013 * sin(t + i)) * w, y = (v + .038 * cos(1.73 * t + i)) * h;
        drawWhale(c, x, y, size * ratio, ms, { seed: seed + i * 43, reduce, calf: true, small: true, flip: i === 1 });
    }
    drawWhale(c, heroX, heroY, size, ms, { seed, sky, reduce, bond, small: compact });
    if (opts.fish) {
        place(c, w * (.88 + .014 * sin(t * 2)), h * (.51 + .057 * cos(t)));
        glow(c, 0, 0, size * .122, '#ffc537');
        flyingFish(c, 0, 0, size * .0076, -.38 + .24 * sin(t * 2));
        c.restore();
    }
    if (!compact) for (let i = 0; i < bond; i++) {
        const p = t * 1.3 + 3 * i;
        flyingFish(c, w * (.073 + .069 * i + .016 * sin(p)), h * (.70 - .057 * i + .075 * cos(p)),
            size * .00365, -.35 + .3 * sin(p));
    }
    c.restore();
}

const skies = {
    flood: ['#135596', '#32c4ea', '#ffffb6', '#53b5c9', '#3287ac', '#134b78', '#7fffee'],
    gust: ['#653e98', '#fc7969', '#fff790', '#ee8759', '#b05153', '#662e5b', '#ffed82'],
    glow: ['#181748', '#5241b1', '#efa4e1', '#9069ca', '#614197', '#241d66', '#74ffc7'],
};

function cloud(c, x, y, scale, tone) {
    place(c, x, y, scale);
    path(c, 'M-59 0 Q-47-9-30-6 Q-28-18-15-14 C-8-41 26-29 25-9 Q37-14 43-4 Q55-4 62 0 Q-5 4-59 0Z M-18 7 Q10 3 43 7Z',
        tone);
    c.restore();
}

export function drawVista(c, w, h, ms = 0, opts = {}) {
    if (!(w > 0 && h > 0)) return;
    frame(c, 0, 0, w, h, opts.flip);
    const sky = skyName(opts.sky), palette = skies[sky], rng = createRng(opts.seed);
    const [high, mid, low, far, near, ink, sun] = palette;
    const t = opts.reduce ? 0 : ms * .001;
    const air = c.createLinearGradient(0, 0, 0, h);
    [high, mid, low, near].forEach((color, i) => air.addColorStop([0, .47, .78, 1][i], color));
    c.fillStyle = air;
    c.fillRect(0, 0, w, h);
    const disc = Math.min(w * .067, h * .13);
    if (sky === 'glow') {
        const halo = c.createRadialGradient(w * .867, h * .23, 0, w * .867, h * .23, disc * 2.6);
        halo.addColorStop(0, sun + '90');
        halo.addColorStop(1, sun + '00');
        oval(c, w * .867, h * .23, disc * 2.6, disc * 2.6, halo);
        place(c, w * .867, h * .23, disc / 25);
        path(c, 'M-3-25 A25 25 0 1 0 25 3 A21 21 0 0 1-3-25Z', '#fff7ad');
        glint(c, 11, -11, 7, WHITE);
        c.restore();
    } else {
        glow(c, w * .867, h * .23, disc * 2.63, sun);
        oval(c, w * .867, h * .23, disc, disc, '#fffcce');
    }
    place(c, 0, 0);
    c.scale(w / 400, h / 200);
    if (sky === 'glow') {
        path(c, 'M0 64 C78-43 245 105 312-1 C239 132 82 5 0 89Z', '#40ffef69');
        path(c, 'M-5 87 C78-17 203 115 313 4', null, '#acffd58c', 2.2);
    }
    for (let i = 0; i < 38; i++) {
        const x = rng.int(2, 398), y = rng.int(1, 151);
        if (i % 6) oval(c, x, y, 1, 1, '#ffffcbc0');
        else glint(c, x, y, 3.6 + sin(t * 2 + i));
    }
    for (let i = 0; i < 6; i++)
        cloud(c, i * 77 + 5 * sin(i + t * .41), rng.int(i >= 4 ? 82 : 36, 140), .45 + rng.float() * .6, '#fffdd990');
    path(c, 'M0 85 L22 105 29 102 76 142 121 124 160 161 208 131 277 161 326 120 347 133 400 69 V201 H0Z', far);
    path(c, 'M0 121 L48 157 79 151 125 180 207 161 309 168 356 133 375 142 400 121 V201 H0Z', near);
    for (let i = 0; i < 10; i++) cloud(c, i * 45, rng.int(165, 193), .9 + rng.float() * .7, '#ffffe6b0');
    path(c, 'M0 146 Q80 196 172 204 H0Z M400 142 Q350 184 254 204 H400Z', ink);
    for (let i = 0; i < 13; i++) {
        const x = 84 * rng.float();
        pine(c, i % 2 ? x : 400 - x, 160 + x * .52, rng.float() + .55, ink);
    }
    c.restore();
    drawPod(c, 0, 0, w, h, ms, { ...opts, flip: false, sky });
    c.restore();
}
