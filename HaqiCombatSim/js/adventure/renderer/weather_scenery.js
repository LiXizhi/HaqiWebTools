// The landmarks reuse the same shapes on small world pins and full-size prints.
import { drawWildlife, wildlifeBrush } from './wildlife_art.js';
import { createRng } from '../../rng_core.js';

const { path, oval, glow, glint, shade } = wildlifeBrush;
const INK = '#3d2a4a', IVORY = '#fff9d5', BRASS = '#ffca54';

function at(c, x, y, scale = 1, rotation = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rotation);
    c.scale(scale, scale);
}

// A find has the same silhouette at both depths. The deeper one has gold facets.
export function relic(c, type, depth, rare) {
    const hi = rare ? '#fffbb1' : '#e7ffff', edge = depth === 2 ? BRASS : IVORY;
    if (type === 'flood') {
        path(c, 'M0 -22 C-3 -12 -16 -4 -16 5 A16 16 0 1 0 16 5 C16 -4 4 -11 0 -22Z',
            shade(c, rare ? '#fff670' : '#8cfff8', rare ? '#f45873' : '#1c79e6', -15, 34), INK, 3);
        path(c, 'M-14 5 Q-13 -1 0 -17 L-2 1 -10 11Z M-5 14 L1 1 13 5 Q11 18 -5 14Z', '#ffffff5c');
        path(c, 'M-11 5 Q-10 0 -6 -3 M4 15 L9 12', null, hi, 3.5);
        glint(c, 5, 1, 7, edge);
    } else if (type === 'gust') {
        path(c, 'M-13 13 Q-21 3 -10 -10 L-9 -4 Q-7 -23 19 -23 Q22 -11 12 -4 L18 -5 Q15 5 4 6 L8 9 Q-1 16 -13 13Z',
            shade(c, '#fffab1', rare ? '#ea3f89' : '#f78416', -18, 28), INK, 3);
        path(c, 'M-17 22 Q-6 0 12 -15 M-6 4 L4 2 M-11 10 L-13 2 M5 -8 L5 -13', null, INK, 4.2);
        path(c, 'M-17 22 Q-6 0 12 -15 M-6 4 L4 2 M-11 10 L-13 2 M5 -8 L5 -13', null, edge, 2.2);
        glint(c, 13, -15, 5, hi);
    } else {
        path(c, 'M-14 -10 L0 -22 14 -10 17 6 0 21 -16 6Z', rare ? '#fa6f87' : '#7871e8', INK, 3);
        path(c, 'M-13 -10 L0 -20 13 -10 0 -5Z M-14 5 L-12 -9 0 -4 0 11Z', rare ? '#ffca49' : '#55f3e1');
        path(c, 'M0 -4 L13 -9 15 5 0 12Z', rare ? '#ffe783' : '#64c5ff');
        path(c, 'M0 19 V12 L14 6Z', '#ffffff91');
        glint(c, 0, 1, 12, edge);
        oval(c, -5, -12, 4, 2, hi, null, -.6);
    }
}

function pennant(c, x, y) {
    at(c, x, y);
    path(c, 'M0 12 V-10', null, INK, 2.5);
    path(c, 'M0 -10 Q8 -16 19 -9 L13 -6 18 -2 Q6 -7 0 0Z', '#f14b52', INK, 1.5);
    oval(c, 0, -10, 2.4, 2.4, BRASS, INK, 0, 1);
    c.restore();
}

function wheel(c, stage, phase) {
    path(c, 'M-42 9 H-30 L-37 25 H-30 L-26 15 H26 L30 25 H37 L30 9 H42 V3 H-42Z', '#aa513b', '#502e40', 2.5);
    path(c, 'M-42 4 H42 M-39 2 V-9 M-27 2 V-9 M39 2 V-9 M27 2 V-9 M-39 -7 H-27 M39 -7 H27', null, INK, 2.8);
    path(c, 'M-42 2 H42 M-39 -8 H-27 M39 -8 H27', null, '#ffde95', 2);
    if (stage > 2) pennant(c, 26, -20);
    at(c, 0, 0, 1, phase);
    oval(c, 0, 0, 23, 23, '#453557', '#522f42', 0, 7);
    oval(c, 0, 0, 23, 23, stage ? '#426377' : '#325267', stage ? BRASS : '#bf7245', 0, 3.5);
    for (let i = 0; i < 10; i++) {
        c.rotate(Math.PI / 5);
        if (!stage && i % 4 === 0) continue;
        path(c, 'M0 0 V-21', null, '#f8af5c', 3.7);
        if (stage >= 2) path(c, 'M-5 -24 L-4 -31 H5 L6 -24Z', stage === 3 ? '#ffcc49' : '#ef7950', '#6c3637', 2);
    }
    oval(c, 0, 0, 8, 8, '#c6573c', '#602941', 0, 2);
    oval(c, 0, 0, 5, 5, stage ? '#fdf995' : '#ffae48');
    c.restore();
    path(c, 'M-42 22 Q-34 16 -25 23 T-7 23 T11 23 T29 23 Q36 28 42 21 L40 32 H-40Z', '#43d6de');
    path(c, 'M-42 22 Q-34 16 -25 23 T-7 23 T11 23 T29 23 Q36 28 42 21', null, '#dcffff', 3);
}

function windmill(c, stage, phase) {
    path(c, 'M-20 29 L-13 -10 H13 L20 29Z', shade(c, '#fff8c5', '#f8b66a', -4, 30), INK, 2.4);
    path(c, 'M4 -7 L12 -7 18 27 10 27Z', '#d87545');
    if (stage >= 2) path(c, 'M-13 1 H12 M-14 5 H13 M-18 23 H17', null, '#c7543c', 2.1);
    path(c, 'M-6 29 V19 A6 6 0 0 1 6 19 V29Z', stage ? '#5a4361' : '#683d38', INK, 2.5);
    oval(c, -2, 21, 1.4, 1.4, BRASS);
    if (stage > 2) pennant(c, 0, -28);
    path(c, 'M-20 -9 Q-2 -24 0 -31 Q10 -17 20 -9 Q0 -5 -20 -9Z', '#e94839', INK, 2.3);
    path(c, 'M-12 -11 L-2 -23', null, '#ffc376', 2);
    at(c, 0, -6, 1, phase - .7);
    for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2);
        path(c, 'M0 0 V-28', null, INK, 2.9);
        if (!stage && i > 1) continue;
        path(c, 'M-1 -8 L-4 -32 H10 V-14Z', stage >= 2 ? '#fffbd4' : '#f6b764', INK, 1.9);
        path(c, 'M-2 -30 H9 V-25 H-1Z', stage > 2 ? '#d8473f' : '#c67b48');
        path(c, 'M0 -12 L-2 -31 M0 -17 H8 M0 -21 H8', null, '#a65033', 1.1);
    }
    oval(c, 0, 0, 6.7, 6.7, BRASS, INK, 0, 2);
    oval(c, 0, 0, 3.2, 3.2, '#a64e36');
    c.restore();
}

function mushroom(c, stage, phase) {
    path(c, 'M-24 28 Q-10 12 -15 -9 H14 Q7 8 22 28Z', shade(c, '#9a75ef', '#ffe2a6', -6, 37), INK, 2.6);
    path(c, 'M-21 25 Q-6 18 -12 1 Q-3 20 -8 26Z', '#7558b0');
    path(c, 'M-6 27 V17 A7 7 0 0 1 8 17 V27Z', stage ? '#fff693' : '#59417d', '#623069', 2.5);
    path(c, 'M1 12 V27 M-4 20 H6', null, '#7c4380', 1.8);
    if (stage > 1) {
        for (const x of [-26, 24]) {
            path(c, x < 0 ? 'M-26 0 V10' : 'M24 0 V10', null, '#f5b7fa', 1.6);
            glow(c, x, 11, 14, '#ffd852');
            oval(c, x, 11, 4, 5.5, '#ffefa3', '#ad4c78', 0, 1.3);
        }
    }
    oval(c, 0, -4, 35, 9, '#ffcdbf', '#512c74', 0, 2.4);
    path(c, 'M-36 -5 Q-25 -35 -5 -34 Q19 -36 35 -6 Q33 1 18 -4 Q0 -7 -18 -3 Q-30 0 -36 -5Z',
        shade(c, stage ? '#ff9bc0' : '#9890cd', stage ? '#c346ae' : '#5954aa', -34, 30), INK, 2.3);
    oval(c, -13, -21, 8.5, 5, '#ffeed8', null, -.5);
    oval(c, 13, -14, 6, 4, '#ffd2c4', null, .6);
    oval(c, -23, -11, 3, 2.5, IVORY);
    if (stage > 2) {
        glow(c, 1, -25, 22, '#ffcf55');
        glint(c, 1, -25, 10 + Math.sin(phase * 4), BRASS);
    }
}

export function landmark(c, type, stage, phase = 0) {
    if (type === 'gust') windmill(c, stage, phase);
    else if (type === 'flood') wheel(c, stage, phase);
    else mushroom(c, stage, phase);
}

function sky(c, colors) {
    const air = c.createLinearGradient(0, 0, 0, 268);
    for (const [position, color] of colors) air.addColorStop(position, color);
    c.fillStyle = air;
    c.fillRect(0, 0, 320, 280);
}

function pine(c, x, y, scale, color) {
    at(c, x, y, scale);
    path(c, 'M-2 0 V-10 L-20 -9 Q-11 -20 -8 -28 L-17 -26 Q-5 -43 -6 -45 L-12 -43 Q-3 -57 0 -72 Q4 -53 14 -45 L8 -46 18 -25 9 -27 20 -10 2 -10 2 0Z', color);
    c.restore();
}

function mist(c, x, y, scale, color) {
    at(c, x, y, scale);
    path(c, 'M-70 5 Q-55 -4 -41 0 Q-36 -16 -17 -10 C-15 -34 20 -34 21 -8 Q40 -16 45 1 Q60 -1 69 5Z', color);
    path(c, 'M-35 9 Q10 5 36 9Z M-24 14 L25 13 Q20 15 -24 14Z', color);
    c.restore();
}

function spray(c, x, y, scale) {
    at(c, x, y, scale);
    path(c, 'M-41 5 Q-28 -8 -11 0 Q-21 -23 -33 -20 Q-12 -28 -1 -7 Q4 -34 36 -36 Q16 -28 13 -14 Q25 -20 35 -13 Q14 -12 20 -1 L44 4 Q17 18 -41 5Z', '#b4fffd');
    path(c, 'M-43 5 Q-23 -3 -7 4 Q-8 -8 -16 -14 Q-2 -11 -1 3 Q6 -17 15 -19 Q9 -10 10 0 Q22 -4 28 -4 Q17 -1 15 4 Q37 2 46 4 Q18 11 -43 5Z', '#f8ffff');
    oval(c, -25, -25, 2.5, 4, '#e9ffff', null, -.85);
    oval(c, 12, -32, 2.5, 7, '#f8ffff', null, .43);
    oval(c, 41, -26, 3.2, 5, '#baffff', null, .96);
    c.restore();
}

function falls(c, { stage, rare }, random) {
    sky(c, [[0, '#112857'], [.24, '#236fa0'], [.44, rare ? '#ffd38e' : '#bcf6f1'], [.6, '#5899d0'], [1, '#1b4b88']]);
    glow(c, 115, 113, 75, rare ? '#ffb852' : '#97e8ff');
    mist(c, 210, 99, .86, '#f0ffff64');
    mist(c, 62, 93, .54, '#e4ffffac');
    if (rare) {
        c.lineWidth = 4;
        for (const [i, color] of ['#ff8388ac', '#ffdf83d9', '#b5ffc8c5', '#76e5ffd6'].entries()) {
            c.beginPath();
            c.arc(140, 198, 123 - 4 * i, Math.PI, 2 * Math.PI);
            c.strokeStyle = color;
            c.stroke();
        }
    }
    path(c, 'M0 45 L25 74 52 79 72 104 96 117 103 151 123 132 145 129 164 83 180 100 188 121 216 106 249 118 305 66 326 83 V200 H0Z', '#4e7f9e');
    path(c, 'M0 51 L29 63 50 95 74 104 101 158 133 162 156 140 174 135 186 126 198 126 215 132 263 108 276 94 316 77 325 88 V184 H0Z', '#2b6084');
    for (let i = 0; i < 15; i++) {
        const x = i * 23;
        pine(c, x, 133 + 20 * Math.sin(x * .013), .34 + random.float() * .4, '#2c6680');
    }
    // White ribbons bend around the rocks as the falls hit the river.
    path(c, 'M25 106 Q43 99 70 106 C63 130 70 148 90 184 H20 Q40 135 25 106Z M151 139 Q165 135 177 139 Q173 157 185 175 H145Z',
        shade(c, '#cafff4', '#21a5bf', 106, 68));
    path(c, 'M23 106 Q40 101 72 105 M38 107 Q45 117 41 140 M61 108 Q58 142 74 158 M29 105 Q32 116 32 123 M169 138 Q163 151 169 156',
        null, '#eeffffdf', 3);
    path(c, 'M0 60 L8 73 20 84 29 86 36 121 25 134 27 168 36 175 H0Z M320 79 L292 98 274 143 263 149 281 184 H320Z', '#244866');
    pine(c, 7, 159, 1.14, '#183f50');
    pine(c, 302, 151, .96, '#153b4f');
    path(c, 'M0 172 Q81 159 165 161 L283 149 320 151 V282 H0Z', shade(c, '#7af5e4', '#154aa4', 155, 108));
    path(c, 'M0 183 Q64 173 136 175 T287 161 Q180 184 152 191 Q222 191 320 173 Q316 192 292 202 Q196 230 126 213 Q256 224 320 198 V245 L140 255 0 225Z', '#2cabc6');
    path(c, 'M9 181 Q103 169 208 174 Q85 174 9 181Z M177 197 Q291 171 325 174 L320 180 Q288 178 177 197Z M177 216 Q285 180 320 207 Q252 202 177 222Z', '#c1ffffba');
    if (rare) {
        // An upward curl and individual droplets lift the falls back into the sky.
        path(c, 'M148 167 Q170 160 165 134 C160 104 127 115 136 90 C144 66 197 83 179 101 C171 109 153 100 164 93 C153 92 151 102 167 109 Q195 122 180 152 Q189 144 207 145 Q198 165 208 170Z',
            shade(c, '#5df9ff', '#258aca', 83, 79), '#ceffff', 2.2);
        path(c, 'M168 157 Q184 130 152 111 C119 90 157 69 178 91 M165 103 Q185 113 191 127 M156 157 L164 151',
            null, '#ffffff', 2.5);
        path(c, 'M204 165 Q162 158 185 137 Q182 151 204 165Z', '#60fff9');
        for (const [x, y, s] of [[193, 74, .34], [203, 99, .21], [117, 102, .23], [128, 119, .16], [167, 67, .14]]) {
            at(c, x, y, s, -.42);
            relic(c, 'flood', 1, false);
            c.restore();
        }
        glint(c, 140, 94, 8, '#ffff95');
        glint(c, 188, 134, 5);
    }
    at(c, 239, 135, .95);
    landmark(c, 'flood', stage);
    c.restore();
    spray(c, 39, 169, .67);
    spray(c, 273, 170, .38);
    for (let i = 0; i < 40; i++) {
        const x = random.int(4, 316), y = random.int(171, 252);
        oval(c, x, y, 3 + random.float() * 11, .35 + random.float(), '#e1fffba1');
    }
    for (const [x, y, s] of [[290, 191, .28], [231, 200, .45], [284, 223, .51], [34, 226, .48], [108, 222, 1]]) {
        at(c, x, y, s);
        oval(c, 2, 16, 60, 11, '#00447a7a');
        path(c, 'M-46 11 L-41 -2 -21 -14 21 -13 46 -2 51 11 39 19 -24 21Z', '#24436a', '#173057', 2);
        path(c, 'M-41 0 L-20 -12 20 -11 44 -2 33 6 -17 8Z', '#86babb');
        path(c, 'M-42 -2 Q-7 -26 40 -5 Q25 -4 24 4 L6 0 -3 5 Q-21 0 -38 4Z', '#8dc865');
        path(c, 'M-2 9 L6 1 28 2 20 11Z M-35 4 L-19 7 -15 16 -24 15Z', '#486585');
        c.restore();
    }
    spray(c, 154, 238, .78);
    spray(c, 53, 239, .56);
    for (let i = 0; i < 65; i++) {
        const x = random.int(0, 326), y = random.int(63, 218);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - 4, y + 12);
        c.strokeStyle = '#d3faff5e';
        c.lineWidth = random.float() + .45;
        c.stroke();
    }
}

function kite(c, x, y, s) {
    at(c, x, y, s, -.11);
    path(c, 'M-66 6 C-90 43 -104 1 -128 64 M66 6 Q88 22 61 59', null, '#b33343', 4);
    path(c, 'M-61 2 L-21 77 M60 6 L24 77 M0 -17 L-7 54', null, '#753551', 1.9);
    path(c, 'M-79 12 Q-39 -14 0 -19 Q44 -11 78 13 Q42 4 10 17 L0 27 -8 17 Q-28 4 -79 12Z', '#d45540', INK, 2.5);
    path(c, 'M-67 8 Q-32 -11 0 -17 L-26 4Z M0 -17 Q37 -9 65 8 L24 3Z', '#fff2ac');
    path(c, 'M-17 7 L0 -16 17 7 0 20Z', '#ffc64c');
    glint(c, 0, 4, 10, '#ff6937');
    path(c, 'M-70 12 L0 -18 70 12', null, '#913937', 1.3);
    c.restore();
}

function summit(c, { stage, rare }, random) {
    sky(c, [[0, '#573454'], [.25, '#cb5351'], [.48, '#ffb245'], [.67, '#ffefb3'], [1, '#dc7388']]);
    glow(c, 98, 121, 84, '#ffd765');
    oval(c, 98, 121, 40, 40, '#fff5ba');
    if (rare) {
        at(c, 98, 121);
        for (let i = 0; i < 15; i++) {
            c.rotate(Math.PI * 2 / 15);
            path(c, 'M-7 25 L-11 179 9 188 5 25Z', '#fff3bb40');
        }
        c.restore();
    }
    mist(c, 53, 108, 1.1, '#ffefbbcf');
    mist(c, 206, 113, .6, '#fff3c8a0');
    mist(c, 303, 133, 1.1, '#fff3c8ba');
    path(c, 'M-5 119 L33 143 42 160 66 148 99 185 164 146 187 158 219 153 242 168 304 125 325 148 V275 H-5Z', '#de7656');
    path(c, 'M-5 145 L52 189 132 207 188 181 221 190 264 176 319 141 324 259 H-5Z', '#ac5672');
    mist(c, 48, 194, 1.31, '#ffedbb');
    mist(c, 184, 175, .82, '#fff7df');
    mist(c, 315, 210, 1.33, '#ffcd94');
    // Islets taper to hanging rocky spires beneath the windmill.
    path(c, 'M198 154 L217 148 255 147 283 152 282 172 265 198 249 187 237 217 227 201 223 185 211 182Z', '#6b4167');
    path(c, 'M201 155 L218 159 225 184 213 179Z M228 157 L240 157 236 199 230 189Z M249 161 L259 159 265 180 257 174Z', '#aa5963');
    path(c, 'M195 153 Q228 135 288 151 Q286 167 269 160 Q260 173 249 163 Q243 169 228 162 Q217 170 212 161 Q197 164 195 153Z', '#c7773e');
    path(c, 'M195 153 Q236 135 288 151 Q274 160 245 154 Q221 160 195 153Z', '#ffe179');
    pine(c, 275, 151, .34, '#b35244');
    pine(c, 211, 153, .21, '#af4f41');
    at(c, 241, 123, .96);
    landmark(c, 'gust', stage);
    c.restore();
    mist(c, 239, 196, .58, '#ffdca9');
    mist(c, 53, 211, .7, '#ffdb8d');
    mist(c, 128, 245, 1.46, '#fff0b2');
    mist(c, 259, 237, 1.3, '#f9af66');
    for (let i = 0; i < 9; i++) {
        at(c, random.int(12, 306), random.int(81, 178), .27 + .56 * random.float(), -.35);
        path(c, 'M-9 -3 Q-1 -3 0 1 Q4 -4 10 -2 Q5 -2 0 5 Q-6 -1 -9 -3Z', '#914442');
        c.restore();
    }
    path(c, 'M3 199 C72 169 133 271 247 215 C291 191 270 161 250 180 C241 190 244 203 260 193 M116 240 Q217 263 308 203', null, '#fffae4c9', 2);
    for (let i = 0; i < 24; i++) {
        at(c, random.int(5, 319), random.int(109, 272), .31 + random.float() * .88, random.float() * 6.28);
        path(c, 'M-7 0 Q3 -9 10 -2 Q0 9 -7 0Z', i % 2 ? '#ffe984' : '#ed7027', '#fff882', .9);
        c.restore();
    }
    if (rare) {
        // A smaller, sheltered island emerges behind the sail when the cloud opens.
        glow(c, 178, 88, 36, '#ffef80');
        path(c, 'M159 88 L167 101 173 98 182 110 187 102 193 103 201 88Z', '#915170');
        path(c, 'M163 90 L175 92 180 104 169 96Z', '#df7665');
        mist(c, 181, 105, .37, '#ffefd2');
        oval(c, 180, 89, 22, 4, '#ffe564');
        pine(c, 174, 89, .25, '#954753');
        pine(c, 166, 90, .15, '#ab5463');
        path(c, 'M180 88 V80 H192 V88Z', IVORY, INK, 1.3);
        path(c, 'M176 81 L186 73 196 81Z', '#f94343', INK, 1.2);
        oval(c, 186, 85, 1.7, 2.3, '#974f4e');
        glint(c, 155, 83, 6);
        glint(c, 199, 95, 6);
        glint(c, 213, 81, 4);
    } else {
        mist(c, 258, 178, 1.04, '#ffe9c4');
    }
    kite(c, 101, 116, 1);
    path(c, 'M62 210 Q111 224 157 206 Q149 223 115 226 Q72 225 62 210Z', '#b84232', INK, 2.2);
    path(c, 'M68 213 Q117 224 151 210', null, '#ffb84d', 2.7);
}


function toadstool(c, x, y, s, tint) {
    at(c, x, y, s);
    path(c, 'M-14 -4 Q-5 22 -18 40 H19 Q6 17 12 -4Z', shade(c, '#fbcaee', '#5153aa', 0, 32), '#24215a', 2.3);
    oval(c, 0, 0, 41, 8, '#ffb67e', '#401e64', 0, 2);
    path(c, 'M-42 -1 Q-31 -27 -7 -20 Q17 -28 43 -2 Q20 7 5 3 Q-16 6 -42 -1Z', shade(c, '#ffcdf0', tint, -20, 23), '#4f2b87', 2);
    oval(c, -19, -8, 7.5, 3.3, '#fff3cd', null, -.35);
    oval(c, 26, -6, 4.6, 2.3, '#ffe1f3', null, .32);
    c.restore();
}

function grove(c, { stage, rare }, random) {
    sky(c, [[0, '#210f50'], [.34, '#2748ab'], [.58, '#b188ed'], [.83, '#6056c5'], [1, '#4c2365']]);
    if (rare) {
        path(c, 'M3 40 Q70 182 216 21 L223 66 Q53 177 21 109Z', shade(c, '#66ffd602', '#82ffdaae', 68, 117));
        path(c, 'M92 66 Q167 184 288 14 L244 107 Q171 170 90 120Z', shade(c, '#97eef502', '#c0fefa90', 65, 134));
    }
    glow(c, 174, 102, 67, '#8fe9ff');
    path(c, 'M175 77 C142 83 148 128 178 127 Q197 126 202 109 Q174 126 165 98 Q163 88 175 77Z', '#fff9b2');
    for (let i = 0; i < 58; i++) {
        const x = random.int(0, 320), y = random.int(64, 146);
        if (i % 6 === 0) glint(c, x, y, 2 + random.float() * 2, '#fef8b1');
        else oval(c, x, y, .86, .86, '#e4efffcd');
    }
    path(c, 'M0 119 Q64 101 92 122 Q113 147 176 140 Q238 135 321 106 V266 H0Z', '#504ea3');
    for (let i = 0; i < 18; i++) {
        const x = i * 20;
        pine(c, x, 151 + 21 * Math.sin(x * .013), .34 + random.float(), '#323d80');
    }
    path(c, 'M0 145 L38 154 63 141 135 168 231 147 311 147 320 154 V271 H0Z', shade(c, '#324594', '#30265f', 147, 93));
    path(c, 'M231 173 C156 162 105 189 216 201 C263 209 269 230 71 225 C121 251 199 221 246 255 C301 237 319 205 248 197 Q88 176 228 176Z', '#6265dc');
    path(c, 'M139 181 Q232 193 315 171 L319 185 Q265 190 220 189Z', '#22758b');
    path(c, 'M-4 -4 Q6 56 0 105 Q16 124 1 180 L-17 206 Q32 180 40 147 Q46 123 94 97 L45 109 Q71 61 99 43 Q72 43 38 79 L51 -8Z M322 -5 Q303 46 294 72 Q272 73 224 50 Q255 85 293 99 L295 151 276 197 336 178Z', '#241949');
    path(c, 'M26 85 Q26 142 6 171 Q29 150 26 85Z M320 56 Q294 96 311 160Z', '#38265d');
    path(c, 'M47 42 C45 120 105 133 133 32 M201 20 Q249 106 293 69 M-5 111 Q20 137 58 151', null, '#7299c7', 1.3);
    for (const [x, y, r] of [[74, 104, 3], [65, 99, 4], [91, 102, 2.3], [256, 74, 3], [272, 76, 4], [55, 150, 4], [25, 136, 3]]) {
        glow(c, x, y, 4 * r, '#ffb55b');
        oval(c, x, y, r, 1.4 * r, '#fff7b3');
    }
    if (rare) {
        // The trail of light starts at the restored lamp and winds up into the stars.
        path(c, 'M244 116 C200 84 192 165 118 120 C91 101 108 75 183 66',
            null, '#b783fa47', 19);
        path(c, 'M244 116 C200 84 192 165 118 120 C91 101 108 75 183 66',
            null, '#8cffff82', 6);
        path(c, 'M244 116 C200 84 192 165 118 120 C91 101 108 75 183 66',
            null, '#fffddb', 1);
        for (let i = 0; i < 75; i++) {
            const t = (i + .5) / 75, x = 107 + t * 133;
            const y = 119 - 13 * Math.cos(t * 2 * Math.PI) + random.int(-11, 11);
            oval(c, x, y, .73, .73, i % 2 ? '#75fefd' : '#ffffa1');
        }
        for (const [x, y, r] of [[136, 76, 5], [106, 102, 8], [128, 125, 4], [152, 132, 9], [194, 120, 6], [226, 108, 4]]) {
            glow(c, x, y, r * 2, '#afffff');
            glint(c, x, y, r, BRASS);
        }
    }
    oval(c, 238, 171, 52, 9, '#5796b0');
    toadstool(c, 279, 155, .44, '#26c4ff');
    at(c, 238, 141, 1.01);
    landmark(c, 'glow', stage);
    c.restore();
    toadstool(c, 46, 168, .48, '#ff7fb8');
    toadstool(c, 22, 193, .78, '#499eff');
    toadstool(c, 271, 224, .76, '#548bff');
    toadstool(c, 108, 231, 1.63, '#e3419f');
    toadstool(c, 162, 240, .49, '#6297ee');
    for (let i = 0; i < 40; i++) {
        const x = random.int(10, 288), y = random.int(121, 253);
        const r = random.float() * 2 + .7;
        glow(c, x, y, r * 5, i % 2 ? '#52e6df' : '#ffff67');
        oval(c, x, y, r, r, '#fcffaf');
    }
}

function fronds(c, x, y, s, flip, type) {
    const vein = type === 'flood' ? '#60e4b1' : type === 'glow' ? '#438ce2' : '#ffb74c';
    const base = type === 'flood' ? '#105465' : type === 'glow' ? '#352265' : '#932e48';
    at(c, x, y, s);
    c.scale(flip, 1);
    for (let i = 0; i < 8; i++) {
        at(c, 0, 0, .58 + .35 * Math.abs(Math.cos(i * 2.6)), i * .24 - .17);
        path(c, 'M0 1 Q-23 -38 3 -66 Q19 -48 14 -29 L18 -32 Q18 -14 0 1Z', shade(c, vein, base, -63, 46), base, 1.6);
        path(c, 'M1 -4 Q7 -15 0 -56 M3 -29 L9 -43 M2 -36 L-5 -44', null, '#ffe4856e', 1.25);
        c.restore();
    }
    for (const [dx, dy, radius] of [[17, -17, 6], [22, -8, 6.8], [29, -18, 5]]) {
        oval(c, dx, dy, radius, radius, '#fb5e69', base, 0, 1.3);
        oval(c, dx - 2, dy - 2, radius * .35, radius * .35, '#ffeb9c');
    }
    c.restore();
}

export function landscape(c, { type, depth, rare, kind, variant, stage, seed }) {
    const random = createRng(seed);
    const scene = type === 'flood' ? falls : type === 'gust' ? summit : grove;
    scene(c, { stage, rare }, random);
    // The foreground subject and the hovering find stay free of spray/foliage.
    const height = kind === 'turtle' ? 185 : kind === 'bird' ? 167 : 177;
    drawWildlife(c, { kind, variant, pose: 2, x: 105, y: height, size: kind === 'bird' ? 108 : 95, shadow: true });
    const x = 198, y = 193;
    glow(c, x, y, rare ? 53 : 40, rare ? '#ff9f42' : '#fff582');
    if (depth === 2) {
        oval(c, x, y, 30.5, 30.5, '#ffe67442', '#ffffbb', 0, 1.4);
        for (let i = 0; i < 8; i++) glint(c, x + 31 * Math.cos(i * Math.PI / 4), y + 31 * Math.sin(i * Math.PI / 4), i % 2 ? 4 : 6);
    }
    at(c, x, y, depth === 2 ? 1.08 : .85);
    relic(c, type, depth, rare);
    c.restore();
    for (const [dx, dy, r] of [[-29, 8, 7], [30, -17, 10], [21, 19, 5]]) glint(c, x + dx, y + dy, r);
    fronds(c, 11, 250, .8, 1, type);
    fronds(c, 311, 255, 1.23, -1, type);
    fronds(c, 64, 260, .61, -1, type);
    fronds(c, 270, 255, .57, -1, type);
}
