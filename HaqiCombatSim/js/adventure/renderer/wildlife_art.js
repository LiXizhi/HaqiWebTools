// All three scenes fit in a 100-unit square so the same drawings can be
// stamped onto a page or rendered over a small touch target in the world.
const INK = '#382d49', CREAM = '#fff8d8', GOLD = '#ffe46c';
const colors = {
    hare:   ['#ffffff', '#a1c9f3', '#ff91ab'],
    fox:    ['#ffbe4a', '#ed5126', '#a33041'],
    turtle: ['#c9fa65', '#22af7d', '#126d64'],
    bird:   ['#88edff', '#3e73de', '#34479a'],
    sun:    ['#fff58a', '#ff9e1c', '#ca512c'],
    night:  ['#5c83ec', '#35308d', '#1b1b66'],
};

// Only literal paths are cached. All animation is local to the canvas transform.
const outlines = new Map();
function path(c, d, fill, stroke, width = 2.8) {
    if (!outlines.has(d)) outlines.set(d, new Path2D(d));
    const p = outlines.get(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(p); }
}

function oval(c, x, y, rx, ry, fill, stroke, angle = 0, width = 2.8) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
    c.fillStyle = fill;
    c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
}

function shade(c, top, bottom, y, h) {
    const grad = c.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    return grad;
}

function glint(c, x, y, r, fill = GOLD) {
    c.save();
    c.translate(x, y);
    c.scale(r / 10, r / 10);
    path(c, 'M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-2 1 -8 0 Q-1 -1 0 -10Z', fill, '#fffcdf', 1.7);
    c.restore();
}

function glow(c, x, y, r, color) {
    const grad = c.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, '#fffac3');
    grad.addColorStop(.5, color + 'aa');
    grad.addColorStop(1, color + '00');
    oval(c, x, y, r, r, grad);
}

// The field camera uses the same ink, including the literal-path cache.
export const wildlifeBrush = { path, oval, shade, glint, glow };

function badge(c, x, y, v) {
    if (!v) return;
    c.save();
    c.translate(x, y);
    if (v === 1) {
        path(c, 'M0 -6 L5 0 0 5 -5 0Z', '#27c9c2', '#fffdd2', 1.8);
        path(c, 'M-3 0 L0 -4 0 0Z', '#ddffff');
    } else {
        path(c, 'M1 -6 Q2 -1 7 -1 L3 2 4 6 0 4 -5 6 -4 1 -7 -2 -2 -2Z', GOLD);
        for (const side of [-1, 1]) {
            oval(c, side * 10, -3, 1.5, 1.5, CREAM);
            oval(c, side * 14, 0, 1, 1, CREAM);
        }
    }
    c.restore();
}

// The highlight belongs to the upper lid, so it vanishes with each blink.
function face(c, y, t, v, beak = false) {
    c.save();
    c.translate(0, y);
    const shut = Math.cos(t * 1.75 + 2) > .989;
    for (const side of [-1, 1]) {
        c.save();
        c.translate(side * 12, 0);
        oval(c, side * 4, 5, 5, 2.4, '#ff8a80');
        if (shut) path(c, 'M-4 0 Q0 4 4 0', null, INK, 2.5);
        else {
            oval(c, 0, -1, 4.2, 5.7, '#281d3b');
            oval(c, 0, 1.9, 2.9, 1.8, '#985667');
            oval(c, -.9, -3, 1.9, 2, 'white');
        }
        c.restore();
    }
    if (beak) {
        path(c, 'M-6 2 Q0 -4 6 2 Q5 6 0 8 Q-4 7 -6 2Z', '#ffac22', INK, 2);
        path(c, 'M-4 2 Q0 -2 4 2Z', GOLD);
    } else {
        path(c, 'M-3 1 Q0 -1 3 1 Q3 3 0 4 Q-3 3 -3 1Z', INK);
        path(c, 'M-6 6 Q-4 10 0 6 Q4 10 6 6 M0 3 V6', null, INK, 1.7);
    }
    badge(c, 0, -10, v);
    c.restore();
}

function paws(c, x, coat) {
    oval(c, x, 22, 20, 18, coat, INK);
    oval(c, x + 2, 28, 13, 12, CREAM);
    for (const side of [-1, 1]) {
        oval(c, x + side * 14, 35, 9, 6, CREAM, INK, -.2 * side);
        oval(c, x + side * 10, 25, 5.7, 8, coat, INK, .42 * side, 2);
    }
}

function hare(c, t, v, [hi, lo, pink], pose) {
    const coat = shade(c, hi, lo, 10, 27);
    // A curled cloud tail and the same soft scallops on the ears.
    path(c, 'M-23 32 C-41 41 -48 24 -38 19 C-39 7 -22 8 -21 17 Q-7 21 -23 32Z', coat, INK);
    path(c, 'M-36 23 Q-29 18 -29 26', null, 'white', 3);
    paws(c, -3, coat);
    c.save();
    c.translate(4, 2 * Math.sin(t * 3));
    for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.translate(11, -11);
        c.rotate((pose === 0 ? .68 : 0) + .1 * Math.sin(3.5 * t + side) + .24 * Math.max(0, Math.sin(2 * t)) ** 8);
        path(c, 'M-6 4 C-12 -15 -4 -38 8 -34 C15 -33 17 -25 14 -20 Q23 -11 13 -5 L7 5Z',
            shade(c, hi, lo, -34, 39), INK);
        path(c, 'M-3 -2 C-4 -27 13 -34 8 -14 Q13 -12 6 0Z', v ? CREAM : pink);
        c.restore();
    }
    path(c, 'M-26 -2 C-24 -27 22 -23 26 -3 C38 7 24 20 0 19 C-25 20 -37 8 -26 -2Z',
        shade(c, hi, lo, -17, 37), INK);
    path(c, 'M-25 8 Q-22 1 -14 3 Q-7 -4 0 1 Q10 -3 14 3 Q22 0 25 8 Q19 16 0 16 Q-18 16 -25 8Z', '#fffcf1');
    path(c, 'M-16 -11 Q-11 -16 -5 -16', null, '#ffffff91', 2.8);
    face(c, 2, t, v);
    c.restore();
}

function fox(c, t, v, [hi, lo, tip], pose) {
    c.save();
    c.translate(-1, 24);
    c.rotate(.06 * Math.sin(t * 2.7));
    path(c, 'M0 8 C-34 17 -53 -10 -30 -34 L-29 -28 Q-16 -37 -24 -53 C-2 -41 -4 -17 -15 -13 Q-13 -6 3 -6Z',
        shade(c, hi, lo, -42, 53), INK);
    path(c, 'M-31 -30 L-30 -25 Q-13 -34 -21 -48 Q-10 -38 -11 -24 L-18 -19 -19 -24 -23 -17 -34 -17Z', CREAM);
    // The tail is the wick of a little paper lantern.
    if (pose === 2) glow(c, -24, -54, 17, '#ffb71b');
    oval(c, -24, -54, 8.6, 9.5, shade(c, '#ffff96', '#ff7215', -60, 13), '#894026', 0, 2.5);
    path(c, 'M-27 -63 H-21 M-27 -45 H-21', null, INK, 3);
    oval(c, -24, -55, 4.5, 6.3, pose === 2 ? '#fff886' : '#fd8126');
    if (pose === 2) glint(c, -24, -54, 5 + Math.sin(5 * t), 'white');
    c.restore();
    paws(c, 10, shade(c, hi, lo, 8, 28));
    c.save();
    c.translate(10, -3 + 1.6 * Math.sin(t * 3));
    c.rotate(.05 * Math.sin(2 * t));
    for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path(c, 'M3 -14 Q12 -30 27 -32 Q31 -15 21 0Z', tip, INK);
        path(c, 'M8 -11 Q15 -22 23 -24 Q23 -14 18 -6Z', '#ffb19b');
        c.restore();
    }
    path(c, 'M-31 2 L-25 -2 C-19 -29 20 -29 25 -2 L31 2 26 4 30 7 Q20 21 0 22 Q-19 21 -30 7 L-26 5Z',
        shade(c, hi, lo, -20, 27), INK);
    path(c, 'M-27 4 Q-17 7 -7 3 L0 6 7 3 Q17 7 27 4 Q20 19 0 20 Q-21 18 -27 4Z', CREAM);
    path(c, 'M-18 -12 Q-15 -16 -9 -17', null, '#ffffe79c', 2.7);
    face(c, 2, t, v);
    c.restore();
}

function turtle(c, t, v, [hi, lo, moss], pose) {
    const skin = v === 2 ? '#8fdaed' : '#bfed7a';
    for (const x of [-28, 3, 23]) oval(c, x, 28, 9, 10, skin, INK, x / 60);
    oval(c, -10, 15, 33, 15, shade(c, CREAM, '#e1a64b', 15, 14), INK);
    c.save();
    c.translate(-12, 0);
    path(c, 'M-32 9 C-31 -32 24 -40 33 10 Q4 24 -32 9Z', shade(c, hi, lo, -22, 37), INK);
    path(c, 'M-27 8 L-23 -5 -13 -7 -6 3 -10 12Z M-8 13 L-3 3 9 2 17 12Z M-21 -8 L-17 -17 -7 -20 -11 -9Z',
        moss);
    path(c, 'M-10 -7 L-4 -19 9 -18 16 -9 8 0 -3 1Z', hi, moss, 2);
    path(c, 'M-33 7 Q0 20 31 8 Q38 7 34 15 Q0 28 -33 14 Q-37 11 -33 7Z',
        v === 2 ? '#b1a5ff' : GOLD, INK, 2.3);
    path(c, 'M-28 -7 Q-20 -28 -1 -24 Q19 -25 26 -11 Q18 -5 10 -12 Q4 -5 -5 -11 Q-12 -3 -19 -9 Q-25 -4 -28 -7Z',
        shade(c, '#ddff63', '#55c851', -21, 15), '#295d50', 2);
    c.translate(-2, -21);
    c.rotate(.1 * Math.sin(2.8 * t));
    path(c, 'M0 0 Q-1 -13 10 -15', null, '#295d50', 4);
    path(c, 'M1 -5 Q-17 -2 -21 -17 Q-5 -19 1 -5Z', '#93ee47', '#295d50', 2.4);
    path(c, 'M-4 -7 L-15 -13', null, CREAM, 2);
    if (pose === 2) {
        c.save();
        c.translate(10, -13);
        c.rotate(.2 * Math.sin(t * 3));
        for (let i = 0; i < 5; i++) {
            c.rotate(2 * Math.PI / 5);
            oval(c, 0, -7, 5.3, 7, shade(c, '#fff2e3', '#ff6095', -12, 9), '#903b58', 0, 1.8);
        }
        oval(c, 0, 0, 5, 5, GOLD, '#a34728', 0, 1.6);
        c.restore();
    } else oval(c, 11, -14, 6, 8, shade(c, '#fff7b8', '#ff5f8a', -22, 15), '#75434c', .43, 2.3);
    c.restore();
    c.save();
    c.translate(20, 6 + 2 * Math.sin(2.5 * t));
    c.rotate(.06 * Math.sin(t * 2));
    oval(c, 0, 0, 25, 21, shade(c, v ? hi : skin, lo, -18, 35), INK);
    path(c, 'M-21 6 Q-9 4 0 1 Q11 5 21 6 Q18 18 0 19 Q-15 19 -21 6Z', CREAM);
    face(c, 1, t, v);
    c.restore();
}

function bird(c, t, v, [hi, lo, tips], pose) {
    c.save();
    c.translate(4, -2 + 2 * Math.sin(4 * t));
    c.save();
    c.rotate(.08 * Math.sin(5 * t));
    path(c, 'M-13 7 Q-31 10 -46 4 Q-43 20 -32 19 L-40 27 Q-24 33 -10 17Z', hi, INK);
    path(c, 'M-29 16 Q-35 16 -40 10 Q-30 14 -20 11 L-22 20 -35 24Z', tips);
    c.restore();
    for (const x of [-6, 13]) oval(c, x, 35, 7, 4.4, '#ffab37', INK, -.2);
    const spread = pose === 2;
    if (spread) {
        for (const side of [-1, 1]) {
            c.save();
            c.scale(side, 1);
            c.translate(17, 4);
            c.rotate(.17 * Math.sin(t * 12));
            path(c, 'M0 6 Q6 -14 31 -28 Q35 -16 28 -10 L33 -13 Q35 0 25 3 L31 2 Q24 21 0 6Z',
                shade(c, hi, lo, -19, 29), INK);
            path(c, 'M25 -15 L11 -2 M26 -5 L14 3', null, CREAM, 2.8);
            c.restore();
        }
    }
    const coat = shade(c, hi, lo, -18, 45);
    oval(c, 2, 5, 32, 31, coat, INK);
    path(c, 'M-19 -8 Q-9 -15 4 -6 Q16 -14 24 -6 Q31 3 23 22 Q2 43 -17 22 Q-26 3 -19 -8Z', CREAM);
    path(c, 'M-13 -21 Q-24 -28 -21 -34 L-11 -31 Q-14 -36 -7 -40 Q-9 -32 4 -28 Q11 -25 9 -21',
        hi, INK, 2.5);
    if (!spread) {
        c.save();
        c.translate(-20, 7);
        c.rotate(.32 * Math.sin(t * 6));
        path(c, 'M2 -2 C-4 -9 -14 -1 -22 12 Q-17 16 -13 14 L-15 19 Q-10 22 -6 20 L-5 23 Q8 16 2 -2Z',
            shade(c, hi, lo, 1, 18), INK);
        path(c, 'M-17 9 L-7 5 M-10 15 L-3 9', null, CREAM, 2);
        c.restore();
    }
    c.translate(6, -2);
    face(c, 2, t, 0, true);
    if (v === 2) badge(c, -2, -14, v);
    else {
        path(c, 'M-4 -22 L0 -16 7 -15 2 -10 3 -4 -4 -7 -11 -4 -9 -11 -15 -15 -8 -16Z',
            v ? '#44f1c9' : GOLD, '#9c5a26', 1.8);
        glint(c, -6, -15, 4, 'white');
    }
    c.restore();
}

function leaves(c, t) {
    for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        c.translate(1, 36);
        c.rotate(-.05 * Math.sin(t * 4 + side));
        path(c, 'M-5 2 Q-8 -29 12 -38 Q17 -33 16 -25 Q24 -39 44 -38 Q45 -22 32 -16 L46 -16 Q33 10 -5 2Z',
            shade(c, '#eeff73', '#099762', -38, 37), '#174c42');
        path(c, 'M0 0 Q24 -10 37 -31 M18 -12 L27 -25 M5 -9 L10 -27 M17 -4 L30 -8',
            null, '#e5f990', 2);
        c.restore();
    }
    oval(c, -3, 33, 6, 6, '#ff795c', '#652e39', 0, 2);
    oval(c, 4, 30, 5, 5, GOLD, '#652e39', 0, 2);
    oval(c, -4, 31, 2, 2, CREAM);
}

// Species leave different tracks, but the colour of a rare coat stays secret.
function track(c, kind, t) {
    leaves(c, t);
    c.save();
    c.translate(0, -4 + Math.sin(t * 3) * 3);
    c.rotate(-.21);
    oval(c, 0, 0, 29, 29, shade(c, '#ffffdf', '#ffbf4d', -21, 50), '#663b28', 0, 3.5);
    oval(c, 0, 0, 25, 25, '#fff4be', '#e9a33b', 0, 1.5);
    const ink = '#7d3935';
    if (kind === 'bird') {
        path(c, 'M-14 -7 L0 6 14 -7 M0 -15 V16', null, ink, 6.2);
    } else if (kind === 'turtle') {
        oval(c, 0, 7, 16, 10, ink);
        for (let i = -2; i <= 2; i++) oval(c, i * 7, -11 + i * i, 3, 5.5, ink, null, i * .23);
    } else if (kind === 'hare') {
        for (const side of [-1, 1]) {
            oval(c, 10 * side, -6, 5.4, 11, ink, null, .19 * side);
            oval(c, 6 * side, 11, 4.4, 6.4, ink);
        }
    } else {
        path(c, 'M-11 6 C-3 -5 3 -5 11 6 C18 15 8 18 0 14 C-9 18 -18 15 -11 6Z', ink);
        for (const i of [-3, -1, 1, 3]) oval(c, i * 4.8, -12 + i * i, 4, 5.6, ink, null, i * .18);
    }
    c.restore();
    glint(c, -32, -22, 10 + 2 * Math.cos(t * 5));
    glint(c, 29, -28, 11 - 2 * Math.cos(t * 5));
}

const species = { hare, fox, turtle, bird };

/** x and y are the centre, size is the full edge in caller units. Pass now=0 for a still. */
export function drawWildlife(c, { kind = 'hare', stage = 'animal', x = 0, y = 0, size = 100,
    now = 0, variant = 0, face = 1, pose = stage === 'hide' ? 0 : 1, shadow = true } = {}) {
    if (!Object.hasOwn(species, kind) || ![x, y, size].every(Number.isFinite) || size <= 0) return;
    const t = Number.isFinite(now) ? now / 1000 : 0;
    const v = variant === 1 || variant === 2 ? variant : 0;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    c.translate(x, y);
    c.scale((face < 0 ? -size : size) / 100, size / 100);
    if (shadow) oval(c, 0, 38, 34, 7, '#17324944');
    if (stage === 'track') track(c, kind, t);
    else {
        if (v) glow(c, 0, 0, 47, v === 1 ? '#ffce30' : '#56defe');
        c.save();
        if (stage === 'hide') {
            c.translate(0, -1 + 5 * Math.sin(t * 2));
            c.scale(.86, .86);
        }
        if (pose === 2 && kind === 'bird') c.scale(.8, .8);
        species[kind](c, t, v, v === 1 ? colors.sun : v === 2 ? colors.night : colors[kind], pose);
        c.restore();
        if (stage === 'hide') {
            c.save();
            c.translate(0, 14);
            c.scale(.98, .7);
            leaves(c, t);
            c.restore();
        }
        if (v) {
            const flash = Math.sin(t * 4);
            glint(c, -36, -9, 6 + 2 * flash);
            glint(c, 34, -24, 9 - 2 * flash);
            glint(c, 36, 23, 5 + 2 * Math.cos(t * 5), '#fffcdf');
        }
    }
    c.restore();
}
