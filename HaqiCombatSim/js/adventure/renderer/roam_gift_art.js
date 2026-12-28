import { giftMovement } from '../../roam_gift_core.js';

// Hand-painted keepsakes use the same world-space brush as the book and
// the little visitors. Nothing in this layer needs a font or image fetch.
export function createRoamGiftArt({ path, oval, shade, glow, twinkle, INK, CREAM, GOLD }) {
    function shell(c) {
        path(c, shade(c, '#fff4dc', '#ff7299', -18, 31), '#753458', [
            [-7, 13], [-25, 0, -21, -8, -16, -8], [-15, -15, -9, -14],
            [-4, -22, 3, -22, 8, -14], [16, -15, 16, -8],
            [24, -6, 21, 2, 7, 13], [10, 18], [-10, 18],
        ]);
        for (const side of [-1, 1]) {
            path(c, null, '#da587f', [[side * 3, 9], [side * 4, -5, side * 8, -13]], 2);
            path(c, null, '#da587f', [[side * 4, 10], [side * 11, -3, side * 16, -8]], 1.7);
        }
        oval(c, 0, 9, 7, 7, shade(c, '#fffefa', '#72e1e4', 2, 14), '#ac4269', 0, 2);
        oval(c, -2, 6, 2.5, 2, 'white');
    }

    function feather(c) {
        path(c, shade(c, '#b8ffff', '#7766ed', -16, 30), '#363069', [
            [-12, 13], [-18, 5, -11, -8], [-8, -4], [-7, -17, 11, -21, 18, -17],
            [18, -8], [11, -4], [17, -4], [15, 1], [6, 5], [12, 5],
            [6, 13, -12, 13],
        ]);
        path(c, null, '#383473', [[-17, 19], [0, -3, 9, -10]], 5);
        path(c, null, 'white', [[-17, 19], [0, -3, 9, -10]], 2.6);
        oval(c, 9, -10, 4.5, 5.5, '#584ca2', '#fff6a2', .68, 2);
    }

    function seed(c) {
        path(c, null, '#20533e', [[0, 6], [-1, -4, 5, -11]], 5);
        path(c, '#79f398', '#195758', [[1, -4], [1, -15, 10, -21, 20, -19], [18, -8, 11, -2, 1, -4]]);
        path(c, '#d4f959', '#195758', [[0, -3], [-10, 0, -18, -4, -19, -15], [-8, -17, 0, -11, 0, -3]]);
        path(c, null, '#fbffdf', [[4, -7], [12, -13]], 1.8);
        path(c, shade(c, '#ffdc76', '#c26537', -5, 23), '#673449',
            [[2, -4], [20, 1, 13, 19, -2, 18], [-19, 18, -17, -3, 2, -4]]);
        path(c, null, '#8f4932', [[1, -3], [-5, 4, 3, 9, 0, 17]], 2);
        oval(c, -8, 5, 2.3, 3.5, '#fff6d7', null, .4);
    }

    function star(c) {
        const rim = [[0, -21], [7, -8], [21, -6], [11, 5], [13, 19], [0, 12], [-13, 19],
            [-11, 5], [-21, -6], [-7, -8]];
        path(c, shade(c, '#fff784', '#ff961d', -18, 33), '#853e47', rim, 2.8);
        path(c, '#fffbc3', null, [[0, -18], [0, 0], [-6, -7]]);
        path(c, '#ff9d29', null, [[-17, -5], [0, 0], [-10, 4]]);
        path(c, '#ffce42', null, [[11, 15], [0, 0], [10, 4]]);
        twinkle(c, 0, 0, 8, 'white');
    }

    const gifts = { shell, feather, seed, star };
    const colors = { light: '#ffce55', sail: '#64f7ed', listen: '#e7a2ff' };
    const special = s => Object.hasOwn(gifts, s.gift) && Object.hasOwn(colors, s.way);
    const destination = s => {
        const target = giftMovement(s.way);
        return target === 'center' ? s : s[target];
    };

    function token(c, gift, x, y, size, angle) {
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.scale(size, size);
        gifts[gift](c);
        c.restore();
    }

    // The left page already has the reader's discovery. The unopened
    // envelope never hints at the present that lands on the right page.
    function fromBook(c, p, unfold, lift) {
        if (p.phase !== 'open' || !unfold || !Object.hasOwn(gifts, p.gift)) return;
        const x = 29 + 29 * lift, y = 6 - 59 * lift;
        glow(c, x, y, 29 + lift * 21, '#fff6ab');
        if (lift) {
            for (let i = 1; i <= 4; i++) {
                const q = i / 5;
                twinkle(c, x - 27 * q * lift, y + lift * (26 * q + 19 * q * q), 4 - q, GOLD);
            }
        }
        oval(c, x, y, 18, 18, CREAM, '#bd6e42', 0, 2);
        token(c, p.gift, x, y, unfold * (.72 + lift * .55), .13 - lift * .44);
    }

    // Each choice changes the silhouette of the object that carries the gift.
    function lantern(c, t) {
        oval(c, 0, -28, 8, 9, null, INK, 0, 3.5);
        path(c, null, '#752f41', [[0, 20], [2, 35]], 6);
        path(c, '#ff6651', INK, [[-18, -20], [-7, -32, 7, -32, 18, -20],
            [29, -16, 28, 14, 14, 20], [16, 25], [-16, 25], [-14, 20],
            [-28, 14, -29, -16, -18, -20]], 3.4);
        oval(c, 0, 0, 19, 21, shade(c, '#fffce4', '#ffc34d', -20, 40), '#bf6038');
        for (const y of [-21, 21]) path(c, null, '#ffed8d', [[-16, y], [16, y]], 4);
        const dx = 4 * Math.cos(3 * t);
        path(c, '#ff644a', INK, [[1, 26], [dx + 7, 38], [dx - 6, 38]], 2.5);
        oval(c, 0, 27, 4, 4, GOLD, INK, 0, 2);
    }

    function pennant(c, t) {
        const wind = 3 * Math.sin(t * 4);
        path(c, null, INK, [[-22, -29], [-22, 33]], 7);
        path(c, null, GOLD, [[-22, -29], [-22, 33]], 3.5);
        oval(c, -22, -29, 5, 5, GOLD, INK, 0, 2.5);
        path(c, shade(c, '#dafff1', '#54d5dd', -22, 46), INK, [
            [-21, -22], [8, -34, 18, -9 + wind, 34, -18 + wind],
            [24, 2 + wind], [33, 20 + wind], [10, 27 + wind, 4, 10, -21, 22],
        ], 3.5);
        path(c, null, '#138994', [[-16, 16], [6, 7, 9, 21, 25, 17 + wind]], 2.5);
        path(c, null, '#ffffff', [[-16, -19], [-2, -24, 14, -16]], 2.5);
    }

    function bell(c, t) {
        oval(c, 0, -25, 7, 8, GOLD, INK, 0, 3);
        oval(c, Math.sin(t * 4) * 6, 23, 7, 8, GOLD, INK, 0, 3.2);
        path(c, shade(c, '#ffdcff', '#9270ee', -22, 45), INK, [
            [-25, 21], [-30, 18, -20, 11, -20, 4], [-22, -33, 22, -33, 20, 4],
            [20, 11, 30, 18, 25, 21], [0, 26, -25, 21],
        ], 3.5);
        path(c, null, '#653c9f', [[-22, 16], [0, 20, 22, 16]], 3);
        path(c, null, CREAM, [[-21, 19], [0, 23, 21, 19]], 2);
    }

    function charm(c, site, t, size) {
        c.save();
        c.scale(size, size);
        c.rotate((site.way === 'listen' ? .14 : .07) * Math.sin(t * 3));
        glow(c, 0, 0, 52, colors[site.way]);
        if (site.way === 'light') lantern(c, t);
        else if (site.way === 'sail') pennant(c, t);
        else bell(c, t);
        token(c, site.gift, 0, 0, .77, .08);
        c.restore();
    }

    function aura(c, site, t, lift) {
        const color = colors[site.way];
        const pulse = Math.sin(t * 3);
        glow(c, 0, 0, 64 + 30 * lift, color + 'ce');
        if (site.way === 'light') {
            for (let i = 0; i < 9; i++) {
                const a = Math.PI * 2 * i / 9 + .12 * t;
                const x = Math.cos(a), y = Math.sin(a);
                const r = 46 + 15 * lift + Math.sin(t * 3 + i) * 5;
                path(c, null, '#ce7544', [[32 * x, 32 * y], [r * x, r * y]], 5);
                path(c, null, '#fffc9f', [[32 * x, 32 * y], [r * x, r * y]], 3);
            }
        } else if (site.way === 'sail') {
            for (const side of [-1, 1]) {
                const x = side * (43 + 9 * lift) + pulse * 4;
                const y = -side * 16;
                const line = [[x - 15, y], [x + 7, y], [x + 21, y, x + 14, y - 18, x + 5, y - 9]];
                path(c, null, '#2d7189', line, 6);
                path(c, null, '#aaffff', line, 3.5);
                path(c, null, '#e5ffff', [[x - 18, y + 7], [x + 6, y + 7]], 3);
            }
        } else {
            for (const side of [-1, 1]) for (let i = 0; i < 2; i++) {
                const x = (31 + pulse * 3 + 10 * i + 16 * lift) * side;
                const y = 13 + 6 * i;
                const wave = [[x, -y], [x + side * 15, 0, x, y]];
                path(c, null, '#57388e', wave, 7);
                path(c, null, '#f8c8ff', wave, 3.6);
            }
        }
    }

    // A tiny scene from the letter rises out of the charm. Its still pose
    // stays readable even when reduced motion skips the celebration.
    function memory(c, site, t, lift, open) {
        const { gift, way } = site;
        const light = way === 'light', sail = way === 'sail';
        const flutter = Math.sin(6 * t);
        c.save();
        c.translate(0, -38 - 16 * lift);
        const size = open * (.88 + .12 * lift);
        c.scale(size, size);
        glow(c, 0, 0, 30, '#fff5ac');
        if (gift === 'shell') {
            if (light) {
                oval(c, 0, -3, 15, 15, '#fff6a8', '#ce722e');
                for (const y of [4, 10]) path(c, null, '#3297b3', [[-16, y], [-7, y - 6, 5, y + 7, 16, y]], 3);
                twinkle(c, 4, -9, 5);
            } else if (sail) {
                oval(c, 0, 0, 17, 17, '#8bfffd95', CREAM);
                oval(c, 2, 4, 9, 9, shade(c, 'white', '#ff95ba', -5, 18), '#835d91');
                oval(c, -8, -9, 5, 2.7, 'white', null, -.63);
                oval(c, 17, -16, 4, 4, '#92ecfb', 'white');
            } else {
                for (const side of [-1, 1]) {
                    c.save();
                    c.scale(side, 1);
                    c.translate(0, side * (6 + flutter * 2));
                    path(c, side < 0 ? '#ff93ac' : '#80ffe4', INK,
                        [[1, 6], [-3, -13, 19, -15, 20, -3], [22, 6, 13, 8], [8, 14], [7, 8]]);
                    path(c, null, INK, [[7, -1], [14, -1]], 2.2);
                    c.restore();
                }
            }
        } else if (gift === 'feather') {
            if (way === 'listen') {
                token(c, gift, 0, 0, .94, .73 + .12 * flutter);
                for (const x of [-6, 6]) path(c, null, INK, [[x - 3, -1], [x, -7, x + 3, -1]], 2.6);
                path(c, null, INK, [[-4, 4], [0, 10, 4, 4]], 2.6);
            } else {
                for (const side of [-1, 1]) {
                    if (light) token(c, gift, side * 17, -3 + flutter * 2, .57, side > 0 ? .12 : -1.5);
                    else twinkle(c, side * 19, side * (9 + flutter * 4), 6, '#ff7fa1');
                }
                path(c, CREAM, INK, [[-13, -8], [13, -8], [13, 10], [-13, 10]]);
                if (light) path(c, null, '#de648c', [[-12, -7], [0, 2], [12, -7]], 2);
                else for (const y of [-3, 3]) path(c, null, '#3d698d', [[-8, y], [6 + y, y]], 2);
            }
        } else if (gift === 'seed') {
            if (light) {
                oval(c, 0, -4, 12, 12, GOLD, '#ab4e40');
                for (const side of [-1, 1]) oval(c, side * 9, 7, 13, 6, '#96f863', '#25724c', -.5 * side);
            } else if (sail) {
                path(c, null, INK, [[0, -15], [0, 16], [8, 17, 7, 10]], 3);
                path(c, '#ff7f91', INK, [[-20, 0], [-18, -22, 18, -22, 20, 0],
                    [13, -4, 7, 2], [0, -4, -7, 2], [-13, -4, -20, 0]]);
                path(c, CREAM, null, [[-7, -1], [-2, -20, 2, -20, 7, -1], [0, -6, -7, -1]]);
            } else {
                path(c, GOLD, INK, [[-12, 15], [-12, -4], [-12, -22, 12, -22, 12, -4], [12, 15]]);
                path(c, '#ac5f40', INK, [[-12, 15], [-12, -4], [-12, -14, 3, -11, 3, -5], [3, 19]]);
                oval(c, -1, 5, 2.3, 2.3, CREAM);
            }
        } else if (light) {
            path(c, CREAM, INK, [[-19, -14], [19, -14], [19, 14], [-19, 14]]);
            for (const x of [-7, 7]) {
                oval(c, x, -4, 5, 5, INK);
                path(c, INK, null, [[x - 7, 10], [x - 6, -3, x + 6, -3, x + 7, 10]]);
            }
        } else if (sail) {
            for (const y of [2, 9]) path(c, null, y === 2 ? '#ff88a9' : CREAM,
                [[-22, y + 6], [-10, y - 4, -5, y + 8, 11, y - 8]], 4);
            token(c, gift, 9, -5, .65, .33);
        } else {
            path(c, null, INK, [[-8, 9], [-8, -9], [10, -14], [10, 5]], 5);
            for (const x of [-12, 6]) oval(c, x, x < 0 ? 10 : 6, 7, 5, '#efa3ff', INK, -.44);
        }
        c.restore();
    }

    function marker(c, site, t, lift, near, open) {
        const side = site.way === 'listen' ? -1 : 1;
        // Leave room for the hearts, then frame the flying visitor between
        // the two gifts. Keep the players' faces clear after it settles.
        const distance = 43 + 51 * Math.max(near, lift);
        c.save();
        c.translate(side * distance, -26 - 10 * near - 32 * lift);
        charm(c, site, t, .74 + .17 * lift);
        if (open) memory(c, site, t, lift, open);
        c.restore();
        if (site.phase === 'done' && Object.hasOwn(gifts, site.cross)) {
            const x = -side * distance, y = -20 - 32 * lift;
            glow(c, x, y, 32, '#fffca6');
            token(c, site.cross, x, y, .72 + .31 * lift, -.3 * side);
            twinkle(c, x + 10, y - 14, 5, CREAM);
        }
    }

    return { special, destination, fromBook, charm, aura, marker, colors };
}
