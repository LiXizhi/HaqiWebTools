// The same seed, crystal or egg travels from the world marker to the keepsake.
// Every scene is drawn at the postcard's native 320 × 400 design scale.
import { createRng } from '../../rng_core.js';
import { drawWildlife, wildlifeBrush } from './wildlife_art.js';
import { landmark, relic } from './weather_scenery.js';

const { oval, path, glow, glint, shade } = wildlifeBrush;
const INK = '#342650', CREAM = '#fff9cf', GOLD = '#ffcd43';
const paints = {
    flood: { edge: '#0b3e69', light: '#b4ffff', color: '#32d4fa', deep: '#1661d1' },
    gust: { edge: '#77203b', light: '#fff7a8', color: '#ffbe23', deep: '#e24a37' },
    glow: { edge: '#301657', light: '#ffe3ff', color: '#e49aff', deep: '#8c41e1' },
};

function at(c, x, y, scale = 1, turn = 0) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate(turn);
}

function star(c, x, y, scale) {
    at(c, x, y, scale);
    path(c, 'M0 -14 L5 -5 15 -4 8 3 9 13 0 8 -9 13 -8 3 -15 -4 -5 -5Z',
        shade(c, '#fffb94', '#ff9c14', -10, 22), INK, 2);
    path(c, 'M-10 -3 L-4 -4 0 -11 0 0Z M0 0 L6 3 7 10Z', '#fffde3');
    c.restore();
}

// A bud, pointed gem or speckled oval can be distinguished on a 34px pin.
function parcel(c, mode, p) {
    const fill = shade(c, p.light, p.deep, -19, 39);
    if (mode === 'bank') {
        path(c, 'M0 -2 Q-23 2 -26 -21 Q-5 -23 0 -2 M0 -3 Q4 -29 26 -24 Q23 -2 0 -3',
            shade(c, '#f5ff89', '#39c778', -24, 22), INK, 3.6);
        path(c, 'M-14 -14 L0 -2 14 -15', null, '#27825d', 2.4);
        path(c, 'M0 -6 C11 -3 24 22 0 24 C-24 22 -11 -3 0 -6Z', fill, INK, 3.2);
        path(c, 'M-7 8 Q-9 13 -6 15', null, CREAM, 4);
    } else if (mode === 'deep') {
        path(c, 'M0 -26 L19 -9 15 11 0 26 -15 12 -19 -9Z', fill, INK, 3);
        path(c, 'M0 -24 L0 -9 -17 -9Z M0 -9 L17 -9 12 10 0 23Z', '#ffffffa0');
        path(c, 'M-15 -8 L-8 9 0 23 0 -8Z', p.deep);
        path(c, 'M0 -23 V-9 L-9 7 0 21 9 7 0 -9 16 -9', null, p.light, 1.5);
        glint(c, 7, -8, 10, CREAM);
    } else {
        path(c, 'M0 -26 C14 -26 21 -5 21 7 C21 30 -21 30 -21 7 C-21 -5 -14 -26 0 -26Z',
            shade(c, '#fffefa', p.color, -11, 34), INK, 3.5);
        for (const [x, y, r] of [[9, -7, 5], [-8, 3, 7], [7, 12, 3.5]]) oval(c, x, y, r, r, p.deep);
        oval(c, -7, -13, 3, 6, '#ffffff', null, .61);
    }
}

export function drawRelayMark(c, { size, fromType, mode, star: earned = false, now = 0 }) {
    if (!Object.hasOwn(paints, fromType) || !(size > 0)) return;
    const p = paints[fromType], wave = Math.sin(now * .003);
    at(c, size / 2, size / 2, size / 100);
    c.lineCap = c.lineJoin = 'round';
    oval(c, 0, 0, 47, 47, shade(c, '#fffecc', '#ff9b23', -42, 86), INK, 0, 4);
    oval(c, 0, 0, 41, 41, shade(c, p.edge, p.color, -30, 78), CREAM, 0, 2);
    oval(c, 0, -2, 35, 35, p.edge + '88', p.color, 0, 1.8);
    at(c, -1, 1 + wave * 1.7, 1.12, .07 * wave);
    parcel(c, mode, p);
    c.restore();
    glint(c, -33, -25, 9 + 2 * wave);
    glint(c, 33, -11, 5 - wave);
    if (earned) star(c, 29, 29, 1.24);
    c.restore();
}

function cloud(c, x, y, scale, tint) {
    at(c, x, y, scale);
    path(c, 'M-59 2 Q-39 -5 -34 -3 Q-31 -18 -17 -12 C-8 -37 20 -33 26 -12 Q38 -16 44 -2 L66 2Z M-34 8 L29 6 41 9Z', tint);
    c.restore();
}

function landscape(c, type, random) {
    const colors = {
        flood: ['#142858', '#3e94bd', '#a9ffe6', '#3b9cb6', '#14488a'],
        gust: ['#582a55', '#da6253', '#ffe591', '#fbaa49', '#94435f'],
        glow: ['#180f44', '#34329a', '#945eca', '#534fbd', '#1d1d66'],
    }[type];
    const sky = c.createLinearGradient(0, 0, 0, 251);
    for (const [i, y] of [0, .33, .61, .7, 1].entries()) sky.addColorStop(y, colors[i]);
    c.fillStyle = sky;
    c.fillRect(0, 0, 320, 273);
    for (let i = 0; i < 35; i++) {
        const x = random.int(12, 307), y = random.int(73, 150);
        if (i % 7) oval(c, x, y, .8, .8, '#fff9bbbd');
        else glint(c, x, y, random.int(2, 4));
    }
    if (type === 'flood') {
        cloud(c, 37, 104, .65, '#e6faffad');
        cloud(c, 257, 117, 1, '#e6faff85');
        path(c, 'M0 87 L42 128 77 108 155 176 242 121 257 138 320 90 V185 H0Z', '#3d8aad');
        path(c, 'M0 125 L19 147 56 159 87 132 128 168 184 171 244 142 289 151 320 134 V188 H0Z', '#265e87');
        path(c, 'M0 175 Q111 173 320 167 V268 H0Z', shade(c, '#62f9e8', '#08438f', 172, 80));
        path(c, 'M72 149 L93 149 Q90 169 107 184 H62 Q75 172 72 149Z M216 161 H236 L243 177 H204Z',
            shade(c, '#b2fafd', '#27c9eb', 149, 30));
        path(c, 'M77 150 L74 171 M84 150 L85 166 M223 161 L219 172 M224 181 Q265 172 310 176 M13 189 Q49 184 93 186',
            null, '#e8ffff', 2);
        for (let i = 0; i < 55; i++) {
            oval(c, random.int(1, 320), random.int(176, 245), random.int(2, 12), random.float() + .45, '#f4ffff82');
        }
    } else if (type === 'gust') {
        glow(c, 219, 124, 80, '#ffeed3');
        oval(c, 219, 124, 25, 25, '#fff6c9');
        path(c, 'M0 96 L23 143 64 126 126 180 184 159 218 172 304 103 322 119 V224 H0Z', '#e77657');
        path(c, 'M0 134 L71 184 147 169 214 198 320 133 V225 H0Z', '#a6445b');
        for (const [x, y, s] of [[48, 110, .73], [277, 108, .48], [17, 190, 1.15], [176, 187, 1.1], [263, 192, 1.42],
            [29, 217, 1.43], [161, 228, 1.58], [279, 215, 1.25]]) cloud(c, x, y, s, y > 192 ? '#ffbd6b' : '#fff8d7de');
        path(c, 'M-10 198 Q43 175 133 218 T331 203 M-14 208 Q72 191 128 225 C212 267 272 195 201 190',
            null, '#fffbe9c9', 2);
    } else {
        path(c, 'M212 76 C181 87 192 126 221 122 Q237 118 240 106 Q213 117 207 95 Q206 85 212 76Z', '#fff2a8');
        path(c, 'M0 135 Q84 119 155 182 Q273 109 320 137 V213 H0Z', '#42388f');
        for (let i = 0; i < 23; i++) {
            at(c, i * 15, random.int(169, 194), random.float() * .9 + .38);
            path(c, 'M0 -58 L12 -34 6 -36 16 -21 10 -22 19 -6 2 -6 2 0 -2 0 -2 -6 -18 -6 -9 -22 -15 -20 -5 -36 -10 -34Z', '#242d71');
            c.restore();
        }
        path(c, 'M-7 7 Q32 43 13 95 Q21 161 61 190 H0Z M327 15 Q303 60 312 87 Q296 92 260 79 Q286 104 306 107 Q304 155 265 192 H320Z', '#271951');
        path(c, 'M0 177 Q80 183 135 173 Q221 161 320 176 V257 H0Z', shade(c, '#192d73', '#3932a0', 179, 63));
        path(c, 'M245 166 C161 180 273 198 167 206 Q109 208 42 248 L203 258 Q135 226 239 215 Q310 200 245 166Z', '#716bec');
        for (let i = 0; i < 23; i++) {
            const x = random.int(12, 307), y = random.int(135, 244);
            glow(c, x, y, 12, '#59efe5');
            oval(c, x, y, 1.8, 1.8, '#fffeb1');
        }
    }
}

function island(c, type, stage, x, y, scale) {
    at(c, x, y, scale);
    path(c, 'M-48 0 L-39 14 -21 15 -18 26 -9 20 2 35 16 16 25 18 48 0Z',
        shade(c, '#914c6b', '#37214c', 0, 29), INK, 2);
    path(c, 'M-32 5 L-20 7 -21 14Z M-7 5 L7 10 2 29Z', '#c46f62');
    oval(c, 0, -2, 49, 9, shade(c, '#d9ef64', '#519e72', -10, 14), INK, 0, 2);
    c.translate(0, -30);
    landmark(c, type, stage, .37);
    c.restore();
}

function lotus(c, type, p) {
    oval(c, 0, 38, 58, 13, '#175271', INK, 0, 2);
    path(c, 'M0 37 L53 34 C33 9 -59 24 -58 36 Q-46 56 52 42Z', '#61c794', '#b3ffe5', 1.5);
    for (const angle of [-1.15, -.7, 0, .7, 1.15, -.55, .55, 0]) {
        at(c, 0, 32, 1, angle);
        const l = type === 'gust' ? .83 : 1;
        c.scale(1, l);
        path(c, 'M0 1 Q-29 -30 0 -72 Q29 -29 0 1Z', shade(c, '#ffffff', p.deep, -63, 55), p.edge, 2);
        path(c, 'M0 -70 Q27 -35 0 -3 L-6 -27Z', '#5decff87');
        path(c, 'M0 -70 L-6 -26 0 -6 M-6 -26 L-16 -31', null, '#fffad2d9', 1.4);
        c.restore();
    }
    if (type === 'gust') {
        for (const side of [-1, 1]) {
            at(c, 0, 30);
            c.scale(side, 1);
            path(c, 'M0 6 Q10 -1 19 -7 C46 -27 41 -7 43 -7 C62 -13 65 8 47 9 H8Z', '#fffbe2', '#dd7f51', 2);
            c.restore();
        }
    }
    glow(c, 0, 5, 28, type === 'glow' ? '#ffae46' : '#90fcff');
    if (type === 'glow') {
        oval(c, 0, 4, 11, 16, shade(c, '#fff9c7', '#f89936', -11, 31), '#914861', 0, 2);
        path(c, 'M-6 -10 H6 M-6 18 H6', null, '#97385e', 3.5);
    }
    glint(c, 0, 3, 13);
}

function stem(c) {
    path(c, 'M-6 50 Q-4 31 -32 14 Q-1 9 0 42 Q12 14 40 21 Q17 45 4 47Z',
        shade(c, '#f3ff76', '#1c9e6f', 14, 35), '#234957', 2.4);
    path(c, 'M-11 28 L-2 44 M14 35 L6 44 M0 -4 V46', null, '#1e6c63', 4.5);
    path(c, 'M0 -4 V46', null, '#d4ff74', 1.6);
}

function featherFlowers(c, type, p) {
    stem(c);
    if (type === 'gust') {
        for (let i = 0; i < 18; i++) {
            at(c, 0, -9, i % 2 ? .89 : 1.08, i * Math.PI / 9);
            path(c, 'M0 0 L2 -33', null, '#b96228', 3.4);
            path(c, 'M0 0 L2 -33', null, CREAM, 1.5);
            path(c, 'M2 -30 Q-3 -33 -5 -44 Q1 -44 2 -40 Q6 -44 10 -42 Q9 -34 2 -30Z',
                i % 2 ? CREAM : p.color, '#913740', 1.4);
            c.restore();
        }
        oval(c, 0, -9, 17, 17, shade(c, '#ffec73', '#ed5431', -25, 35), INK, 0, 2);
        glint(c, 0, -9, 13);
        for (const [x, y, a] of [[-49, -35, -1.02], [42, -46, .94], [63, -13, 1.6]]) {
            at(c, x, y, .44, a);
            relic(c, 'gust', 1, false);
            c.restore();
        }
    } else if (type === 'flood') {
        path(c, 'M-48 2 Q-25 3 -5 -51 Q2 -11 -8 11 Q-23 5 -48 10Z M1 -38 Q35 -28 45 6 L1 10 Q15 -6 1 -38Z',
            shade(c, '#fffef0', '#ffd959', -25, 36), p.edge, 2.5);
        path(c, 'M-33 0 Q-14 -8 -7 -36 Q-19 -7 -18 -2Z M14 -22 Q27 -15 34 0 L19 1Z', '#fffef3');
        path(c, 'M-37 7 Q-20 19 -1 10 Q23 13 45 8 C26 29 -25 34 -37 7Z', '#ffd655', p.edge, 2.1);
        path(c, 'M0 -48 V9 M0 -43 L19 -47 0 -59Z', '#f24650', p.edge, 2);
        glint(c, -6, 11, 11);
    } else {
        path(c, 'M1 25 C18 7 6 -50 -28 -39 Q-43 -37 -42 -22 M8 12 C10 -18 40 -34 42 5 M4 1 Q-9 -16 -17 8',
            null, '#174560', 5.7);
        path(c, 'M1 25 C18 7 6 -50 -28 -39 Q-43 -37 -42 -22 M8 12 C10 -18 40 -34 42 5 M4 1 Q-9 -16 -17 8',
            null, '#cefc7d', 2.6);
        for (const [x, y, s] of [[-41, -21, 1], [42, 1, .88], [-16, 2, .78]]) {
            at(c, x, y, s, x > 0 ? -.32 : .32);
            glow(c, 1, 17, 32, p.color);
            oval(c, 0, 22, 5, 6, GOLD, INK, 0, 1.5);
            path(c, 'M-24 9 Q-18 -5 -4 -3 L4 -3 Q18 -7 24 8 Q14 8 9 4 L9 1 -9 1 Q-22 11 -24 9Z', '#f5c84b', INK, 1.8);
            path(c, 'M0 -5 C-12 -7 -10 9 -17 14 Q-8 23 -4 18 Q0 26 7 18 Q16 19 16 12 C9 9 12 -5 0 -5Z',
                shade(c, '#fff9bd', '#d4e7ff', -5, 23), INK, 2);
            glint(c, 0, 27, 5);
            c.restore();
        }
    }
}

function lanternFlowers(c, type, p) {
    stem(c);
    if (type === 'glow') {
        path(c, 'M-21 42 Q-6 14 -16 -11 H16 Q7 12 19 43Z', shade(c, '#da81fc', '#abfbfc', -12, 60), INK, 2.5);
        path(c, 'M-4 36 V6 Q1 20 6 23Z', '#d193ff');
    } else if (type === 'flood') {
        oval(c, 0, 29, 47, 11, '#3acdd1', '#ebffff', 0, 2);
        for (let i = -2; i <= 2; i++) {
            at(c, 0, 28, 1, i * .53);
            path(c, 'M0 0 Q-18 -20 0 -47 Q18 -33 0 0Z', shade(c, CREAM, p.deep, -45, 47), p.edge, 1.9);
            c.restore();
        }
        glow(c, 0, -10, 39, '#ff7ace');
        path(c, 'M-4 -44 C-25 -25 -28 5 0 8 C27 7 27 -25 4 -44Z', shade(c, '#ffbe48', '#fff3be', -34, 40), p.edge, 2.4);
        path(c, 'M0 -38 Q-15 -14 -2 5 M0 -38 Q15 -14 2 5 M-7 -43 H7 M-6 5 H6', null, '#cb5778', 2);
        glint(c, 0, -49, 12, CREAM);
        return;
    } else {
        path(c, 'M1 39 C1 52 19 53 15 40', null, '#ffe684', 4);
    }
    path(c, 'M-52 2 Q-48 -36 -6 -39 Q36 -42 53 2 Q36 10 25 3 Q10 11 -1 2 Q-14 12 -24 4 Q-37 10 -52 2Z',
        shade(c, '#ffbffc', p.deep, -38, 43), p.edge, 3);
    path(c, 'M-32 2 Q-28 -23 -5 -39 Q11 -33 17 -18 Q5 -22 2 0 Q-9 -11 -32 2Z', '#fcf9ff66');
    if (type === 'gust') path(c, 'M-25 3 Q-21 -25 -6 -38 Q18 -30 25 3 M-4 -38 Q2 -24 -1 2', null, CREAM, 2);
    else for (const [x, y, r] of [[-24, -20, 7], [25, -12, 4], [-7, -11, 4]]) oval(c, x, y, r, r * .83, CREAM);
    for (const [x, y] of [[-41, 11], [-22, 20], [25, 16], [43, 9]]) {
        c.beginPath();
        c.moveTo(x, 7);
        c.lineTo(x, y);
        c.strokeStyle = GOLD;
        c.lineWidth = 1.5;
        c.stroke();
        glow(c, x, y + 5, 15, '#ffb054');
        oval(c, x, y + 5, 3, 5, '#fffbd2');
    }
    glint(c, -5, -39, 12);
}

function rainbow(c, width, radius, y) {
    for (const [i, color] of ['#ff6481', '#ff9643', '#fff179', '#67eb91', '#4acdf8', '#9676ff'].entries()) {
        c.beginPath();
        c.arc(0, y, radius - width * i, -Math.PI + .14, -.14);
        c.strokeStyle = color;
        c.lineWidth = width + .5;
        c.stroke();
    }
}

function skyShow(c, fromType, type, p, random) {
    if (fromType === 'flood') {
        rainbow(c, type === 'gust' ? 2.75 : 4.7, 104, 35);
        if (type === 'gust') rainbow(c, 2.5, 81, 35);
        if (type === 'glow') {
            glow(c, -9, -44, 56, '#b4ffef');
            path(c, 'M-4 -64 C-36 -65 -31 -20 -1 -23 Q13 -25 16 -39 Q-11 -26 -11 -51 Q-11 -61 -4 -64Z',
                '#fff8c5', '#653c96', 1.8);
            glint(c, 7, -52, 9);
        }
        if (type === 'flood') {
            for (const s of [-1, 1]) {
                c.save();
                c.scale(s, 1);
                path(c, 'M61 36 C64 22 42 11 56 -11 Q51 5 70 17 Q68 3 84 3 Q78 8 78 24 Q80 19 99 23 L86 36Z',
                    shade(c, '#d7fffe', p.color, 0, 35), '#eeffff', 2.1);
                c.restore();
            }
        }
        cloud(c, -95, 21, .51, '#fff6c9');
        cloud(c, 96, 18, .55, '#fffde7');
        for (const [x, y, s] of [[-46, 22, .48], [48, 32, .43], [40, -10, .32], [-23, -27, .31]]) {
            at(c, x, y, s);
            relic(c, 'flood', 1, false);
            c.restore();
        }
    } else if (fromType === 'gust') {
        // Broad ribbons of light with the vertical striations of an aurora.
        const stream = type === 'flood' ? '#14ffdc' : type === 'gust' ? '#fe8dae' : '#95ff5b';
        for (const [x, y, tint] of [[-75, -23, '#75d7ff'], [-28, -10, stream], [58, -16, '#fff199']]) {
            at(c, x, y);
            path(c, 'M-84 -35 Q-20 -64 37 -8 L82 -42 L71 16 Q17 50 -41 3 L-89 8Z',
                shade(c, '#774ed600', tint, -41, 59));
            path(c, 'M-89 8 Q-52 -3 -33 4 Q15 45 71 16', null, CREAM, 1.6);
            for (let i = 0; i < 21; i++) {
                const u = random.int(-80, 71);
                oval(c, u, -9 + u * .11, 1.3, random.int(9, 30), '#fff9d844', null, .12);
            }
            c.restore();
        }
        if (type === 'flood') {
            for (let i = 0; i < 12; i++) {
                const x = (i % 2 ? 1 : -1) * random.int(24, 68), y = random.int(-52, 40);
                const r = random.int(3, 9);
                oval(c, x, y, r, r, '#43e6f28f', '#dcffff', 0, 1.4);
                oval(c, x - r * .35, y - r * .35, .25 * r, .17 * r, '#ffffff', null, -.65);
            }
        } else if (type === 'gust') {
            path(c, 'M-44 -29 Q-11 -44 11 -56 Q30 -38 54 -28 L21 -21 1 -13 -18 -29Z',
                shade(c, '#fff8bf', '#f8709f', -44, 21), '#8e3459', 2.2);
            path(c, 'M-44 -29 L-3 6 54 -28 M11 -55 L-2 3 M51 -28 Q52 -6 71 -4 Q89 1 78 13', null, '#ac3f3b', 1.8);
            path(c, 'M-15 -39 L11 -54 23 -42 2 -22Z', GOLD);
            glint(c, 8, -42, 11);
        } else {
            path(c, 'M-95 40 L-82 15 -87 16 -69 -11 -75 -12 -58 -45 -48 -15 -53 -16 -37 8 -43 7 -31 40Z M57 25 L66 4 64 5 74 -25 90 14 84 10 96 23Z', '#292353');
            path(c, 'M-76 -12 L-59 -38 -52 -21 M-82 15 Q-66 4 -51 -21 M65 5 L73 -20', null, '#77f7e3', 2);
        }
        for (const [x, y, s] of [[-45, 21, .6], [66, -24, .58], [-52, -54, .46]]) {
            at(c, x, y, s, .22);
            relic(c, 'gust', 1, false);
            c.restore();
        }
    } else {
        if (type === 'gust') {
            for (let n = 0; n < 4; n++) {
                at(c, 0, -10, .92, n * 1.57);
                path(c, 'M0 -9 Q54 16 61 -49 C70 10 38 12 0 5Z', shade(c, '#7dfbe2', '#7d38b1', -39, 40), '#ffefcc', 1.5);
                c.restore();
            }
        }
        for (const [width, color] of [[38, '#742ccb59'], [22, '#e394ffa8'], [9, '#ffe1f392'], [2, '#ffebd7']]) {
            path(c, 'M-144 -25 C-64 -103 -51 54 37 -16 Q87 -67 148 -40', null, color, width);
        }
        if (type === 'flood') {
            path(c, 'M-82 34 Q32 48 88 21 M-92 38 Q24 57 86 32 M-54 46 Q-22 58 50 48', null, '#fbddff', 2);
            path(c, 'M-82 37 Q32 51 88 24 M-92 41 Q24 60 86 35', null, '#dd9aff', 2);
        } else if (type === 'glow') {
            for (let i = 0; i < 14; i++) {
                const x = (i % 2 ? 1 : -1) * random.int(46, 79);
                const y = random.int(-11, 38);
                oval(c, x, y - 16, .7, 19, '#83ffdb90');
                glint(c, x, y, random.int(3, 7));
            }
        }
        for (let i = 0; i < 122; i++) {
            const x = random.int(-130, 130), y = 18 * Math.cos(.033 * x) - 25 + random.int(-18, 18);
            if (i % 17 === 0) glint(c, x, y, 6);
            else oval(c, x, y, .85, .85, '#fff6c8');
        }
        for (const [x, y, s] of [[-51, -8, .7], [40, 17, .65], [2, -54, .53]]) star(c, x, y, s);
    }
    glow(c, 0, 14, 47, p.color);
    at(c, 0, 14, .96, .16);
    parcel(c, 'deep', p);
    c.restore();
    oval(c, 0, 14, 37, 37, '#fff6e42e', '#fffde2', 0, 1.6);
    path(c, 'M-24 -8 Q-19 -13 -13 -14 M15 43 Q23 40 27 32', null, CREAM, 3);
    glint(c, -31, -7, 11);
    glint(c, 36, 26, 10);
}

function eyes(c, x, y, width) {
    for (const flip of [-1, 1]) {
        oval(c, x + width * flip, y, 3.9, 5.3, '#2b1d44');
        oval(c, x + width * flip - 1.4, y - 1.8, 1.45, 1.75, '#ffffff');
        oval(c, x + (width + 5) * flip, y + 6, 4.8, 2.5, '#ff7b93');
    }
}

function hatchling(c, fromType, type, p) {
    if (type === 'flood') {
        path(c, 'M-59 31 Q-50 8 -67 4 Q-50 -2 -43 17 Q-46 0 -32 1 L-9 25 29 21 Q58 20 49 -9 Q78 0 58 27 Q74 18 82 24 Q67 25 62 39 Q42 47 0 39Z',
            shade(c, '#dcffff', '#29cbdf', -7, 44), '#fffddb', 2);
        for (const [x, y, r] of [[-58, -32, 6], [60, -44, 4], [68, -10, 7], [47, -37, 3]]) {
            oval(c, x, y, r, r, '#13d7fa79', '#edffff', 0, 1.5);
            oval(c, x - r * .4, y - r * .4, r * .22, r * .26, '#fff');
        }
    } else if (type === 'gust') {
        cloud(c, -41, 27, .62, CREAM);
        cloud(c, 31, 40, .9, CREAM);
        path(c, 'M-80 -16 Q-69 -17 -65 -25 Q-64 -16 -76 -12 M29 27 Q67 23 73 -6 Q75 15 59 18 T69 15', null, '#fffada', 2.5);
    } else {
        for (const [x, y, s] of [[51, 17, .91], [-62, 11, .66], [-45, -33, .5]]) {
            glow(c, x, y, 22 * s, GOLD);
            glint(c, x, y, 11 * s);
        }
    }
    if (fromType === 'flood') {
        path(c, 'M-40 8 Q-46 -3 -64 -1 Q-61 13 -46 16 Q-55 23 -55 34 Q-37 31 -35 20 Q-16 37 16 27 Q55 14 40 -19 C33 -43 -3 -44 -20 -15 Q-33 6 -40 8Z',
            shade(c, p.light, p.deep, -33, 58), p.edge, 3);
        path(c, 'M-30 17 Q-12 22 0 7 Q18 0 40 8 Q34 22 8 27 Q-14 32 -30 17Z', '#fff9e7');
        path(c, 'M-3 9 Q-21 26 -31 7 Q-27 4 -15 4', p.color, p.edge, 2.5);
        path(c, 'M5 6 Q14 14 23 5', null, p.edge, 2);
        eyes(c, 13, -3, 14);
        path(c, 'M6 -36 Q-5 -52 -19 -49 Q-13 -62 3 -49 Q9 -67 21 -61 Q13 -55 6 -36Z',
            p.color, p.edge, 1.5);
        oval(c, -24, -48, 2.6, 4, CREAM, null, -.4);
        path(c, 'M-12 -22 Q-6 -30 -2 -29', null, '#ebffff', 4);
        if (type === 'gust') {
            path(c, 'M-9 3 Q-28 -8 -33 -29 Q-51 -27 -41 -10 Q-58 -18 -54 -5 Q-41 8 -9 3Z',
                shade(c, CREAM, '#ffaa48', -23, 31), INK, 2.1);
            path(c, 'M-41 -11 Q-37 -4 -29 -3', null, CREAM, 2);
        } else if (type === 'glow') {
            path(c, 'M12 -30 C-6 -21 15 -9 22 -21 Q10 -16 12 -30Z', CREAM, p.edge, 1.4);
            for (const [x, y] of [[-42, -26], [54, -18], [-31, -9]]) glint(c, x, y, 6);
        }
    } else if (fromType === 'gust') {
        for (const side of [-1, 1]) {
            at(c, 0, 0);
            c.scale(side, 1);
            path(c, 'M18 -8 Q36 -10 58 -34 Q64 -19 53 -11 Q66 -19 63 -8 Q58 4 44 7 Q57 5 52 14 Q39 26 24 13Z',
                shade(c, CREAM, '#ff962d', -32, 45), '#732945', 2.4);
            c.restore();
        }
        path(c, 'M-29 -6 Q-29 -25 -11 -30 Q-24 -39 -21 -44 Q-11 -45 -7 -39 Q-13 -49 -3 -51 Q7 -51 8 -37 Q13 -44 21 -43 Q23 -35 15 -30 Q33 -18 29 4 Q23 33 -7 29 Q-35 21 -29 -6Z',
            shade(c, CREAM, '#ffb31f', -32, 47), INK, 2.7);
        oval(c, 0, 17, 19, 13, CREAM);
        eyes(c, 0, -6, 13);
        path(c, 'M-7 2 Q0 -7 7 2 L0 9Z', '#f76552', INK, 2);
        glint(c, 0, -22, 7, '#fffbd6');
        if (type === 'gust') {
            path(c, 'M-14 16 Q-38 19 -56 10 L-45 24 -57 27 Q-42 32 -15 21Z M-19 9 Q0 17 21 10 L17 17 Q-2 24 -19 16Z',
                '#ed4a45', INK, 2);
            oval(c, -16, 15, 5, 5, GOLD, INK, 0, 1.5);
        } else if (type === 'glow') {
            path(c, 'M-27 -19 Q-26 -39 0 -39 Q25 -39 27 -18 Q14 -24 -27 -19Z', '#6b57de', INK, 2);
            path(c, 'M-29 -19 Q0 -22 28 -18', null, CREAM, 3);
            star(c, 0, -30, .53);
        }
    } else {
        for (const side of [-1, 1]) {
            at(c, 0, 0);
            c.scale(side, 1);
            path(c, 'M3 -12 C19 -42 83 -68 57 -15 Q52 -6 39 -4 C75 7 42 48 7 19Z',
                shade(c, '#ffd7fd', p.deep, -45, 56), p.edge, 3);
            path(c, 'M12 -9 Q23 -27 53 -33 Q47 -13 12 -9Z M19 5 Q41 0 41 13 Q24 17 19 5Z', '#6bffff', p.edge, 2.1);
            path(c, 'M4 -20 Q9 -41 23 -42', null, INK, 2.5);
            oval(c, 23, -42, 4.1, 4.1, GOLD, INK, 0, 1.7);
            glint(c, 43, -21, 7);
            c.restore();
        }
        oval(c, 0, 10, 14, 21, shade(c, p.color, '#fff596', 0, 22), INK, 0, 3);
        oval(c, 0, -9, 23, 21, shade(c, p.light, p.color, -28, 39), INK, 0, 2.5);
        eyes(c, 0, -11, 10);
        path(c, 'M-3 -4 Q0 1 3 -4', null, p.edge, 2);
        if (type === 'glow') {
            for (const x of [-36, 36]) {
                at(c, x, 22);
                path(c, 'M0 -9 V4', null, GOLD, 2);
                glow(c, 0, 9, 24, '#ffc633');
                oval(c, 0, 9, 7.5, 9, shade(c, CREAM, '#f69d44', 5, 17), p.edge, 0, 1.8);
                path(c, 'M-4 0 H4 M-4 18 H4', null, '#a43955', 3);
                glint(c, 0, 10, 6);
                c.restore();
            }
        }
    }
    // The broken shell stays beneath the newly hatched visitor.
    path(c, 'M-29 20 L-17 25 -11 18 -2 27 9 20 16 26 30 19 Q26 47 0 47 Q-23 47 -29 20Z',
        shade(c, '#fffbe3', p.color, 25, 27), p.edge, 2.5);
    for (const [x, y, r] of [[-13, 31, 3.5], [7, 36, 5], [18, 29, 2]]) oval(c, x, y, r, r, p.deep);
}

function thread(c, p) {
    // A luminous current from the source to the receiving landmark.
    path(c, 'M46 164 Q152 264 274 162', null, p.deep + '79', 13);
    path(c, 'M46 164 Q152 264 274 162', null, p.light, 3);
    for (let i = 0; i < 18; i++) {
        const t = (i + 1) / 19;
        const x = 46 + 212 * t + 16 * t * t;
        const y = 164 + 200 * t - 202 * t * t;
        if (i % 4) oval(c, x, y, 2.3, 2.3, CREAM, p.edge, 0, .7);
        else glint(c, x, y, 7);
    }
}

function foreground(c, type) {
    const p = paints[type];
    for (const side of [-1, 1]) {
        at(c, side === -1 ? 311 : 9, 253);
        c.scale(side, 1);
        for (let i = 0; i < 6; i++) {
            const s = i % 2 ? .85 : 1;
            at(c, i * 1.5, 0, s, i * .26 - .13);
            path(c, 'M0 0 Q-16 -33 0 -59 Q19 -42 0 0Z', shade(c, p.color, p.edge, -60, 58), p.edge, 2);
            path(c, 'M0 -8 L0 -45 M0 -22 L8 -35 M0 -34 L-5 -43', null, CREAM + '9e', 1.2);
            c.restore();
        }
        for (const [x, y, s] of [[23, -23, 6], [33, -27, 5], [31, -17, 6]]) {
            oval(c, x, y, s, s, '#ff5764', INK, 0, 1.5);
            oval(c, x - 2, y - 2, 2, 2, CREAM);
        }
        c.restore();
    }
}

export function drawRelayScene(c, { type, name, stage, depth, kind, variant, seed, relay }) {
    const { fromType, mode, hops, star: earned } = relay;
    const p = paints[fromType], random = createRng(seed);
    c.save();
    landscape(c, type, random);
    glow(c, 160, 148, 89, p.color);
    if (mode === 'deep') {
        at(c, 160, 146);
        skyShow(c, fromType, type, p, random);
        c.restore();
    }
    island(c, fromType, relay.stage, 49, 159, .68);
    island(c, type, stage, 268, 157, .83);
    thread(c, p);
    if (mode !== 'deep') {
        at(c, 160, 146);
        if (mode === 'guide') hatchling(c, fromType, type, p);
        else if (fromType === 'flood') lotus(c, type, p);
        else if (fromType === 'gust') featherFlowers(c, type, p);
        else lanternFlowers(c, type, p);
        c.restore();
    }
    for (const [x, y, s] of [[84, 98, 8], [222, 119, 6], [201, 188, 8], [114, 181, 4]]) glint(c, x, y, s);
    at(c, 76, 193, .52, .18);
    relic(c, fromType, 1, false);
    c.restore();
    drawWildlife(c, { kind, variant, x: 247, y: 211, size: 68, pose: 2, face: -1 });
    foreground(c, type);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = 'bold 12px "Microsoft YaHei", sans-serif';
    c.fillStyle = CREAM;
    c.fillText('哈奇世界    /    第 ' + hops + ' 站', 23, 35, 171);
    c.font = 'bold 27px STSong, SimSun, serif';
    c.fillStyle = paints[type].edge;
    c.fillText(name, 23, 68, 196);
    c.fillStyle = CREAM;
    c.fillText(name, 23, 66, 196);
    at(c, 236, 15);
    drawRelayMark(c, { size: 66, fromType, mode, star: earned });
    c.restore();
    for (const offset of depth === 2 ? [-9, 9] : [0]) glint(c, 205 + offset, 30, 9, GOLD);
    c.restore();
}

