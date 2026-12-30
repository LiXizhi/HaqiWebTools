import { drawWildlife, wildlifeBrush } from './wildlife_art.js';

const { path, oval, shade, glint, glow } = wildlifeBrush;
const PAPER = '#fffae3', INK = '#15443d', BRASS = '#b67933';

function at(c, x, y, size = 1, angle = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(size, size);
}

function cloud(c, x, y, size, color) {
    at(c, x, y, size);
    path(c, 'M-39 0 Q-35 -5 -23 -5 Q-21 -16 -11 -12 C-7 -34 21 -26 19 -11 Q34 -13 34 -4 L48 0Z', color);
    path(c, 'M-14 4 H15 M21 4 H32', null, color, 1.6);
    c.restore();
}

function sky(c, top, horizon, t) {
    c.fillStyle = shade(c, top, horizon, 0, 110);
    c.fillRect(0, 0, 320, 185);
    glow(c, 84, 36, 46, '#ffe462');
    oval(c, 84, 36, 19, 19, '#ffffcf');
    const drift = 4 * Math.sin(.6 * t);
    cloud(c, 32 + drift, 52, 1.34, '#fffbead9');
    cloud(c, 142 + drift, 29, .6, '#fffbea97');
    cloud(c, 282 + drift, 42, 1.46, '#fff4e5c6');
    cloud(c, 207 + drift, 58, .65, '#fff9d4ab');
}

function fir(c, x, y, s, fill) {
    at(c, x, y, s);
    path(c, 'M-2 1 V-8 H-17 L-8 -21 H-13 L-5 -34 H-9 L0 -53 9 -34 H5 L13 -21 H8 L17 -8 H2 V1Z', fill);
    c.restore();
}

function firLine(c, x, y, size, color) {
    at(c, x, y, size);
    for (let i = 0; i < 8; i++) fir(c, i * 15, -4 * Math.cos(i), .58 + .24 * Math.sin(i * 2), color);
    c.restore();
}

function grove(c, t) {
    sky(c, '#7be3cd', '#fff3a1', t);
    path(c, 'M0 30 Q40 34 65 70 Q112 39 173 68 Q258 19 320 43 V126 H0Z', '#8fd3a1');
    firLine(c, -10, 87, .87, '#69b590');
    firLine(c, 190, 84, .93, '#69b590');
    path(c, 'M0 50 Q71 86 161 90 Q252 91 320 56 V185 H0Z', shade(c, '#57af80', '#d6ef74', 75, 44));
    // A sunlit path crosses behind the clearing and winds back to the viewer.
    path(c, 'M160 89 Q105 96 129 100 Q215 108 270 185 H22 Q275 130 116 103 Q85 98 160 89Z',
        shade(c, '#f8f994', '#efb954', 91, 85));
    path(c, 'M0 95 Q95 139 208 111 Q274 91 320 98 V185 H0Z', shade(c, '#ebfa8a', '#4eb664', 105, 80));
    for (const flip of [false, true]) {
        c.save();
        if (flip) { c.translate(320, -18); c.scale(-1, 1); }
        path(c, 'M-4 -5 L39 -5 Q31 16 29 34 Q60 30 67 4 L75 7 Q69 39 28 48 Q21 86 53 90 L26 89 18 93 6 88 -4 90Z',
            shade(c, '#324548', '#a1693d', 22, 100));
        path(c, 'M26 50 Q17 80 36 86 M14 28 Q-1 68 9 88', null, '#d89549', 3);
        path(c, 'M0 91 Q6 79 22 87 Q25 70 38 77 Q53 75 54 88 Q77 86 77 99 Q84 103 0 110Z',
            shade(c, '#95df5b', '#21966b', 78, 30));
        const swing = .044 * Math.sin(2 * t);
        at(c, 48, 12, 1, swing);
        path(c, 'M0 0 Q15 18 7 48 M7 29 Q18 27 18 38 M9 19 Q-2 22 -1 31', null, '#315d46', 1.8);
        for (const [x, y] of [[0, 30], [18, 38], [7, 48]]) {
            at(c, x, y, 1, swing * 2);
            path(c, 'M-6 8 Q-4 3 -4 2 Q0 -5 4 2 Q4 3 6 8 Q0 12 -6 8Z', '#fff5b4', '#a66d34', 1);
            oval(c, 0, 9, 1.8, 2, '#ff943b');
            c.restore();
        }
        c.restore();
        path(c, 'M0 63 Q26 68 31 46 Q47 55 59 33 Q77 39 85 17 Q98 25 109 -3 H-4Z',
            shade(c, '#1b8567', '#a8dc45', 0, 54));
        path(c, 'M0 43 Q19 45 26 31 Q41 38 47 22 Q72 22 74 -3 H0Z', '#126d55');
        c.restore();
    }
    path(c, 'M87 12 L101 6 79 112 29 156Z M108 3 L118 0 112 86 82 138Z', '#fffbb739');
}

function coast(c, t) {
    sky(c, '#43bfee', '#cffcf2', t);
    path(c, 'M0 74 Q21 62 38 64 Q68 32 99 68 Q128 66 146 84 M176 85 Q223 49 239 69 Q291 26 320 53 V85Z',
        '#6fcac3');
    // The lighthouse stays on the distant headland even when the animal moves.
    path(c, 'M227 80 Q239 60 267 67 Q292 60 320 74 V88 H231Z', '#417e83');
    path(c, 'M251 67 L256 35 H267 L271 67Z', PAPER, '#2a526a', 1.6);
    path(c, 'M254 46 H268 L269 55 H253Z M252 36 L262 27 L271 36Z', '#ef5945', '#983f3e', 1);
    oval(c, 261, 40, 2.2, 2.8, '#e49a49');
    c.fillStyle = shade(c, '#298bb4', '#69fded', 78, 47);
    c.fillRect(0, 78, 320, 108);
    for (let i = 0; i < 18; i++) {
        const x = (27 + 67 * i) % 320 + 3 * Math.sin(t * 2 + i);
        oval(c, x, 81 + (i * 17) % 39, 4 + i % 7, .87, '#e2ffffbb');
    }
    path(c, 'M-1 117 Q36 125 73 116 Q115 109 202 125 Q282 137 321 104 V187 H-1Z',
        shade(c, '#fff5c3', '#ffca70', 112, 75), '#fffde3', 6);
    path(c, 'M-2 110 Q38 118 75 110 Q118 102 202 118 Q277 131 322 95', null, '#d1ffefbd', 2);
    at(c, 62, 97 + 2 * Math.sin(t * 2), .87, .07 * Math.sin(t * 2));
    path(c, 'M-17 -2 H18 L9 5 H-11Z', '#ed6e38', '#874542', 1.5);
    path(c, 'M0 -4 V-35', null, '#6d4f4c', 1.8);
    path(c, 'M2 -6 L2 -32 Q16 -16 15 -6Z M-2 -6 L-3 -25 -15 -6Z', PAPER);
    path(c, 'M0 -35 L-11 -32 0 -28Z', '#e9513b');
    c.restore();
    for (const [x, y, s] of [[103, 53, .9], [128, 43, .65], [206, 28, .62]]) {
        at(c, x, y, s);
        path(c, 'M-10 -3 Q-5 -4 0 1 Q4 -4 10 -3', null, '#256283', 2.3);
        c.restore();
    }
    path(c, 'M0 0 H91 Q63 4 39 18 L45 9 Q27 16 14 39 Q19 18 26 11 Q10 24 0 55Z',
        shade(c, '#127964', '#a0d94c', 0, 49));
}

function ridge(c, t) {
    sky(c, '#7f80de', '#ffdb9c', t);
    path(c, 'M0 47 L42 72 115 44 134 58 162 35 217 73 287 52 320 62 V139 H0Z', '#ac8bca');
    path(c, 'M0 91 L57 43 98 78 128 69 174 95 253 20 322 88 V131 H0Z', '#7e75b6');
    path(c, 'M0 91 L57 43 40 78 75 63 98 78 128 69 94 111 H0Z M166 105 L253 20 240 67 251 60 238 95Z', '#d990a9');
    path(c, 'M30 66 L57 43 80 63 63 58 58 68 52 57Z M208 63 L253 20 293 59 265 48 262 55 250 41 238 61 234 52Z',
        '#fff5db');
    cloud(c, 226 + 4 * Math.sin(t * .5), 86, 1.24, '#f9dcf494');
    path(c, 'M0 71 Q94 85 134 118 Q237 96 320 62 V144 H0Z', '#56739e');
    firLine(c, -5, 111, 1.29, '#354e73');
    firLine(c, 214, 104, 1.23, '#354e73');
    path(c, 'M0 111 L46 96 91 113 217 111 276 93 320 107 V187 H0Z', shade(c, '#ffca82', '#946279', 105, 80));
    path(c, 'M0 107 L46 98 85 112 15 126 31 139 0 143Z M320 101 L276 94 233 111 303 122 286 133 320 136Z',
        '#885c83');
    path(c, 'M0 107 L46 96 78 109 51 105Z M320 101 L276 93 243 108 282 99Z', '#ffe29d');
    fir(c, 22, 116, 1.56, '#243d5d');
    fir(c, 304, 109, 1.29, '#243d5d');
}

function dusk(c, t) {
    c.fillStyle = shade(c, '#181c57', '#a368b8', 0, 113);
    c.fillRect(0, 0, 320, 185);
    path(c, 'M0 55 Q133 39 207 13 L320 0 V21 Q114 36 0 87Z', shade(c, '#71ebf750', '#8bbdff00', 0, 64));
    for (let i = 0; i < 44; i++) {
        const x = 6 + (i * 127 + 23) % 308, y = 6 + (i * i * 17 + i * 7) % 61;
        if ((x - 64) ** 2 + (y - 37) ** 2 < 520) continue;
        const r = .96 + .37 * Math.sin(i + t * 3);
        if (i % 7 === 0) glint(c, x, y, r * 3.8, '#cbffff');
        else oval(c, x, y, r, r, i % 2 ? '#d6f7ff' : '#fff9b0');
    }
    glow(c, 64, 37, 40, '#a884ff');
    path(c, 'M69 13 A22 22 0 1 0 86 43 A20 20 0 0 1 69 13Z', '#fff5bb');
    glint(c, 72, 26, 5);
    path(c, 'M0 66 L20 61 29 64 49 56 116 86 173 65 212 75 273 61 320 55 V125 H0Z', '#584284');
    // Brass telescope, copper dome and two lit windows.
    path(c, 'M233 89 V55 A20 20 0 1 1 273 55 V89Z', '#252951', '#8c72c1', 1.6);
    path(c, 'M233 55 A20 20 0 0 1 273 55Z', shade(c, '#ffd597', '#b3657b', 39, 17));
    path(c, 'M256 51 L237 30 M234 33 L240 27', null, '#ffe58c', 5);
    path(c, 'M231 56 H276 M243 64 V70 M263 64 V70', null, '#ffeaa2', 3);
    path(c, 'M0 77 Q108 102 227 80 L320 66 V185 H0Z', shade(c, '#2f366d', '#5177ab', 74, 90));
    firLine(c, -13, 87, 1.3, '#262b59');
    firLine(c, 256, 94, 1.1, '#262b59');
    path(c, 'M0 85 Q97 135 191 105 Q297 80 320 107 V185 H0Z',
        shade(c, '#80b1dc', '#3b397d', 103, 65));
    for (let i = 0; i < 10; i++) {
        const x = 19 + i * 31, y = 91 + 7 * Math.sin(t * 2 + i * 4);
        glow(c, x, y, 3 + (i % 4), '#ffe189');
    }
}

const landscapes = { grove, ridge, coast, dusk };
const foliage = {
    grove: ['#4b9841', '#136657', '#ff9574'],
    ridge: ['#674977', '#38375d', '#eba6ff'],
    dusk: ['#3d3981', '#192954', '#ffea75'],
};

function foreground(c, theme, t) {
    if (theme === 'coast') {
        for (let i = 0; i < 11; i++)
            oval(c, (i * 61 + 34) % 320, 148 + i * 13 % 32, 3 + i % 3, 1.6, '#da9559');
        at(c, 29, 163, 1, -.3);
        path(c, 'M0 -16 L5 -5 17 -2 8 5 10 14 0 9 -12 15 -9 5 -17 -3 -5 -5Z', '#ee7443', '#c45c37', 1.4);
        for (let i = 0; i < 5; i++) {
            oval(c, 0, -6, 1.4, 2.3, '#ffdfa1');
            c.rotate(2 * Math.PI / 5);
        }
        c.restore();
        at(c, 291, 163, 1, .34);
        path(c, 'M-4 9 Q-23 -3 -12 -8 Q-9 -16 -4 -12 Q0 -19 5 -12 Q12 -15 12 -7 Q23 -2 4 9Z',
            shade(c, PAPER, '#f09187', -12, 21), '#b75847', 1.4);
        path(c, 'M0 7 L-6 -9 M1 7 L5 -9 M3 7 L11 -4 M-2 7 L-11 -3', null, PAPER, 1.6);
        c.restore();
        return;
    }
    const [leaf, dark, flower] = foliage[theme];
    for (const side of [1, -1]) {
        c.save();
        if (side === -1) { c.translate(320, 0); c.scale(-1, 1); }
        path(c, 'M0 135 Q22 122 33 150 Q62 144 75 172 Q118 159 181 185 H0Z', leaf);
        path(c, 'M0 142 Q23 149 24 164 Q39 145 55 151 L44 169 Q70 156 83 179 Q119 170 133 185 H0Z', dark);
        for (const [x, y, s] of [[13, 167, 1], [25, 174, .65], [66, 173, .78], [84, 167, .6]]) {
            at(c, x, y, s, .1 * Math.sin(t * 3 + x));
            path(c, 'M0 0 Q0 18 16 24', null, '#9fd769', 2.5);
            for (let i = 0; i < 5; i++) {
                oval(c, 0, -4, 3.4, 4.8, side * x < 20 ? PAPER : flower);
                c.rotate(Math.PI * 2 / 5);
            }
            oval(c, 0, 0, 3.1, 3.1, '#ffa834');
            c.restore();
        }
        c.restore();
    }
}

function special(c, kind, t) {
    if (kind === 'hare') {
        cloud(c, -6, -39, .57, '#ebfcff');
        cloud(c, -34, 48, .52, '#fcfff4ec');
        cloud(c, 27, 54, .69, '#fcfff4ec');
        path(c, 'M-47 12 Q-52 21 -48 32 M47 6 Q52 21 46 29', null, PAPER, 2.6);
    } else if (kind === 'fox') {
        glow(c, -28, -32, 28 + 4 * Math.sin(t * 4), '#ffaf19');
        path(c, 'M-54 -19 Q-72 5 -44 16 M-45 17 Q2 41 47 11 Q63 1 46 -9', null, '#ffe674', 3);
        path(c, 'M-50 -21 Q-73 15 -10 23 Q31 25 50 6', null, '#fffcea', 1.5);
    } else if (kind === 'turtle') {
        for (let i = 0; i < 7; i++) {
            const a = i * .88 + t * .43;
            oval(c, -6 + Math.cos(a) * 41, -29 + Math.sin(a) * 29, 2.7, 6, '#ffabc6', PAPER, a, 1);
        }
    } else {
        path(c, 'M-52 2 Q-41 37 25 48 M52 -15 Q72 0 37 19', null, '#fff8ab', 2.6);
        glint(c, -25, 30, 8);
        glint(c, 30, 46, 6);
    }
    glint(c, 41, -35, 8 + Math.sin(t * 4));
    glint(c, -49, -16, 6 - Math.sin(t * 4));
}

/** The camera and the saved postcard share a 320 by 185 logical frame. */
export function drawHabitat(c, { kind = 'hare', variant = 0, pose = 1, now = 0, x = 160,
    theme = 'grove', other, lane = 1, flip = 0, sceneryOnly = false } = {}) {
    if (!Object.hasOwn(landscapes, theme)) theme = 'grove';
    const t = now / 1000;
    c.save();
    c.beginPath();
    c.rect(0, 0, 320, 185);
    c.clip();
    c.lineJoin = c.lineCap = 'round';
    landscapes[theme](c, t);
    if (sceneryOnly) { c.restore(); return; }
    if (other) {
        // Keep the companion on one bank as the subject crosses the frame.
        const left = lane === 2 || (lane === 1 && !flip);
        drawWildlife(c, { kind: other.kind, variant: other.variant, x: left ? 53 : 267, y: 119,
            size: 67, face: left ? 1 : -1, now });
    }
    const lift = pose === 2 && (kind === 'hare' || kind === 'bird');
    const y = lift ? 78 + 4 * Math.sin(5 * t) : 107;
    oval(c, x, 150, lift ? 25 : 41, lift ? 4 : 7, '#2a134942');
    at(c, x, y);
    if (lane === 2) c.scale(-1, 1);
    drawWildlife(c, { kind, variant, pose, now, stage: pose === 0 ? 'hide' : 'animal', size: 115, shadow: false });
    if (pose === 2) special(c, kind, t);
    c.restore();
    foreground(c, theme, t);
    c.restore();
}

function stamp(c) {
    at(c, 528, 92, 1, .18);
    for (let i = 0; i < 3; i++) {
        path(c, 'M-153 0 Q-132 -9 -114 0 T-76 0 T-38 0', null, '#b46846', 2);
        c.translate(0, 8);
    }
    c.translate(0, -24);
    oval(c, 0, 0, 49, 49, '#fff6d9', '#b46846', 0, 2.4);
    oval(c, 0, 0, 42, 42, '#ffeecc', '#b46846', 0, 1.6);
    path(c, 'M-32 11 L-8 -18 4 -1 11 -11 31 11 M-21 17 H24 M-9 23 H12', null, '#b46846', 3.4);
    oval(c, 12, -23, 6, 6, '#b46846');
    c.restore();
}

function caption(c, en) {
    c.fillStyle = '#36645a';
    c.font = 'italic 31px Georgia, serif';
    const words = en.trim().split(/\s+/);
    if (c.measureText(en).width <= 524 || words.length < 2) c.fillText(en, 320, 631, 524);
    else {
        let split = 1, best = Infinity;
        for (let i = 1; i < words.length; i++) {
            const width = Math.max(c.measureText(words.slice(0, i).join(' ')).width,
                c.measureText(words.slice(i).join(' ')).width);
            if (width < best) { best = width; split = i; }
        }
        c.fillText(words.slice(0, split).join(' '), 320, 611, 524);
        c.fillText(words.slice(split).join(' '), 320, 647, 524);
    }
}

/** A still 640 by 800 print, without camera guides, timers or player IDs. */
export function drawPostcard(c, { kind, variant, pose, theme, other, lane, flip, name = '', place = '',
    date = '', zh = '', en = '' }) {
    c.save();
    c.lineJoin = c.lineCap = 'round';
    c.fillStyle = shade(c, '#fff8de', '#f4e2bd', 0, 800);
    c.fillRect(0, 0, 640, 800);
    c.strokeStyle = INK;
    c.lineWidth = 12;
    c.strokeRect(6, 6, 628, 788);
    c.strokeStyle = BRASS;
    c.lineWidth = 2;
    c.strokeRect(20, 20, 600, 760);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#806232';
    c.font = 'bold 21px "Microsoft YaHei", sans-serif';
    c.fillText('哈奇世界  /  自然手帐', 45, 64);
    c.fillStyle = INK;
    c.font = 'bold 49px STSong, SimSun, serif';
    c.fillText(name, 43, 123, 335);
    stamp(c);

    c.fillStyle = PAPER;
    c.fillRect(38, 149, 564, 330);
    c.strokeRect(38, 149, 564, 330);
    at(c, 45, 155, 550 / 320);
    drawHabitat(c, { kind, variant, pose, theme, other, lane, flip });
    c.restore();

    c.textAlign = 'center';
    c.fillStyle = INK;
    c.font = 'bold 32px "Kaiti SC", KaiTi, serif';
    c.fillText(zh, 320, 558, 532);
    caption(c, en);
    path(c, 'M51 681 H282 M358 681 H589', null, BRASS, 1.8);
    glint(c, 320, 681, 14, BRASS);
    for (const side of [-1, 1]) {
        oval(c, 320 + side * 19, 681, 3, 3, BRASS);
        at(c, 320 + side * 272, 481, 1, side * .52);
        path(c, 'M0 0 Q-23 -12 -10 -34 Q9 -21 0 0Z M0 0 Q8 -29 29 -23 Q28 -4 0 0Z', '#38805a', PAPER, 2);
        oval(c, -1, -2, 7, 7, '#ec7d44', PAPER, 2);
        c.restore();
    }
    path(c, 'M66 747 C18 704 110 704 66 747Z', INK);
    oval(c, 66, 727, 5.5, 5.5, PAPER);
    c.fillStyle = INK;
    c.textAlign = 'left';
    c.font = 'bold 27px "Microsoft YaHei", sans-serif';
    c.fillText(place, 95, 741, 296);
    c.textAlign = 'right';
    c.font = 'bold 26px Georgia, serif';
    c.fillText(date, 583, 741, 180);
    c.restore();
}
