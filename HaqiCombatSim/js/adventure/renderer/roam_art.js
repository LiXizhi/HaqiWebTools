import { envelopeLean } from '../../roam_note_core.js';
import { drawLantern } from './lantern_art.js';
import { drawStarwake } from './starwake_art.js';
import { drawGarden } from './firefly_art.js';
import { drawBrook } from './brook_art.js';
import { drawPod } from './skywhale_art.js';
import { drawSong } from './whalesong_art.js';
import { createRoamGiftArt } from './roam_gift_art.js';

// Companions leave little souvenirs in world space. The scene owns the
// reveal clock so a late packet or a camera change never restarts a reveal.
const TAU = Math.PI * 2;
const INK = '#343057';
const CREAM = '#fff9d4';
const MINT = '#80ffdd';
const GOLD = '#ffcf51';
const clamp = x => Math.min(1, Math.max(0, x || 0));
const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
const point = p => Number.isFinite(p?.x) && Number.isFinite(p.y);

function paint(c, fill, edge, width) {
    if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
    if (edge) { c.lineWidth = width; c.strokeStyle = edge; c.stroke(); }
}

// Each segment supplies an end point and up to two control points.
function path(c, fill, edge, segments, width = 2.5) {
    c.beginPath();
    c.moveTo(...segments[0]);
    for (let i = 1; i < segments.length; i++) {
        const s = segments[i];
        if (s.length === 2) c.lineTo(...s);
        else if (s.length === 4) c.quadraticCurveTo(...s);
        else c.bezierCurveTo(...s);
    }
    paint(c, fill, edge, width);
}

function oval(c, x, y, rx, ry, fill, edge, angle = 0, width = 2.5) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, TAU);
    paint(c, fill, edge, width);
}

function shade(c, top, bottom, y, h) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
}

function glow(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function twinkle(c, x, y, r, color = CREAM) {
    path(c, color, '#fffdf4', [
        [x, y - r], [x + r * .12, y - r * .14, x + r * .8, y],
        [x + r * .12, y + r * .14, x, y + r], [x - r * .12, y + r * .14, x - r * .8, y],
        [x - r * .12, y - r * .14, x, y - r],
    ], 1);
}

function face(c, x, y, smile, color = INK) {
    for (const side of [-1, 1]) {
        const eye = x + 8 * side;
        oval(c, eye + 4 * side, y + 4, 4, 2.4, '#ff877c');
        if (smile) path(c, null, color, [[eye - 2.8, y], [eye, y - 5, eye + 2.8, y]], 2.2);
        else {
            oval(c, eye, y, 2.3, 3.7, color);
            oval(c, eye - .7, y - 1.5, .9, 1.1, 'white');
        }
    }
    path(c, null, color, smile
        ? [[x - 3, y + 3], [x, y + 7, x + 3, y + 3]]
        : [[x - 3, y + 6], [x, y + 2, x + 3, y + 6]], 1.8);
}

function droplet(c, x, y) {
    path(c, '#5bd9ff', '#1a6778', [[x, y - 7], [x + 16, y + 13, x - 16, y + 13, x, y - 7]], 1.8);
    oval(c, x - 1.6, y + 1, 1.4, 2.1, 'white');
}

function feather(c, t) {
    // All undiscovered sites have the same glint. Nearby friends only
    // learn what is hiding here when they come to look for themselves.
    glow(c, 0, -26, 61, '#fff79dc9');
    for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path(c, shade(c, '#c9fa65', '#28af82', -19, 24), '#256563', [
            [0, 4], [-4, -6, 7, -22, 18, -23], [19, -15, 14, -10],
            [24, -15, 33, -10], [25, 6, 0, 4],
        ], 2);
        path(c, null, '#f2ffad', [[4, 0], [8, -7, 12, -12]], 2);
        c.restore();
    }
    c.save();
    c.translate(0, -36 + 3 * Math.sin(t * 2.3));
    c.rotate(.12 * Math.sin(t * 2));
    path(c, shade(c, '#f8ffff', '#6bf5ed', -25, 44), '#19658a', [
        [-10, 17], [-22, 4, -12, -13], [-8, -7], [-9, -20, 15, -29, 22, -23],
        [21, -15, 17, -8], [11, -5], [16, -5], [11, 13, -10, 17],
    ]);
    path(c, null, '#287e9a', [[-17, 23], [-9, 6, 11, -14]], 5);
    path(c, null, 'white', [[-17, 23], [-9, 6, 11, -14]], 2.8);
    c.restore();
    twinkle(c, -25, -48, 8 + 2 * Math.sin(t * 4), GOLD);
    twinkle(c, 26, -24, 6 - 2 * Math.sin(t * 4));
}

function kite(c, t, lift, open) {
    const wind = Math.sin(t * 3);
    if (!open) {
        const branch = [[-40, 29], [-38, 16], [-44, 1]];
        path(c, null, '#5f3852', branch, 8);
        path(c, null, '#d6985a', branch, 4);
        oval(c, -38, 1, 5, 9, '#a5e955', '#226555', .95, 2);
    }
    c.save();
    c.translate(lift * 26, -9 - lift * 55);
    c.rotate(.15 + .09 * wind);
    const knot = -31 + 6 * wind;
    const string = [[0, 25], [-3, 48, knot, 39, knot, 21], [knot, 11, -48, 20]];
    path(c, null, INK, string, 4.6);
    path(c, null, CREAM, string, 2.2);
    for (const [x, y, color] of [[-12, 37, '#60dfcf'], [knot, 24, '#ff6787']]) {
        path(c, color, INK, [[x, y], [x - 8, y - 6], [x + 1, y - 9], [x, y], [x + 7, y + 6], [x - 3, y + 8]], 1.8);
    }
    const rim = [[0, -28], [33, -6], [0, 29], [-33, -6]];
    path(c, '#ff6276', null, rim);
    path(c, GOLD, null, [[0, -28], [33, -6], [0, 29]]);
    path(c, '#48caca', null, [[-33, -6], [0, 15], [33, -6], [0, 29]]);
    path(c, '#fff6cc', null, [[-33, -6], [0, -15], [33, -6], [0, 19]]);
    path(c, null, CREAM, [[0, -27], [0, -14]], 2);
    path(c, null, INK, [...rim, rim[0]], 2.8);
    face(c, 0, -4, open);
    if (open) twinkle(c, 26, -22, 8, GOLD);
    c.restore();
}

function duckling(c, x, y, scale, adult, smile) {
    c.save();
    c.translate(x, y);
    c.scale(adult ? -scale : scale, scale);
    const plumage = shade(c, adult ? '#ffffff' : '#fffa9a', adult ? '#b9e7fc' : '#ffae32', -27, 54);
    path(c, plumage, INK, [
        [-11, -2], [-15, -18, -4, -21, 3, -21], [-3, -31, 9, -31, 11, -22],
        [21, -24, 26, -16, 26, -6], [26, 1, 23, 4], [31, 27, -12, 32, -26, 16],
        [-30, 11, -31, 1], [-24, 5, -11, -2],
    ]);
    path(c, '#fff3bb', '#9e6237', [[-20, 7], [-11, 0, 2, 7], [8, 17, -12, 23, -20, 7]], 1.8);
    path(c, '#ff8443', '#703b46', [[20, -6], [39, -7, 36, 1, 25, 2], [20, 2, 20, -6]], 2.1);
    oval(c, 5, -2, 5, 3, '#ff887a');
    if (smile) path(c, null, INK, [[7, -7], [11, -14, 15, -7]], 2.8);
    else {
        oval(c, 12, -9, 3.4, 4.8, INK);
        oval(c, 11, -11, 1.4, 1.4, 'white');
        droplet(c, 13, 3);
    }
    path(c, null, '#ffffdf', [[-6, -11], [-4, -16, 1, -16]], 2.6);
    c.restore();
}

function water(c, t) {
    oval(c, 0, 23, 42, 8, '#43c9e0a6', '#edffff', 0, 1.6);
    const drift = 4 * Math.sin(t * 3);
    for (const x of [-24 + drift, 10 - drift]) path(c, null, 'white', [[x, 26], [x + 5, 28, x + 12, 26]], 2);
}

function ducks(c, t, lift, open) {
    water(c, t);
    const bob = Math.sin(t * 3.5) * 2;
    if (open) {
        duckling(c, 24 + 41 * (1 - open), -3 - bob, open, true, true);
        c.save();
        c.translate(0, -37 - lift * 24);
        c.scale(open, open);
        path(c, '#ff557d', CREAM, [[0, 8], [-24, -8, -4, -17, 0, -7], [4, -17, 24, -8, 0, 8]], 2);
        c.restore();
    }
    duckling(c, -23 * open, bob + 7 * open, 1 - .31 * open, false, open);
}

function firefly(c, x, y, size, t, smile) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    glow(c, 0, 13, smile ? 49 : 44 + 15 * Math.sin(4 * t), '#fffc83');
    for (const side of [-1, 1]) {
        const angle = side * (.6 + Math.sin(t * 11) * .28);
        oval(c, 22 * side, 1, 12, 21, '#caffffe6', '#276780', angle);
        oval(c, 29 * side, -7, 3, 6, 'white', null, angle);
        path(c, null, INK, [[side * 5, -19], [side * 9, -32, side * 15, -29]], 2);
        oval(c, side * 15, -29, 3, 3, GOLD, INK, 0, 1.8);
    }
    oval(c, 0, 11, 15, 20, shade(c, GOLD, '#fffe8c', 6, 21), INK);
    oval(c, 0, 20, 8.5, 7, !smile && Math.sin(4 * t) < -.6 ? '#ffdb76' : '#fffddd');
    path(c, null, INK, [[-14, 7], [0, 16, 14, 7]], 5);
    oval(c, 0, -9, 19, 16, shade(c, '#6b5f9e', INK, -25, 30), INK);
    face(c, 0, -10, smile, CREAM);
    c.restore();
}

function swarm(c, t, lift, open) {
    if (open) {
        for (let i = 0; i < 5; i++) {
            const a = i * TAU / 5 - Math.PI / 2 + lift * 3;
            const x = Math.cos(a) * (47 + lift * 23);
            const y = Math.sin(a) * (34 + lift * 23) - 8 - lift * 26;
            firefly(c, x * open, y * open, open * (i % 2 ? .39 : .32), t + i, false);
        }
    }
    firefly(c, 0, -lift * 17, 1 - .25 * open, t, open);
}

function blossom(c, x, y, size, petals, big) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6;
        oval(c, 16 * Math.sin(a), -16 * Math.cos(a), 10, 12, petals, INK, a, 2);
    }
    oval(c, 0, 0, 14, 14, GOLD, '#b74456', 0, 2);
    if (big) face(c, 0, -1, true);
    else oval(c, -3, -4, 5, 4, CREAM);
    c.restore();
}

function sprout(c, t, lift, open) {
    const tip = Math.sin(t * 2) * 3 - 9 * (1 - open);
    oval(c, 0, 25, 26, 7, '#cc8041', '#663a4c');
    const stem = [[0, 25], [-4, 9, tip, -11]];
    path(c, null, INK, stem, 9);
    path(c, null, '#86db54', stem, 5);
    for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path(c, shade(c, '#bff658', '#21b66e', -3, 25), '#1b5c58', [
            [0, 22], [5, 4, 17, 0, 34, 1], [33, 19, 21, 26, 0, 22],
        ]);
        path(c, null, '#e9ff93', [[3, 20], [10, 14, 21, 10]], 2);
        c.restore();
    }
    if (open) {
        blossom(c, -29 * open, -6 - lift * 11, open * .51, '#b3a4ff', false);
        blossom(c, 30 * open, 1 - lift * 14, open * .48, '#fff8bc', false);
        blossom(c, tip, -13 - lift * 6, .52 + open * .48, '#ff87a2', true);
    } else {
        c.save();
        c.translate(tip, -9);
        c.rotate(-.42);
        c.translate(-tip, 9);
        path(c, shade(c, '#ffbec3', '#ff5988', -31, 32), INK, [
            [tip, 4], [tip - 19, 4, tip - 24, -13, tip - 17, -28],
            [tip - 9, -22], [tip, -34], [tip + 9, -22], [tip + 17, -28],
            [tip + 22, -8, tip + 14, 5, tip, 4],
        ]);
        face(c, tip, -12, false);
        c.restore();
        droplet(c, 18, -17 + Math.sin(t * 2) * 2);
    }
}

function star(c, t, lift, open) {
    c.save();
    c.translate(lift * 39, -lift * 62);
    c.rotate(.1 * Math.sin(t * 2.5) + lift * .28);
    if (open) {
        for (const [dy, color] of [[-7, '#ff7590'], [0, CREAM], [7, '#66f7e6']]) {
            path(c, null, color, [[-10, dy], [-47, 2 + dy, -20, 35 + dy, -43 - lift * 52, 34 + dy + lift * 33]], 7);
        }
    }
    const shape = [[-6, -26], [0, -41, 6, -26], [13, -13], [28, -11], [43, -9, 31, 2],
        [19, 12], [21, 24], [23, 38, 10, 30], [0, 24], [-10, 30], [-23, 38, -21, 24],
        [-19, 12], [-31, 2], [-43, -9, -28, -11], [-13, -13]];
    path(c, shade(c, '#fff97b', '#ff9a2d', -25, 59), INK, shape, 3);
    path(c, null, CREAM, [[-25, -5], [-11, -7], [-5, -18]], 4);
    face(c, 0, 4, open);
    c.restore();
}

function boat(c, t, lift, open) {
    if (!open) {
        oval(c, 0, 24, 40, 8, '#f8d997', '#965846', 0, 2);
        oval(c, 30, 19, 12, 8, '#909ab1', INK, 0, 2);
    } else water(c, t);
    if (open) {
        for (let i = 0; i < 3; i++) {
            const x = -34 - i * 5 - 27 * lift;
            path(c, null, '#dbfffe', [[x, 15 + i * 6], [x + 7, 12 + i * 5, -8 + 28 * lift, 19 + i * 3]], 2);
            oval(c, x - 6, 14 + i * 7, 2, 1.5, '#dbfffe');
        }
    }
    c.save();
    c.translate(lift * 48, -lift * 8);
    c.rotate(.075 * Math.sin(t * 3) - lift * .12 - .16 * (1 - open));
    path(c, null, INK, [[-3, 12], [-3, -36]], 5);
    path(c, '#ff5070', INK, [[-3, -36], [20, -31], [-3, -25]], 2);
    path(c, CREAM, INK, [[-3, -27], [-3, 7], [-30, 7]]);
    path(c, '#ff6c59', INK, [[2, -21], [29, 6], [2, 6]]);
    path(c, '#3dc8e0', INK, [[-36, 7], [38, 7], [22, 24], [-22, 24]]);
    path(c, null, CREAM, [[-29, 12], [30, 12]], 3.5);
    for (const x of [-13, 0, 13]) oval(c, x, 18, 2.5, 2.5, INK);
    c.restore();
    if (!open) {
        oval(c, -26, 22, 11, 8, shade(c, '#c2d0d6', '#8490a1', 14, 13), INK, -.2, 2);
        oval(c, -14, 25, 6, 4, '#adbcca', INK, 0, 2);
        oval(c, -30, 19, 3, 1.6, 'white', null, -.3);
    }
}

const art = { kite, duck: ducks, firefly: swarm, sprout, star, boat };
const gifts = createRoamGiftArt({ path, oval, shade, glow, twinkle, INK, CREAM, GOLD });

function peerMark(c, peer, t) {
    c.save();
    c.translate(peer.x, peer.y);
    const r = 29 + Math.sin(3 * t);
    oval(c, 0, 0, r, 11, '#4dffe021', '#165f6aab', 0, 4.5);
    oval(c, 0, 0, r, 11, null, MINT, 0, 2.5);
    for (const side of [-1, 1]) twinkle(c, side * r, 0, 4, MINT);
    c.restore();
}

// The nameplates are directly below the feet. Keep each number on
// the outer edge, visible even when the other player is on the stone.
function pad(c, site, p, i, t) {
    if (!point(p)) return;
    const occupied = site.taken?.[i];
    const light = occupied ? GOLD : MINT;
    const dx = site.x - p.x, dy = site.y - p.y;
    c.save();
    c.translate(p.x, p.y);
    for (let j = 0; j < 7; j++) {
        const q = .22 + j * .1;
        oval(c, dx * q, dy * q, 2, 2, light, '#26607587', 0, 1);
    }
    if (occupied) {
        const q = .19 + .65 * (t * .66 % 1);
        twinkle(c, dx * q, dy * q - Math.sin(q * Math.PI) * 9, 7, light);
    }
    const pulse = .5 + .5 * Math.sin(t * 3.5);
    glow(c, 0, 2, 53 + pulse * 4, light + '9b');
    oval(c, 0, 0, 36, 20, occupied ? '#d77e3dac' : '#196378a8', INK, 0, 3);
    oval(c, 0, 0, 33, 17, null, light, 0, 4);
    oval(c, 0, 0, 27, 12.5, null, CREAM, 0, 1.5);
    for (const side of [-1, 1]) twinkle(c, side * 34, 0, 5 + 3 * pulse, light);
    // Show both true contacts even when the avatars move apart for legibility.
    // Keep the hearts over the number, clear of the name below each avatar.
    if (occupied && site.circles?.[0] === i + 1 && site.circles[1] === i + 1) {
        c.save();
        c.translate(dx > 0 ? -42 : 42, -40);
        for (const side of [-1, 1]) {
            const x = side * 9;
            const color = side < 0 ? '#ffab59' : MINT;
            path(c, color, INK, [[x, 17], [x - 16, 5, x - 4, 0, x, 6],
                [x + 4, 0, x + 16, 5, x, 17]], 2.5);
        }
        c.restore();
    }
    c.translate(dx > 0 ? -34 : 34, -26);
    oval(c, 0, 20, 13, 13, light, INK, 0, 2.5);
    path(c, null, INK, i
        ? [[-5, 16], [-4, 10, 6, 12, 4, 18], [3, 21, -5, 26], [5, 26]]
        : [[-4, 17], [1, 13], [1, 26]], 3.4);
    if (!i) path(c, null, INK, [[-4, 26], [5, 26]], 3.4);
    c.restore();
}

// In the second step 'taken' belongs to players, not to the old
// positions. Only the destination is active now. Both hearts must light.
function rendezvous(c, site, t) {
    const special = gifts.special(site);
    const dest = special ? gifts.destination(site) : site.kind === 'duck' || site.kind === 'star' ? site.b : site;
    if (!point(dest)) return;
    const trails = dest === site ? [site.a, site.b] : [dest === site.b ? site.a : site.b];
    const count = dest === site ? 3 : 6;
    const guide = special ? gifts.colors[site.way] : MINT;
    c.save();
    c.translate(dest.x, dest.y);
    for (const p of trails) {
        if (!point(p)) continue;
        const dx = p.x - dest.x, dy = p.y - dest.y;
        const length = Math.hypot(dx, dy);
        c.save();
        c.rotate(Math.atan2(-dy, -dx));
        for (let i = 0; i < count; i++) {
            const x = -length + (length - 43) * (i + t * 1.5 % 1) / count;
            const arrow = [[x - 5, -6], [x + 1, 0], [x - 5, 6]];
            path(c, null, '#216175', arrow, 6);
            path(c, null, guide, arrow, 3.5);
        }
        c.restore();
    }
    const color = site.taken?.every(Boolean) ? GOLD : MINT;
    glow(c, 0, 0, 77, color + 'c4');
    oval(c, 0, 0, 54, 29, '#16627493', INK, 0, 3);
    oval(c, 0, 0, 51, 26, null, color, 0, 4);
    oval(c, 0, 0, 45, 21, null, CREAM, 0, 1.5);
    c.translate(0, -16);
    for (let i = 0; i < 2; i++) {
        const x = i ? 55 : -55;
        const filled = site.taken?.[i];
        oval(c, x, 10, 13, 13, filled ? GOLD : '#216175', INK);
        path(c, filled ? '#ef4d63' : null, CREAM, [[x, 17], [x - 17, 4, x - 4, -1, x, 7],
            [x + 4, -1, x + 17, 4, x, 17]], 1.8);
    }
    c.restore();
}

function progressRing(c, progress) {
    const start = .15 * Math.PI;
    function arc(length, color, width) {
        c.beginPath();
        c.arc(0, 0, 43, start, start + .7 * Math.PI * length);
        c.lineWidth = width;
        c.strokeStyle = color;
        c.stroke();
    }
    arc(1, INK, 8);
    arc(1, '#407989', 4);
    if (progress) arc(progress, GOLD, 5);
}

function crowding(site, actor) {
    if (!point(actor)) return 0;
    return ease((62 - Math.abs(site.x - actor.x)) / 32) * ease((59 - Math.abs(site.y - actor.y)) / 40);
}

function letter(c, scene, hero, t) {
    const note = scene.note;
    const near = Math.max(crowding(note, hero), crowding(note, scene.peer));
    // Friends often leave a note at a souvenir. Lean it away from the
    // find, leaving a gold dot at the exact spot where they stood.
    const dx = envelopeLean(scene);
    c.save();
    c.translate(note.x, note.y);
    oval(c, 0, 0, 6, 3.8, GOLD, '#884330', 0, 1.5);
    oval(c, 0, -1, 3.5, 2, CREAM);
    c.translate(dx, -31 + 17 * near + Math.sin(t * 2.6) * 3);
    c.rotate(-.13 + .08 * Math.sin(t * 2.2));
    glow(c, 0, 0, 44, '#fff995');
    envelope(c, t);
    c.restore();
}

function envelope(c, t) {
    path(c, shade(c, '#fff39c', '#ffb044', -15, 30), INK, [
        [-18, -15], [18, -15], [23, -15, 23, -10], [23, 10], [23, 15, 18, 15],
        [-18, 15], [-23, 15, -23, 10], [-23, -10], [-23, -15, -18, -15],
    ]);
    path(c, null, '#b66139', [[-21, 12], [0, -3], [21, 12]], 1.8);
    path(c, '#fff3ad', '#ab543c', [[-22, -12], [0, 4], [22, -12], [19, -14], [-19, -14]], 1.8);
    path(c, '#ff526c', '#8e304d', [[0, 11], [-22, -4, -5, -13, 0, -5], [5, -13, 22, -4, 0, 11]], 1.8);
    oval(c, -5, -3, 2.4, 1.6, '#fff8c9', null, -.65);
    twinkle(c, 23, -15, 5 + 1.5 * Math.sin(t * 3.7), GOLD);
    twinkle(c, -24, 5, 3.5);
}

// The same miniature on the cover pops up between the pages. Use the
// happy pose of yesterday's find, even if today's site is still a secret.
function illustration(c, kind, t, unfold) {
    c.save();
    const scale = .42 + .27 * unfold;
    c.translate(2, -3 - 19 * unfold);
    c.scale(scale, scale);
    if (Object.hasOwn(art, kind)) art[kind](c, t, 0, 1);
    else {
        // A rendezvous without a previous discovery has its own motif.
        path(c, '#ff6184', INK, [[0, 25], [-61, -12, -20, -39, 0, -16], [20, -39, 61, -12, 0, 25]], 4);
        twinkle(c, -14, -11, 7);
        twinkle(c, 25, 12, 9, GOLD);
    }
    c.restore();
}

function cover(c, kind, t, sealed) {
    c.save();
    c.rotate(-.12);
    // Bound spine, gilded page edges, oval window and a tied silk ribbon.
    path(c, '#ffd78b', INK, [[-28, -18], [28, -18], [28, 19], [28, 24, 23, 24],
        [-23, 24], [-29, 24, -29, 18]], 2.8);
    path(c, null, '#fffbe8', [[-20, 21], [24, 21]], 2);
    path(c, shade(c, '#36bca9', '#185380', -26, 46), INK, [[-28, 17], [-28, -22],
        [-28, -27, -22, -27], [24, -27], [29, -27, 29, -22], [29, 17], [28, 19, 24, 19], [-24, 19]], 2.8);
    path(c, null, '#263767', [[-21, -24], [-21, 17]], 3);
    path(c, null, GOLD, [[-16, -19], [24, -19], [24, 13], [-16, 13]], 1.5);
    oval(c, 3, -3, 19, 17, '#fff7ce', GOLD, 0, 2);
    illustration(c, kind, 5, 0);
    path(c, '#ff6682', INK, [[-29, -25], [29, -25], [29, -19], [-29, -19]], 1.6);
    for (const side of [-1, 1]) {
        const x = 12 + side * 17;
        path(c, '#ff6c88', '#792f53', [[12, -23], [x, -48, x, -13, 12, -23]], 2);
    }
    oval(c, 12, -23, 4.5, 4.5, GOLD, '#842e4f', 0, 1.8);
    if (sealed) {
        c.translate(23, 12 + Math.sin(t * 3) * 2);
        c.rotate(.35);
        c.scale(.66, .66);
        envelope(c, t);
    }
    c.restore();
}

function spread(c, kind, t, unfold, lift) {
    c.save();
    c.translate(0, 9);
    c.scale(.4 + .6 * unfold, 1);
    for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        path(c, '#208081', INK, [[0, -13], [13, -18, 42, -19], [48, 15],
            [48, 20, 42, 20], [15, 18, 0, 24]], 3);
        path(c, shade(c, '#fffbe0', '#ffcf77', -13, 34), '#8e4c49',
            [[0, -13], [15, -23, 39, -20], [44, 14], [18, 12, 0, 21]], 1.8);
        path(c, CREAM, '#be7d49', [[0, -13], [12, -27, 36, -24], [42, 10], [18, 7, 0, 17]], 1.8);
        path(c, null, '#e5af65', [[8, 9], [19, 3, 32, 4]], 1.7);
        twinkle(c, 30, -8, 6, side < 0 ? MINT : GOLD);
        c.restore();
    }
    c.restore();
    c.save();
    c.translate(0, -lift * 12);
    glow(c, 0, -14, 43 + 18 * lift, '#fff887ed');
    illustration(c, kind, t, unfold);
    c.restore();
}

// One stamp per viewer. It depicts the clue they can describe, never the
// other traveller's clue or the full illustration of the next discovery.
function clueStamp(c, kind, clue, unfold, t) {
    if (!Object.hasOwn(art, kind) || !Object.hasOwn(art, clue)) return;
    c.save();
    c.translate(-31 - 4 * unfold, -17 + 23 * unfold + 1.5 * Math.sin(t * 3));
    oval(c, 0, 0, 18, 18, GOLD, INK, 0, 2.3);
    oval(c, 0, 0, 15.5, 15.5, '#254066', CREAM, 0, 1.5);
    const pulse = 2 * Math.sin(t * 4);
    if (clue === 'sprout') {
        path(c, null, MINT, [[0, 9], [1, -1], [-2, -6]], 2.6);
        if (kind === 'kite') oval(c, 0, 6, 6, 5, '#ce7840', GOLD, -.5, 1.8);
        else oval(c, -6, -3, 7, 4, '#8bef76', null, .5);
        oval(c, 5, -5, 7, 4.5, '#b4f65a', null, -.64);
    } else if (clue === 'kite') {
        if (kind === 'boat') {
            path(c, null, '#f8ae62', [[6, -12], [5, 4], [8, 11]], 3);
            oval(c, 0, -8, 6, 3.5, MINT, null, .45);
        }
        path(c, null, '#ff7984', [[-11, 7], [-1, 5, 2, -10, -6, -4], [-10, 3, 11, 7, 9, -8]], 3);
    } else if (clue === 'duck' && kind === 'sprout') {
        for (const [x, y] of [[-5, 2], [5, -4]]) {
            path(c, GOLD, null, [[x, y + 6], [x - 5, y - 3], [x - 1, y - 2], [x, y - 6],
                [x + 2, y - 2], [x + 5, y - 3]]);
            oval(c, x - 2, y + 8, 2, 1, MINT);
        }
    } else if (clue === 'duck') {
        path(c, GOLD, '#f7a14b', [[-10, 2], [-10, -4], [-1, -2], [-5, 1], [0, 5], [-10, 6]], 1.3);
        for (const x of [3, 8]) path(c, null, CREAM, [[x, -6], [x + 5, 0, x, 6]], 2.3);
    } else if (clue === 'boat' && kind === 'duck') {
        path(c, null, CREAM, [[-8, -10], [-8, 10]], 2.5);
        path(c, '#ff8075', CREAM, [[-8, -9], [10, -5], [-8, 2]], 1.6);
        oval(c, 4, 7, 2.6, 3.6, MINT);
    } else if (clue === 'boat') {
        for (const x of [-9, 9]) for (const y of [-7, 0, 7]) oval(c, x, y, 2, 2, GOLD);
        path(c, null, MINT, [[0, -9], [-9, -2, 10, 2, 0, 9]], 2.7);
    } else if (clue === 'star' && kind === 'firefly') {
        for (let a = 0; a < TAU; a += TAU / 8) oval(c, 11 * Math.cos(a), 11 * Math.sin(a), 1.7, 1.7, MINT);
        oval(c, 0, 0, 4, 4, CREAM);
    } else if (clue === 'star') {
        path(c, GOLD, CREAM, [[0, -11], [3, -4], [11, -3], [6, 3], [7, 10], [0, 6],
            [-7, 10], [-6, 3], [-11, -3], [-3, -4]], 1.4);
    } else {
        if (kind === 'kite') path(c, null, MINT, [[-11, -6], [1, -12, -7, 9, 11, 7]], 2);
        else oval(c, -5, -3, 7, 4, '#ff93ad', null, -.82);
        twinkle(c, -5, -5, 7 + pulse, GOLD);
        twinkle(c, 6, 5, 6 - pulse, GOLD);
    }
    c.restore();
}

function pictureBook(c, scene, hero, time, reduced) {
    const p = scene.promise;
    const opening = p.phase === 'open';
    const move = opening ? (reduced ? 1 : clamp(p.move ?? 1)) : 0;
    const t = opening ? 5 * move : time;
    const lift = move === 1 ? 0 : Math.sin(move * Math.PI);
    const unfold = ease((move - .12) * 3);
    const paired = p.phase !== 'waiting';
    // A fresh discovery can occupy the same spot today. Keep the book
    // below it, leaving the actors' faces and the original find visible.
    const busy = scene.sites?.some(s => point(s) && Math.abs(p.x - s.x) < 79 && Math.abs(p.y - s.y) < 64)
        || (point(scene.note) && Math.hypot(p.x - scene.note.x, p.y - scene.note.y) < 68);
    const near = Math.max(crowding(p, hero), crowding(p, scene.peer));
    const peerX = point(scene.peer) ? scene.peer.x - p.x : 0;
    // A partner's two name plates hang below their feet.
    const inset = busy && peerX ? -Math.sign(peerX) * 26 * ease(Math.abs(peerX) / 32)
        * ease((95 - Math.abs(peerX)) / 45) * ease((80 - Math.abs(scene.peer.y - p.y)) / 32) : 0;
    const scale = busy ? .82 : 1 - .17 * near;
    c.save();
    c.translate(p.x + inset, p.y + (busy ? 49 : -27 + (23 + 17 * unfold) * near));
    c.scale(scale, scale);
    oval(c, 0, 23, 34 + 10 * unfold, 8, '#243f625c');
    c.translate(0, Math.sin(t * 2.1) * 1.7);
    glow(c, 0, -2, 63 + 14 * lift, paired ? '#fff29ee0' : '#75fee6ce');
    for (const side of paired ? [-1, 1] : [-1]) {
        const x = side * (12 + unfold * 11);
        path(c, side < 0 ? '#ff6082' : MINT, INK, [[x - 6, 16], [x + 6, 16], [x + 6, 36],
            [x, 31], [x - 6, 36]], 2);
    }
    if (unfold) spread(c, p.kind, t, unfold, lift);
    const turn = ease((move - .12) * 5);
    if (turn < 1) {
        c.save();
        c.translate(-21 * turn, 0);
        c.scale(1 - turn, 1);
        cover(c, p.kind, t, p.phase === 'letter' || opening);
        c.restore();
    }
    if (p.phase === 'together') {
        for (const side of [-1, 1]) {
            c.save();
            c.translate(side * 12, -42 + Math.sin(t * 3 + side) * 3);
            path(c, side < 0 ? '#ff6082' : MINT, CREAM,
                [[0, 8], [-21, -5, -6, -15, 0, -6], [6, -15, 21, -5, 0, 8]], 2);
            c.restore();
        }
    }
    for (let i = 0; i < (opening ? 7 : 2); i++) {
        const a = 2.44 * i + .27 + lift * 1.3;
        const r = 37 + 10 * unfold + 14 * lift;
        twinkle(c, Math.cos(a) * r, Math.sin(a) * r * .72 - 10 - 13 * lift,
            4.8 + 1.7 * Math.sin(4 * t + i), i % 2 ? GOLD : CREAM);
    }
    clueStamp(c, p.kind, p.clue, unfold, t);
    gifts.fromBook(c, p, unfold, lift);
    c.restore();
    return opening && move < 1;
}

function souvenir(c, site, time, reduced, hero, peer) {
    const done = site.phase === 'done';
    const live = site.phase === 'live';
    const special = gifts.special(site);
    // On a reply trail the letter decides where the two people reunite.
    // Keep the reveal and the finished keepsake on that same circle.
    const dest = special && (done || (live && site.stage)) ? gifts.destination(site) : site;
    const position = point(dest) ? dest : site;
    const move = done ? (reduced ? 1 : clamp(site.move ?? 1)) : 0;
    const progress = live ? clamp(site.progress) : 0;
    const lift = move === 1 ? 0 : Math.sin(move * Math.PI);
    const open = ease(move * 4);
    const t = done ? 5 * move : time;
    // When someone walks right up to a find, tuck it by their feet so
    // the reaction is still visible. Keep the world-space hit point fixed.
    const crowd = Math.max(crowding(position, hero), crowding(position, peer));
    const near = crowd * (1 - move);
    const settle = 1 - .26 * ease((move - .72) / .28) - .2 * near;
    c.save();
    c.translate(position.x, position.y + near * 17);
    c.scale(settle, settle);
    oval(c, 0, 0, 33, 9, '#183c5359');
    if (site.phase === 'hidden' && special) {
        c.translate(0, -34 + 3 * Math.sin(t * 2.2));
        gifts.aura(c, site, t, 0);
        gifts.charm(c, site, t, 1);
    } else if (site.phase === 'hidden') feather(c, t);
    else {
        c.translate(0, -30);
        const pulse = Math.sin(3 * t);
        if (special) gifts.aura(c, site, t, lift || progress * .5);
        else glow(c, 0, 0, 58 + 3 * pulse + 11 * progress, live ? '#82ffefd6' : '#fff5acd6');
        if (live) progressRing(c, progress);
        if (live && !site.stage && site.taken?.[0] !== site.taken?.[1]) {
            const side = site.taken?.[0] ? -1 : 1;
            glow(c, side * 22, -2, 30 + 5 * pulse, '#ffdd66dc');
            c.rotate(side * .12);
        }
        if (progress || done) glow(c, 0, 0, 37 + 18 * progress + 37 * lift, special ? '#ffdc6fa0' : '#ffdc6f');
        for (let i = 0; i < (done ? 9 : 3); i++) {
            const a = 2.5 * i + t * .38;
            const r = 42 + 4 * Math.cos(3 * t + i) + lift * (24 + i * 2);
            twinkle(c, Math.cos(a) * r, Math.sin(a) * r * .8 - 8 - lift * 22,
                4 + 1.8 * Math.sin(t * 4 + i) + 2 * lift, i % 2 ? GOLD : CREAM);
        }
        if (site.kind !== 'sprout') c.translate(0, (2 + progress * 3) * pulse - progress * 6);
        art[site.kind](c, t, lift, open);
        if (special) gifts.marker(c, site, t, lift, crowd, open);
    }
    c.restore();
    return !reduced && (live || (done && move < 1));
}

// Markers are behind the players, discoveries in front of the scenery.
// Return whether the renderer needs a smooth frame rate for a short action.
export function drawRoam(c, scene, time, reduced = false, pass = 'all', view = null, hero = null) {
    if (!scene) return false;
    const objects = pass !== 'ground';
    const ground = pass !== 'objects';
    const t = reduced ? 0 : time;
    let animating = false;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    if (ground && point(scene.peer)) peerMark(c, scene.peer, t);
    for (const site of scene.sites || []) {
        if (!point(site) || (site.phase !== 'hidden' && !Object.hasOwn(art, site.kind))) continue;
        if (view && (site.x < view.x - 210 || site.y < view.y - 210 ||
            site.x > view.x + view.w + 210 || site.y > view.y + view.h + 210)) continue;
        const phaseTime = t + Math.abs(site.x * .05 + site.y * .03);
        if (ground && site.phase === 'live') {
            if (site.stage) rendezvous(c, site, phaseTime);
            else {
                pad(c, site, site.a, 0, phaseTime);
                pad(c, site, site.b, 1, phaseTime);
            }
        }
        if (objects && souvenir(c, site, phaseTime, reduced, hero, scene.peer)) animating = true;
    }
    if (objects && point(scene.whale)) {
        // The meeting point stays fixed. Keep the whole pod visible for the
        // visitors standing on opposite sides of it, even on narrow screens.
        const whale = scene.whale;
        const transform = c.getTransform();
        const scale = transform.a;
        const screen = c.canvas.width / scale;
        const edge = -transform.e / scale;
        const short = c.canvas.clientHeight < 820;
        const width = Math.min(350, screen * .94, c.canvas.height * .51 / scale);
        const left = Math.max(edge, Math.min(edge + screen - width, whale.x - width / 2));
        // On short screens pass in front of the visitors, below the chat
        // bubble and nameplates. The sky above them is covered by those HUDs.
        const top = short ? whale.y + 55 : whale.y - 74 - width * .48;
        if (whale.firefly) drawGarden(c, left, top, width, width * .48, t * 1000, whale.firefly, reduced);
        else if (whale.starwake) drawStarwake(c, left, top, width, width * .48, t * 1000, whale.starwake, reduced);
        else if (whale.lantern) drawLantern(c, left, top, width, width * .48, t * 1000, whale.lantern, reduced);
        else drawPod(c, left, top, width, width * .48, t * 1000, { ...whale, reduce: reduced });
        if (whale.brook) drawBrook(c, left, top, width, width * .48, t * 1000, whale.brook, reduced);
        if (whale.song) drawSong(c, left, top, width, width * .48, t * 1000, whale.song, reduced);
        if (!reduced) animating = true;
    }
    if (objects && point(scene.note)) letter(c, scene, hero, t);
    const p = scene.promise;
    if (objects && point(p) && (!view || (p.x > view.x - 100 && p.x < view.x + view.w + 100 &&
        p.y > view.y - 100 && p.y < view.y + view.h + 100))) {
        if (pictureBook(c, scene, hero, t, reduced)) animating = true;
    }
    c.restore();
    return animating;
}
