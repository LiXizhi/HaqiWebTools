import { createDiscoveryArt } from './echo_discovery_art.js';
import { createGiftArt } from './echo_gift_art.js';
import { createPocketArt } from './echo_pocket_art.js';
import { createMemoryArt } from './echo_memory_art.js';
import { createAnswerArt } from './echo_answer_art.js';
import { createDetailArt } from './echo_detail_art.js';

// World-space effects, in the same clock as the other camp toys. The actor
// pass has already drawn the atlas. Never cache a previous player's clue.
const TAU = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
const shift = (p, x, y) => ({ x: p.x + x, y: p.y + y });
const arc = (a, b, q, dx, dy) => ({
    x: a.x + (b.x - a.x) * q + Math.sin(q * Math.PI) * dx,
    y: a.y + (b.y - a.y) * q + Math.sin(q * Math.PI) * dy,
});

function oval(c, x, y, rx, ry, fill, edge, angle = 0) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.stroke(); }
}

function glow(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function glint(c, x, y, size) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
        const r = (i % 2 ? .29 : 1) * size;
        c.lineTo(x + Math.cos(i * TAU / 8) * r, y + Math.sin(i * TAU / 8) * r * 1.24);
    }
    c.closePath();
    c.fillStyle = '#ffffcf';
    c.strokeStyle = '#e68a1b';
    c.stroke();
    c.fill();
}

function reed(c, x, y, rotation) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(-17, -13, -30, -9);
    c.quadraticCurveTo(-19, 8, 0, 0);
    const leaf = c.createLinearGradient(-10, 3, -14, -10);
    leaf.addColorStop(0, '#32704f');
    leaf.addColorStop(1, '#c8ef69');
    c.fillStyle = leaf;
    c.strokeStyle = '#24533c';
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(-2, 0);
    c.quadraticCurveTo(-15, -6, -25, -7);
    c.strokeStyle = '#f7f897';
    c.lineWidth = 1;
    c.stroke();
    c.restore();
}

function ripple(c, x, y, progress, color) {
    const r = 6 + 36 * progress;
    c.save();
    c.globalAlpha *= 1 - ease((progress - .71) / .29);
    c.lineWidth = 4;
    oval(c, x, y, r, .49 * r, null, '#09586299');
    c.lineWidth = 2.2;
    oval(c, x, y - 1, r, .49 * r, null, color);
    c.restore();
}

function pool(c, s, scene, now, reduced) {
    const age = now - scene.stepAt;
    const step = age >= 0 && age < 1300;
    const phase = reduced ? .4 : step ? clamp((age - 240) / 1040) : (now % 2900) / 2900;
    const strength = reduced ? .8 : Math.sin(phase * Math.PI);
    if (scene.near || !reduced && step) ripple(c, s.x, s.y, phase, '#a1fffe');
    glow(c, s.x, s.y, 20 + 15 * strength, '#fff86bca');
    glint(c, s.x, s.y - 4 * strength, 6 + 5 * strength);
}

// One warm light in the air, one cooler light under the leaf. The second
// friend's wings hang down until they reach the hollow.
function firefly(c, p, t, { blue = false, wet = false, face = 1, size = 1 } = {}) {
    c.save();
    c.translate(p.x, p.y);
    c.scale(face * size, size);
    const edge = blue ? '#114762' : '#672f21';
    glow(c, -6, 4, 31 + 4 * Math.cos(4 * t), blue ? '#64ffff' : '#ffec31');
    c.strokeStyle = edge;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(4, -3);
    c.quadraticCurveTo(5, -10, 1, -11);
    c.moveTo(9, -4);
    c.quadraticCurveTo(11, -10, 14, -9);
    c.stroke();
    for (const x of [1, 14]) oval(c, x, x === 1 ? -11 : -9, 1.6, 1.6, edge);
    const wing = wet ? -1.1 : .55 + .29 * Math.sin(t * 28);
    for (const side of [-1, 1]) {
        const x = side * 4 - (wet ? 10 : 6), y = wet ? 7 : -8;
        oval(c, x, y, 9, 4.8, '#bfeffaee', '#315b6b', wing + .39 * side);
        oval(c, x - 3, y - 1, 3, 1.5, '#fff', null, wing);
    }
    oval(c, -5, 5, 8.5, 7, blue ? '#3cd8ff' : '#ffc21c', edge, -.25);
    oval(c, -7, 5, 5.2, 4.5, '#ffffb6');
    oval(c, 6, 0, 8, 7.6, blue ? '#185275' : '#492734', edge);
    for (const x of [5, 10]) oval(c, x, 0, 1.55, wet ? 1.6 : 2.6, '#fffdec');
    oval(c, 3, 3.8, 2, 1.2, '#ff9b8a');
    c.restore();
}

function reflection(c, s, clue, age, reduced) {
    const rise = reduced ? 1 : ease((age - 85) / 340);
    if (rise < 1) ripple(c, s.x, s.y, age / 425, '#b7ffff');
    if (!rise) return;
    c.save();
    c.translate(s.x, s.y - 17 * rise);
    c.scale(rise, rise);
    const g = c.createLinearGradient(0, -36, 0, 36);
    g.addColorStop(0, '#08415aef');
    g.addColorStop(1, '#0a8b91dd');
    glow(c, 0, 0, 56, '#7afff9');
    c.lineWidth = 3;
    oval(c, 0, 0, 35, 33, g, '#b2fff2');
    c.lineWidth = 2;
    c.strokeStyle = '#624023';
    if (clue === 'bells') {
        oval(c, 0, -18, 5, 5, null, '#ffee9d');
        oval(c, 0, 13, 6, 6, '#ffec78', '#75381c');
        c.beginPath();
        c.moveTo(-19, 10);
        c.bezierCurveTo(-10, 3, -19, -16, 0, -16);
        c.bezierCurveTo(19, -16, 10, 3, 19, 10);
        c.closePath();
        c.fillStyle = '#ffbe20';
        c.fill();
        c.stroke();
        oval(c, 0, 10, 19, 3, '#fff1a3', '#b3731a');
        oval(c, -7, -6, 2.5, 5, '#ffffae', null, .3);
    } else {
        c.beginPath();
        c.moveTo(-21, 17);
        c.quadraticCurveTo(-12, 9, -15, -10);
        c.lineTo(15, -10);
        c.quadraticCurveTo(12, 9, 21, 17);
        c.closePath();
        c.fillStyle = '#b16938';
        c.fill();
        c.stroke();
        oval(c, 0, -10, 16, 9, '#ffdd8b', '#653721');
        oval(c, 0, -10, 11, 5.8, '#54261e');
        reed(c, 11, -4, 2.28);
        for (const x of [-10, 0, 10]) glint(c, x, x ? -16 : -22, 4);
    }
    c.lineWidth = 1.7;
    oval(c, 0, 22, 29, 4, null, '#90ffff');
    oval(c, 7, 28, 16, 2, null, '#ffffffcc');
    c.restore();
}

// Both sets of tiny footprints remain visible on the dry side of the boat.
function dryLeaf(c, p, size, tilt = 0, litPrints = 0) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(tilt);
    c.scale(size, size);
    const fill = c.createLinearGradient(0, -18, 0, 15);
    fill.addColorStop(0, '#fff198');
    fill.addColorStop(1, '#e89235');
    c.fillStyle = fill;
    c.strokeStyle = '#723523';
    c.lineWidth = 2.3;
    c.beginPath();
    c.moveTo(-43, 7);
    c.bezierCurveTo(-12, 1, 12, 3, 34, -5);
    c.stroke();
    c.beginPath();
    c.moveTo(-35, 5);
    c.quadraticCurveTo(-25, -20, 8, -15);
    c.lineTo(10, -7);
    c.lineTo(17, -14);
    c.quadraticCurveTo(27, -10, 38, -9);
    c.bezierCurveTo(20, 23, -17, 23, -35, 5);
    c.fill();
    c.stroke();
    c.strokeStyle = '#fff3ab';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-31, 5);
    c.quadraticCurveTo(1, 2, 34, -8);
    c.stroke();
    for (const row of [-1, 1]) for (let i = 0; i < 4; i++) {
        const x = -20 + i * 9.2 + row * 2;
        const y = row * 5.6 + (i % 2 ? 1.7 : -1.7) - x * .13;
        const lit = litPrints > (row === -1 ? i : i + 4);
        const ink = lit && row === 1 ? '#10526b' : '#723622';
        if (lit) {
            glow(c, x + 1, y, 6.7, row === -1 ? '#ffffe9' : '#7affff');
            oval(c, x + 1, y - .5, 4.6, 3.5, row === -1 ? '#fffde3c9' : '#81fcf694', null, -.3);
        }
        oval(c, x, y, 2.5, 1.9, ink, null, -.34);
        for (const dy of [-1, 1]) oval(c, x + 3.7, y - .9 + dy * 1.4, 1, 1, ink);
    }
    c.restore();
}

// Taps are unlit water drops. Emit light only when the keeper sends them.
function response(c, s, scene, age, reduced) {
    const editing = scene.beat === 'reply';
    const taps = scene.taps || 0;
    for (let i = 0; i < taps; i++) {
        const q = (age - i * 440) / 440;
        const p = shift(s, (i - (taps - 1) / 2) * 18, 0);
        if (editing) oval(c, p.x, p.y, 7, 7, '#143e46', '#cdfff6');
        else if (reduced || q >= 0 && q < 1) {
            ripple(c, s.x, s.y, reduced ? .45 : q, '#fff9ad');
            glow(c, p.x, p.y, 31, '#fff18a');
            glint(c, p.x, p.y, 10);
        }
    }
    return reduced ? 0 : age - taps * 440;
}

function answer(c, p, count, age, reduced) {
    // Count is visible even between pulses, or with motion disabled.
    const phase = age % 3100;
    for (let i = 0; i < count; i++) {
        const lit = reduced || Math.abs(phase - 420 - i * 830) < 350;
        const x = p.x + (i - (count - 1) / 2) * 23;
        glow(c, x, p.y, lit ? 27 : 13, '#74fcff');
        oval(c, x, p.y, lit ? 10 : 7, lit ? 10 : 7, lit ? '#faffcd' : '#66eafa', '#12445c');
        if (lit) glint(c, x, p.y, 8);
    }
}

function pattern(c, center, scene, age, reduced) {
    const count = [1, 2, 3].includes(scene.count) ? scene.count : 1;
    const saved = scene.beat === 'memory';
    const spacing = scene.beat === 'bridge' || scene.beat === 'trailBloom' ? 33 : 29;
    c.save();
    c.translate(center.x, center.y);
    if (saved) c.scale(.77, .77);
    for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * spacing;
        const active = !saved && (reduced || Math.abs(age - 420 - 760 * i) < 370);
        const r = active ? 15 : 11;
        c.save();
        c.translate(x, 0);
        glow(c, 0, 0, active ? 36 : 24, active ? '#ffff96' : '#125451ca');
        c.beginPath();
        if (scene.shape === 'moon') {
            c.arc(0, 0, r, .23, 4.59);
            c.bezierCurveTo(-r * .44, -.3 * r, .14 * r, .39 * r, r, .21 * r);
        } else {
            for (let j = 0; j < 10; j++) {
                const radius = j % 2 ? r * .46 : r;
                c.lineTo(Math.sin(j * TAU / 10) * radius, -Math.cos(j * TAU / 10) * radius);
            }
        }
        c.closePath();
        c.lineWidth = 4;
        c.strokeStyle = '#543224';
        c.stroke();
        c.fillStyle = active ? '#ffffaf' : '#ffc634';
        c.fill();
        c.lineWidth = 1.5;
        c.strokeStyle = '#fff6a2';
        c.stroke();
        c.restore();
    }
    const extra = age - 760 * count;
    if (scene.beat === 'revisit' && (reduced || extra >= 250 && extra < 1270)) {
        glow(c, 0, 51, 34, '#7ffaff');
        glint(c, 0, 51, 14);
    }
    c.restore();
}

function unfold(c, head, age, q, reduced) {
    const blue = shift(head, 1, -10 * q);
    glow(c, head.x, head.y, 35, '#50faff');
    if (q > 0) {
        firefly(c, blue, 0, { face: -1, blue: true, wet: true, size: .68 + .36 * q });
        for (let i = 0; i < 3; i++) {
            const drop = reduced ? .2 : ((age + i * 400) % 1200) / 1200;
            oval(c, blue.x + i * 8 - 5, blue.y + 15 + drop * 14, 3, 4, '#94f7ff', '#116083');
        }
    }
}

function creek(c, a, b, light, t) {
    // Only show the stream after both landmarks have already been found.
    c.save();
    for (const [halfWidth, color] of [[19, '#08769466'], [14, '#18e5ff77'], [7, '#aaffff99']]) {
        const water = c.createLinearGradient(a.x, a.y, b.x, b.y);
        water.addColorStop(0, '#8efaff00');
        water.addColorStop(.2, color);
        water.addColorStop(.8, color);
        water.addColorStop(1, '#99ffff00');
        c.fillStyle = water;
        c.lineWidth = 1;
        c.strokeStyle = water;
        c.beginPath();
        for (const side of [-1, 1]) for (let i = 0; i <= 28; i++) {
            const q = (side < 0 ? i : 28 - i) / 28;
            const p = arc(a, b, q, -21, 0);
            const wave = Math.sin(q * 28 + halfWidth + t * 2) * 3;
            c.lineTo(p.x + side * halfWidth + wave, p.y);
        }
        c.closePath();
        c.fill();
        c.stroke();
    }
    c.restore();
    if (light) glow(c, b.x, b.y, 65, '#ffed54cc');
    for (let i = 0; i < 18; i++) {
        const p = arc(a, b, (i / 18 + t * .078) % 1, -21, 0);
        const x = p.x + 14 * Math.cos(i * 2.4);
        if (light && i % 3 === 0) glint(c, x, p.y, 5);
        else oval(c, x, p.y, i % 3 + 3, 1.2, '#efffffaa');
    }
}

function atHome(c, h, t) {
    glow(c, h.x, h.y, 34, '#ffe573');
    for (const side of [-1, 1]) {
        const x = h.x + side * 8;
        const y = h.y + 2 * Math.sin(t * 2.5 + side);
        oval(c, x, y, 6, 6, side < 0 ? '#ffde4b' : '#83f9ff', '#704322');
        oval(c, x - 1, y - 1, 3, 3, '#fffddd');
    }
}

function trip(c, s, h, scene, age, t, reduced) {
    const sailing = scene.beat === 'sail';
    const from = shift(s, 3, 6);
    const dock = shift(h, 2, -2);
    const companion = shift(s, -27, -16);
    const turn = reduced ? 0 : ease(age / 1050) - ease((age - 1670) / 1270);
    const progress = sailing ? reduced ? .54 : ease((age - 880) / 5340) : 0;
    const landing = sailing && !reduced ? ease((age - 6250) / 700) : 0;
    const enter = sailing && !reduced ? ease((age - 7040) / 830) : 0;
    if (enter === 1) return atHome(c, h, t);
    const boat = arc(from, dock, progress, -21, 0);
    const bob = Math.sin(3.5 * t);
    c.save();
    c.globalAlpha *= 1 - landing;
    creek(c, from, dock, sailing || scene.light, t);
    if (sailing || scene.boat) {
        oval(c, boat.x, boat.y + 8, 29, 9, '#0a586777', '#e5ffff');
        dryLeaf(c, shift(boat, 0, 2 * bob), .82, .06 * bob);
    }
    c.restore();
    const lead = sailing
        ? arc(shift(boat, -29, -18), shift(h, -20, -28), landing, -13, -23)
        : arc(companion, shift(h, -14, -31), .66 * turn, -22, 0);
    const boarding = sailing ? 1 : scene.boat ? reduced ? 1 : ease(age / 1200) : 0;
    const rider = arc(shift(s, 33, 10), shift(boat, 1, -9), boarding, 0, -8);
    const friend = arc(rider, shift(h, 20, -28), landing, 6, 1);
    if (landing > 0) glow(c, h.x, h.y, 45 * landing, '#ffea84aa');
    const size = 1 - enter * .7;
    firefly(c, arc(shift(lead, 0, bob * 3), shift(h, -8, 0), enter, 0, -4), t,
        { size, face: !sailing && turn > .18 && age < 1540 ? -1 : 1 });
    firefly(c, arc(friend, shift(h, 8, 0), enter, 0, -4), t,
        { face: -1, blue: true, wet: landing < .5, size: size * .93 });
}

function findLeaf(c, s, h, place, scene, age, t, reduced) {
    const raised = shift(place, 0, -93);
    const first = shift(s, -24, -21 + 4 * Math.sin(t * 3));
    if (scene.beat === 'miss') {
        for (let i = 0; i < 5; i++) {
            const q = reduced ? .27 : ease((age - 85 * i) / 1560);
            if (q === 1) continue;
            const p = arc(shift(place, 0, -32), s, q, 43 * Math.cos(i * 2.4), -32);
            glint(c, p.x, p.y, 6 * (1 - q));
        }
        firefly(c, first, t);
        return;
    }
    const travelling = scene.beat === 'return';
    const q = !travelling ? 0 : reduced ? 1 : ease(age / 1750);
    const back = !travelling ? 0 : reduced ? 1 : ease((age - 2910) / 2490);
    // On inspection, follow the two sets of prints in turn. The last frame
    // holds until handoff so nobody has to catch a brief sparkle to count them.
    const inspecting = scene.inspect && !travelling;
    const zoom = inspecting ? reduced ? 1 : ease(age / 320) : 0;
    const prints = inspecting ? reduced ? 8 : Math.floor((age - 150) / 175) : 0;
    const origin = arc(raised, shift(h, 20, -20), zoom, 0, 0);
    const leaf = arc(origin, shift(h, 0, -5), q, 29, -24);
    glow(c, leaf.x, leaf.y, 58 + 55 * zoom, '#ffe050');
    dryLeaf(c, leaf, 1.24 + 1.35 * zoom - .54 * q, -.15 + .13 * zoom, prints);
    const bug = arc(shift(leaf, -30 - 21 * zoom, -26 - 20 * zoom), first, back, -42, 0);
    firefly(c, bug, t, { face: travelling && !back ? -1 : 1, size: 1.14 });
}

// The two bushes share their entire drawing. Selecting a landmark must not
// reveal the sender's side through a different phase, glow or silhouette.
function bushes(c, place, side, t) {
    let selected;
    for (const direction of [-1, 1]) {
        const p = shift(place, direction * 100, -24);
        if (side === (direction < 0 ? 'left' : 'right')) selected = p;
        c.save();
        c.translate(p.x, p.y);
        oval(c, 0, 9, 23, 7, '#13392a88');
        c.scale(.84, .84);
        const wave = .06 * Math.sin(t * 3);
        for (const angle of [.67, 1.19, 1.78, 2.32, .02, 2.59]) reed(c, 0, 10, angle + wave);
        oval(c, 0, 6, 5, 5, '#ffeeb6', '#376032');
        oval(c, 0, 6, 2.4, 2.4, '#f6aa37');
        c.restore();
    }
    return selected;
}

// A folded leaf with an overlapping flap. Its crease stays fixed while the
// lid turns over, and the small paper inside slides up after the seal opens.
function envelope(c, p, size, opening = 0) {
    c.save();
    c.translate(p.x, p.y);
    c.scale(size, size);
    function fold(fill, ...points) {
        c.beginPath();
        for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
        c.closePath();
        c.fillStyle = fill;
        c.strokeStyle = '#1b5140';
        c.fill();
        c.stroke();
    }
    const flap = -18 + 23 * Math.cos(Math.PI * Math.min(1, opening * 1.6));
    glow(c, 0, -3, 47, '#fff7a1c9');
    c.save();
    c.scale(.6, .6);
    reed(c, -40, -10, .38 + opening * .8);
    reed(c, 40, -10, 2.1 - opening * .72);
    c.restore();
    fold('#28644e', -30,-18, 30,-18, 30,18, -30,18);
    if (flap < -18) fold('#8ac769', -30,-18, 30,-18, 0,flap);
    const lift = ease((opening - .35) / .65);
    if (lift > 0) {
        const y = -14 - 23 * lift;
        fold('#fff4c5', -27,y, 27,y, 27,14, -27,14);
        c.strokeStyle = '#d99439';
        c.lineWidth = 1;
        c.strokeRect(-24, y + 3, 48, 22);
        c.lineWidth = 1.8;
    }
    fold('#67ae57', -30,-18, 0,1, 30,-18, 30,18, -30,18);
    fold('#9fce64', -30,18, 0,-3, 30,18);
    c.beginPath();
    c.moveTo(0, 2);
    c.lineTo(0, 16);
    for (const side of [-1, 1]) {
        c.moveTo(0, 10);
        c.lineTo(5 * side, 7);
        c.moveTo(0, 16);
        c.lineTo(12 * side, 11);
    }
    c.strokeStyle = '#e8f399';
    c.stroke();
    if (flap >= -18) fold('#c7e670', -30,-18, 30,-18, 0,flap);
    if (!opening) {
        oval(c, 0, 4, 7, 7, '#e98d30', '#8a441e');
        glint(c, 0, 4, 5);
    }
    c.restore();
}

function couriers(c, left, right, t, size = 1) {
    const facing = left.x <= right.x ? 1 : -1;
    firefly(c, left, t, { face: facing, size });
    firefly(c, right, t, { face: -facing, blue: true, size });
}

function deliverLetter(c, h, s, p, scene, age, reduced) {
    const open = scene.beat === 'letter';
    const elapsed = open ? Math.min(age, 4500) : age;
    const t = reduced ? 0 : elapsed / 1000;
    const rise = reduced ? 1 : ease(elapsed / 1280);
    const opening = open ? (reduced ? 1 : ease((elapsed - 1350) / 850)) : 0;
    const target = shift(h, (s.x - h.x) / 2 - 13, (s.y - h.y) / 2 + 27);
    const center = arc(p, target, rise, 0, -29);
    const size = .52 + .61 * rise + 1.06 * opening;
    const bob = open ? 0 : 3 * Math.sin(t * 3);
    const letter = shift(center, 0, bob);
    envelope(c, letter, size, opening);
    const turn = open && !reduced ? TAU * ease((elapsed - 1100) / 3180) : 0;
    const anchor = shift(letter, 0, -19 * size);
    const dx = (29 * size + 10) * Math.cos(turn);
    const dy = 65 * Math.sin(turn);
    couriers(c, shift(anchor, -dx, -dy), shift(anchor, dx, dy), t);
    if (!open || opening === 1) {
        pattern(c, shift(letter, 0, -23 * size - (open ? 0 : 29)), scene, elapsed - (open ? 2200 : 0), reduced);
    }
}

function returnLight(c, h, s, bell, scene, age, reduced) {
    const elapsed = reduced ? 3500 : Math.min(age, 3500);
    const q = ease(elapsed / 2650);
    const center = shift(s, 0, -20);
    const left = arc(shift(h, -25, -20), shift(center, -60, 0), q, -57, -10);
    const right = arc(shift(bell, 25, -69), shift(center, 60, 0), q, 56, -45);
    if (elapsed >= 2390) ripple(c, s.x, s.y, .72 * ease((elapsed - 2390) / 1030), '#acffff');
    const light = arc(left, right, .5, 0, 0);
    glow(c, light.x, light.y, 44 + 25 * q, '#c8ffcecf');
    pattern(c, light, scene, elapsed - 1100, reduced);
    couriers(c, left, right, elapsed / 1000, 1.14);
}

function leafMail(c, tree, bell, h, s, scene, age, t, reduced) {
    const { beat, place, side } = scene;
    if (scene.hand) return;
    if (beat === 'post') return deliverLetter(c, h, s, h, scene, age, reduced);
    if (beat === 'thanks') return returnLight(c, h, s, bell, scene, age, reduced);
    if (beat === 'find') {
        bushes(c, tree, null, t);
        bushes(c, bell, null, t);
        return;
    }
    const landmark = place === 'bells' ? bell : place === 'fireflies' ? tree : null;
    if (!landmark) return;
    const chosen = bushes(c, landmark, beat === 'peek' ? null : side, beat === 'letter' ? 0 : t);
    if (!chosen) return;
    if (beat === 'letter') return deliverLetter(c, h, s, chosen, scene, age, reduced);
    if (beat === 'hide') {
        const direction = side === 'left' ? 1 : -1;
        const parcel = shift(chosen, 8 * direction, -27 + 3 * Math.sin(t * 3));
        envelope(c, parcel, .86);
        firefly(c, shift(parcel, 31 * direction, -18), t, { face: -direction });
    }
    if (beat === 'empty') {
        for (let i = -1; i <= 1; i++) {
            const q = reduced ? .7 : ease((age - (i + 1) * 130) / 900);
            glint(c, chosen.x + 18 * i * q, chosen.y - (45 - 13 * Math.abs(i)) * q, 6 * q);
        }
    }
}

// A round sun and a drop of dew are readable even without their colours.
// Each end has a hollow, unlit state. The light always belongs to its owner.
function bridgeLamp(c, x, cool, lit) {
    c.save();
    c.translate(x, 0);
    const edge = cool ? '#104a65' : '#75361d';
    const shine = cool ? '#85ffff' : '#fff05c';
    const fill = lit ? (cool ? '#2cd7ff' : '#ffa51f') : '#28454f';
    if (lit) glow(c, 0, 0, 44, shine);
    c.lineWidth = 2.6;
    c.strokeStyle = edge;
    if (cool) {
        c.fillStyle = fill;
        c.beginPath();
        c.moveTo(0, -20);
        c.bezierCurveTo(-6, -10, -15, -5, -15, 2);
        c.bezierCurveTo(-15, 22, 15, 22, 15, 2);
        c.bezierCurveTo(15, -5, 6, -10, 0, -20);
        c.fill();
        c.stroke();
    } else {
        for (let i = 0; i < 8; i++) {
            c.rotate(TAU / 8);
            oval(c, 0, -16, 2.4, 5, lit ? shine : '#fcdfb2', edge);
        }
        oval(c, 0, 0, 13.5, 13.5, fill, edge);
    }
    oval(c, 0, 1, 8, 8, lit ? '#fffde0' : '#163540', lit ? shine : '#bedadb');
    if (lit) oval(c, -3, -2, 3.4, 3.4, '#fff');
    c.restore();
}

// One half of the arch. The first strand follows the firefly uphill. After
// the two meet, each colour runs down the other bank, over and under its mate.
const archY = u => -54 * u * (2 - u);
const threadY = (u, first) => archY(u) + (first ? 6 : -6) * Math.sin(3 * Math.PI * u);
function weaveArch(c, side, climb, cross) {
    const warm = '#ffbd33', cool = '#55f6ff';
    for (let i = 0; i < 3; i++) {
        for (const strand of [1, -1]) {
            const first = i % 2 ? strand < 0 : strand > 0;
            const from = Math.max(i / 3, first ? 0 : 1 - cross);
            const to = Math.min((i + 1) / 3, first ? climb : 1);
            if (to <= from) continue;
            c.beginPath();
            for (let j = 0; j <= 8; j++) {
                const u = from + (to - from) * j / 8;
                c.lineTo(side * 100 * (1 - u), threadY(u, first));
            }
            c.strokeStyle = '#104150c4';
            c.lineWidth = 8;
            c.stroke();
            c.strokeStyle = (side < 0) === first ? warm : cool;
            c.lineWidth = 5.4;
            c.stroke();
            c.strokeStyle = '#ffffe3';
            c.lineWidth = 1.7;
            c.stroke();
        }
    }
}

function starBridge(c, tree, bell, scene, age, reduced) {
    const place = scene.place === 'fireflies' ? tree : scene.place === 'bells' ? bell : null;
    if (!place) return;
    // A partner can stand above the stump, but both stand below the bells.
    const base = shift(place, 0, place === tree ? -31 : -78);
    const bridge = scene.beat === 'bridge';
    const elapsed = bridge ? reduced ? 6000 : Math.min(age, 6000) : reduced ? 0 : age;
    const t = elapsed / 1000;
    if (scene.beat === 'meeting') {
        const center = shift(base, 0, -21);
        const x = 61 + 8 * Math.cos(t * 2), y = 13 * Math.sin(t * 2);
        pattern(c, center, scene, elapsed, reduced);
        couriers(c, shift(center, -x, y), shift(center, x, -y), t, .86);
        return;
    }
    const climb = bridge ? ease((elapsed - 250) / 2350) : 0;
    const cross = bridge ? ease((elapsed - 2600) / 1480) : 0;
    c.save();
    c.translate(base.x, base.y);
    if (climb === 1) glow(c, 0, -54, 47, '#fffabcda');
    for (const side of [-1, 1]) {
        const cool = side > 0;
        const lit = bridge || (cool ? scene.cool : scene.warm);
        if (bridge) weaveArch(c, side, climb, cross);
        bridgeLamp(c, side * 100, cool, lit);
        if (!lit) continue;
        const x = side * (100 - 84 * climb + 44 * cross);
        const y = -37 - 33 * climb - 9 * Math.sin(Math.PI * (climb - cross))
            + 3 * Math.sin(t * 3 + side) * (1 - cross);
        if (climb > 0 && climb < 1) {
            const tip = side * 100 * (1 - climb);
            c.beginPath();
            c.moveTo(tip, threadY(climb, true));
            c.quadraticCurveTo(tip + 3 * side, y + 10, x + 6 * side, y + 5);
            c.strokeStyle = cool ? '#9affff' : '#fff69a';
            c.lineWidth = 2.4;
            c.stroke();
        }
        firefly(c, { x, y }, t, { face: -side, blue: cool });
        for (let i = 1; i <= 2; i++) {
            const u = i / 3;
            if (cross > 1 - u) glint(c, side * 100 * (1 - u), archY(u), 5.5);
        }
    }
    if (climb === 1) glint(c, 0, -54, 14 - 6 * cross);
    if (bridge && elapsed > 3470) {
        const drop = ease((elapsed - 3470) / 540);
        c.globalAlpha *= drop;
        pattern(c, { x: 0, y: -54 + 37 * drop }, scene, elapsed - 3570, elapsed >= 5850);
    }
    if (bridge && scene.arrived && scene.guest && !scene.hand) bridgeGuest(c, scene.guest, elapsed);
    c.restore();
}

const { drawDiscovery, bridgeGuest, trailArt } = createDiscoveryArt({ oval, glow, glint, reed, ripple });
const { drawPocket, drawToy, drawVisitingGift } = createPocketArt({ oval, glow, glint, firefly, ...trailArt });
const { drawGiftTrail, drawBloom } = createGiftArt({ oval, glow, glint, reed, pattern, drawPocket, ...trailArt });
const { drawMemory, drawMoment, drawTalk } = createMemoryArt({
    oval, glow, glint, firefly, dryLeaf, reed, reflection, drawToy, drawBloom, ...trailArt
});
const drawAnswer = createAnswerArt({
    oval, glow, glint, firefly, dryLeaf, drawToy, drawMoment, ...trailArt
});
const drawDetail = createDetailArt({ oval, glow, glint, reed, firefly, drawAnswer, ...trailArt });

export function drawEchoSpring(c, rows, scene, now, reduced = false) {
    if (!scene || !rows?.length) return;
    const spring = rows.find(row => row.id === 'spring');
    const tree = rows.find(row => row.id === 'fireflies');
    const bell = rows.find(row => row.id === 'bells');
    if (!spring || !tree || !bell) return;
    const s = shift(spring, 0, -40);
    const h = shift(tree, 0, -43);
    const head = shift(s, 27, 23);
    const age = Math.max(0, now - (scene.since ?? now));
    const t = reduced ? 0 : age / 1000;
    const first = shift(s, -24, -21 + 4 * Math.sin(t * 3));
    const { beat } = scene;
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.lineWidth = 1.8;
    let open = 0;
    switch (beat) {
        case 'idle':
        case 'memory':
            pool(c, s, scene, now, reduced);
            if (beat === 'memory') pattern(c, shift(h, 0, -54), scene, age, reduced);
            break;
        case 'touch':
            ripple(c, s.x, s.y, .56 * (reduced ? 1 : ease(age / 650)), '#8effff');
            break;
        case 'third': {
            const q = reduced ? 1 : ease((age - 1780) / 1700);
            ripple(c, s.x, s.y, .69, '#8effff');
            ripple(c, s.x, s.y, .35 * (reduced ? 1 : ease(age / 660)), '#ffed9c');
            if (reduced || age >= 1220 && age < 2690) {
                glow(c, head.x, head.y, 42, '#76faff');
                glint(c, head.x, head.y, 15);
            }
            if (q > 0) firefly(c, arc(head, first, q, 27, -52), t, { size: .55 + .45 * q });
            break;
        }
        case 'watch':
            reflection(c, s, scene.clue, age, reduced);
            firefly(c, shift(first, -27, -4), t);
            break;
        case 'reply':
            response(c, s, scene, age, reduced);
            firefly(c, first, t);
            break;
        case 'seek':
            firefly(c, first, t);
            break;
        case 'miss':
        case 'leaf':
        case 'return':
            findLeaf(c, s, h, (scene.place || scene.clue) === 'bells' ? bell : tree, scene, age, t, reduced);
            break;
        case 'reeds':
        case 'wrong': {
            const cueAge = beat === 'wrong' ? response(c, s, scene, age, reduced) : age;
            firefly(c, first, t);
            if (cueAge >= 0) answer(c, shift(head, -2, 10), scene.flashes, cueAge, reduced);
            break;
        }
        case 'reveal': {
            const cueAge = response(c, s, scene, age, reduced);
            open = reduced ? 1 : ease((cueAge - 410) / 950);
            if (cueAge >= 0) unfold(c, head, cueAge, open, reduced);
            firefly(c, arc(first, shift(head, -43, -21), open, -2, -16), t);
            break;
        }
        case 'shore':
        case 'sail':
            open = 1;
            trip(c, s, h, scene, age, t, reduced);
            break;
        case 'home':
            atHome(c, h, t);
            break;
        case 'sign':
        case 'revisit':
            pattern(c, shift(h, 0, -54), scene, age, reduced);
            break;
        case 'post':
        case 'hide':
        case 'find':
        case 'peek':
        case 'empty':
        case 'letter':
        case 'thanks':
            leafMail(c, tree, bell, h, s, scene, age, t, reduced);
            break;
        case 'scout':
        case 'discover':
        case 'surprise':
            drawDiscovery(c, s, tree, bell, scene, age, reduced, drawVisitingGift);
            break;
    }
    reed(c, s.x + 44, s.y + 21, .88 + open * 1.44);
    reed(c, s.x + 44, s.y + 21, .06 - open * 1.68);
    // At the bells the top of the guest's umbrella reaches the spring reeds.
    if (beat === 'meeting' || beat === 'weave' || beat === 'bridge') {
        starBridge(c, tree, bell, scene, age, reduced);
    }
    if (beat === 'trailLook' || beat === 'trailPick' || beat === 'trailGuess' || beat === 'trailBloom' ||
        beat === 'pocketGuess' || beat === 'pocketOpen' || beat === 'noteGuess' || beat === 'noteOpen') {
        drawGiftTrail(c, tree, bell, scene, age, reduced, drawMoment, drawTalk);
    }
    if (beat === 'memoryRise' && !scene.hand) {
        const site = [spring, tree, bell].find(row => row.id === scene.memory?.moment?.place);
        drawMemory(c, site, scene.memory, age, reduced);
    }
    if (!scene.hand && ['answerRead', 'answerSeek', 'answerHelp', 'answerRise'].includes(beat)) {
        const site = [spring, tree, bell].find(row => row.id === scene.answer?.place);
        drawAnswer(c, site, beat, scene.answer, age, reduced);
    }
    if (!scene.hand) {
        if (beat==='answerCross') drawDetail(c,spring,scene,age,reduced);
        const letter = ['answerGuess','answerRecall','answerSearch'].includes(beat);
        if (letter || ['answerNest','answerWho','answerWhy','answerFind','answerBuild','answerHelped',
            'answerReunion','answerThanks'].includes(beat)) {
            const source = letter ? scene.answer : scene.secret;
            drawDetail(c, [spring, tree, bell].find(row => row.id === source?.place), scene, age, reduced);
        }
    }
    c.restore();
}
