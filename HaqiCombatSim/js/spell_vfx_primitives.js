// Shared Canvas 2D pseudo-3D painterly spell VFX primitives.
// Harmonizes with Magic Haqi's watercolor/storybook style on BOTH sunlit cream stone arenas
// and dark studio stages: natural contrast via soft ground shadows + rich saturated pigment
// glows (zero harsh cartoon outlines, zero washed-out additive-only shapes).
// Deterministic (no Math.random), zero DOM/RNG side effects.
import { projectBattlePoint, GROUND_ASPECT } from './battle_camera_core.js';
import { cachedRunePath } from './spell_render_cache.js';

export const TAU = Math.PI * 2;
export const clamp = v => Math.max(0, Math.min(1, v));
export const smoothstep = v => { const x = clamp(v); return x * x * (3 - 2 * x); };
export const easeOutCubic = v => { const x = 1 - clamp(v); return 1 - x * x * x; };
export const easeInQuad = v => { const x = clamp(v); return x * x; };
export const easeOutBack = v => { const x = clamp(v) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
export const mix = (a, b, t) => a + (b - a) * t;

export const SCHOOL_RAMPS = {
    fire: ['#360b0e', '#7c1816', '#c63218', '#ff6420', '#ffaa28', '#ffe97a', '#fffef4'],
    ice: ['#0d2044', '#16458a', '#2679d4', '#4db8ff', '#8be3ff', '#ccf5ff', '#f7feff'],
    storm: ['#180d3d', '#3a1a8c', '#6934d4', '#9c68ff', '#c9a6ff', '#fff09c', '#ffffff'],
    life: ['#0d2c1b', '#1a5e38', '#2f9856', '#5ad474', '#a4f08a', '#e6ffc2', '#fbfff2'],
    death: ['#0a0516', '#210e3d', '#481b78', '#7a35b8', '#b064e8', '#e4b8ff', '#faf0ff'],
    balance: ['#2d1d0c', '#694318', '#a67126', '#dfa43b', '#f8d26b', '#fff0b2', '#fffdf4'],
    enchanted: ['#3d2105', '#7c4709', '#bd7612', '#f2b128', '#ffda5c', '#fff3a8', '#fffef4'],
};

export const SMOKE_RAMP = {
    shadow: '#2b2432',
    body: '#5b5266',
    mid: '#867d90',
    rim: '#d4cbd6',
    hotRim: '#ffd49e',
};

export const DUST_RAMP = {
    shadow: '#5d4a34',
    body: '#9b825d',
    mid: '#c7b087',
    rim: '#f1e4c6',
};

export function schoolRamp(school, enchanted = false) {
    if (enchanted) return SCHOOL_RAMPS.enchanted;
    return SCHOOL_RAMPS[school] || SCHOOL_RAMPS.balance;
}

const SCHOOL_DEEP = {
    fire: '#9e2618',
    ice: '#1663b8',
    storm: '#4b2bb5',
    life: '#1e8250',
    death: '#4c1e7a',
    balance: '#7d5b24',
};

export function schoolDeep(school, palette) {
    return palette?.[2] || SCHOOL_DEEP[school] || '#3d4c63';
}

export function hash01(n) {
    let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export function seedInt(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return (Math.abs(Math.floor(value)) % 100000) | 0;
    let hash = 2166136261;
    const str = String(value ?? '');
    for (let i = 0; i < str.length; i++) hash = Math.imul(hash ^ str.charCodeAt(i), 16777619);
    return (hash >>> 0) % 100000;
}

export function resolveGroundAspect(camera, fallback = 0.46) {
    if (camera?.active && Number.isFinite(camera.pitch) && Number.isFinite(camera.blend)) {
        const pitch = mix(Math.asin(GROUND_ASPECT), camera.pitch, camera.blend);
        return Math.max(0.26, Math.min(0.72, Math.sin(pitch)));
    }
    return fallback;
}

function floorRingSamples(cx, cy, r, segments, aspect, camera, worldCenter) {
    const pts = [];
    if (camera?.active && worldCenter) {
        const centerProj = projectBattlePoint(camera, worldCenter, 0);
        const centerDepth = Number.isFinite(centerProj.depth) ? centerProj.depth : 0;
        for (let i = 0; i <= segments; i++) {
            const a = (i / segments) * TAU;
            const proj = projectBattlePoint(camera, {
                x: worldCenter.x + Math.cos(a) * r,
                y: worldCenter.y + Math.sin(a) * r * GROUND_ASPECT,
            }, 0);
            if (proj.visible === false || !Number.isFinite(proj.x) || !Number.isFinite(proj.y)) return null;
            pts.push({ x: proj.x, y: proj.y, back: (proj.depth ?? 0) >= centerDepth, a });
        }
        return pts;
    }
    for (let i = 0; i <= segments; i++) {
        const a = (i / segments) * TAU;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * aspect, back: Math.sin(a) <= 0, a });
    }
    return pts;
}

function projectFloorOffset(cx, cy, dx, dy, aspect, camera, worldCenter) {
    if (camera?.active && worldCenter) {
        const ws = 1 / Math.max(0.45, camera.zoom || 1);
        const centerProj = projectBattlePoint(camera, worldCenter, 0);
        const proj = projectBattlePoint(camera, {
            x: worldCenter.x + dx * ws,
            y: worldCenter.y + dy * ws * GROUND_ASPECT,
        }, 0);
        if (proj.visible !== false && Number.isFinite(proj.x) && Number.isFinite(proj.y)) {
            return { x: proj.x, y: proj.y, back: (proj.depth ?? 0) >= (centerProj.depth ?? 0) };
        }
    }
    return { x: cx + dx, y: cy + dy * aspect, back: dy <= 0 };
}

function traceRingPass(c, samples, pass = 'both', maxRevealAngle = Math.PI) {
    if (!samples || samples.length < 2) return false;
    let drew = false;
    c.beginPath();
    let penDown = false;
    for (let i = 0; i < samples.length; i++) {
        const pt = samples[i];
        // Progressive sweep starts at front-center (PI/2) and traces symmetrically toward back (-PI/2)
        const distFromFront = Math.abs(Math.atan2(Math.sin(pt.a - Math.PI * 0.5), Math.cos(pt.a - Math.PI * 0.5)));
        const revealed = maxRevealAngle >= Math.PI - 1e-4 || distFromFront <= maxRevealAngle;
        const inPass = pass === 'both' || (pass === 'back' ? pt.back : !pt.back);
        if (revealed && inPass) {
            if (!penDown) {
                c.moveTo(pt.x, pt.y);
                penDown = true;
            } else {
                c.lineTo(pt.x, pt.y);
                drew = true;
            }
        } else {
            penDown = false;
        }
    }
    return drew;
}

// Computes an airborne point along a crisp 2.5D parabolic arc from caster to target,
// returning both aerial coordinates and matching ground-plane shadow anchor + perspective scale.
export function sampleArcPoint({
    t,
    from,
    to,
    bodyFrom,
    bodyTo,
    arcHeight = 76,
    lateral = 0,
    camera = null,
    worldFrom = null,
    worldTo = null,
}) {
    const q = clamp(t);
    const arc = Math.sin(q * Math.PI);
    const baseBodyHFrom = Math.max(18, (from?.y ?? 0) - (bodyFrom?.y ?? (from?.y ?? 0)));
    const baseBodyHTo = Math.max(18, (to?.y ?? 0) - (bodyTo?.y ?? (to?.y ?? 0)));
    if (camera?.active && worldFrom && worldTo) {
        const dx = worldTo.x - worldFrom.x;
        const dy = worldTo.y - worldFrom.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const perpX = -dy / len;
        const perpY = dx / len;
        const wx = mix(worldFrom.x, worldTo.x, q) + perpX * lateral * arc;
        const wy = mix(worldFrom.y, worldTo.y, q) + perpY * lateral * arc * GROUND_ASPECT;
        const startH = baseBodyHFrom / Math.max(0.35, from?.scale || 1);
        const endH = baseBodyHTo / Math.max(0.35, to?.scale || 1);
        const worldArcH = arcHeight / Math.max(0.55, Math.min(2.2, mix(from?.scale || 1, to?.scale || 1, q)));
        const altitude = mix(startH, endH, q) + arc * worldArcH;
        const air = projectBattlePoint(camera, { x: wx, y: wy }, altitude);
        const ground = projectBattlePoint(camera, { x: wx, y: wy }, 0);
        if (air.visible !== false && ground.visible !== false) {
            const refScale = mix(from?.scale || 1, to?.scale || 1, q);
            return {
                x: air.x,
                y: air.y,
                scale: Math.max(0.65, Math.min(1.45, air.scale / Math.max(0.25, refScale))),
                worldScale: air.scale,
                groundX: ground.x,
                groundY: ground.y,
                groundScale: Math.max(0.65, Math.min(1.45, ground.scale / Math.max(0.25, refScale))),
                altitudeFactor: arc,
            };
        }
    }
    const gx = mix(from.x, to.x, q);
    const gy = mix(from.y, to.y, q);
    const bx = mix(bodyFrom.x, bodyTo.x, q);
    const by = mix(bodyFrom.y, bodyTo.y, q);
    const dx = bodyTo.x - bodyFrom.x;
    const dy = bodyTo.y - bodyFrom.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const latX = (-dy / len) * lateral * arc;
    const latY = (dx / len) * lateral * arc * 0.42;
    const depthDelta = clamp((gy - Math.min(from.y, to.y)) / Math.max(120, Math.abs(to.y - from.y) + 180));
    const depthScale = mix(0.92, 1.08, depthDelta) * (1 + arc * 0.12);
    return {
        x: bx + latX,
        y: by + latY - arc * arcHeight,
        scale: depthScale,
        worldScale: depthScale,
        groundX: gx + latX,
        groundY: gy + latY,
        groundScale: mix(0.92, 1.08, depthDelta),
        altitudeFactor: arc,
    };
}

// Painterly multi-stop radial glow (uses source-over pigment gradient so it reads richly on bright stone too).
export function drawSoftGlow(c, x, y, r, color, alpha = 0.5, aspect = 1) {
    if (!(r > 0.5) || alpha <= 0.004) return;
    c.save();
    c.globalAlpha *= clamp(alpha);
    c.translate(x, y);
    if (aspect !== 1) c.scale(1, aspect);
    const g = c.createRadialGradient?.(0, 0, 0, 0, 0, r);
    if (g?.addColorStop) {
        g.addColorStop(0, color);
        g.addColorStop(0.42, color.length === 7 ? color + '88' : color);
        g.addColorStop(1, color.length === 7 ? color + '00' : 'rgba(0,0,0,0)');
        c.fillStyle = g;
    } else {
        c.fillStyle = color;
    }
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fill();
    c.restore();
}

// Soft elliptical ground contact shadow under airborne spells and summons (critical 2D->3D height cue).
export function drawGroundShadow(c, x, y, rx, ry, altitudeFactor = 0, alpha = 0.42) {
    if (!(rx > 0.5) || !(ry > 0.5) || alpha <= 0.005) return;
    const shrink = 1 - clamp(altitudeFactor) * 0.3;
    const op = clamp(alpha) * (1 - clamp(altitudeFactor) * 0.36);
    c.save();
    c.globalAlpha *= op;
    c.translate(x, y);
    c.scale(rx * shrink, ry * shrink);
    const g = c.createRadialGradient?.(0, 0, 0, 0, 0, 1);
    if (g?.addColorStop) {
        g.addColorStop(0, 'rgba(14,22,30,0.86)');
        g.addColorStop(0.55, 'rgba(14,22,30,0.40)');
        g.addColorStop(1, 'rgba(14,22,30,0)');
        c.fillStyle = g;
    } else {
        c.fillStyle = 'rgba(14,22,30,0.62)';
    }
    c.beginPath();
    c.arc(0, 0, 1, 0, TAU);
    c.fill();
    c.restore();
}

// Seamless curved projectile presentation: draws the intact hand-painted sprite aligned
// to the 3D arc tangent with smooth curved trailing echoes and organic live flame/energy pulse
// (zero vertical slice seam stripes, crisp watercolor fidelity at every scale).
export function drawCurvedSpriteAlongArc(c, image, rect, pointAt, flight, {
    length = 120,
    thickness = 64,
    trailSpan = 0.34,
    phase = 0,
    alpha = 1,
    waveAmp = 5,
    maxWidth = Infinity,
} = {}) {
    if (!image || !rect || flight <= 0.01 || alpha <= 0.005) return;
    const cappedLen = Math.min(length, maxWidth);
    const cappedThick = Math.min(thickness, maxWidth * 0.72);
    const drawAt = (tSample, scaleMul, op, swaySign) => {
        if (tSample < 0) return;
        const pt = pointAt(tSample);
        const ptAhead = pointAt(Math.min(1, tSample + 0.035));
        const ptBehind = pointAt(Math.max(0, tSample - 0.035));
        const dx = ptAhead.x - ptBehind.x;
        const dy = ptAhead.y - ptBehind.y;
        const dist = Math.max(0.001, Math.hypot(dx, dy));
        const angle = Math.atan2(dy, dx);
        const nx = -dy / dist;
        const ny = dx / dist;
        const sway = Math.sin(phase * 16 + swaySign) * waveAmp * 0.35 * (pt.scale ?? 1);
        const sScale = (pt.scale ?? 1) * scaleMul;
        const pulse = 1 + Math.sin(phase * 22 + swaySign) * 0.045;
        const drawW = Math.min(maxWidth, cappedLen * sScale * pulse);
        const drawH = Math.min(maxWidth * 0.78, cappedThick * sScale / Math.sqrt(pulse));
        c.save();
        c.globalAlpha *= clamp(op);
        c.translate(pt.x + nx * sway, pt.y + ny * sway);
        c.rotate(angle);
        // Anchor slightly forward toward the leading head so the wispy tail trails naturally behind head.x
        c.drawImage(image, ...rect, -drawW * 0.62, -drawH * 0.5, drawW, drawH);
        c.restore();
    };
    c.save();
    c.globalAlpha *= clamp(alpha);
    // Soft curved trailing afterimages follow the 3D arc seamlessly behind the main painted body
    drawAt(flight - trailSpan * 0.36, 0.74, 0.24, 1.8);
    drawAt(flight - trailSpan * 0.17, 0.88, 0.42, 0.9);
    // Crisp, seamless primary hand-painted projectile body
    drawAt(flight, 1.0, 1.0, 0);
    c.restore();
}

// Painterly 3D perspective magic circle resting flush on the battle floor.
// Supports true back/front depth splitting ('back' behind caster, 'front' wrapping in front of feet),
// progressive self-drawing rings with leading sparks, 8 sequential igniting floating runes, and twin accelerating chase sparks!
export function drawPerspectiveMagicCircle(c, x, y, r, t, palette, {
    aspect = 0.46,
    alpha = 0.88,
    scale = 1,
    school = 'balance',
    camera = null,
    worldCenter = null,
    pass = 'both',
    reveal = 1,
} = {}) {
    if (!(r > 1) || alpha <= 0.005) return;
    const [primary, light] = palette;
    const ramp = schoolRamp(school);
    const deep = schoolDeep(school, palette);
    const rev = clamp(reveal);
    const drawBack = pass === 'both' || pass === 'back';
    const drawFront = pass === 'both' || pass === 'front';
    const path = cachedRunePath();
    c.save();
    c.globalAlpha *= clamp(alpha);
    // 1. Soft watercolor ground pigment pool always sits on the floor behind the actor
    if (drawBack) {
        drawSoftGlow(c, x, y, r * 1.24 * (0.6 + 0.4 * rev), deep, 0.26, aspect);
        drawSoftGlow(c, x, y, r * 0.92 * (0.6 + 0.4 * rev), primary, 0.30, aspect);
    }
    const worldRadius = camera?.active && worldCenter ? r / Math.max(0.5, camera.zoom || 1) : r;
    const outerSamples = floorRingSamples(x, y, worldRadius, 40, aspect, camera, worldCenter);
    const outerRevealAng = Math.PI * clamp(rev / 0.58);
    if (outerSamples && outerRevealAng > 0.04) {
        c.save();
        c.lineJoin = 'round';
        c.lineCap = 'round';
        if (traceRingPass(c, outerSamples, pass, outerRevealAng)) {
            c.strokeStyle = deep;
            c.globalAlpha = clamp(alpha * 0.55);
            c.lineWidth = Math.max(1.6, 4.4 * scale);
            c.stroke();
            c.strokeStyle = primary;
            c.globalAlpha = clamp(alpha * 0.92);
            c.lineWidth = Math.max(1.2, 2.2 * scale);
            c.stroke();
            c.strokeStyle = light;
            c.globalAlpha = clamp(alpha * 0.78);
            c.lineWidth = Math.max(0.8, 1.05 * scale);
            c.stroke();
        }
        // White-hot leading scribe sparks racing along both self-drawing tips during wind-up!
        if (rev > 0.02 && rev < 0.62) {
            for (const dirSign of [-1, 1]) {
                const tipA = Math.PI * 0.5 + dirSign * outerRevealAng;
                const tip = projectFloorOffset(x, y, Math.cos(tipA) * r, Math.sin(tipA) * r, aspect, camera, worldCenter);
                if (pass === 'both' || (pass === 'back' ? tip.back : !tip.back)) {
                    drawSoftGlow(c, tip.x, tip.y, 11 * scale, primary, 0.85, 1);
                    c.fillStyle = '#ffffff';
                    c.globalAlpha = clamp(alpha * 0.98);
                    c.beginPath();
                    c.arc(tip.x, tip.y, Math.max(1.4, 2.8 * scale), 0, TAU);
                    c.fill();
                }
            }
        }
        c.restore();
    }
    // 2. Inner rune floor glyph & counter-rotating hexagram lie flat on the stone floor behind feet
    const innerRev = clamp((rev - 0.14) / 0.54);
    if (drawBack && innerRev > 0.02) {
        c.save();
        c.translate(x, y);
        c.scale(1, aspect);
        c.save();
        c.rotate(t * TAU * 0.34);
        if (path) {
            c.scale(r, r);
            c.strokeStyle = deep;
            c.globalAlpha = clamp(alpha * innerRev * 0.42);
            c.lineWidth = (3.2 * scale) / r;
            c.stroke(path);
            c.strokeStyle = primary;
            c.globalAlpha = clamp(alpha * innerRev * 0.84);
            c.lineWidth = (1.7 * scale) / r;
            c.stroke(path);
        } else {
            c.strokeStyle = primary;
            c.lineWidth = 1.8 * scale;
            c.beginPath(); c.arc(0, 0, r * 0.8 * innerRev, 0, TAU); c.stroke();
        }
        c.restore();
        // Progressive edge-by-edge counter-rotating 6-point star
        c.save();
        c.rotate(-t * TAU * 0.52);
        const edgesTotal = 6;
        const drawnEdges = edgesTotal * innerRev;
        c.strokeStyle = light;
        c.globalAlpha = clamp(alpha * innerRev * 0.85);
        c.lineWidth = 1.35 * scale;
        c.beginPath();
        for (let i = 0; i < edgesTotal; i++) {
            const ef = clamp(drawnEdges - i);
            if (ef <= 0) break;
            const a0 = (i * TAU) / 6;
            const a1 = ((i + 1) * TAU) / 6;
            const x0 = Math.cos(a0) * r * 0.64, y0 = Math.sin(a0) * r * 0.64;
            const x1 = mix(x0, Math.cos(a1) * r * 0.64, ef), y1 = mix(y0, Math.sin(a1) * r * 0.64, ef);
            c.moveTo(x0, y0);
            c.lineTo(x1, y1);
        }
        c.stroke();
        c.restore();
        c.restore();
    }
    // 3. Eight sequential igniting floating runes rising off the ring perimeter (depth-split back vs front!)
    const runeCount = 8;
    const runeOrbit = t * TAU * 0.24;
    for (let i = 0; i < runeCount; i++) {
        const igniteStart = 0.16 + (i / runeCount) * 0.52;
        const runeLife = clamp((rev - igniteStart) / 0.28);
        if (runeLife <= 0.01) continue;
        const a = (i / runeCount) * TAU + runeOrbit;
        const pos = projectFloorOffset(x, y, Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94, aspect, camera, worldCenter);
        if (pass !== 'both' && (pass === 'back' ? !pos.back : pos.back)) continue;
        const lift = (easeOutCubic(runeLife) * 18 + Math.sin(t * 9 + i * 1.4) * 2.5) * scale;
        const rx = pos.x;
        const ry = pos.y - lift;
        const sz = (3.4 + (pos.back ? 0 : 1.0)) * scale * (0.65 + 0.35 * easeOutCubic(runeLife));
        const flash = runeLife < 0.28 ? (1 - runeLife / 0.28) : 0;
        const depthAlpha = pos.back ? 0.68 : 0.98;
        c.save();
        c.globalAlpha = clamp(alpha * depthAlpha * Math.min(1, runeLife * 3));
        // Diamond + vertical arcane stroke glyph
        c.fillStyle = flash > 0.25 ? '#ffffff' : (pos.back ? primary : light);
        c.beginPath();
        c.moveTo(rx, ry - sz * 1.55);
        c.lineTo(rx + sz * 0.78, ry);
        c.lineTo(rx, ry + sz * 1.25);
        c.lineTo(rx - sz * 0.78, ry);
        c.closePath();
        c.fill();
        if (!pos.back || flash > 0.15) {
            c.fillStyle = '#ffffff';
            c.beginPath();
            c.moveTo(rx, ry - sz * 0.9);
            c.lineTo(rx + sz * 0.34, ry);
            c.lineTo(rx, ry + sz * 0.72);
            c.lineTo(rx - sz * 0.34, ry);
            c.closePath();
            c.fill();
        }
        // Subtle vertical floor reflection thread connecting floating rune to the ring
        c.globalAlpha = clamp(alpha * depthAlpha * 0.32 * runeLife);
        c.fillStyle = ramp[4];
        c.beginPath();
        c.moveTo(rx - 0.8 * scale, ry + sz);
        c.lineTo(rx + 0.8 * scale, ry + sz);
        c.lineTo(pos.x + 0.5 * scale, pos.y);
        c.lineTo(pos.x - 0.5 * scale, pos.y);
        c.closePath();
        c.fill();
        c.restore();
    }
    // 4. Twin accelerating bright white chase sparks racing around the circle perimeter (depth-split!)
    if (rev > 0.24 && (drawBack || drawFront)) {
        const chaseSpeed = (2.2 + t * 4.5) * TAU;
        for (let s = 0; s < 2; s++) {
            const baseA = chaseSpeed * 0.35 + s * Math.PI;
            const head = projectFloorOffset(x, y, Math.cos(baseA) * r * 1.02, Math.sin(baseA) * r * 1.02, aspect, camera, worldCenter);
            if (pass !== 'both' && (pass === 'back' ? !head.back : head.back)) continue;
            const tail = projectFloorOffset(x, y, Math.cos(baseA - 0.34) * r * 1.02, Math.sin(baseA - 0.34) * r * 1.02, aspect, camera, worldCenter);
            const sparkR = (head.back ? 2.1 : 3.1) * scale;
            c.save();
            c.globalAlpha = clamp(alpha * (head.back ? 0.65 : 0.98));
            c.strokeStyle = primary;
            c.lineWidth = sparkR * 1.35;
            c.lineCap = 'round';
            c.beginPath(); c.moveTo(tail.x, tail.y); c.lineTo(head.x, head.y); c.stroke();
            c.strokeStyle = '#ffffff';
            c.lineWidth = sparkR * 0.65;
            c.beginPath(); c.moveTo(mix(tail.x, head.x, 0.45), mix(tail.y, head.y, 0.45)); c.lineTo(head.x, head.y); c.stroke();
            c.fillStyle = '#ffffff';
            c.beginPath(); c.arc(head.x, head.y, sparkR, 0, TAU); c.fill();
            c.restore();
        }
    }
    c.restore();
}

// Silky painterly tapered energy wake ribbon (soft deep aura -> vivid elemental stream -> luminous core).
export function drawEnergyRibbon(c, points, {
    primary,
    light,
    dark = null,
    school = 'balance',
    headWidth = 14,
    alpha = 0.88,
    coreRatio = 0.36,
} = {}) {
    const n = points.length;
    if (n < 2 || alpha <= 0.005) return;
    const deep = dark || schoolDeep(school);
    const drawStrip = (widthFactor, color, stripAlpha) => {
        const leftX = new Array(n);
        const leftY = new Array(n);
        const rightX = new Array(n);
        const rightY = new Array(n);
        for (let i = 0; i < n; i++) {
            const frac = i / (n - 1);
            const prev = points[Math.max(0, i - 1)];
            const next = points[Math.min(n - 1, i + 1)];
            const dx = next.x - prev.x;
            const dy = next.y - prev.y;
            const len = Math.max(0.001, Math.hypot(dx, dy));
            const nx = -dy / len;
            const ny = dx / len;
            const taper = Math.pow(frac, 1.35) * (1 - Math.max(0, (frac - 0.88) / 0.12) * 0.35);
            const w = headWidth * widthFactor * taper * (points[i].scale ?? 1);
            leftX[i] = points[i].x + nx * w;
            leftY[i] = points[i].y + ny * w;
            rightX[i] = points[i].x - nx * w;
            rightY[i] = points[i].y - ny * w;
        }
        c.save();
        c.globalAlpha *= clamp(stripAlpha);
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(leftX[0], leftY[0]);
        for (let i = 1; i < n; i++) c.lineTo(leftX[i], leftY[i]);
        for (let i = n - 1; i >= 0; i--) c.lineTo(rightX[i], rightY[i]);
        c.closePath();
        c.fill();
        c.restore();
    };
    drawStrip(1.45, deep, alpha * 0.32);
    drawStrip(0.92, primary, alpha * 0.78);
    drawStrip(coreRatio, light, alpha * 0.96);
}

// Delicate 3D helical energy filaments orbiting a flying spell (fine glowing wisps, not heavy tubes).
export function drawHelicalFlightStrands(c, pointAt, flight, {
    palette,
    school = 'balance',
    radius = 18,
    scale = 1,
    alpha = 0.8,
    pass = 'both',
} = {}) {
    if (flight <= 0.04 || alpha <= 0.005) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const steps = 14;
    const span = Math.min(flight, 0.38);
    for (let strand = 0; strand < 2; strand++) {
        const phaseOff = strand * Math.PI;
        const segs = [];
        for (let i = 0; i <= steps; i++) {
            const frac = i / steps;
            const t = flight - span * (1 - frac);
            if (t < 0) continue;
            const pt = pointAt(t);
            const next = pointAt(Math.min(1, t + 0.02));
            const dx = next.x - pt.x, dy = next.y - pt.y;
            const len = Math.max(0.01, Math.hypot(dx, dy));
            const nx = -dy / len, ny = dx / len;
            const spin = t * 20 + phaseOff;
            const env = Math.sin(frac * Math.PI);
            const rad = radius * env * (pt.scale ?? 1);
            const depth = Math.cos(spin);
            const offset = Math.sin(spin) * rad;
            segs.push({ x: pt.x + nx * offset, y: pt.y + ny * offset, depth, frac });
        }
        if (segs.length < 2) continue;
        c.save();
        c.lineCap = 'round';
        c.lineJoin = 'round';
        for (let i = 0; i < segs.length - 1; i++) {
            const a = segs[i], b = segs[i + 1];
            const isFront = (a.depth + b.depth) * 0.5 >= 0;
            if ((pass === 'front' && !isFront) || (pass === 'back' && isFront)) continue;
            const w = Math.max(0.9, (isFront ? 3.2 : 1.9) * scale * b.frac);
            c.globalAlpha = clamp(alpha * (isFront ? 0.36 : 0.22) * b.frac);
            c.strokeStyle = deep;
            c.lineWidth = w * 2.1;
            c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
            c.globalAlpha = clamp(alpha * (isFront ? 0.92 : 0.45) * b.frac);
            c.strokeStyle = isFront ? (strand === 0 ? light : primary) : primary;
            c.lineWidth = w;
            c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
        }
        c.restore();
    }
}

// Painterly foreshortened double sonic-boom launch ring + scattered light flare as a spell fires.
export function drawLaunchMuzzleFlash(c, x, y, angle, progress, {
    palette,
    school = 'balance',
    radius = 40,
    scale = 1,
    seed = 7,
} = {}) {
    const t = clamp(progress);
    if (t <= 0 || t >= 1) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const pop = easeOutCubic(t);
    const fade = 1 - t;
    c.save();
    // Soft bloom + scattered launch light rays shooting outward from the wand/hand
    drawSoftGlow(c, x, y, radius * (0.52 + pop * 0.65), primary, fade * 0.62, 1);
    drawSoftGlow(c, x, y, radius * 0.44, light, fade * 0.85, 1);
    drawScatteredLightRays(c, x, y, radius * (0.85 + pop * 0.55), t, palette, {
        school,
        scale: scale * 0.88,
        seed: seed + 13,
        count: 10,
        alpha: fade * 0.92,
        anamorphic: true,
    });
    c.translate(x, y);
    c.rotate(angle);
    // Double foreshortened sonic-boom pressure rings perpendicular to the flight axis
    for (let ring = 0; ring < 2; ring++) {
        const rt = clamp(t * 1.18 - ring * 0.16);
        if (rt <= 0 || rt >= 1) continue;
        const rp = easeOutCubic(rt);
        const rf = 1 - rt;
        const rx = radius * (0.1 + rp * (0.2 - ring * 0.05));
        const ry = radius * (0.28 + rp * (0.68 - ring * 0.16));
        c.beginPath();
        c.ellipse(radius * (0.16 + ring * 0.16) * rp, 0, rx, ry, 0, 0, TAU);
        c.globalAlpha = rf * (ring === 0 ? 0.42 : 0.28);
        c.strokeStyle = deep;
        c.lineWidth = Math.max(1.4, (ring === 0 ? 6.2 : 4.2) * rf * scale);
        c.stroke();
        c.globalAlpha = rf * (ring === 0 ? 0.92 : 0.72);
        c.strokeStyle = ring === 0 ? primary : light;
        c.lineWidth = Math.max(1, (ring === 0 ? 3.0 : 1.9) * rf * scale);
        c.stroke();
        c.strokeStyle = '#ffffff';
        c.lineWidth = Math.max(0.7, 1.3 * rf * scale);
        c.stroke();
    }
    // Forward directional cone flash along launch vector
    if (t < 0.65) {
        const cf = 1 - t / 0.65;
        const coneLen = radius * (0.8 + pop * 1.05);
        const coneHalf = radius * (0.26 * cf);
        c.globalAlpha = cf * 0.55;
        c.fillStyle = primary;
        c.beginPath();
        c.moveTo(0, -coneHalf);
        c.lineTo(coneLen, 0);
        c.lineTo(0, coneHalf);
        c.closePath();
        c.fill();
        c.globalAlpha = cf * 0.85;
        c.fillStyle = light;
        c.beginPath();
        c.moveTo(0, -coneHalf * 0.45);
        c.lineTo(coneLen * 0.78, 0);
        c.lineTo(0, coneHalf * 0.45);
        c.closePath();
        c.fill();
    }
    c.restore();
}

// Soft painterly fallback orb/comet head (used only when a painterly school sheet isn't loaded yet).
export function drawSchoolProjectileHead(c, x, y, angle, size, {
    school = 'balance',
    palette,
    phase = 0,
    alpha = 1,
} = {}) {
    if (size <= 0.5 || alpha <= 0.005) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const pulse = 1 + Math.sin(phase * 24) * 0.08;
    c.save();
    c.globalAlpha *= clamp(alpha);
    drawSoftGlow(c, x, y, size * 2.1 * pulse, deep, 0.38, 1);
    drawSoftGlow(c, x, y, size * 1.45 * pulse, primary, 0.78, 1);
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = light;
    c.beginPath();
    c.ellipse(size * 0.15, 0, size * 0.72 * pulse, size * 0.46, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(size * 0.26, 0, size * 0.28, 0, TAU);
    c.fill();
    c.restore();
}

// Crisp, delicate electric plasma lightning (soft violet/cyan halo + fine jagged white-gold core — never thick cartoon noodles).
export function drawBranchingLightning(c, ax, ay, bx, by, {
    palette,
    school = 'storm',
    scale = 1,
    seed = 0,
    phase = 0,
    alpha = 1,
    branches = 4,
} = {}) {
    if (alpha <= 0.005) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const dx = bx - ax, dy = by - ay;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / dist, ny = dx / dist;
    const flicker = Math.floor(phase * 24);
    const segments = 14;
    const main = [];
    for (let i = 0; i <= segments; i++) {
        const f = i / segments;
        const env = Math.sin(f * Math.PI);
        const j1 = (hash01(seed * 31 + flicker * 19 + i * 7) - 0.5) * 2;
        const j2 = (hash01(seed * 53 + flicker * 11 + i * 13) - 0.5) * 0.6;
        const offset = (j1 + j2) * Math.min(28 * scale, dist * 0.13) * env;
        main.push([ax + dx * f + nx * offset, ay + dy * f + ny * offset]);
    }
    const strokeChain = (pts, color, width, op) => {
        c.save();
        c.globalAlpha *= clamp(op);
        c.strokeStyle = color;
        c.lineWidth = Math.max(0.7, width);
        c.lineJoin = 'round';
        c.lineCap = 'round';
        c.beginPath();
        for (let i = 0; i < pts.length; i++) {
            if (i === 0) c.moveTo(pts[i][0], pts[i][1]);
            else c.lineTo(pts[i][0], pts[i][1]);
        }
        c.stroke();
        c.restore();
    };
    c.save();
    c.globalAlpha *= clamp(alpha);
    // Soft translucent aura + razor-crisp electric core
    strokeChain(main, deep, 9.5 * scale, 0.30);
    strokeChain(main, primary, 4.8 * scale, 0.72);
    strokeChain(main, light, 2.2 * scale, 0.98);
    strokeChain(main, '#ffffff', 1.1 * scale, 1);
    for (let b = 0; b < branches; b++) {
        const idx = 2 + Math.floor(hash01(seed * 17 + flicker * 7 + b * 29) * (segments - 4));
        const origin = main[idx];
        const side = b % 2 === 0 ? 1 : -1;
        const branchLen = dist * (0.15 + hash01(seed + b * 41) * 0.16);
        const pts = [origin];
        for (let k = 1; k <= 4; k++) {
            const kf = k / 4;
            const spread = side * branchLen * kf * (0.5 + hash01(seed + b * 13 + k * 5) * 0.45);
            const forward = branchLen * kf * 0.62;
            const jx = (hash01(seed + flicker * 3 + b * 37 + k * 11) - 0.5) * 10 * scale;
            const jy = (hash01(seed + flicker * 5 + b * 23 + k * 17) - 0.5) * 10 * scale;
            pts.push([
                origin[0] + (dx / dist) * forward + nx * spread + jx,
                origin[1] + (dy / dist) * forward + ny * spread + jy,
            ]);
        }
        strokeChain(pts, deep, 4.2 * scale, 0.25);
        strokeChain(pts, primary, 2.0 * scale, 0.68);
        strokeChain(pts, '#ffffff', 0.9 * scale, 0.94);
    }
    c.restore();
}

// High-impact 3D perspective floor shockwave + white-hot Hero Flash dome + twin ground crescent shock fronts + scattered rays.
export function drawImpactShockwave(c, {
    x,
    y,
    groundY,
    radius,
    hit,
    palette,
    scale = 1,
    aspect = 0.46,
    school = 'balance',
    seed = 0,
    enchanted = false,
    camera = null,
    worldTarget = null,
    pass = 'both',
}) {
    const h = clamp(hit);
    if (h <= 0 || h >= 1) return;
    const [primary, light] = palette;
    const ramp = schoolRamp(school, enchanted);
    const deep = enchanted ? '#8a520a' : schoolDeep(school, palette);
    const coreColor = enchanted ? '#fff7be' : light;
    const ringColor = enchanted ? '#ffcf48' : primary;
    const expand = easeOutCubic(h);
    const fade = 1 - h;
    const drawBack = pass === 'both' || pass === 'back';
    const drawFront = pass === 'both' || pass === 'front';
    c.save();
    // 1. Soft watercolor ground crater/light pool on the 3D battle floor (back pass)
    if (drawBack) {
        drawSoftGlow(c, x, groundY, radius * (0.76 + expand * 1.08), deep, fade * 0.36, aspect);
        drawSoftGlow(c, x, groundY, radius * (0.62 + expand * 0.92), ringColor, fade * 0.52, aspect);
    }
    // 2. Smooth 3D floor-projected triple shockwave rings (split cleanly across back/front passes!)
    for (let ring = 0; ring < 3; ring++) {
        const rh = clamp(h * 1.24 - ring * 0.13);
        if (rh <= 0 || rh >= 1) continue;
        const rr = radius * (0.24 + easeOutCubic(rh) * (1.68 - ring * 0.28));
        const worldR = camera?.active && worldTarget ? rr / Math.max(0.5, camera.zoom || 1) : rr;
        const samples = floorRingSamples(x, groundY, worldR, 38, aspect, camera, worldTarget);
        if (!samples) continue;
        c.save();
        c.lineJoin = 'round';
        c.lineCap = 'round';
        if (traceRingPass(c, samples, pass, Math.PI)) {
            c.globalAlpha = (1 - rh) * (ring === 0 ? 0.42 : ring === 1 ? 0.30 : 0.22);
            c.strokeStyle = deep;
            c.lineWidth = Math.max(1.8, (1 - rh) * (10.5 - ring * 2.5) * scale);
            c.stroke();
            c.globalAlpha = (1 - rh) * (ring === 0 ? 0.96 : ring === 1 ? 0.8 : 0.65);
            c.strokeStyle = ring === 0 ? ringColor : coreColor;
            c.lineWidth = Math.max(1, (1 - rh) * (4.4 - ring * 1.0) * scale);
            c.stroke();
            if (ring < 2) {
                c.globalAlpha = (1 - rh) * (ring === 0 ? 0.98 : 0.72);
                c.strokeStyle = '#ffffff';
                c.lineWidth = Math.max(0.8, (1 - rh) * (1.7 - ring * 0.5) * scale);
                c.stroke();
            }
        }
        c.restore();
    }
    if (!drawFront) {
        c.restore();
        return;
    }
    // 3. Twin outward-racing ground crescent shock fronts (pixelfx ground-slam frontCrescent!)
    if (h < 0.62) {
        drawCrescentShockFronts(c, x, groundY, radius * 1.24, h / 0.62, [ringColor, coreColor, deep], {
            school,
            scale,
            aspect,
            alpha: 0.92,
        });
    }
    // 4. 2-Frame Incandescent White-Hot "Hero Impact" Dome (pixelfx big-explosion contact punch: hit 0..0.16)
    if (h < 0.16) {
        const hf = 1 - h / 0.16;
        const domeR = radius * (0.58 + easeOutCubic(h / 0.16) * 0.66);
        c.save();
        c.globalAlpha = hf * 0.78;
        c.fillStyle = ramp[4];
        c.beginPath();
        c.ellipse(x, y, domeR * 1.04, domeR * 0.84, 0, 0, TAU);
        c.fill();
        c.globalAlpha = hf * 0.96;
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.ellipse(x, y - domeR * 0.04, domeR * 0.78, domeR * 0.62, 0, 0, TAU);
        c.fill();
        c.restore();
    }
    // 5. Dramatic scattered volumetric light rays + anamorphic cinema lens flare on impact!
    if (h < 0.72) {
        drawScatteredLightRays(c, x, y, radius * (1.35 + expand * 0.65), h / 0.72, [ringColor, coreColor, deep], {
            school,
            scale: scale * 1.08,
            seed: seed + 53,
            count: 14,
            alpha: (1 - h / 0.72) * 0.96,
            anamorphic: true,
        });
    }
    // 6. Incandescent contact flash bloom at hit 0..0.38
    if (h < 0.38) {
        const f = 1 - h / 0.38;
        drawSoftGlow(c, x, y, radius * (0.72 + expand * 0.96), ringColor, f * 0.74, 1);
        drawSoftGlow(c, x, y, radius * (0.46 + expand * 0.62), '#ffffff', f * 0.94, 1);
    }
    // 7. Crisp tapered luminous impact speed streaks
    if (h < 0.64) {
        const rayT = h / 0.64;
        const rayAlpha = (1 - rayT) * 0.94;
        const rayCount = 14;
        c.save();
        c.globalAlpha *= rayAlpha;
        c.beginPath();
        for (let i = 0; i < rayCount; i++) {
            const ang = (i * TAU) / rayCount + hash01(seed + i * 13) * 0.28;
            const lenMul = 0.74 + hash01(seed + i * 29) * 0.58;
            const inner = radius * (0.2 + rayT * 0.66) * lenMul;
            const outer = inner + radius * (0.6 * (1 - rayT * 0.56)) * lenMul;
            const cs = Math.cos(ang), sn = Math.sin(ang);
            const halfW = (3.2 * (1 - rayT * 0.5)) * scale;
            const mx = x + cs * (inner + (outer - inner) * 0.3);
            const my = y + sn * (inner + (outer - inner) * 0.3) * 0.78;
            c.moveTo(x + cs * inner, y + sn * inner * 0.78);
            c.lineTo(mx - sn * halfW, my + cs * halfW);
            c.lineTo(x + cs * outer, y + sn * outer * 0.78);
            c.lineTo(mx + sn * halfW, my - cs * halfW);
            c.closePath();
        }
        c.fillStyle = coreColor;
        c.fill();
        c.restore();
    }
    c.restore();
}

// Painterly batched ballistic school burst particles (soft outer pigment + bright spark cores + subtle ash/depth).
export function drawSchoolBurstParticles(c, {
    x,
    y,
    groundY,
    radius,
    hit,
    school = 'balance',
    palette,
    scale = 1,
    seed = 0,
    count = 24,
    aspect = 0.46,
}) {
    const h = clamp(hit);
    if (h <= 0 || h >= 1) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const items = [];
    for (let i = 0; i < count; i++) {
        const r1 = hash01(seed * 17 + i * 19 + 3);
        const r2 = hash01(seed * 31 + i * 23 + 7);
        const r3 = hash01(seed * 43 + i * 37 + 11);
        const t = clamp(h * (1.06 + r3 * 0.32));
        if (t >= 1) continue;
        const ang = (i / count) * TAU + (r1 - 0.5) * 0.45;
        const speed = 0.48 + r2 * 0.96;
        const dist = radius * easeOutCubic(t) * (1.3 * speed);
        const px = x + Math.cos(ang) * dist;
        const lift = Math.sin(t * Math.PI) * radius * (0.48 + r1 * 0.58);
        const drop = t * t * radius * 0.56;
        const py = Math.min(groundY + 6 * scale, y + Math.sin(ang) * dist * (aspect + 0.16) - lift + drop);
        const sz = Math.max(1.1, (2.1 + r3 * 3.4) * scale * (1 - t * 0.65));
        items.push({ i, px, py, sz, ang, t });
    }
    if (!items.length) return;
    const traceShapes = (sizeMul, filterFn) => {
        c.beginPath();
        for (const it of items) {
            if (filterFn && !filterFn(it)) continue;
            const { px, py, ang, t } = it;
            const sz = it.sz * sizeMul;
            if (school === 'ice') {
                const spin = ang + t * 2.6, cs = Math.cos(spin), sn = Math.sin(spin);
                c.moveTo(px + cs * sz * 2.5, py + sn * sz * 2.5);
                c.lineTo(px - sn * sz * 0.8, py + cs * sz * 0.8);
                c.lineTo(px - cs * sz * 1.4, py - sn * sz * 1.4);
                c.lineTo(px + sn * sz * 0.8, py - cs * sz * 0.8);
                c.closePath();
            } else if (school === 'life') {
                const spin = ang + Math.sin(t * 9 + it.i) * 0.6, cs = Math.cos(spin), sn = Math.sin(spin);
                c.moveTo(px + cs * sz * 2.2, py + sn * sz * 2.2);
                c.lineTo(px - sn * sz * 0.9, py + cs * sz * 0.9);
                c.lineTo(px - cs * sz * 2.0, py - sn * sz * 2.0);
                c.lineTo(px + sn * sz * 0.9, py - cs * sz * 0.9);
                c.closePath();
            } else if (school === 'fire' || school === 'storm') {
                const vx = Math.cos(ang) * (1 - t * 0.5);
                const vy = Math.sin(ang) * (aspect + 0.16) - (0.6 - t * 1.2);
                const vlen = Math.max(0.01, Math.hypot(vx, vy));
                const ux = vx / vlen, uy = vy / vlen;
                const streak = sz * (school === 'storm' ? 3.5 : 2.8);
                c.moveTo(px + ux * streak, py + uy * streak);
                c.lineTo(px - uy * sz * 0.68, py + ux * sz * 0.68);
                c.lineTo(px - ux * streak * 0.8, py - uy * streak * 0.8);
                c.lineTo(px + uy * sz * 0.68, py - ux * sz * 0.68);
                c.closePath();
            } else {
                c.moveTo(px + sz, py);
                c.arc(px, py, sz, 0, TAU);
            }
        }
        c.fill();
    };
    c.save();
    // Soft deep aura halo + saturated pigment + bright highlight core
    c.globalAlpha = (1 - h) * 0.4;
    c.fillStyle = deep;
    traceShapes(1.62);
    c.globalAlpha = (1 - h) * 0.94;
    c.fillStyle = primary;
    traceShapes(1.08);
    c.globalAlpha = (1 - h);
    c.fillStyle = light;
    traceShapes(0.6, it => (it.i & 1) === 0);
    // Twinkling razor-sharp 4-point star glints (✦) bursting outward through the particle cloud!
    c.fillStyle = '#ffffff';
    c.globalAlpha = (1 - h) * 0.94;
    c.beginPath();
    for (let i = 0; i < items.length; i += 2) {
        const it = items[i];
        const twinkle = 0.42 + 0.58 * Math.abs(Math.sin(h * 15 + it.i * 1.9));
        const arm = it.sz * 2.4 * twinkle;
        const w = Math.max(0.55, arm * 0.17);
        c.moveTo(it.px - arm, it.py); c.lineTo(it.px, it.py - w); c.lineTo(it.px + arm, it.py); c.lineTo(it.px, it.py + w); c.closePath();
        c.moveTo(it.px, it.py - arm); c.lineTo(it.px + w, it.py); c.lineTo(it.px, it.py + arm); c.lineTo(it.px - w, it.py); c.closePath();
    }
    c.fill();
    c.restore();
}

// Painterly trailing elemental wake particles + sparkling 4-point star glints shed behind a moving projectile.
export function drawFlightWakeParticles(c, pointAt, flight, {
    school = 'balance',
    palette,
    scale = 1,
    seed = 0,
    count = 24,
    spread = 18,
} = {}) {
    if (flight <= 0.02) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const pts = [];
    for (let i = 0; i < count; i++) {
        const lag = (i + 0.5) / count;
        const t = flight - lag * 0.42;
        if (t <= 0) continue;
        const pt = pointAt(t);
        const r1 = hash01(seed * 13 + i * 29 + 5);
        const r2 = hash01(seed * 23 + i * 41 + 9);
        const ang = r1 * TAU + flight * (school === 'storm' ? 14 : 6.5);
        const rad = spread * scale * (0.25 + lag * 1.05) * (0.42 + r2 * 0.78) * (pt.scale ?? 1);
        const px = pt.x + Math.cos(ang) * rad;
        const py = pt.y + Math.sin(ang) * rad * 0.76 - lag * 14 * scale * (school === 'fire' ? 1.5 : 0.7);
        const sz = Math.max(1.1, (1.8 + r2 * 2.9) * scale * (1 - lag * 0.62) * (pt.scale ?? 1));
        pts.push({ i, px, py, sz, ang, lag });
    }
    if (!pts.length) return;
    const renderLayer = (mul, color, op, oddOnly = false) => {
        c.fillStyle = color;
        c.globalAlpha = op;
        c.beginPath();
        for (const p of pts) {
            if (oddOnly && (p.i & 1) === 0) continue;
            const s = p.sz * mul;
            if (school === 'ice' || school === 'storm' || school === 'life') {
                const cs = Math.cos(p.ang), sn = Math.sin(p.ang);
                c.moveTo(p.px + cs * s * 2.2, p.py + sn * s * 2.2);
                c.lineTo(p.px - sn * s * 0.75, p.py + cs * s * 0.75);
                c.lineTo(p.px - cs * s * 1.45, p.py - sn * s * 1.45);
                c.lineTo(p.px + sn * s * 0.75, p.py - cs * s * 0.75);
                c.closePath();
            } else {
                c.moveTo(p.px + s, p.py);
                c.arc(p.px, p.py, s, 0, TAU);
            }
        }
        c.fill();
    };
    c.save();
    renderLayer(1.55, deep, 0.36);
    renderLayer(1.05, primary, 0.92);
    renderLayer(0.58, light, 0.98, true);
    // Glittering 4-point star glints sparkling in the wake
    c.fillStyle = '#ffffff';
    c.globalAlpha = 0.92;
    c.beginPath();
    for (let i = 0; i < pts.length; i += 3) {
        const p = pts[i];
        const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(flight * 20 + i * 2.3));
        const arm = p.sz * 2.7 * twinkle;
        const w = Math.max(0.65, arm * 0.24);
        c.moveTo(p.px - arm, p.py); c.lineTo(p.px, p.py - w); c.lineTo(p.px + arm, p.py); c.lineTo(p.px, p.py + w); c.closePath();
        c.moveTo(p.px, p.py - arm); c.lineTo(p.px + w, p.py); c.lineTo(p.px, p.py + arm); c.lineTo(p.px - w, p.py); c.closePath();
    }
    c.fill();
    c.restore();
}

// Painterly 2.5D orbiting ribbon & luminous motes (back-depth dimmed, front-depth bright).
export function drawOrbiting3DRings(c, x, y, radius, p, palette, {
    aspect = 0.4,
    scale = 1,
    rings = 2,
    nodesPerRing = 6,
    alpha = 0.88,
    school = 'balance',
} = {}) {
    if (!(radius > 1) || alpha <= 0.005) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    c.save();
    c.globalAlpha *= clamp(alpha);
    for (let pass = 0; pass < 2; pass++) {
        const front = pass === 1;
        c.save();
        for (let rIdx = 0; rIdx < rings; rIdx++) {
            const rr = radius * (0.82 + rIdx * 0.22);
            const tilt = (rIdx - (rings - 1) / 2) * 0.26;
            const yOff = (rIdx - (rings - 1) / 2) * 14 * scale;
            const spin = p * TAU * (rIdx % 2 === 0 ? 1.4 : -1.1);
            c.save();
            c.translate(x, y + yOff);
            c.rotate(tilt);
            c.beginPath();
            c.ellipse(0, 0, rr, rr * aspect, 0, front ? 0 : Math.PI, front ? Math.PI : TAU);
            c.globalAlpha = clamp(alpha * (front ? 0.34 : 0.2));
            c.strokeStyle = deep;
            c.lineWidth = (front ? 5.2 : 3.4) * scale;
            c.stroke();
            c.globalAlpha = clamp(alpha * (front ? 0.94 : 0.45));
            c.strokeStyle = front ? light : primary;
            c.lineWidth = (front ? 2.0 : 1.3) * scale;
            c.stroke();
            c.fillStyle = front ? light : primary;
            c.beginPath();
            for (let i = 0; i < nodesPerRing; i++) {
                const a = (spin + (i * TAU) / nodesPerRing) % TAU;
                const normA = a < 0 ? a + TAU : a;
                if ((normA >= 0 && normA <= Math.PI) !== front) continue;
                const nx = Math.cos(normA) * rr, ny = Math.sin(normA) * rr * aspect;
                const nr = Math.max(1.1, (front ? 3.4 : 2.1) * scale);
                c.moveTo(nx + nr, ny); c.arc(nx, ny, nr, 0, TAU);
            }
            c.fill();
            c.restore();
        }
        c.restore();
    }
    c.restore();
}

// High-impact hit flash: school-reactive elemental hit-skin halo + scattered slash light rays + anamorphic flare + stretched hit sparks.
export function drawUnitHitFlash(c, x, y, progress, { scale = 1, color = null, accent = null, ink = null, school = 'balance' } = {}) {
    const q = clamp(progress);
    if (q >= 1) return;
    const ramp = schoolRamp(school);
    const hitColor = color || ramp[5];
    const hitAccent = accent || ramp[3];
    const hitInk = ink || ramp[1];
    const ease = easeOutCubic(q);
    const size = (22 + ease * 42) * scale;
    c.save();
    // 1. Brief school-reactive body rim tint (pixelfx act.js elemental hit skin)
    if (q < 0.36) {
        const f = 1 - q / 0.36;
        drawSoftGlow(c, x, y, size * 1.4, hitAccent, f * 0.68, 1.15);
        drawSoftGlow(c, x, y, size * 0.78, '#ffffff', f * 0.9, 1);
    }
    if (q < 0.68) {
        drawScatteredLightRays(c, x, y, size * 1.45, q / 0.68, [hitAccent, hitColor, hitInk], {
            school,
            scale: scale * 0.82,
            seed: Math.floor(x + y) & 1023,
            count: 8,
            alpha: (1 - q / 0.68) * 0.92,
            anamorphic: true,
        });
    }
    // 2. Expanding painterly ring
    c.beginPath();
    c.ellipse(x, y, size, size * 0.65, 0, 0, TAU);
    c.globalAlpha = (1 - q) * 0.38;
    c.strokeStyle = hitInk;
    c.lineWidth = Math.max(1.5, (1 - q) * 6.8 * scale);
    c.stroke();
    c.globalAlpha = (1 - q) * 0.94;
    c.strokeStyle = hitColor;
    c.lineWidth = Math.max(1, (1 - q) * 3.0 * scale);
    c.stroke();
    // 3. Crisp luminous 4-point cross flare + velocity-stretched directional hit sparks
    if (q < 0.72) {
        const f = 1 - q / 0.72;
        c.globalAlpha = f * 0.98;
        const arm = size * (0.78 + ease * 0.44);
        const thick = 3.6 * scale * f;
        c.beginPath();
        c.moveTo(x - arm, y); c.lineTo(x, y - thick); c.lineTo(x + arm, y); c.lineTo(x, y + thick); c.closePath();
        c.moveTo(x, y - arm * 0.78); c.lineTo(x + thick, y); c.lineTo(x, y + arm * 0.78); c.lineTo(x - thick, y); c.closePath();
        c.fillStyle = '#fffef4';
        c.fill();
        c.fillStyle = hitAccent;
        c.beginPath();
        for (let i = 0; i < 10; i++) {
            const ang = (i * TAU) / 10 + 0.35;
            const cs = Math.cos(ang), sn = Math.sin(ang);
            const d0 = size * (0.38 + ease * (0.78 + (i % 3) * 0.22));
            const len = (7 + (i % 3) * 4) * scale * f;
            const w = Math.max(0.9, 1.8 * scale * f);
            const sx = x + cs * d0, sy = y + sn * d0 * 0.74;
            const ex = sx + cs * len, ey = sy + sn * len * 0.74;
            c.moveTo(sx - sn * w, sy + cs * w);
            c.lineTo(ex, ey);
            c.lineTo(sx + sn * w, sy - cs * w);
            c.closePath();
        }
        c.fill();
    }
    c.restore();
}

// Volumetric scattered radial light beams (散射光线) + anamorphic cinema lens flare.
// Uses pure filled polygons (zero stroke/fillRect/drawImage) so it also works inside 0-pip quickAttack!
export function drawScatteredLightRays(c, x, y, radius, progress, palette, {
    school = 'balance',
    scale = 1,
    seed = 0,
    count = 14,
    alpha = 0.9,
    anamorphic = true,
} = {}) {
    const t = clamp(progress);
    if (!(radius > 2) || alpha <= 0.005 || t >= 1) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const pop = easeOutCubic(clamp(t * 2.4));
    const fade = (1 - t) * clamp(alpha);
    const rays = [];
    for (let i = 0; i < count; i++) {
        const r1 = hash01(seed * 19 + i * 31 + 3);
        const r2 = hash01(seed * 37 + i * 17 + 7);
        const ang = (i / count) * TAU + (r1 - 0.5) * (TAU / count) * 0.62 + t * 0.14;
        const len = radius * (0.72 + r2 * 1.15) * (0.45 + pop * 0.65);
        const halfSpread = (0.04 + r1 * 0.06) * (1 - t * 0.35);
        rays.push({ ang, len, halfSpread, major: (i & 1) === 0 });
    }
    const drawCones = (lenMul, spreadMul, color, op, majorOnly = false) => {
        if (op <= 0.005) return;
        c.fillStyle = color;
        c.globalAlpha = clamp(op);
        c.beginPath();
        for (const r of rays) {
            if (majorOnly && !r.major) continue;
            const len = r.len * lenMul;
            const a1 = r.ang - r.halfSpread * spreadMul;
            const a2 = r.ang + r.halfSpread * spreadMul;
            const tipX = x + Math.cos(r.ang) * len;
            const tipY = y + Math.sin(r.ang) * len * 0.86;
            const midR = len * 0.24;
            c.moveTo(x, y);
            c.lineTo(x + Math.cos(a1) * midR, y + Math.sin(a1) * midR * 0.86);
            c.lineTo(tipX, tipY);
            c.lineTo(x + Math.cos(a2) * midR, y + Math.sin(a2) * midR * 0.86);
            c.closePath();
        }
        c.fill();
    };
    c.save();
    // 1. Rich elemental outer glow shafts (reads vibrantly even over sunlit cream stone)
    drawCones(1.12, 1.85, deep, fade * 0.22);
    drawCones(1.0, 1.25, primary, fade * 0.52);
    // 2. Razor-sharp gleaming core shafts
    drawCones(0.84, 0.52, light, fade * 0.88);
    drawCones(0.68, 0.28, '#ffffff', fade * 0.94, true);
    // 3. Sleek horizontal anamorphic lens flare + 4-point centerpiece star
    if (anamorphic) {
        const span = radius * (1.2 + pop * 0.85);
        const thick = Math.max(1.5, (5.8 * (1 - t * 0.5)) * scale);
        c.globalAlpha = fade * 0.55;
        c.fillStyle = primary;
        c.beginPath();
        c.moveTo(x - span, y); c.lineTo(x, y - thick * 1.9); c.lineTo(x + span, y); c.lineTo(x, y + thick * 1.9); c.closePath();
        c.fill();
        c.globalAlpha = fade * 0.96;
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.moveTo(x - span * 0.82, y); c.lineTo(x, y - thick * 0.65); c.lineTo(x + span * 0.82, y); c.lineTo(x, y + thick * 0.65); c.closePath();
        c.moveTo(x, y - radius * 0.68 * (0.5 + pop * 0.5)); c.lineTo(x + thick * 0.72, y); c.lineTo(x, y + radius * 0.68 * (0.5 + pop * 0.5)); c.lineTo(x - thick * 0.72, y); c.closePath();
        c.fill();
    }
    c.restore();
}

// 3D floor-projected jagged branching ground cracks / fissures (地裂特效).
// Renders charred stone crevices with incandescent elemental magma/frost/plasma veins using pure filled polygons
// (works inside both painterly/procedural impacts AND 0-pip quickAttack without stroke/fillRect/drawImage!).
export function drawGroundCracks(c, x, y, radius, progress, palette, {
    school = 'balance',
    scale = 1,
    aspect = 0.46,
    seed = 0,
    alpha = 1,
    fissures = 8,
    camera = null,
    worldTarget = null,
} = {}) {
    const h = clamp(progress);
    if (!(radius > 4) || h <= 0 || h >= 1 || alpha <= 0.005) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const crackGrow = easeOutCubic(clamp(h / 0.22));
    const fade = (1 - smoothstep((h - 0.56) / 0.44)) * clamp(alpha);
    const heat = 1 - smoothstep(h / 0.75);
    const stoneDark = school === 'ice' ? '#0e2845' : school === 'death' ? '#170c26' : school === 'life' ? '#132a1b' : '#241510';
    const worldScale = camera?.active && worldTarget ? 1 / Math.max(0.45, camera.zoom || 1) : 1;

    const toFloor = (dx, dy) => {
        if (camera?.active && worldTarget) {
            const p = projectBattlePoint(camera, {
                x: worldTarget.x + dx * worldScale,
                y: worldTarget.y + dy * worldScale * GROUND_ASPECT,
            }, 0);
            if (p.visible !== false && Number.isFinite(p.x) && Number.isFinite(p.y)) return [p.x, p.y];
        }
        return [x + dx, y + dy * aspect];
    };

    // Build deterministic organic zigzag fracture chains with cumulative kinks & sharp forked veins
    const chains = [];
    for (let i = 0; i < fissures; i++) {
        const rAng = hash01(seed * 29 + i * 13 + 5);
        const rLen = hash01(seed * 41 + i * 23 + 9);
        const baseAng = (i / fissures) * TAU + (rAng - 0.5) * (TAU / fissures) * 0.72;
        const maxLen = radius * (0.58 + rLen * 0.96) * crackGrow;
        const segs = 7;
        const pts = [];
        let ang = baseAng;
        let curX = Math.cos(baseAng) * radius * (0.04 + rAng * 0.08);
        let curY = Math.sin(baseAng) * radius * (0.04 + rAng * 0.08);
        pts.push(toFloor(curX, curY));
        for (let s = 1; s <= segs; s++) {
            const zigSign = ((s + i) & 1) === 0 ? 1 : -1;
            const kink = zigSign * (0.24 + hash01(seed * 17 + i * 47 + s * 11) * 0.44);
            ang = baseAng + kink * (s < 6 ? 1 : 0.6);
            const stepLen = (maxLen / segs) * (0.72 + hash01(seed * 31 + i * 19 + s * 7) * 0.56);
            curX += Math.cos(ang) * stepLen;
            curY += Math.sin(ang) * stepLen;
            pts.push(toFloor(curX, curY));
            // Organic forked hairline cracks splitting off at segments 2 & 4
            if ((s === 2 || s === 4) && hash01(seed * 13 + i * 31 + s * 7) > 0.3) {
                const bSign = ((i + s) & 1) === 0 ? 1 : -1;
                const bAng = ang + bSign * (0.52 + hash01(seed + i * 19 + s * 3) * 0.46);
                const bLen = maxLen * (s === 2 ? 0.44 : 0.28);
                const b1 = toFloor(curX + Math.cos(bAng) * bLen * 0.48, curY + Math.sin(bAng) * bLen * 0.48);
                const b2 = toFloor(curX + Math.cos(bAng - bSign * 0.28) * bLen, curY + Math.sin(bAng - bSign * 0.28) * bLen);
                chains.push({ pts: [pts[s], b1, b2], width: Math.max(0.9, (s === 2 ? 2.3 : 1.5) * scale) });
            }
        }
        chains.push({ pts, width: Math.max(1.4, (3.2 + hash01(seed + i * 7) * 2.0) * scale) });
    }

    const fillCracks = (widthMul, color, op, trimEnd = 1) => {
        if (op <= 0.005) return;
        c.fillStyle = color;
        c.globalAlpha = clamp(op);
        c.beginPath();
        for (const ch of chains) {
            const pts = ch.pts;
            const lastIdx = Math.max(1, Math.min(pts.length - 1, Math.ceil((pts.length - 1) * trimEnd)));
            const left = [], right = [];
            for (let k = 0; k <= lastIdx; k++) {
                const frac = k / lastIdx;
                const p0 = pts[Math.max(0, k - 1)], p1 = pts[Math.min(lastIdx, k + 1)];
                const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
                const len = Math.max(0.01, Math.hypot(dx, dy));
                const nx = -dy / len, ny = dx / len;
                const w = ch.width * widthMul * Math.pow(1 - frac * 0.94, 0.85);
                left.push([pts[k][0] + nx * w, pts[k][1] + ny * w]);
                right.push([pts[k][0] - nx * w, pts[k][1] - ny * w]);
            }
            c.moveTo(left[0][0], left[0][1]);
            for (let k = 1; k < left.length; k++) c.lineTo(left[k][0], left[k][1]);
            for (let k = right.length - 1; k >= 0; k--) c.lineTo(right[k][0], right[k][1]);
            c.closePath();
        }
        c.fill();
    };

    c.save();
    // 1. Soft charred/frosted impact scorch + recessed central fissure pit + raised broken-stone crater rim lip
    drawSoftGlow(c, x, y, radius * 0.64 * crackGrow, stoneDark, fade * 0.42, aspect);
    c.globalAlpha = fade * 0.52;
    c.fillStyle = stoneDark;
    c.beginPath();
    c.ellipse(x, y, radius * 0.25 * crackGrow, radius * 0.25 * aspect * crackGrow, 0, 0, TAU);
    c.fill();
    // Raised crater rim rubble chunks lit from inside (pixelfx ground-slam crater lip!)
    const rimLit = school === 'ice' ? '#a6ebff' : school === 'death' ? '#9163c4' : school === 'life' ? '#8de07a' : '#d1b58b';
    c.globalAlpha = fade * 0.78;
    c.fillStyle = stoneDark;
    c.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + hash01(seed + i * 11) * 0.25;
        const rr = radius * (0.26 + hash01(seed + i * 19) * 0.08) * crackGrow;
        const [rx, ry] = toFloor(Math.cos(a) * rr, Math.sin(a) * rr);
        const rw = (3.4 + hash01(seed + i * 7) * 3.2) * scale;
        c.moveTo(rx + rw, ry);
        c.ellipse(rx, ry, rw, rw * aspect * 1.15, a, 0, TAU);
    }
    c.fill();
    c.globalAlpha = fade * (0.42 + heat * 0.45);
    c.fillStyle = heat > 0.35 ? light : rimLit;
    c.beginPath();
    for (let i = 0; i < 10; i += 2) {
        const a = (i / 10) * TAU + hash01(seed + i * 11) * 0.25;
        const rr = radius * (0.24 + hash01(seed + i * 19) * 0.06) * crackGrow;
        const [rx, ry] = toFloor(Math.cos(a) * rr, Math.sin(a) * rr);
        const rw = (1.9 + hash01(seed + i * 7) * 1.8) * scale;
        c.moveTo(rx + rw, ry - 0.8 * scale);
        c.ellipse(rx, ry - 0.8 * scale, rw, rw * aspect, a, 0, TAU);
    }
    c.fill();
    // 2. Deep dark fractured stone crevices carved into the sunlit disk
    fillCracks(1.32, stoneDark, fade * 0.85, 1);
    // 3. Outer elemental glow bleeding from the fissures
    fillCracks(0.96, deep, fade * 0.58, 0.94);
    // 4. Vivid molten / glacial / storm / emerald fissure veins
    fillCracks(0.58, primary, fade * (0.76 + heat * 0.24), 0.88);
    // 5. Incandescent white-hot inner core + flickering hot crack embers trapped along fracture vertices!
    if (heat > 0.04) {
        fillCracks(0.28, light, fade * heat * 0.98, 0.7);
        c.globalAlpha = fade * heat * 0.82;
        c.fillStyle = light;
        c.beginPath();
        c.ellipse(x, y, radius * 0.14 * crackGrow, radius * 0.14 * aspect * crackGrow, 0, 0, TAU);
        c.fill();
    }
    if (h < 0.86) {
        c.fillStyle = '#ffffff';
        c.globalAlpha = fade * (1 - h * 0.65) * 0.92;
        c.beginPath();
        for (let ci = 0; ci < chains.length; ci++) {
            const pts = chains[ci].pts;
            if (pts.length < 4) continue;
            const k = 1 + ((ci + Math.floor(h * 14)) % (pts.length - 2));
            const pulse = Math.sin(h * 26 + ci * 2.7);
            if (pulse <= 0.1) continue;
            const er = Math.max(0.9, (1.2 + pulse * 1.4) * scale);
            const [ex, ey] = pts[k];
            c.moveTo(ex + er, ey);
            c.arc(ex, ey, er, 0, TAU);
        }
        c.fill();
    }
    c.restore();
}

// Spinning 3D-ballistic shattered stone / crystal / ember debris chunks erupting from ground cracks (地裂碎石飞溅).
export function drawImpactDebris(c, x, y, groundY, radius, hit, palette, {
    school = 'balance',
    scale = 1,
    aspect = 0.46,
    seed = 0,
    count = 14,
    alpha = 1,
} = {}) {
    const h = clamp(hit);
    if (h <= 0 || h >= 1 || alpha <= 0.005) return;
    const [primary, light] = palette;
    const rockDark = school === 'ice' ? '#246fb8' : school === 'death' ? '#2d1a47' : school === 'life' ? '#2c5c3b' : '#4a382c';
    const rockLit = school === 'ice' ? '#a6ecff' : school === 'death' ? '#7a52a8' : school === 'life' ? '#7cd16f' : '#9c8068';
    const chunks = [];
    for (let i = 0; i < count; i++) {
        const r1 = hash01(seed * 23 + i * 31 + 7);
        const r2 = hash01(seed * 41 + i * 19 + 11);
        const r3 = hash01(seed * 53 + i * 13 + 3);
        const t = clamp(h * (1.02 + r3 * 0.22));
        if (t >= 1) continue;
        const ang = (i / count) * TAU + (r1 - 0.5) * 0.55;
        const dist = radius * (0.28 + r2 * 1.18) * easeOutCubic(t);
        const gx = x + Math.cos(ang) * dist;
        const gy = groundY + Math.sin(ang) * dist * aspect;
        // Parabolic launch + small second bounce on the stone floor!
        const peak = radius * (0.45 + r1 * 0.95);
        const rawArc = t < 0.72
            ? Math.sin((t / 0.72) * Math.PI) * peak
            : Math.sin(((t - 0.72) / 0.28) * Math.PI) * peak * 0.24;
        const py = gy - rawArc;
        const sz = (2.1 + r3 * 3.3) * scale * (1 - Math.max(0, t - 0.65) * 1.6);
        const rot = r1 * TAU + t * (5 + r2 * 7) * ((i & 1) === 0 ? 1 : -1);
        chunks.push({ gx, gy, px: gx, py, sz, rot, alt: clamp(rawArc / Math.max(1, peak)), litEdge: r2 > 0.35 });
    }
    if (!chunks.length) return;
    const fade = (1 - smoothstep((h - 0.68) / 0.32)) * clamp(alpha);
    c.save();
    // 1. Batched soft ground shadows beneath airborne debris
    c.fillStyle = 'rgba(18, 22, 30, 0.5)';
    c.globalAlpha = fade * 0.45;
    c.beginPath();
    for (const ch of chunks) {
        const sr = ch.sz * (1.05 - ch.alt * 0.38);
        c.moveTo(ch.gx + sr, ch.gy);
        c.ellipse(ch.gx, ch.gy, sr, sr * aspect, 0, 0, TAU);
    }
    c.fill();
    // 2. Batched dark stone / crystal chunk silhouettes (irregular 5-vertex shards)
    const tracePolys = (sizeMul, offX, offY, filterFn) => {
        c.beginPath();
        for (let idx = 0; idx < chunks.length; idx++) {
            const ch = chunks[idx];
            if (filterFn && !filterFn(ch, idx)) continue;
            const s = ch.sz * sizeMul;
            for (let v = 0; v < 5; v++) {
                const a = ch.rot + (v * TAU) / 5;
                const rad = s * (v % 2 === 0 ? 1.12 : 0.74);
                const vx = ch.px + offX + Math.cos(a) * rad;
                const vy = ch.py + offY + Math.sin(a) * rad * 0.85;
                if (v === 0) c.moveTo(vx, vy); else c.lineTo(vx, vy);
            }
            c.closePath();
        }
        c.fill();
    };
    c.globalAlpha = fade * 0.94;
    c.fillStyle = rockDark;
    tracePolys(1.0, 0, 0);
    // 3. Lit upper-left bevel facet for 3D solidity
    c.globalAlpha = fade * 0.86;
    c.fillStyle = rockLit;
    tracePolys(0.62, -1.1 * scale, -1.2 * scale);
    // 4. Glowing hot elemental highlight edge on energized fragments
    c.globalAlpha = fade * (1 - h * 0.5) * 0.9;
    c.fillStyle = primary;
    tracePolys(0.45, 0.6 * scale, 0.5 * scale, ch => ch.litEdge);
    c.globalAlpha = fade * (1 - h * 0.65) * 0.88;
    c.fillStyle = light;
    tracePolys(0.24, 0, 0, (ch, idx) => ch.litEdge && (idx & 1) === 0);
    c.restore();
}

// Batched twinkling 4-point star glints (✦) & shimmering light motes around a cast, aura, or impact.
export function drawSparkleField(c, x, y, radius, phase, palette, {
    school = 'balance',
    scale = 1,
    aspect = 0.72,
    seed = 0,
    count = 18,
    alpha = 0.9,
    rise = 28,
} = {}) {
    if (!(radius > 2) || alpha <= 0.005) return;
    const [primary, light] = palette;
    const items = [];
    for (let i = 0; i < count; i++) {
        const r1 = hash01(seed * 17 + i * 29 + 3);
        const r2 = hash01(seed * 31 + i * 43 + 7);
        const r3 = hash01(seed * 53 + i * 19 + 11);
        const cycle = (phase * (0.9 + r3 * 0.7) + r1) % 1;
        const twinkle = Math.sin(cycle * Math.PI);
        if (twinkle <= 0.06) continue;
        const ang = r2 * TAU + phase * (school === 'storm' ? 4.2 : 1.6);
        const dist = radius * (0.22 + r3 * 0.95);
        const px = x + Math.cos(ang) * dist;
        const py = y + Math.sin(ang) * dist * aspect - cycle * rise * scale;
        const arm = (2.8 + r1 * 5.6) * scale * twinkle;
        items.push({ px, py, arm, bright: (i & 1) === 0 });
    }
    if (!items.length) return;
    const traceStars = (mul, filterFn) => {
        c.beginPath();
        for (const it of items) {
            if (filterFn && !filterFn(it)) continue;
            const a = it.arm * mul;
            const w = Math.max(0.55, a * 0.17);
            c.moveTo(it.px - a, it.py); c.lineTo(it.px, it.py - w); c.lineTo(it.px + a, it.py); c.lineTo(it.px, it.py + w); c.closePath();
            c.moveTo(it.px, it.py - a); c.lineTo(it.px + w, it.py); c.lineTo(it.px, it.py + a); c.lineTo(it.px - w, it.py); c.closePath();
        }
        c.fill();
    };
    c.save();
    c.globalAlpha = clamp(alpha * 0.56);
    c.fillStyle = primary;
    traceStars(1.45);
    c.globalAlpha = clamp(alpha * 0.96);
    c.fillStyle = light;
    traceStars(0.95);
    c.globalAlpha = clamp(alpha);
    c.fillStyle = '#ffffff';
    traceStars(0.58, it => it.bright);
    c.restore();
}

// Glowing elemental ground wake (地面炽痕/冰霜径/电弧焦痕/花瓣径) racing across the 3D battle disk beneath a flying spell.
export function drawGroundElementalTrail(c, pointAt, flight, palette, {
    school = 'balance',
    scale = 1,
    aspect = 0.46,
    seed = 0,
    alpha = 0.85,
} = {}) {
    if (flight <= 0.04 || alpha <= 0.005) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const groundPts = [];
    for (let k = 10; k >= 0; k--) {
        const t = flight - k * 0.046;
        if (t < 0) continue;
        const pt = pointAt(t);
        groundPts.push({ x: pt.groundX, y: pt.groundY, scale: pt.groundScale || 1 });
    }
    if (groundPts.length < 2) return;
    c.save();
    // 1. Soft scorched/frosted/energized ground ribbon along the 3D stone disk
    drawEnergyRibbon(c, groundPts, {
        primary,
        light,
        dark: deep,
        school,
        headWidth: 16 * scale,
        alpha: alpha * 0.44,
        coreRatio: 0.3,
    });
    // 2. School-distinct glowing floor marks (scorched embers / ice shards / lightning sparks / blooming petals)
    c.fillStyle = primary;
    c.globalAlpha = clamp(alpha * 0.72);
    c.beginPath();
    for (let i = 1; i < groundPts.length; i++) {
        const pt = groundPts[i];
        const frac = i / groundPts.length;
        const r1 = hash01(seed * 19 + i * 23);
        const ox = (r1 - 0.5) * 26 * scale * pt.scale;
        const oy = (hash01(seed * 31 + i * 17) - 0.5) * 18 * scale * aspect * pt.scale;
        const px = pt.x + ox, py = pt.y + oy;
        const s = (2.4 + r1 * 3.8) * scale * frac * pt.scale;
        if (school === 'ice' || school === 'storm') {
            c.moveTo(px - s * 1.9, py); c.lineTo(px, py - s * 0.85); c.lineTo(px + s * 1.9, py); c.lineTo(px, py + s * 0.85); c.closePath();
        } else {
            c.moveTo(px + s, py); c.ellipse(px, py, s * 1.3, s * aspect * 1.3, r1 * 2, 0, TAU);
        }
    }
    c.fill();
    c.fillStyle = light;
    c.globalAlpha = clamp(alpha * 0.88);
    c.beginPath();
    for (let i = 2; i < groundPts.length; i += 2) {
        const pt = groundPts[i];
        const s = 3.2 * scale * (i / groundPts.length) * pt.scale;
        c.moveTo(pt.x - s * 1.8, pt.y); c.lineTo(pt.x, pt.y - s * 0.45); c.lineTo(pt.x + s * 1.8, pt.y); c.lineTo(pt.x, pt.y + s * 0.45); c.closePath();
    }
    c.fill();
    c.restore();
}

// Volumetric sky-pillar / ascending god-rays column (冲天光柱 / 聚能光柱 / 圣光降临) with ascending spiral light ribbons.
export function drawCastLightPillar(c, x, groundY, radius, progress, palette, {
    school = 'balance',
    scale = 1,
    aspect = 0.46,
    alpha = 0.78,
    height = 240,
    ribbons = 2,
} = {}) {
    const p = clamp(progress);
    if (!(radius > 2) || alpha <= 0.005 || p <= 0 || p >= 1) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const env = Math.sin(p * Math.PI);
    const colH = height * scale * (0.7 + env * 0.4);
    const halfW = radius * (0.58 + (1 - env) * 0.16);
    c.save();
    // 1. Wide outer elemental light shaft + bright inner core beam
    const gradOuter = c.createLinearGradient?.(x, groundY, x, groundY - colH);
    if (gradOuter?.addColorStop) {
        gradOuter.addColorStop(0, primary + 'aa');
        gradOuter.addColorStop(0.45, primary + '44');
        gradOuter.addColorStop(1, primary + '00');
        c.fillStyle = gradOuter;
    } else {
        c.fillStyle = primary;
    }
    c.globalAlpha = clamp(alpha * env * 0.55);
    c.beginPath();
    c.moveTo(x - halfW, groundY);
    c.lineTo(x - halfW * 1.38, groundY - colH);
    c.lineTo(x + halfW * 1.38, groundY - colH);
    c.lineTo(x + halfW, groundY);
    c.closePath();
    c.fill();

    const gradCore = c.createLinearGradient?.(x, groundY, x, groundY - colH * 0.92);
    if (gradCore?.addColorStop) {
        gradCore.addColorStop(0, light + 'ee');
        gradCore.addColorStop(0.55, light + '66');
        gradCore.addColorStop(1, light + '00');
        c.fillStyle = gradCore;
    } else {
        c.fillStyle = light;
    }
    c.globalAlpha = clamp(alpha * env * 0.72);
    c.beginPath();
    c.moveTo(x - halfW * 0.46, groundY);
    c.lineTo(x - halfW * 0.65, groundY - colH * 0.92);
    c.lineTo(x + halfW * 0.65, groundY - colH * 0.92);
    c.lineTo(x + halfW * 0.46, groundY);
    c.closePath();
    c.fill();

    // 2. Diagonal scattered god-ray streaks fanning upward with smooth feathered top fade (zero hard cutoff!)
    const gradRays = c.createLinearGradient?.(x, groundY, x, groundY - colH);
    if (gradRays?.addColorStop) {
        gradRays.addColorStop(0, light + 'cc');
        gradRays.addColorStop(0.38, primary + '72');
        gradRays.addColorStop(0.76, light + '1e');
        gradRays.addColorStop(1, light + '00');
        c.fillStyle = gradRays;
    } else {
        c.fillStyle = light;
    }
    c.globalAlpha = clamp(alpha * env * 0.62);
    c.beginPath();
    for (let i = -2; i <= 2; i++) {
        if (i === 0) continue;
        const bx = x + i * halfW * 0.34;
        const tx = x + i * halfW * 1.04;
        const rayH = colH * (0.78 + (Math.abs(i) === 1 ? 0.22 : 0));
        const bw = (3.2 + (Math.abs(i) === 1 ? 1.8 : 0)) * scale;
        c.moveTo(bx - bw, groundY);
        c.lineTo(tx - bw * 2.4, groundY - rayH);
        c.lineTo(tx + bw * 2.4, groundY - rayH);
        c.lineTo(bx + bw, groundY);
        c.closePath();
    }
    c.fill();

    // 3. Ascending translucent spiral energy ribbons climbing the pillar
    for (let b = 0; b < ribbons; b++) {
        const pts = [];
        for (let k = 0; k <= 14; k++) {
            const frac = k / 14;
            const ang = frac * TAU * 1.35 + p * 9 + (b * TAU) / ribbons;
            const rr = radius * (0.76 - frac * 0.16);
            pts.push({
                x: x + Math.cos(ang) * rr,
                y: groundY - frac * colH * 0.82 + Math.sin(ang) * rr * aspect * 0.45,
                scale: 0.7 + (Math.sin(ang) + 1) * 0.25,
            });
        }
        drawEnergyRibbon(c, pts, {
            primary,
            light,
            dark: deep,
            school,
            headWidth: 5.5 * scale,
            alpha: alpha * env * 0.74,
            coreRatio: 0.42,
        });
    }
    c.restore();
}

// Twin outward-racing ground crescent shock fronts (pixelfx ground-slam frontCrescent).
// Pure filled curved blades (zero stroke/fillRect/drawImage) that lean outward as they race left & right!
export function drawCrescentShockFronts(c, x, groundY, radius, progress, palette, {
    school = 'balance',
    scale = 1,
    aspect = 0.46,
    alpha = 0.9,
} = {}) {
    const t = clamp(progress);
    if (!(radius > 3) || t <= 0 || t >= 1 || alpha <= 0.005) return;
    const [primary, light] = palette;
    const deep = schoolDeep(school, palette);
    const travel = easeOutCubic(t);
    const fade = (1 - smoothstep((t - 0.38) / 0.62)) * clamp(alpha);
    const h = radius * (0.34 + (1 - t) * 0.36);
    const dist = radius * (0.24 + travel * 1.18);
    const thick = radius * (0.14 + (1 - t) * 0.14);
    const drawPair = (thickMul, color, op, xShift = 0) => {
        if (op <= 0.005) return;
        c.fillStyle = color;
        c.globalAlpha = clamp(op);
        c.beginPath();
        for (const side of [-1, 1]) {
            const baseX = x + side * (dist + xShift * scale);
            const tipX = baseX + side * (thick * 0.62 * thickMul);
            const backX = baseX - side * (thick * thickMul);
            const topY = groundY - h * 0.92;
            const midY = groundY - h * 0.44;
            const botY = groundY + radius * 0.08 * aspect;
            // Forward-leaning crescent silhouette hugging the floor
            c.moveTo(baseX - side * thick * 0.15, botY);
            c.quadraticCurveTo(tipX, midY, baseX - side * thick * 0.25, topY);
            c.quadraticCurveTo(backX, midY, baseX - side * thick * 0.42, botY);
            c.closePath();
        }
        c.fill();
    };
    c.save();
    drawPair(1.38, deep, fade * 0.36, -2);
    drawPair(1.0, primary, fade * 0.78, 0);
    drawPair(0.54, light, fade * 0.92, 2.2);
    drawPair(0.28, '#ffffff', fade * 0.96, 3.6);
    c.restore();
}

// Volumetric 3-disc rim-lit smoke plumes & rolling ground dust waves (pixelfx sim.js P.SMOKE + big-explosion/ground-slam).
// Pure batched arc() geometry (only 3 fill() calls total!) — adds crisp 3D solidity over bright arenas!
export function drawVolumetricSmokePlume(c, x, groundY, radius, progress, palette, {
    school = 'balance',
    scale = 1,
    aspect = 0.46,
    seed = 0,
    count = 12,
    alpha = 0.82,
    mode = 'plume',
} = {}) {
    const h = clamp(progress);
    if (!(radius > 3) || h <= 0 || h >= 1 || alpha <= 0.005) return;
    const ramp = schoolRamp(school);
    const isDust = mode === 'dust';
    const colors = isDust ? DUST_RAMP : SMOKE_RAMP;
    const warmEdge = !isDust && (school === 'fire' || school === 'balance') && h < 0.46;
    const rimColor = isDust
        ? colors.rim
        : (warmEdge ? (palette?.[1] || colors.hotRim) : (school === 'ice' ? '#ddf8ff' : school === 'death' ? '#d8b4fe' : colors.rim));
    const bodyColor = isDust ? colors.body : (school === 'ice' ? '#7aa4c8' : school === 'death' ? '#3a2452' : colors.body);
    const shadowColor = isDust ? colors.shadow : (school === 'ice' ? '#2c4c70' : school === 'death' ? '#1a0c2e' : colors.shadow);
    const puffs = [];
    for (let i = 0; i < count; i++) {
        const r1 = hash01(seed * 19 + i * 29 + 5);
        const r2 = hash01(seed * 37 + i * 17 + 11);
        const r3 = hash01(seed * 53 + i * 13 + 3);
        const life = clamp((h - r3 * 0.14) / 0.86);
        if (life <= 0 || life >= 1) continue;
        const grow = easeOutCubic(clamp(life / 0.28));
        const fadeOut = 1 - smoothstep((life - 0.46) / 0.54);
        const rad = Math.max(2 * scale, radius * (isDust ? 0.18 + r2 * 0.16 : 0.22 + r2 * 0.2) * (0.55 + grow * 0.72) * (0.7 + fadeOut * 0.3));
        let px, py;
        if (isDust) {
            const side = (i & 1) === 0 ? 1 : -1;
            const spread = radius * (0.3 + easeOutCubic(life) * (0.72 + r1 * 0.68));
            px = x + side * spread;
            const curlUp = Math.pow(life, 1.35) * radius * (0.28 + r2 * 0.26);
            py = groundY + (r3 - 0.5) * radius * aspect * 0.48 - curlUp - rad * 0.32;
        } else {
            const ang = (i / count) * TAU + (r1 - 0.5) * 0.5;
            const spread = radius * (0.16 + easeOutCubic(life) * (0.58 + r2 * 0.54));
            px = x + Math.cos(ang) * spread;
            const rise = easeOutCubic(life) * radius * (0.76 + r1 * 0.72);
            py = groundY + Math.sin(ang) * spread * aspect * 0.5 - rise - rad * 0.2;
        }
        puffs.push({ px, py, rad, op: fadeOut });
    }
    if (!puffs.length) return;
    const env = (1 - smoothstep((h - 0.58) / 0.42)) * clamp(alpha);
    c.save();
    // Layer 1: Soft translucent smoke/dust body
    c.fillStyle = bodyColor;
    c.globalAlpha = clamp(env * (isDust ? 0.52 : 0.48));
    c.beginPath();
    for (const p of puffs) {
        c.moveTo(p.px + p.rad, p.py);
        c.arc(p.px, p.py, p.rad, 0, TAU);
    }
    c.fill();
    // Layer 2: Denser bottom-right shadow core for 3D volumetric form
    c.fillStyle = shadowColor;
    c.globalAlpha = clamp(env * (isDust ? 0.44 : 0.5));
    c.beginPath();
    for (const p of puffs) {
        const sr = p.rad * 0.76;
        const sx = p.px + p.rad * 0.16, sy = p.py + p.rad * 0.2;
        c.moveTo(sx + sr, sy);
        c.arc(sx, sy, sr, 0, TAU);
    }
    c.fill();
    // Layer 3: Bright top-left sunlit/fire-lit rim cap (pixelfx 3-disc signature!)
    c.fillStyle = warmEdge ? ramp[4] : rimColor;
    c.globalAlpha = clamp(env * (warmEdge ? 0.64 : 0.56));
    c.beginPath();
    for (const p of puffs) {
        const rr = p.rad * 0.56;
        const rx = p.px - p.rad * 0.22, ry = p.py - p.rad * 0.24;
        c.moveTo(rx + rr, ry);
        c.arc(rx, ry, rr, 0, TAU);
    }
    c.fill();
    c.restore();
}

// Velocity-stretched two-tone sparks that obey gravity and physically bounce off the battle floor (pixelfx sim.js P.SPARK).
// Pure filled tapered polygons (zero stroke/fillRect/drawImage, 2 batched fill() calls!).
export function drawBouncingSparks(c, x, y, groundY, radius, hit, palette, {
    school = 'balance',
    scale = 1,
    aspect = 0.46,
    seed = 0,
    count = 16,
    alpha = 0.96,
} = {}) {
    const h = clamp(hit);
    if (h <= 0 || h >= 1 || alpha <= 0.005) return;
    const [primary, light] = palette;
    const g = radius * 3.8;
    const sparks = [];
    for (let i = 0; i < count; i++) {
        const r1 = hash01(seed * 23 + i * 37 + 7);
        const r2 = hash01(seed * 41 + i * 19 + 13);
        const r3 = hash01(seed * 61 + i * 11 + 3);
        const t = clamp(h * (1.0 + r3 * 0.28));
        if (t >= 1) continue;
        const floorY = groundY + (r3 - 0.5) * radius * aspect * 0.65;
        const vx0 = (r1 - 0.5) * 2 * radius * (1.35 + r2 * 1.45);
        const vy0 = -radius * (1.1 + r2 * 1.55);
        // Solve time to first ground impact: y + vy0 * tb + 0.5 * g * tb^2 = floorY
        const startH = Math.max(4, floorY - y);
        const disc = vy0 * vy0 + 2 * g * startH;
        const tb = (-vy0 + Math.sqrt(Math.max(0, disc))) / Math.max(1, g);
        let px, py, vx, vy;
        if (t <= tb) {
            px = x + vx0 * t;
            py = y + vy0 * t + 0.5 * g * t * t;
            vx = vx0;
            vy = vy0 + g * t;
        } else {
            const dt1 = t - tb;
            const bx = x + vx0 * tb;
            const vyImpact = vy0 + g * tb;
            const vx1 = vx0 * 0.72;
            const vy1 = -vyImpact * 0.48;
            const tb2 = Math.max(0.05, (-2 * vy1) / Math.max(1, g));
            if (dt1 <= tb2) {
                px = bx + vx1 * dt1;
                py = floorY + vy1 * dt1 + 0.5 * g * dt1 * dt1;
                vx = vx1;
                vy = vy1 + g * dt1;
            } else {
                const dt2 = dt1 - tb2;
                px = bx + vx1 * tb2 + vx1 * 0.55 * dt2;
                py = floorY;
                vx = vx1 * 0.55;
                vy = 0;
            }
        }
        const speed = Math.hypot(vx, vy);
        const len = Math.max(3.2 * scale, Math.min(20 * scale, speed * 0.055)) * (1 - t * 0.55);
        const ux = speed > 1 ? vx / speed : (vx0 >= 0 ? 1 : -1);
        const uy = speed > 1 ? vy / speed : 0;
        const w = Math.max(0.85, (1.4 + r1 * 1.1) * scale * (1 - t * 0.55));
        sparks.push({ px, py, ux, uy, len, w });
    }
    if (!sparks.length) return;
    const fade = (1 - smoothstep((h - 0.55) / 0.45)) * clamp(alpha);
    c.save();
    // Pass 1: Vivid school-colored stretched tails
    c.fillStyle = school === 'ice' ? light : primary;
    c.globalAlpha = clamp(fade * 0.92);
    c.beginPath();
    for (const s of sparks) {
        const tx = s.px - s.ux * s.len, ty = s.py - s.uy * s.len;
        const nx = -s.uy * s.w, ny = s.ux * s.w;
        c.moveTo(s.px + s.ux * s.w, s.py + s.uy * s.w);
        c.lineTo(s.px + nx, s.py + ny);
        c.lineTo(tx, ty);
        c.lineTo(s.px - nx, s.py - ny);
        c.closePath();
    }
    c.fill();
    // Pass 2: Incandescent white-hot leading tip
    c.fillStyle = '#ffffff';
    c.globalAlpha = clamp(fade);
    c.beginPath();
    for (const s of sparks) {
        const tipLen = s.len * 0.44;
        const tx = s.px - s.ux * tipLen, ty = s.py - s.uy * tipLen;
        const nx = -s.uy * s.w * 0.62, ny = s.ux * s.w * 0.62;
        c.moveTo(s.px + s.ux * s.w * 0.9, s.py + s.uy * s.w * 0.9);
        c.lineTo(s.px + nx, s.py + ny);
        c.lineTo(tx, ty);
        c.lineTo(s.px - nx, s.py - ny);
        c.closePath();
    }
    c.fill();
    c.restore();
}

// 3D Multi-Faceted Shaded Crystal Spikes with bright left bevel, deep right shadow, center ridge & sweeping vertical glint (pixelfx frost-nova).
// Pure filled polygons (zero stroke/fillRect/drawImage) supporting true back/front depth split!
export function drawFacetedCrystals(c, x, groundY, radius, progress, palette, {
    school = 'ice',
    scale = 1,
    aspect = 0.46,
    seed = 0,
    count = 9,
    alpha = 0.94,
    pass = 'both',
} = {}) {
    const t = clamp(progress);
    if (!(radius > 4) || t <= 0 || t >= 1 || alpha <= 0.005) return;
    const ramp = schoolRamp(school);
    const litFace = school === 'ice' ? ramp[5] : (palette?.[1] || ramp[5]);
    const midFace = school === 'ice' ? ramp[2] : (palette?.[0] || ramp[2]);
    const fade = (1 - smoothstep((t - 0.68) / 0.32)) * clamp(alpha);
    const drawBack = pass === 'both' || pass === 'back';
    // Creeping frosted crystalline floor crust in the back pass
    if (drawBack) {
        const crustGrow = easeOutCubic(clamp(t / 0.32));
        c.save();
        c.globalAlpha = clamp(fade * 0.44);
        c.fillStyle = ramp[3];
        c.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * TAU + hash01(seed + i * 7) * 0.25;
            const rOut = radius * (0.76 + hash01(seed + i * 17) * 0.42) * crustGrow;
            const px = x + Math.cos(a) * rOut;
            const py = groundY + Math.sin(a) * rOut * aspect;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath();
        c.fill();
        c.restore();
    }
    const spikes = [];
    for (let i = 0; i < count; i++) {
        const isBack = i < Math.ceil(count * 0.45);
        if (pass !== 'both' && (pass === 'back' ? !isBack : isBack)) continue;
        const r1 = hash01(seed * 17 + i * 29 + 3);
        const r2 = hash01(seed * 31 + i * 43 + 9);
        const ang = isBack
            ? Math.PI + ((i + 0.5) / Math.max(1, Math.ceil(count * 0.45))) * Math.PI
            : ((i - Math.ceil(count * 0.45) + 0.5) / Math.max(1, count - Math.ceil(count * 0.45))) * Math.PI;
        const delay = r1 * 0.16;
        const grow = easeOutBack(clamp((t - delay) / 0.22));
        if (grow <= 0.02) continue;
        const dist = radius * (isBack ? 0.46 + r2 * 0.45 : 0.42 + r2 * 0.52);
        const bx = x + Math.cos(ang) * dist;
        const by = groundY + Math.sin(ang) * dist * aspect;
        const h = radius * (isBack ? 0.72 + r1 * 0.52 : 0.88 + r2 * 0.68) * grow;
        const w = (7.5 + r2 * 6.5) * scale * (isBack ? 0.85 : 1.05);
        const lean = Math.cos(ang) * (0.18 + r1 * 0.24) * h;
        spikes.push({ bx, by, tx: bx + lean, ty: by - h, w, h, isBack, glintY: mix(by, by - h, clamp((t - 0.2 - r1 * 0.18) / 0.35)) });
    }
    if (!spikes.length) return;
    c.save();
    // 1. Dark base rim shadow silhouette for bright-arena pop
    c.fillStyle = ramp[1];
    c.globalAlpha = clamp(fade * 0.86);
    c.beginPath();
    for (const s of spikes) {
        c.moveTo(s.bx - s.w * 1.08, s.by + 1.5 * scale);
        c.lineTo(s.tx, s.ty - 1.5 * scale);
        c.lineTo(s.bx + s.w * 1.08, s.by + 1.5 * scale);
        c.closePath();
    }
    c.fill();
    // 2. Left sunlit crystal bevel facet (bright)
    c.fillStyle = litFace;
    c.globalAlpha = clamp(fade * 0.94);
    c.beginPath();
    for (const s of spikes) {
        c.moveTo(s.bx - s.w * 0.94, s.by);
        c.lineTo(s.tx, s.ty);
        c.lineTo(s.bx + s.w * 0.08, s.by + 1.2 * scale);
        c.closePath();
    }
    c.fill();
    // 3. Right shaded crystal bevel facet (deep cobalt / mid)
    c.fillStyle = midFace;
    c.globalAlpha = clamp(fade * 0.92);
    c.beginPath();
    for (const s of spikes) {
        c.moveTo(s.bx + s.w * 0.08, s.by + 1.2 * scale);
        c.lineTo(s.tx, s.ty);
        c.lineTo(s.bx + s.w * 0.94, s.by);
        c.closePath();
    }
    c.fill();
    // 4. Crisp specular center ridge + sweeping vertical glint diamond (pixelfx frost-nova!)
    c.fillStyle = '#ffffff';
    c.globalAlpha = clamp(fade * 0.96);
    c.beginPath();
    for (const s of spikes) {
        const rw = Math.max(0.8, s.w * 0.14);
        c.moveTo(s.tx, s.ty);
        c.lineTo(s.bx + rw, s.by);
        c.lineTo(s.bx - rw, s.by);
        c.closePath();
        // Sweeping glint flash along the ridge
        const gFrac = clamp((t - 0.18) / 0.45);
        if (gFrac > 0.05 && gFrac < 0.95) {
            const gx = mix(s.bx, s.tx, gFrac);
            const gy = mix(s.by, s.ty, gFrac);
            const gl = s.w * 0.95 * Math.sin(gFrac * Math.PI);
            c.moveTo(gx - gl, gy); c.lineTo(gx, gy - gl * 0.35); c.lineTo(gx + gl, gy); c.lineTo(gx, gy + gl * 0.35); c.closePath();
            c.moveTo(gx, gy - gl * 1.1); c.lineTo(gx + gl * 0.3, gy); c.lineTo(gx, gy + gl * 1.1); c.lineTo(gx - gl * 0.3, gy); c.closePath();
        }
    }
    c.fill();
    c.restore();
}

// High-contrast abyssal void black-core sphere with crisp white rim & upward-licking violet flames (pixelfx dark-explosion).
// Reads with unforgettable punch on Magic Haqi's bright sunlit stone arena! Pure filled geometry.
export function drawVoidSphere(c, x, y, radius, progress, palette, {
    school = 'death',
    scale = 1,
    seed = 0,
    alpha = 0.96,
} = {}) {
    const t = clamp(progress);
    if (!(radius > 3) || t <= 0 || t >= 1 || alpha <= 0.005) return;
    const ramp = schoolRamp(school);
    const flameColor = school === 'death' ? ramp[3] : (palette?.[0] || ramp[3]);
    const fade = (1 - smoothstep((t - 0.62) / 0.38)) * clamp(alpha);
    // Quick implosion pull (0..0.14) -> explosive expansion -> collapse fade
    const env = t < 0.14
        ? mix(0.28, 0.54, t / 0.14)
        : (0.54 + easeOutCubic(clamp((t - 0.14) / 0.28)) * 0.56) * (1 - smoothstep((t - 0.65) / 0.35) * 0.45);
    const r = radius * env;
    c.save();
    // 1. Deep violet outer aura glow
    drawSoftGlow(c, x, y, r * 1.75, ramp[2], fade * 0.56, 1);
    // 2. Upward-licking violet/lilac shadow flames curling off the sphere rim
    c.fillStyle = flameColor;
    c.globalAlpha = clamp(fade * 0.88);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU + t * 1.8;
        const r1 = hash01(seed * 17 + i * 29);
        const bx = x + Math.cos(a) * r * 0.88;
        const by = y + Math.sin(a) * r * 0.88;
        const flameH = r * (0.38 + r1 * 0.45) * (0.7 + 0.3 * Math.sin(t * 16 + i * 2.1));
        const sway = Math.sin(t * 14 + i * 1.7) * 7 * scale;
        const fw = (4.2 + r1 * 3.8) * scale;
        c.moveTo(bx - fw, by);
        c.quadraticCurveTo(bx + sway * 0.5, by - flameH * 0.55, bx + sway, by - flameH);
        c.quadraticCurveTo(bx + fw * 0.9, by - flameH * 0.42, bx + fw, by);
        c.closePath();
    }
    c.fill();
    // 3. Crisp incandescent white-lilac outer ring
    c.fillStyle = '#ffffff';
    c.globalAlpha = clamp(fade * 0.96);
    c.beginPath();
    c.arc(x, y, r * 1.07, 0, TAU);
    c.fill();
    // 4. Deep violet mid-rim
    c.fillStyle = ramp[4];
    c.globalAlpha = clamp(fade * 0.94);
    c.beginPath();
    c.arc(x, y, r * 1.01, 0, TAU);
    c.fill();
    // 5. True obsidian void black core (maximum silhouette contrast!)
    c.fillStyle = ramp[0];
    c.globalAlpha = clamp(fade * 0.96);
    c.beginPath();
    c.arc(x, y, r * 0.86, 0, TAU);
    c.fill();
    // 6. Inner swirling magenta crescent highlight inside the void
    c.fillStyle = ramp[5];
    c.globalAlpha = clamp(fade * 0.65);
    c.beginPath();
    c.arc(x - r * 0.24, y - r * 0.24, r * 0.16, 0, TAU);
    c.fill();
    c.restore();
}

// Overhead opening solar iris + unfolding fan of golden-emerald light shafts + illuminated drifting motes (pixelfx holy-pillar).
// Pure filled polygons & gradients (zero stroke/fillRect/drawImage) supporting back/front depth split!
export function drawSunIrisPillar(c, x, groundY, radius, progress, palette, {
    school = 'life',
    scale = 1,
    aspect = 0.46,
    seed = 0,
    alpha = 0.86,
    height = 250,
    pass = 'both',
} = {}) {
    const t = clamp(progress);
    if (!(radius > 3) || t <= 0 || t >= 1 || alpha <= 0.005) return;
    const [primary, light] = palette;
    const ramp = schoolRamp(school);
    const env = Math.sin(t * Math.PI);
    const irisOpen = easeOutCubic(clamp(t / 0.28));
    const colH = height * scale;
    const irisY = groundY - colH * 0.86;
    const drawBack = pass === 'both' || pass === 'back';
    const drawFront = pass === 'both' || pass === 'front';
    c.save();
    // 1. Unfolding fan of diagonal sunbeams (renders cleanly in back pass behind target!)
    if (drawBack) {
        const fanGrow = easeOutCubic(clamp((t - 0.06) / 0.34));
        const bottomY = mix(irisY, groundY, fanGrow);
        const grad = c.createLinearGradient?.(x, irisY, x, groundY);
        if (grad?.addColorStop) {
            grad.addColorStop(0, '#ffffffdd');
            grad.addColorStop(0.28, light + 'aa');
            grad.addColorStop(0.75, (primary || ramp[3]) + '55');
            grad.addColorStop(1, (primary || ramp[3]) + '00');
            c.fillStyle = grad;
        } else {
            c.fillStyle = light || ramp[5];
        }
        c.globalAlpha = clamp(alpha * env * 0.72);
        c.beginPath();
        for (let i = -2; i <= 2; i++) {
            const spreadTop = i * radius * 0.12 * irisOpen;
            const spreadBot = i * radius * 0.44 * fanGrow;
            const topW = (3.5 + (i === 0 ? 4.5 : 0)) * scale * irisOpen;
            const botW = (10 + (i === 0 ? 12 : 0)) * scale * fanGrow;
            c.moveTo(x + spreadTop - topW, irisY);
            c.lineTo(x + spreadTop + topW, irisY);
            c.lineTo(x + spreadBot + botW, bottomY);
            c.lineTo(x + spreadBot - botW, bottomY);
            c.closePath();
        }
        c.fill();
        drawSoftGlow(c, x, groundY, radius * 1.18 * fanGrow, light, alpha * env * 0.48, aspect);
    }
    // 2. Overhead glowing solar iris halo + rising illuminated dust motes (front pass)
    if (drawFront) {
        const irisR = radius * (0.28 + irisOpen * 0.36);
        drawSoftGlow(c, x, irisY, irisR * 1.9, primary, alpha * env * 0.56, 0.55);
        drawSoftGlow(c, x, irisY, irisR * 1.1, '#ffffff', alpha * env * 0.92, 0.52);
        c.fillStyle = '#ffffff';
        c.globalAlpha = clamp(alpha * env * 0.95);
        c.beginPath();
        c.ellipse(x, irisY, irisR * 0.62, irisR * 0.22, 0, 0, TAU);
        c.fill();
        // Illuminated drifting golden-white dust motes floating inside the beam
        c.fillStyle = light;
        c.globalAlpha = clamp(alpha * env * 0.92);
        c.beginPath();
        for (let i = 0; i < 14; i++) {
            const r1 = hash01(seed * 19 + i * 29 + 5);
            const r2 = hash01(seed * 37 + i * 17 + 9);
            const frac = (r2 + t * 0.65) % 1;
            const mx = x + (r1 - 0.5) * radius * (0.55 + (1 - frac) * 0.9);
            const my = groundY - frac * colH * 0.82;
            const mr = Math.max(0.9, (1.4 + r1 * 2.0) * scale * Math.sin(frac * Math.PI));
            c.moveTo(mx + mr, my);
            c.arc(mx, my, mr, 0, TAU);
        }
        c.fill();
    }
    c.restore();
}
