// Six small encounters painted into the camp, in the same world units as
// the spring. Only the revealed half of a clue may affect its drawing.
const TAU = Math.PI * 2;
const ease = n => {
    const p = Math.max(0, Math.min(1, n));
    return p * p * (3 - 2 * p);
};
const ink = '#392c44';
const cream = '#fff7d9';

function path(c, fill, stroke, [x, y], ...curves) {
    c.beginPath();
    c.moveTo(x, y);
    for (const v of curves) {
        if (v.length === 2) c.lineTo(...v);
        else if (v.length === 4) c.quadraticCurveTo(...v);
        else c.bezierCurveTo(...v);
    }
    if (fill) {
        c.closePath();
        c.fillStyle = fill;
        c.fill();
    }
    if (stroke) {
        c.strokeStyle = stroke;
        c.stroke();
    }
}

export function createDiscoveryArt({ oval, glow, glint, reed, ripple }) {
    function drop(c, x, y, size) {
        c.save();
        c.translate(x, y);
        c.scale(size, size);
        path(c, '#56dff4', '#125073', [0, -14], [-3, -7, -11, -3, -11, 1],
            [-11, 16, 11, 16, 11, 1], [11, -4, 4, -8, 0, -14]);
        oval(c, -4, 1, 2, 4, '#ffffff', null, .47);
        c.restore();
    }

    function clue(c, id) {
        if (id === 'bells') {
            oval(c, 0, -11, 3, 4, '#fbd153', '#73341f');
            oval(c, 0, 10, 4, 4, '#fdb03b', '#73341f');
            path(c, '#ffb530', '#73341f', [-14, 8], [-8, 3, -13, -10, 0, -10],
                [13, -10, 8, 3, 14, 8]);
            oval(c, 0, 8, 14, 2, '#ffef86', '#73341f');
            oval(c, -5, -3, 2, 4, cream, null, .4);
        } else if (id === 'fireflies') {
            path(c, '#c77d42', '#6b3928', [-16, 12], [-10, 7, -12, -6], [12, -6], [10, 7, 16, 12]);
            oval(c, 0, -6, 13, 7, '#ffc96c', '#6b3928');
            oval(c, 0, -6, 9, 4, '#543123');
            path(c, '#85c94e', '#315532', [4, -8], [4, -16, 16, -17], [12, -9, 4, -8]);
            path(c, null, '#793d25', [-6, 4], [-7, 9]);
        } else if (id === 'tap') {
            oval(c, -4, -8, 8, 8, '#fff0ad', '#e9862d');
            path(c, '#ffd391', '#6e3d2e', [-7, 1], [-7, -8], [-4, -14, -1, -8], [-1, -1],
                [12, -1, 10, 6], [8, 14], [-4, 14], [-13, 4], [-14, -1, -7, 3]);
        } else if (id === 'blow') {
            c.lineWidth = 3.3;
            path(c, null, '#146789', [-15, -5], [1, -5], [12, -5, 5, -18, 0, -12]);
            path(c, null, '#146789', [-12, 1], [9, 1], [17, 1, 17, -6, 13, -6]);
            path(c, null, '#146789', [-13, 7], [4, 7], [11, 7, 7, 17, 2, 13]);
        } else if (id === 'splash') {
            drop(c, -6, -3, .85);
            drop(c, 10, 7, .56);
            drop(c, 10, -9, .42);
        }
    }

    function scout(c, s, scene, age) {
        const drift = ease(age / 680);
        ripple(c, s.x, s.y, .35 + .35 * drift, '#aafffb');
        for (const i of [0, 1]) {
            const side = i === (scene.lead ?? 0) ? -1 : 1;
            const seen = scene.seen?.[i];
            const x = side * (51 - 21 * drift), y = -3 - 22 * drift + 2 * Math.sin(age / 430 + i * 3);
            c.save();
            c.translate(s.x + x, s.y + y);
            glow(c, 0, 1, 36, seen ? '#ffff87' : '#9af6ffad');
            c.save();
            c.scale(side, 1);
            c.rotate(.18 * Math.sin(age / 440) - .35);
            path(c, seen ? '#fff9cb' : '#82ce97', '#1d5844', [-25, 3],
                [-23, -26, -4, -32, 29, -17], [25, 19, 8, 32, -15, 21], [-22, 16, -25, 3]);
            if (!seen) {
                path(c, null, '#357b52', [-22, 15], [7, -2, 23, -14]);
                path(c, null, '#357b52', [-8, -13], [-5, 4], [13, 8]);
            }
            c.restore();
            if (seen) clue(c, i ? scene.trick : scene.site);
            else glint(c, -1, -1, 7);
            c.restore();
        }
    }

    function traces(c, age) {
        for (const side of [-1, 0, 1]) {
            const wave = Math.sin(age / 380 + side * 2);
            const x = side * 43, y = -23 + Math.abs(side) * 16 + wave * 4;
            glow(c, x, y, 23, '#fff4a0');
            oval(c, x, y, 12, 12, '#244b619c', '#c3fffe');
            glint(c, x, y, 6 + wave);
            oval(c, x + 11, y - 15, 3, 3, '#c8fff9', '#145867');
        }
    }

    function eye(c, x, y, r = 4) {
        oval(c, x, y, r, r * 1.13, ink);
        oval(c, x - r * .26, y - r * .33, r * .39, r * .39, '#ffffff');
    }

    function smile(c, y) {
        for (const side of [-1, 1]) {
            eye(c, side * 10, y);
            oval(c, side * 15, y + 5, 4, 2.4, '#ff968b');
            path(c, null, ink, [0, y + 5], [side * 2, y + 10, side * 5, y + 6]);
        }
        oval(c, 0, y + 4, 2.6, 1.8, ink);
    }

    // The whale's flukes beat first. A ribbon of water unfurls into a
    // rainbow, with a travelling bead lighting each band from end to end.
    function whale(c, ms) {
        const spray = ease((ms - 1420) / 2200);
        const leap = Math.sin(Math.PI * ease((ms - 780) / 1680));
        const x = -10;
        if (spray) {
            c.save();
            c.lineWidth = 5;
            const bands = ['#f86473', '#ffb136', '#ffee83', '#6becaf', '#56c8f6', '#b48ff3'];
            for (let i = 0; i < bands.length; i++) {
                const r = 40 - i * 4;
                c.beginPath();
                c.arc(20, -14, r, Math.PI, Math.PI * (1 + spray));
                c.strokeStyle = bands[i];
                c.stroke();
            }
            c.restore();
            const lightX = 20 - 30 * Math.cos(Math.PI * spray);
            const lightY = -14 - 30 * Math.sin(Math.PI * spray);
            glow(c, lightX, lightY, 27, '#fff786');
            glint(c, lightX, lightY, 8);
            for (let i = 0; i < 3; i++) {
                const q = ease((ms - 3130 - i * 175) / 930);
                if (q) drop(c, 42 + i * 10, -14 + q * (i === 1 ? 28 : 18), q * .46);
            }
        }
        c.save();
        c.translate(x, 2 - 9 * leap);
        c.rotate(-.12 * leap);
        c.save();
        c.translate(-23, 4);
        c.rotate(-.24 + .28 * Math.sin(ms / 175));
        path(c, '#4098d7', ink, [2, -6], [-7, -4, -11, -6, -15, -14], [-26, -12, -29, -18, -30, -27],
            [-19, -29, -15, -23, -14, -19], [-10, -25, -1, -24, 2, -22], [-2, -13, -7, -12, -11, -12],
            [-5, -9, 1, -11, 9, -8], [8, 7]);
        c.restore();
        oval(c, 0, -1, 31, 22, '#56bde3', ink);
        path(c, '#d2f5fa', ink, [-26, 11], [-4, 8, 23, 13, 30, 4], [22, 23, -10, 29, -26, 11]);
        path(c, '#388cc6', ink, [-9, 5], [-32, 32, -32, 8, -19, 3]);
        oval(c, -13, -13, 7, 3, '#aaf2ff', null, -.35);
        eye(c, 14, -3);
        oval(c, 9, 4, 4, 2.4, '#ff9f9a');
        path(c, null, ink, [20, 3], [23, 6, 29, 4]);
        c.restore();
    }

    function fox(c, ms) {
        const flight = ease((ms - 1330) / 3020);
        const wave = Math.sin(ms / 330);
        c.save();
        c.translate(-13, 0);
        c.save();
        c.translate(-11, 15);
        c.rotate(.18 * wave);
        path(c, '#f58a38', ink, [0, 4], [-28, 11, -45, -5, -35, -33], [-15, -23, 1, -19, 0, 4]);
        path(c, cream, ink, [-35, -33], [-22, -29, -16, -24], [-24, -22], [-22, -16], [-30, -19],
            [-33, -12], [-40, -16, -35, -33]);
        c.restore();
        oval(c, 1, 7, 16, 15, '#f0772c', ink);
        oval(c, 1, 12, 10, 9, cream);
        for (const side of [-1, 1]) {
            oval(c, side * 11, 18, 6, 4, '#694034', ink);
            oval(c, side * 16, 7 - (side > 0 ? 6 * flight : 0), 5, 7, '#703836', ink, side * .85);
        }
        c.translate(0, -10);
        c.rotate(-.19 * flight);
        path(c, '#ff9635', ink, [-22, -4], [-24, -18, -18, -27], [-10, -24, -6, -14],
            [1, -16, 7, -14], [12, -25, 20, -27], [24, -10, 22, -4], [29, 2],
            [14, 15, 0, 16], [-17, 14, -29, 2]);
        for (const sign of [-1, 1]) {
            c.save();
            c.scale(sign, 1);
            path(c, '#9b4740', null, [11, -12], [18, -21], [19, -7]);
            path(c, cream, null, [0, 6], [10, -2, 26, 2], [13, 14, 0, 15]);
            c.restore();
        }
        smile(c, 0);
        c.restore();
        // The folded paper leaves the paw and swings up in a shallow loop.
        const arc = Math.sin(Math.PI * flight);
        const x = 15 + 50 * flight, y = 1 - 29 * flight - 31 * arc;
        if (flight) {
            for (let i = 1; i < 8; i++) {
                const p = flight * i / 8;
                oval(c, 15 + 50 * p, 1 - 29 * p - 31 * Math.sin(Math.PI * p), 2, 2, cream, '#ad802f');
            }
        }
        c.save();
        c.translate(x, y);
        c.rotate(-.37 - .5 * Math.cos(Math.PI * flight));
        path(c, cream, ink, [-16, -12], [24, 0], [-18, 10], [-11, 0]);
        path(c, '#83d1dd', ink, [-11, 0], [24, 0], [-7, 5], [-11, 11]);
        c.restore();
    }

    function owl(c, ms) {
        const reach = ease((ms - 1060) / 800);
        const flap = reach * (5 + 4 * Math.sin(ms / 230));
        const points = [[-57, -14], [-42, -42], [-19, -38], [5, -56], [33, -40], [52, -49], [61, -21]];
        for (let i = 0; i < points.length; i++) {
            const q = ease((ms - 1330 - i * 420) / 510);
            if (!q) continue;
            const [x, y] = points[i];
            if (i) {
                const [a, b] = points[i - 1];
                path(c, null, '#ceffff', [a, b], [a + q * (x - a), b + q * (y - b)]);
            }
            glow(c, x, y, 19 * q, '#ffdc77');
            glint(c, x, y, q * (i === 3 ? 10 : 6));
        }
        for (const side of [-1, 1]) {
            c.save();
            c.scale(side, 1);
            c.translate(14, 5);
            c.rotate(.9 - reach * .76 - .04 * flap);
            path(c, '#426e99', ink, [0, -3], [19, -8, 29, -3 - flap],
                [27, 4, 22, 4], [22, 10, 16, 9], [13, 16, 0, 13]);
            c.restore();
        }
        oval(c, 0, 5, 21, 17, '#6183ad', ink);
        oval(c, 0, 9, 14, 12, '#ffedbd');
        for (const x of [-6, 0, 6]) path(c, null, '#ab7656', [x - 2, 12], [x, 14], [x + 2, 12]);
        for (const x of [-10, 10]) oval(c, x, 20, 6, 3, '#f5a034', ink);
        path(c, '#405683', ink, [-22, -8], [-30, -17, -24, -34], [-13, -26],
            [0, -30, 13, -26], [24, -34], [30, -17, 22, -8], [21, 14, -21, 14, -22, -8]);
        for (const side of [-1, 1]) {
            oval(c, side * 11, -10, 12, 13, cream, ink);
            oval(c, side * 11, -10, 8, 9, '#ffbe44');
            eye(c, side * 11 + 2 * Math.sin(ms / 750 - 3), -11, 6);
        }
        path(c, '#ffab29', ink, [0, 5], [-5, -3], [0, -6], [5, -3]);
    }

    function bunny(c, ms) {
        const open = ease((ms - 1210) / 1320);
        for (const side of [-1, 1]) {
            const x = side * (49 + 7 * open);
            for (let i = 0; i < 3; i++) {
                const q = (ms / 1340 + i * .35 + .13 * side) % 1;
                drop(c, x + i * 4, -51 + 64 * q, .34 + .15 * Math.sin(Math.PI * q));
            }
        }
        c.save();
        c.translate(-6, 1 - 4 * Math.sin(open * Math.PI));
        const wiggle = .1 * Math.sin(ms / 190);
        oval(c, 0, 10, 14, 12, '#ffb0a5', ink);
        for (const side of [-1, 1]) {
            const tilt = -side * .3 + wiggle;
            oval(c, side * 12, -22, 6, 16, cream, ink, tilt);
            oval(c, side * 12, -22, 3, 12, '#ffaaa4', null, tilt);
            oval(c, side * 10, 19, 7, 4, cream, ink);
        }
        oval(c, 0, -4, 21, 15, cream, ink);
        smile(c, -5);
        c.restore();
        // The mushroom cap opens around a fixed handle; the two paws stay put.
        path(c, '#fadb9d', ink, [-1, -46], [4, -46], [22, 9], [17, 10]);
        oval(c, 11, 6, 7, 5, cream, ink, -.5);
        oval(c, -20, 10, 5, 6, cream, ink, -.5);
        c.save();
        c.translate(0, -41);
        c.scale(.22 + .78 * open, 1.2 - .2 * open);
        oval(c, 0, 1, 43, 5, '#ffe7b1', ink);
        path(c, '#f45554', '#76283d', [-45, 0], [-28, -31, 26, -31, 45, 0],
            [33, 7, 24, 0], [12, 7, 0, 0], [-14, 7, -24, 0], [-35, 7, -45, 0]);
        for (const [x, y, r] of [[-28, -6, 4], [-13, -14, 6], [5, -7, 4], [23, -10, 5]]) {
            oval(c, x, y, r + 1, r, cream);
        }
        c.restore();
    }

    function kitten(c, ms) {
        const roll = ease((ms - 490) / 3180), pop = ease((ms - 1180) / 1520);
        const x = -36 + 84 * roll;
        c.save();
        c.lineWidth = 3.5;
        path(c, null, '#fa88a7', [-55, 15], [-17, 33, 2, 0, x - 4, 15]);
        c.restore();
        if (pop) {
            c.save();
            c.translate(-12, 23 - 25 * pop - 25 * Math.sin(Math.PI * pop));
            c.rotate(.72 * (1 - pop));
            c.scale(pop, pop);
            path(c, '#a58ad1', ink, [-9, 17], [-46, 29, -49, -9, -36, 0],
                [-26, 4, -38, 13, -10, 8]);
            oval(c, 0, 10, 17, 14, '#b6a0dd', ink);
            path(c, '#c8a9e8', ink, [-21, -6], [-27, -15, -20, -28], [-10, -24, -6, -18],
                [1, -21, 8, -18], [13, -26, 21, -28], [24, -15, 21, -6],
                [27, 14, -27, 14, -21, -6]);
            for (const side of [-1, 1]) {
                path(c, '#fa8f98', null, [side * 12, -17], [side * 19, -23], [side * 20, -13]);
                oval(c, side * 10, 19, 6, 5, cream, ink);
                for (const i of [0, 1]) path(c, null, ink, [side * 17, -1 + 4 * i], [side * 28, -4 + 8 * i]);
            }
            for (const dx of [-6, 0, 6]) path(c, '#69527f', null, [dx - 2, -18], [dx, -11], [dx + 2, -18]);
            smile(c, -6);
            c.restore();
        }
        c.save();
        c.translate(x, 1 + pop * 6);
        c.rotate(roll * TAU * 1.26);
        const scale = 1.2 - .42 * pop;
        c.scale(scale, scale);
        oval(c, 0, 0, 19, 19, '#ff90b4', '#923457');
        for (const n of [-6, 0, 6]) {
            path(c, null, '#b43d70', [n - 9, -9], [n + 8, -5, n + 8, 15]);
            path(c, null, '#ffe2dc', [-10, n + 6], [-3, n + 10, 15, n - 3]);
        }
        c.restore();
    }

    function turtle(c, ms) {
        const crawl = ease(ms / 2300);
        c.save();
        c.translate(-32 + 25 * crawl, 0);
        for (const side of [-1, 1]) {
            oval(c, side * 17 + side * 4 * Math.sin(TAU * crawl * 2), 17, 9, 5, '#7dcc83', ink);
        }
        path(c, '#87cd84', ink, [-29, 13], [-42, 12], [-34, 3, -27, 6]);
        oval(c, 35, -1, 16, 14, '#a7e38d', ink);
        eye(c, 39, -4);
        oval(c, 34, 3, 4, 2.3, '#ffab8e');
        path(c, null, ink, [42, 4], [45, 7, 49, 4]);
        path(c, '#50ae78', ink, [-32, 8], [-28, -24, 27, -29, 30, 8]);
        path(c, '#92d867', '#28664a', [-14, -5], [-5, -14], [8, -12], [14, 0], [5, 9], [-9, 7]);
        oval(c, -1, 10, 32, 6, '#fee28b', ink);
        const colors = ['#ff789b', '#ffb636', '#bb80e5'];
        for (let i = 0; i < 3; i++) {
            const bloom = ease((ms - 1450 - 740 * i) / 1050);
            if (!bloom) continue;
            const dx = i - 1, h = (dx ? 22 : 36) * bloom;
            const x = 25 * dx, y = -12 - h;
            path(c, null, '#1b6546', [dx * 14, -10], [x, -17, x, y]);
            c.save();
            c.translate(x, y);
            c.scale(bloom, bloom);
            c.rotate((1 - bloom) * 1.8);
            for (let j = 0; j < 5; j++) {
                c.rotate(TAU / 5);
                oval(c, 0, -7, 4.8, 7, colors[i], '#763c51');
            }
            oval(c, 0, 0, 5, 5, '#fff691', '#763c51');
            c.restore();
        }
        c.restore();
    }

    const stories = { whale, fox, owl, bunny, kitten, turtle };
    const isPresent = id => id === 'sun' || id === 'drop';

    function present(c, sun, x, y, turn) {
        glow(c, x, y, 35, sun ? '#ffeb6d' : '#92f7ff');
        if (sun) {
            c.save();
            c.translate(x, y);
            c.rotate(turn);
            for (let i = 0; i < 8; i++) {
                c.rotate(TAU / 8);
                oval(c, 0, -13, 2, 4, '#fffeb8', '#c56524');
            }
            oval(c, 0, 0, 10, 10, '#ffcd2f', '#ae561f');
            oval(c, -3, -3, 4, 3, cream);
            c.restore();
        } else drop(c, x, y, 1.2);
    }

    // Yesterday's present has a ribbon and a rim. The new one flies in
    // freely, so even two identical suns read as separate objects.
    function keepsake(c, id, x, y, progress) {
        if (!progress) return;
        c.save();
        c.translate(x, y);
        const size = .74 * progress;
        c.scale(size, size);
        c.lineWidth = 2.5;
        for (const side of [-1, 1]) {
            c.save();
            c.scale(side, 1);
            path(c, '#f97867', '#793349', [0, 16], [11, 11], [17, 27], [9, 23], [4, 29]);
            c.restore();
        }
        oval(c, 0, 0, 22, 22, '#ffde80', '#66411e');
        oval(c, 0, 0, 18, 18, '#20415d', '#fff9d1');
        present(c, id === 'sun', 0, 0, .38);
        glint(c, 13, -16, 6);
        c.restore();
    }

    // Draw relative to the existing bridge base, above the two couriers.
    // Leave the arch and the hanging sign unobstructed as the visitor rises.
    function bridgeGuest(c, guest, ms) {
        const enter = ease((ms - 5050) / 810);
        if (!enter || !Object.hasOwn(stories, guest.kind) || !isPresent(guest.gift)) return;
        c.save();
        c.translate(0, -70 - 26 * enter - 9 * Math.sin(enter * Math.PI));
        c.scale(.69 * enter, .69 * enter);
        c.lineWidth = 2;
        glow(c, 0, -7, 68, '#fff3a8da');
        oval(c, 0, 21, 38, 6, '#196378b5', '#c6fff0');
        stories[guest.kind](c, 4500);
        c.restore();
        const offer = ease((ms - 5510) / 490);
        if (offer) {
            for (let i = 1; i <= 3; i++) {
                const q = offer * i / 3;
                oval(c, -20 - 35 * q, -105 - 17 * q - 12 * Math.sin(q * Math.PI), 2.3, 2.3, cream, '#b58124');
            }
            keepsake(c, guest.gift, -64, -119, offer);
        }
    }

    function gift(c, sun, ms, remembered) {
        const toward = ease(ms / 800), back = ease((ms - 720) / 1300);
        const side = sun ? -1 : 1;
        const reach = sun && remembered ? 23 : 46;
        const x = side * (102 - reach * toward + (reach - 13) * back);
        const y = 12 - 10 * toward - 22 * Math.sin(Math.PI * toward);
        present(c, sun, x, y, toward);
        if (back) {
            c.save();
            // Return beyond the paper airplane and the ends of the rainbow.
            c.translate(side * 97 * back, -12 - 30 * back - Math.sin(Math.PI * back) * 28);
            c.scale(back, back);
            glow(c, 0, 0, 26, '#ffb4b4');
            path(c, '#ff6684', '#922446', [0, 11], [-24, -5, -7, -18, 0, -7], [8, -18, 23, -5, 0, 11]);
            oval(c, -6, -5, 2, 2, cream);
            c.restore();
        }
    }

    function surprise(c, scene, age, reduced, drawVisitingGift) {
        const giving = isPresent(scene.gift);
        const remembered = isPresent(scene.remembered);
        // A new clock starts on a gift. Keep the completed story in view.
        const ms = reduced || giving ? 4500 : Math.min(4500, age);
        const giftAge = giving ? reduced ? 2200 : Math.min(2200, age) : 0;
        const enter = ease(ms / 940);
        const hop = Math.sin(Math.PI * ease((giftAge - 650) / 800));
        glow(c, 0, 1, 81, giving ? scene.gift === 'sun' ? '#ffd970ce' : '#80fbffdb' : '#faffd79c');
        oval(c, 0, 21, 50, 8, '#1b677abe', '#c2ffff');
        for (const side of [-1, 1]) {
            reed(c, side * 34, 21, side < 0 ? .33 : 2.22);
            glint(c, side * (27 + enter * 24), -7 + 11 * Math.sin(ms / 360 + side), 4.4);
        }
        if (enter) {
            c.save();
            c.translate(0, 19 * (1 - enter) - 10 * hop);
            c.scale(enter, enter);
            stories[scene.kind](c, ms);
            c.restore();
        }
        if (remembered) keepsake(c, scene.remembered, -49, 18, ease((ms - 2780) / 920));
        if (giving) {
            const sun = scene.gift === 'sun';
            gift(c, sun, giftAge, remembered);
            if (scene.visitingGift?.visitor === scene.kind) drawVisitingGift(c, scene.visitingGift, sun, giftAge);
        }
    }

    function drawDiscovery(c, spring, tree, bell, scene, age, reduced, drawVisitingGift) {
        if (scene.hand) return;
        if (scene.beat === 'scout') return scout(c, spring, scene, reduced ? 900 : age);
        const place = scene.place === 'bells' ? bell : scene.place === 'fireflies' ? tree : null;
        if (!place || (scene.beat === 'surprise' && !Object.hasOwn(stories, scene.kind))) return;
        c.save();
        c.translate(place.x, place.y - (place === tree ? 42 : 83));
        if (scene.beat === 'discover') traces(c, reduced ? 0 : age);
        else if (scene.beat === 'surprise') surprise(c, scene, age, reduced, drawVisitingGift);
        c.restore();
    }
    return { drawDiscovery, bridgeGuest, trailArt: { stories, present, drop, path } };
}
