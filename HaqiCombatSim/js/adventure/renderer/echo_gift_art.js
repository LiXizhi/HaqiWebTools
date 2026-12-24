// The visitor and its present are the original camp drawings. Keep the
// two buds identical until a player acts or explicitly uncovers a clue.
const TAU = 2 * Math.PI;
const green = '#164b44';
const brown = '#65372b';
const blue = '#104566';
const cream = '#fffad7';
const sideOf = side => side === 'left' ? -1 : side === 'right' ? 1 : 0;
const ease = n => {
    const q = Math.max(0, Math.min(1, n));
    return q * q * (3 - 2 * q);
};
const arch = q => Math.sin(Math.PI * q);
const bed = 94;

export function createGiftArt({ oval, glow, glint, reed, pattern, stories, present, drop, path, drawPocket }) {
    function friend(c, kind, sun, x, y, size, tilt) {
        c.save();
        c.translate(x, y);
        c.rotate(tilt);
        c.scale(size, size);
        c.lineWidth = 2.3;
        glow(c, 0, -6, 63, sun ? '#fff7a59e' : '#91f6ffc9');
        oval(c, 0, 22, 42, 7, '#196378c9', '#a4fff5');
        stories[kind](c, 4500);
        // Carry the present below the face, well apart from anything counted.
        oval(c, 0, 31, 20, 20, '#2e4858', '#ffdb80');
        present(c, sun, 0, 31, .35);
        c.restore();
    }

    function footprints(c, dir, sun, ms) {
        c.save();
        c.scale(dir, 1);
        for (let i = 0; i < 4; i++) {
            const x = 21 + i * 16, y = 20 + (i % 2 ? 4 : -3) - 4 * arch(i / 3);
            const q = ease((ms - 130 * i) / 240);
            glow(c, x, y, 12 + 7 * q, sun ? '#ffdd57e8' : '#65fafff2');
            if (sun) {
                oval(c, x - 2, y, 4.6, 5, q ? '#ffe355' : '#e2ad43', brown, -.26);
                for (const toe of [-1, 0, 1]) {
                    oval(c, x + (toe ? 3 : 5), y + 4.4 * toe, 1.9, 1.8, cream, '#935120');
                }
            } else {
                c.lineWidth = 4;
                oval(c, x, y, 6 + 2 * q, 3 + q, '#4ec9f7', blue);
                c.lineWidth = 1.8;
                oval(c, x, y, 6 + 2 * q, 3 + q, null, '#c3ffff');
                oval(c, x, y - 3 - 5 * (1 - q), 2.4, 2.8, '#cbffff', '#1765a5');
            }
        }
        c.restore();
    }

    // All tokens are present even on frame one. The travelling highlight
    // helps with counting but does not force a player to wait for a loop.
    function countLights(c, x, y, sun, count, ms, small) {
        c.save();
        c.translate(x, y);
        if (small) c.scale(.84, .84);
        for (let i = 0; i < count && i < 3; i++) {
            const dx = (i - (count - 1) / 2) * 30;
            const lift = arch(ease((ms - 380 * i) / 510));
            const dy = -6 * lift;
            glow(c, dx, dy, 23 + 6 * lift, sun ? '#ffef71' : '#7cffff');
            oval(c, dx, dy, 13, 14, sun ? '#c16e20' : '#195678', cream);
            if (sun) glint(c, dx, dy, 10 + lift);
            else drop(c, dx, dy, .83 + lift * .1);
        }
        c.restore();
    }

    function tip(c, flower, sun, wave) {
        c.save();
        c.translate(0, -12 - 3 * wave);
        c.rotate(-.38 + wave * .28);
        if (flower) {
            path(c, sun ? '#ffc725' : '#ff95bc', sun ? '#a55b1e' : '#87406b',
                [0, 7], [-12, -2, -9, -18, 0, -23], [10, -16, 12, -5, 0, 7]);
            path(c, null, cream, [0, 0], [-3, -9, 0, -17]);
        } else {
            path(c, sun ? '#ffad20' : '#209bda', brown, [-6, 3], [-10, -23], [12, -14], [0, 4]);
            path(c, sun ? '#fff4a1' : '#8afafa', brown, [-10, -23], [5, -10], [0, 4]);
        }
        c.restore();
    }

    function bud(c, x, sun, active, miss, wave, hint) {
        c.save();
        c.translate(x, 0);
        const edge = sun ? '#fff285' : '#9affff';
        if (active) {
            glow(c, 0, 1, 45, sun ? '#ffeb64cf' : '#75ffffdb');
            c.lineWidth = 5;
            oval(c, 0, 21, 31, 11, '#15575edc', '#12424c');
            c.lineWidth = 3;
            oval(c, 0, 21, 31, 11, null, edge);
        } else oval(c, 0, 23, 25, 7, '#294838a6');
        c.lineWidth = 2;
        c.translate(0, 20);
        c.rotate(miss === 'side' ? .56 * Math.sign(x) + .13 * wave : .06 * wave);
        const y = miss === 'power' ? -14 + 3 * wave : -23;
        path(c, null, green, [0, 0], [-5, -6, 0, y]);
        for (const sign of [-1, 1]) {
            c.save();
            c.scale(sign, 1);
            path(c, '#68c474', green, [0, 1], [1, -8, 8, -10, 23, -8], [15, 4, 8, 5, 0, 1]);
            path(c, null, '#e3f591', [2, 0], [9, -4, 17, -6]);
            c.restore();
        }
        c.translate(0, y);
        if (hint) tip(c, hint === 'flower', sun, wave);
        path(c, '#99d76c', green, [0, -17], [-20, -6, -15, 10, 0, 12], [17, 9, 19, -7, 0, -17]);
        path(c, '#43ab80', green, [-13, -5], [2, 0, 0, 9], [4, 0, 13, -5], [14, 17, -14, 17, -13, -5]);
        oval(c, -3, -7, 2.5, 4.6, '#eaffb1', null, .53);
        if (miss === 'side') {
            for (const dx of [-14, 14]) oval(c, dx, -15, 2, 5, '#ffc773', brown, dx / 20);
        }
        c.restore();
    }

    // The pick stage mirrors a player's input, never the hidden solution.
    function impulse(c, dir, sun, power, miss, ms) {
        const x = dir * bed;
        countLights(c, x, -53, sun, power, ms, true);
        const q = ease(ms / 740);
        if (power && q < 1) {
            const dx = (14 + 79 * q) * dir;
            const dy = 10 - 22 * q - 28 * arch(q);
            glow(c, dx, dy, 21, sun ? '#ffef72' : '#69fdff');
            if (sun) glint(c, dx, dy, 7);
            else drop(c, dx, dy, .6);
        }
        if (miss === 'power') {
            for (const side of [-1, 1]) {
                const dx = x + 21 * side, dy = -15 + 11 * q;
                if (sun) glint(c, dx, dy, 4);
                else drop(c, dx, dy, .4);
            }
        }
    }

    function stem(c, y, flower) {
        c.save();
        oval(c, 0, 21, 27, 6, '#1f6449ba', '#a1e894');
        const bend = flower ? -13 : 0;
        for (const line of [0, 1]) {
            c.lineWidth = line ? 5 : 9;
            path(c, null, flower ? line ? '#91ce4f' : green : line ? '#ffcf80' : brown,
                [0, 22], [bend, (22 + y) / 2, 0, y]);
        }
        c.restore();
        if (flower) {
            reed(c, -4, 10, .31);
            reed(c, -4, 16, 2.45);
        } else {
            c.save();
            c.translate(0, 22);
            c.scale(.63, .63);
            reed(c, 0, 0, .45);
            reed(c, 0, 0, 2.44);
            c.restore();
        }
    }

    function sunflower(c, open, turn) {
        c.rotate(-.24 + .24 * turn);
        for (let i = 0; i < 12; i++) {
            c.rotate(TAU / 12);
            const spread = ease(1.6 * open - (i % 2) * .6);
            const r = 12 + 13 * spread;
            oval(c, 0, -r, 8, 10 + 6 * spread, i % 2 ? '#ffae28' : '#ffdb38', '#954716');
            oval(c, 0, -r - 3, 3, 6 * spread + 1, '#fff28a');
        }
        for (let i = 0; i < 12; i++) {
            c.rotate(TAU / 12);
            oval(c, 0, -18, 5, 6, '#ed7627');
        }
        oval(c, 0, 0, 18, 18, '#8f452b', '#4b2c23');
        for (let i = 0; i < 14; i++) {
            const a = TAU * i / 14;
            oval(c, 14 * Math.cos(a), 14 * Math.sin(a), 1.5, 1.9, '#edac53', null, a);
        }
        for (const x of [-6, 6]) {
            oval(c, x, -2, 2.7, 3.4, '#3e2131');
            oval(c, x - .8, -3, 1.1, 1.2, cream);
            oval(c, 1.32 * x, 4, 2.7, 1.4, '#ff8a78');
        }
        path(c, null, cream, [-4, 4], [0, 10, 4, 4]);
    }

    function pinwheel(c, turn) {
        c.rotate(TAU * 2.65 * turn - .37);
        for (let i = 0; i < 4; i++) {
            c.rotate(TAU / 4);
            path(c, i % 2 ? '#ffbf2e' : '#ffda50', brown, [0, 0], [-20, -31], [12, -40], [0, 0]);
            path(c, i % 2 ? '#e7682e' : '#ff9b1f', brown, [0, 0], [-20, -31],
                [-8, -25, 14, -19, 0, 0]);
            path(c, null, cream, [-11, -30], [7, -35], [4, -25]);
        }
        oval(c, 0, 0, 9, 9, '#ff7151', brown);
        oval(c, 0, 0, 5, 5, '#fff5b6', brown);
    }

    function lily(c, open) {
        oval(c, -7, 8, 36, 10, '#399f7e', green, .13);
        oval(c, 17, 7, 28, 9, '#79bf61', green, -.26);
        for (const row of [0, 1]) {
            for (let i = -2; i <= 2; i++) {
                c.save();
                c.rotate(i * (.17 + open * (row ? .56 : .38)));
                const h = row ? 25 : 41;
                path(c, row ? '#ff9cbb' : '#ffe8f5', '#7c4268', [0, 5],
                    [-11, -4, -16, -21, 0, -h], [13, -22, 14, -6, 0, 5]);
                path(c, row ? '#ffe8cc' : '#fb93be', null, [0, 3], [-10, -10, 0, 8 - h],
                    [6, -10, 0, 3]);
                c.restore();
            }
        }
        for (let i = -2; i <= 2; i++) {
            const y = -5 - open * (13 - Math.abs(i) * 4);
            path(c, null, '#b05e28', [i * 3, 1], [i * 6, y]);
            oval(c, i * 6, y, 3.3, 3.8, '#ffeb6e', '#ba6327');
        }
        path(c, '#ffe9ed', '#8f517b', [-21, 2], [0, -8, 21, 2], [0, 17, -21, 2]);
    }

    function waterwheel(c, turn) {
        c.rotate(TAU * 1.35 * turn);
        for (let i = 0; i < 8; i++) {
            c.rotate(TAU / 8);
            path(c, '#fab961', brown, [-3, 0], [-3, -34], [3, -34], [3, 0]);
            path(c, '#2488ba', blue, [-12, -29], [-12, -42], [9, -38], [12, -28]);
            path(c, '#8af7ff', blue, [-12, -42], [5, -46], [14, -40], [9, -36]);
            oval(c, -2, -40, 5, 1.6, cream);
        }
        c.lineWidth = 9;
        oval(c, 0, 0, 28, 28, null, brown);
        c.lineWidth = 5;
        oval(c, 0, 0, 28, 28, null, '#f2be71');
        c.lineWidth = 2;
        oval(c, 0, 0, 10, 10, '#fdc96e', brown);
        oval(c, 0, 0, 6, 6, '#67ebff', blue);
        oval(c, -2, -2, 2, 2, cream);
    }

    function fountain(c, bloom, wheel, turn) {
        c.save();
        c.translate(0, 19);
        c.scale(bloom, bloom);
        oval(c, 0, 0, 50, 11, '#38bfd7ac', blue);
        oval(c, 0, 0, 48, 10, null, '#c5ffff');
        oval(c, -2, 1, 33, 6, null, cream);
        if (wheel) {
            for (const side of [-1, 1]) {
                for (let i = 0; i < 3; i++) {
                    const q = (turn * 4 + .17 + i * .28) % 1;
                    drop(c, side * (25 + q * 21), -6 - (18 + 5 * i) * arch(q), .38);
                }
            }
        }
        c.restore();
    }

    function bloom(c, a, dir, sun, ms) {
        const flower = a.secret === 'flower';
        const move = ease(ms / 1140);
        const lift = ease((ms - 800) / 1110);
        const open = ease((ms - 1610) / 1170);
        const turn = ease((ms - 1410) / 3500);
        const cheer = arch(ease((ms - 1950) / 910)) + .65 * arch(ease((ms - 2970) / 710));
        const x = dir * (bed - 36 * move);
        const y = -2 - (sun ? 35 : flower ? -3 : 22) * lift;
        if (move < 1) {
            c.save();
            c.globalAlpha *= 1 - move;
            bud(c, -dir * bed, sun, false, null, 0, null);
            c.restore();
        }
        friend(c, a.kind, sun, -dir * 52 * move, -11 - 16 * cheer, .72 + .12 * move,
            dir * (.14 * move - .24 * cheer));
        c.save();
        c.translate(x, 0);
        if (lift < 1) {
            c.save();
            c.globalAlpha *= 1 - lift;
            bud(c, 0, sun, true, null, arch(move), a.secret);
            c.restore();
        }
        if (lift > 0) {
            glow(c, 0, y, 75 * lift, sun ? '#fff38cee' : '#acffffef');
            if (sun) stem(c, y, flower);
            else fountain(c, lift, !flower, turn);
            c.save();
            c.translate(0, y);
            const size = lift * (.54 + .46 * open + .12 * arch(open));
            c.scale(size, size);
            if (sun && flower) sunflower(c, open, turn);
            else if (sun) pinwheel(c, turn);
            else if (flower) lily(c, open);
            else waterwheel(c, turn);
            c.restore();
        }
        // The old sign only appears after the reveal, never as an answer
        // to the counting puzzle. Its colours and silhouette match the tree.
        const sign = ease((ms - 2700) / 690);
        if (sign) {
            c.save();
            c.globalAlpha *= sign;
            const top = sun ? -103 : flower ? -69 : -94;
            const decoration = { beat: 'trailBloom', shape: a.shape, count: a.count };
            pattern(c, { x: 0, y: top + 23 * (1 - sign) }, decoration, ms - 2770, ms >= 4890);
            c.restore();
        }
        for (let i = 0; i < 8; i++) {
            const q = ease((ms - 1870 - 185 * i) / 1560);
            if (q <= 0 || q >= 1) continue;
            const dx = (i % 2 ? 1 : -1) * (17 + 44 * q);
            const dy = -17 - 58 * arch(q) + (i % 4) * 7;
            if (sun) glint(c, dx, dy, 7 * arch(q));
            else drop(c, dx, dy, .6 * arch(q));
        }
        c.restore();
    }

    function drawBloom(c, key) {
        if (key === 'sunflower') sunflower(c, 1, 1);
        else if (key === 'lily') lily(c, 1);
        else if (key === 'pinwheel') pinwheel(c, 1);
        else if (key === 'waterwheel') waterwheel(c, 1);
    }

    function drawGiftTrail(c, tree, bell, scene, age, reduced, drawMoment, drawTalk) {
        if (scene.hand) return;
        const note = scene.beat === 'noteGuess' || scene.beat === 'noteOpen';
        const pocket = scene.beat === 'pocketGuess' || scene.beat === 'pocketOpen';
        if ((note || pocket) && !scene.pocket) return;
        const a = scene.trail;
        const site = note ? scene.pocket.place : a?.place;
        const place = site === 'bells' ? bell : site === 'fireflies' ? tree : null;
        if (!place) return;
        const base = place.y - (place === tree ? 56 : 88);
        if (note) {
            c.save();
            c.translate(place.x, base - 43);
            drawPocket(c, scene.pocket, true, scene.beat === 'noteOpen', age, reduced, drawMoment);
            if (scene.beat === 'noteOpen' && scene.talking && (reduced || age>=3600) && scene.pocket.moment) {
                drawTalk(c, scene.pocket);
            }
            c.restore();
            return;
        }
        if (!Object.hasOwn(stories, a.kind) || !['sun', 'drop'].includes(a.gift)) return;
        const sun = a.gift === 'sun';
        const looking = scene.beat === 'trailLook', guessing = scene.beat === 'trailGuess';
        const ms = reduced ? 5000 : age;
        const wave = reduced ? 0 : Math.sin(ms / 320);
        const selected = looking ? 0 : sideOf(a.choice);
        c.save();
        c.translate(place.x, base);
        if (pocket) {
            // Leave space over the friend's head, opposite the old sign.
            // Never replay the first reveal when opening the paper toy.
            const dir = selected || sideOf(a.side);
            c.save();
            c.translate(0, 16);
            c.scale(.84, .84);
            bloom(c, a, dir, sun, 5000);
            c.restore();
            c.translate(-dir * 50, -102);
            drawPocket(c, scene.pocket, false, scene.beat === 'pocketOpen', age, reduced);
            c.restore();
            return;
        }
        if (scene.beat === 'trailBloom') {
            bloom(c, a, selected || sideOf(a.side), sun, Math.min(5000, ms));
            c.restore();
            return;
        }
        friend(c, a.kind, sun, 0, -11 + 2 * wave, .72, .035 * wave);
        for (const side of [-1, 1]) {
            const active = selected === side;
            bud(c, side * bed, sun, active, active && a.miss, wave, guessing && active && a.secret);
        }
        if (looking) {
            if (a.seen?.[0] && sideOf(a.side)) footprints(c, sideOf(a.side), sun, ms);
            if (a.seen?.[1]) countLights(c, 0, -79, sun, a.beats, ms, false);
        } else if (!guessing) {
            if (selected) impulse(c, selected, sun, a.power, a.miss, ms);
            else if (a.power) countLights(c, 0, -79, sun, a.power, ms, false);
        }
        c.restore();
    }
    return { drawGiftTrail, drawBloom };
}
