// A second surprise tucked into the visitor's present, or a personal note
// delivered tomorrow. Only holding it to the light can show a small detail.
const tau = Math.PI * 2;
const ink = '#452e42';
const paper = '#fff8da';
const red = '#ff625b';
const gold = '#ffcb43';
const blue = '#43d3e6';
const ease = n => {
    const q = Math.max(0, Math.min(1, n));
    return q * q * (3 - 2 * q);
};
const arch = n => Math.sin(n * Math.PI);
const warm = { tint: '#ffe9ae', fold: '#ffc55c', edge: '#85411e', light: '#ffdf70', seal: '#ed633e' };
const cool = { tint: '#d6fffb', fold: '#75dee5', edge: '#17556f', light: '#73eeff', seal: '#238bb4' };

export function createPocketArt({ oval, glow, glint, drop, path, firefly }) {
    function heart(c, x, y, r, fill, edge) {
        path(c, fill, edge, [x, y + r],
            [x - 2.2*r, y - .5*r, x - .55*r, y - 1.6*r, x, y - .6*r],
            [x + .55*r, y - 1.6*r, x + 2.2*r, y - .5*r, x, y + r]);
    }

    function bow(c, x, y, slope, fill) {
        c.save();
        c.translate(x, y);
        c.rotate(slope);
        c.lineWidth = 1.5;
        path(c, fill, ink, [-8,-4], [8,4], [8,-4], [-8,4]);
        oval(c, 0, 0, 2.2, 2.2, gold, ink);
        c.restore();
    }

    // The two little clasps show who has already looked. The owner chooses
    // the paper colour; the other person's colour is on the heart inside.
    function wrapper(c, note, stock, seen, unfold, lift, breath) {
        c.save();
        c.translate(0, (note ? 80 : 21) * lift + 2 * breath);
        const scale = 1 - (note ? .45 : .24) * lift;
        c.scale(scale, scale);
        if (!note) c.globalAlpha *= 1 - lift;
        c.rotate(.035 * breath);
        const w = note ? 47 : 36, h = note ? 28 : 31;
        const flap = 9 - (h + 9) * 2 * unfold;
        glow(c, 0, 0, 64, stock.light + 'bb');
        if (flap < -h) {
            path(c, stock.tint, stock.edge, [-w,-h], [0,flap], [w,-h]);
            heart(c, 0, (flap - h) / 2, Math.min(9, (-h-flap) / 3), stock === warm ? cool.fold : warm.fold, stock.edge);
        }
        path(c, stock.fold, stock.edge, [-w,-h], [w,-h], [w,h], [-w,h]);
        path(c, paper, stock.edge, [-w,-h], [0,4], [w,-h], [w,h], [-w,h]);
        path(c, stock.tint, stock.edge, [-w,h], [0,-5], [w,h]);
        if (flap >= -h) path(c, stock.tint, stock.edge, [-w,-h], [w,-h], [0,flap]);
        if (!note) {
            path(c, stock.seal, stock.edge, [-6,-h], [6,-h], [6,h], [-6,h]);
            path(c, stock.seal, stock.edge, [-w,-4], [w,-4], [w,6], [-w,6]);
            for (const dir of [-1, 1]) {
                c.save();
                c.scale(dir, 1);
                c.translate(0, -h);
                c.rotate(.28 * breath - .9 * unfold);
                path(c, stock.fold, stock.edge, [0,0], [23,-30, 36,-1, 0,0]);
                path(c, null, paper, [6,-3], [11,-9, 17,-8]);
                c.restore();
            }
        }
        oval(c, 0, 3, 14, 14, stock.seal, ink);
        oval(c, 0, 3, 11, 11, null, stock.fold);
        heart(c, 0, 4, 7, paper);
        c.globalAlpha *= 1 - unfold;
        for (const i of [0, 1]) {
            const dir = 2 * i - 1, lit = !!seen?.[i];
            const x = dir * (w + 1 + 15 * unfold), y = 1 - unfold * 21;
            const trim = i ? cool : warm;
            if (lit) glow(c, x, y, 21, trim.light);
            oval(c, x, y, 8, 8, lit ? trim.fold : '#594055', trim.edge);
            if (lit) glint(c, x, y, 6);
            else oval(c, x, y, 3, 3, null, stock.tint);
        }
        c.restore();
    }

    // A shadow through the paper, never the toy's full silhouette.
    function backlight(c, item, stock, rise, wave) {
        c.save();
        glow(c, 0, 0, 61 + 12 * arch(rise), '#fffdb4');
        const r = 19 + 6 * rise;
        oval(c, 0, 0, r, r, '#fff8cdef', stock.edge);
        oval(c, 0, 0, r-3, r-3, null, stock.fold);
        glint(c, -18, -17 - 4*wave, 5);
        glint(c, 19, 14 + 4*wave, 4);
        c.scale(r/25, r/25);
        c.translate(0, 1.4*wave);
        switch (item) {
            case 'kite':
                c.rotate(.17*wave);
                path(c, null, ink, [-5,-17], [17,-7,-14,6,4,17]);
                bow(c, 3, -7, -.3, red);
                bow(c, -1, 7, .31, blue);
                break;
            case 'boat':
                for (const y of [-4,5]) {
                    path(c, blue, '#145e85', [-16,y], [-11,y-6,-5,y], [0,y+5,5,y], [11,y-6,16,y],
                        [11,y+6,5,y+5], [0,y+10,-5,y+5], [-11,y+6,-16,y]);
                }
                break;
            case 'lantern':
                glow(c, 0, 0, 23, '#ffca33');
                path(c, '#fc6c2f', '#91422e', [1,-17], [1,-7,-17,-1,-9,10],
                    [-4,17,12,15,10,1], [9,-7,4,-10], [4,-4,2,-3], [4,-10,1,-17]);
                oval(c, 0, 6, 4, 7 + wave, paper);
                break;
            case 'umbrella':
                for (const x of [-10,0,10]) drop(c, x, -8 + (x ? 1 : -1)*wave*2, .37);
                path(c, null, ink, [-16,6], [0,-2,16,6]);
                path(c, null, '#137063', [-6,10], [-1,14], [7,7]);
                break;
            case 'balloon':
                oval(c, -4, 4, 9, 9, '#ff92aa', ink);
                oval(c, -7, 1, 2.5, 3, paper);
                for (const [x,y] of [[2,-15],[13,-12],[16,-1]]) {
                    path(c, null, '#bb3646', [5,-5], [x,y]);
                }
                break;
            case 'plane':
                path(c, '#98e9ff', ink, [-14,10], [-5,-3,5,-5,15,-13],
                    [14,-4,10,-2], [14,5,3,6], [3,11,-14,10]);
                path(c, null, '#266989', [-12,9], [8,-1]);
                break;
            case 'crown':
                oval(c, 0, 4, 10, 10, '#ffc792', ink);
                for (const x of [-4,4]) oval(c,x,4,1.6,2,ink);
                path(c, null, ink, [-3,9], [0,12,3,9]);
                path(c, null, '#b05c13', [-12,-8], [0,-14,12,-8]);
                break;
            case 'pinwheel':
                c.rotate(tau*rise + .25*wave);
                for (let i=0; i<2; i++) {
                    c.rotate(Math.PI);
                    path(c, null, '#146783', [-13,3], [-16,-9,-3,-17,10,-9], [4,-8]);
                    path(c, null, '#146783', [10,-9], [9,-15]);
                }
                oval(c, 0, 0, 4, 4, red, ink);
                break;
        }
        c.restore();
    }

    function kite(c, spread, play, gust) {
        c.translate(8 * gust, -10 - 4 * arch(play));
        c.rotate(.29 + .19 * gust);
        // Bows ride the same bending line as the tail.
        let x = 0, y = 26;
        for (let i = 0; i < 2; i++) {
            const xx = -8 - 14 * i + Math.sin(play*tau*1.8 - i) * (5 + i);
            const yy = 39 + i * 17;
            path(c, null, ink, [x,y], [x-5,yy,xx,yy]);
            bow(c, xx, yy, .51 + .4 * gust, i === 1 ? blue : red);
            x = xx; y = yy;
        }
        const w = 7 + 28 * spread;
        path(c, red, ink, [0,-34], [w,-5], [0,29], [-w,-5]);
        path(c, gold, ink, [0,-34], [0,-5], [-w,-5]);
        path(c, blue, ink, [0,29], [0,-5], [w,-5]);
        path(c, null, paper, [-w+5,-5], [w-5,-5]);
        glint(c, 0, -5, 10);
    }

    function boat(c, spread, play, gust) {
        glow(c, 0, 29, 36, '#9affffce');
        oval(c, 0, 29, 43, 8, '#54c7d9', '#12596f');
        oval(c, 0, 29, 36, 4, null, '#cdffff');
        c.save();
        c.translate(6 * gust, -4 - 4 * arch(play));
        c.rotate(.14 * gust);
        path(c, '#e7a450', ink, [-7,16], [-7,-37], [-3,-38], [-3,16]);
        path(c, red, ink, [-5,-38], [15,-34+4*gust], [10,-29+4*gust], [14,-24+4*gust], [-5,-27]);
        const reach = 8 + 28 * spread;
        path(c, paper, ink, [-1,-28], [reach+gust*6,-14,reach,10], [-1,10]);
        path(c, '#6be2ed', ink, [-10,-21], [-reach,10], [-10,10]);
        heart(c, 10 * spread, 1, 6 * spread, red);
        path(c, red, ink, [-42,11], [42,11], [26,31], [-25,31]);
        path(c, gold, ink, [-42,11], [42,11], [36,17], [-36,17]);
        for (const dx of [-17,0,17]) oval(c, dx, 23, 3.7, 3.7, '#c5ffff', ink);
        c.restore();
        for (const dir of [-1,1]) drop(c, dir*40, 25 - 17 * Math.abs(gust), .42);
    }

    function lantern(c, spread, play, gust) {
        c.rotate(-.16 * gust);
        c.translate(0, -3 - 5 * arch(play));
        path(c, null, ink, [-12,-24], [-11,-45, 11,-45, 12,-24]);
        c.save();
        c.translate(0, 24);
        c.rotate(.42 * gust);
        path(c, red, ink, [0,0], [8,20], [-8,20]);
        path(c, null, gold, [0,0], [0,18]);
        oval(c, 0, 5, 4.8, 4.8, gold, ink);
        c.restore();
        glow(c, 0, 0, 42 + 18 * arch(play), '#ffbe58');
        const width = 10 + 22 * spread;
        oval(c, 0, 0, width, 26, '#e4424a', '#6a2026');
        oval(c, 0, 0, width*.7, 26, '#ff7642', '#972f34');
        oval(c, 0, 0, width*.44, 26, '#ffb448', '#972f34');
        for (const dir of [-1, 1]) {
            const y = dir * 23;
            path(c, gold, ink, [-15,y-4], [15,y-4], [15,y+4], [-15,y+4]);
            path(c, null, paper, [-10,y-1], [9,y-1]);
        }
        glow(c, 0, 0, 30 + 9 * gust, '#fff889');
        heart(c, 0, 0, 10, paper, '#ac4231');
    }

    function umbrella(c, spread, play, gust) {
        c.save();
        c.rotate(-.16 + gust * .18);
        for (const trim of [false,true]) {
            c.lineWidth = trim ? 4 : 8;
            path(c, null, trim ? gold : ink, [0,-34], [0,29], [0,43,-19,44,-19,29]);
        }
        c.lineWidth = 2.2;
        c.scale(.22 + .78 * spread, 1);
        path(c, '#ef639b', ink, [-44,4], [-37,-43,37,-43,44,4], [34,-6,22,4],
            [9,-6,0,4], [-9,-6,-22,4], [-34,-6,-44,4]);
        for (const d of [-1,1]) {
            path(c, d===1 ? '#9068d7' : paper, ink, [0,-31], [d*19,-17,d*22,4], [d*10,-6,0,4]);
            oval(c, d*22, 5, 3, 3, gold, ink);
        }
        oval(c, 0, -32, 4, 4, gold, ink);
        c.restore();
        for (const d of [-1,1]) {
            const q = (play * 2 + (d === 1 ? .28 : .65)) % 1;
            drop(c, d * (24 + 23*q), -41 + 56*q - 9 * Math.abs(Math.sin(tau*q)), .51);
            drop(c, d * 42, 21 - 7 * gust, .34);
        }
    }

    function balloon(c, spread, play, gust) {
        const x = 11 * gust;
        const y = -6 - 7 * arch(play);
        path(c, null, ink, [x,y+20], [x+22,22,-15,28,0,43]);
        bow(c, 0, 38, .2 * gust, blue);
        c.translate(x,y);
        c.rotate(.14 * gust);
        c.scale(.51 + .49 * spread, 1);
        path(c, '#e44060', ink, [0,16], [7,28], [-6,28]);
        path(c, '#fa516a', ink, [0,21], [-35,13,-36,-35,0,-35], [36,-35,35,13,0,21]);
        oval(c, -2, -12, 20, 21, '#ff8391');
        oval(c, -13, -21, 4.5, 9.5, paper, null, .61);
        oval(c, -16, -9, 2, 2, paper);
        heart(c, 5, -5, 8, paper);
    }

    function plane(c, spread, play, gust) {
        c.translate(-8 + play * 16, 2 - 10 * arch(play));
        c.rotate(-.28 - .33 * gust);
        for (let i = 0; i < 3; i++) {
            const y = 1 + 11 * i;
            path(c, null, '#cffcff', [-22+i*3,y], [-38-i*4,y-5*gust]);
        }
        const w = 4 + spread * 24;
        path(c, paper, ink, [-40,-w], [40,0], [-38,w], [-20,1]);
        path(c, '#52c7f2', ink, [-20,1], [40,0], [-6,10], [-14,22]);
        path(c, '#4371b9', ink, [-14,22], [-6,10], [40,0]);
        path(c, '#82e5f5', ink, [-14,22], [-12,5], [40,0], [-37,w]);
        path(c, null, '#4393c5', [-30,-w+8], [-19,-5], [11,-1]);
        if (spread > .5) heart(c, -16, -12, 5 * spread, red);
    }

    function crown(c, spread, play, gust) {
        c.translate(0, 4 - 13 * Math.abs(gust));
        c.rotate(.12 * gust);
        c.scale(.62 + .38*spread, 1);
        oval(c, 0, 22, 31, 7, '#c36b31', ink);
        path(c, gold, ink, [-32,19], [-39,-24], [-17,-8], [0,-37], [17,-8], [39,-24], [32,19]);
        path(c, '#fff19a', null, [-28,12], [-34,-16], [-16,-2], [0,-29], [0,-16], [-11,10]);
        path(c, '#f39729', ink, [-32,11], [0,5,32,11], [32,22], [0,15,-32,22]);
        for (const x of [-38,0,38]) {
            const y = x ? -23 : -35;
            oval(c, x, y, 5.2, 5.2, paper, ink);
        }
        for (const x of [-19,19]) oval(c, x, 1, 4.2, 5.3, blue, ink);
        path(c, '#ee4269', ink, [0,-16], [10,-4], [0,9], [-10,-4]);
        path(c, '#ffc9bc', null, [0,-12], [0,1], [-6,-4]);
        glint(c, -31 + 62 * play, 14, 5 + 3 * arch(play));
    }

    function pinwheel(c, spread, play, gust) {
        c.rotate(.16 - gust * .08);
        path(c, '#e6a15f', ink, [-3,-9], [3,-9], [3,43], [-3,43]);
        bow(c, 0, 34, -.3 + gust*.31, red);
        c.translate(0, -9);
        c.rotate(tau * (2.6 * play - .05));
        for (const fill of [red, blue, '#a584f5', '#6cdc86']) {
            c.rotate(tau / 4);
            const reach = 4 + 31 * spread;
            path(c, fill, ink, [0,0], [-19,-reach+6], [12,-reach], [0,0]);
            path(c, paper, ink, [0,0], [-19,-reach+6], [-4,-reach+8,9,-15,0,0]);
        }
        oval(c, 0, 0, 8, 8, gold, ink);
        oval(c, -2, -2, 3, 3, paper);
    }

    const toys = { kite, boat, lantern, umbrella, balloon, plane, crown, pinwheel };
    function drawToy(c, item) {
        if (Object.hasOwn(toys, item)) toys[item](c, 1, 1, 0);
    }

    // The guest lifts an already-opened letter's toy on the side opposite
    // the new sun or drop. Leave room above it for the fox's paper plane.
    function drawVisitingGift(c, letter, sun, ms) {
        const rise = ease((ms - 810) / 1210);
        if (!rise || !Object.hasOwn(toys, letter.gift)) return;
        const stock = letter.owner === 1 ? cool : warm;
        const dir = sun ? 1 : -1;
        const x = dir*(66 + 32*rise), y = (sun ? 16 : -14) + 24*(1-rise) - 12*arch(rise);
        c.save();
        c.translate(x,y);
        c.rotate(dir*.24*arch(rise));
        c.scale(rise, rise);
        glow(c, 0, 0, 53, stock.light);
        oval(c, 0, 0, 30, 30, stock.tint, stock.edge);
        oval(c, 0, 0, 27, 27, paper, stock.fold);
        heart(c, dir*23, 20, 7, stock.seal, ink);
        glint(c, -dir*22, -20, 6);
        c.scale(.56, .56);
        c.lineWidth = 2.5;
        drawToy(c, letter.gift);
        c.restore();
    }
    function drawPocket(c, pocket, note, open, age, reduced, drawMoment) {
        const stock = pocket.owner === 1 ? cool : warm;
        const ms = open ? reduced ? 3600 : Math.min(3600, age) : 0;
        const unfold = ease(ms / 720), lift = ease((ms-430) / 810);
        const breath = reduced || open ? 0 : Math.sin(age/420);
        // Keep the insert invisible until the recipient actually opens it.
        const insert = note && ms > 1580 && pocket.moment ? ease((ms-1580)/1460) : 0;
        const side = pocket.owner === 1 ? -1 : 1;
        c.save();
        c.lineWidth = 2.3;
        if (note) {
            for (const dir of [-1,1]) {
                const point = { x: dir * (72 + 8*lift + 27*insert),
                    y: -8 - 23*arch(lift) + dir * breath * 5 + (dir===side?13*insert:0) };
                firefly(c, point, reduced || ms === 3600 ? 0 : age/1000, {blue:dir===1,face:-dir,size:1.06});
            }
        }
        if (!open && pocket.lit && pocket.seen?.[0] && pocket.seen[1]) {
            const rise = reduced ? 1 : ease(age / 640);
            c.translate(0, -6*rise - 4*arch(rise) + 2*breath);
            c.rotate(.12*arch(rise));
            c.save();
            c.globalAlpha *= .76;
            wrapper(c, note, stock, pocket.seen, 0, 0, 0);
            c.restore();
            backlight(c, pocket.item, stock, rise, breath);
        } else if (note || lift < 1) wrapper(c, note, stock, pocket.seen, unfold, lift, breath);
        if (lift > 0 && Object.hasOwn(toys, pocket.item)) {
            const spread = ease((ms - 740) / 830);
            const play = ease((ms - 1120) / 2480);
            const gust = Math.sin(tau * 1.5 * play) * arch(play);
            const size = lift * (1 + .14 * arch(spread));
            c.save();
            c.translate(-side * 39 * insert, 10 * (1-lift) - 8 * arch(lift));
            c.scale(size, size);
            glow(c, 0, 0, 65, stock.light + 'd9');
            toys[pocket.item](c, spread, play, gust);
            c.restore();
            if (insert) {
                const x = side * 46 * insert, y = 65 * (1-insert) - 12*arch(insert);
                path(c, null, '#fff1b4', [0,57], [x*.66,49,x,y+15*insert]);
                drawMoment(c, pocket.moment, x, y, .72*insert);
                heart(c, 0, 53, 7*insert, stock.seal, ink);
            }
            // Alternating scraps of the two seats' papers flutter apart.
            for (let i = 0; i < 8; i++) {
                const q = ease((ms - 980 - i * 183) / 1290);
                if (q <= 0 || q >= 1) continue;
                const x = (i % 2 ? 1 : -1) * (24 + 29 * q);
                const y = -48 * arch(q) + q*32;
                oval(c, x, y, 3.4*arch(q), 5*arch(q), i%2 ? cool.fold : warm.fold, ink, q*tau);
            }
        }
        c.restore();
    }
    return { drawPocket, drawToy, drawVisitingGift };
}
