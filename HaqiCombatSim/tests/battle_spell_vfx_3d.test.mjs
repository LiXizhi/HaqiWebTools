import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sampleBattleCamera, projectBattlePoint } from '../js/battle_camera_core.js';
import { drawBattleBackground, drawBattleDisk } from '../js/battle_scenery.js';
import { drawPartyArc } from '../js/adventure/renderer/party_effects.js';
import { loadSkillArt } from '../js/skill_art.js';
import { createSpellEffects } from '../js/spell_effects.js';
import {
    sampleArcPoint,
    drawPerspectiveMagicCircle,
    drawEnergyRibbon,
    drawBranchingLightning,
    drawImpactShockwave,
    drawSchoolBurstParticles,
    drawFlightWakeParticles,
    drawOrbiting3DRings,
    drawUnitHitFlash,
    drawScatteredLightRays,
    drawGroundCracks,
    drawImpactDebris,
    drawSparkleField,
    drawGroundElementalTrail,
    drawCastLightPillar,
    SCHOOL_RAMPS,
    SMOKE_RAMP,
    DUST_RAMP,
    schoolRamp,
    drawCrescentShockFronts,
    drawVolumetricSmokePlume,
    drawBouncingSparks,
    drawFacetedCrystals,
    drawVoidSphere,
    drawSunIrisPillar,
} from '../js/spell_vfx_primitives.js';

const read = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const effects = read('data/adventure/spell-effects.json');
const cards = read('data/kids/cards.json');

function spyContext() {
    let depth = 0;
    const ops = [];
    const ctx = new Proxy({ globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1 }, {
        get(target, key) {
            if (key in target) return target[key];
            if (key === 'save') return () => { depth++; ops.push(['save']); };
            if (key === 'restore') return () => { assert.ok(depth > 0, 'unbalanced restore'); depth--; ops.push(['restore']); };
            if (key === 'createRadialGradient' || key === 'createLinearGradient') {
                return (...args) => {
                    for (const v of args) if (typeof v === 'number') assert.ok(Number.isFinite(v), key);
                    return { addColorStop() {} };
                };
            }
            return (...args) => {
                for (const v of args) if (typeof v === 'number') assert.ok(Number.isFinite(v), String(key));
                ops.push([key, ...args]);
            };
        },
        set(target, key, value) {
            if (typeof value === 'number') assert.ok(Number.isFinite(value), String(key));
            target[key] = value;
            return true;
        },
    });
    return { ctx, ops, depth: () => depth };
}

test('2.5D battle camera smoothly interpolates across attack and impact boundaries without snap-cuts', () => {
    const positions = { hero: { x: 180, y: 260 }, enemy: { x: 820, y: 240 } };
    const input = {
        event: { type: 'cast', caster: 'hero', target: 'enemy' },
        card: { pipcost: 3, type: 'SingleAttack' },
        spec: { kind: 'bolt' },
        positions,
        center: { x: 500, y: 320 },
        width: 1000,
        height: 640,
        timeline: { attack: 0.35, impact: 0.7 },
    };
    const beforeAttack = sampleBattleCamera({ ...input, progress: 0.349 });
    const afterAttack = sampleBattleCamera({ ...input, progress: 0.351 });
    assert.ok(Math.abs(afterAttack.focus.x - beforeAttack.focus.x) < 12, 'focus must not jump discontinuously at attack');
    assert.ok(Math.abs(afterAttack.zoom - beforeAttack.zoom) < 0.08, 'zoom must not jump discontinuously at attack');
    assert.ok(Math.abs(afterAttack.pitch - beforeAttack.pitch) < 0.03, 'pitch must not jump discontinuously at attack');
    assert.ok(Math.abs(afterAttack.otherActorAlpha - beforeAttack.otherActorAlpha) < 0.08, 'actor fade must transition smoothly');

    const midFlight = sampleBattleCamera({ ...input, progress: 0.52 });
    assert.equal(midFlight.focusId, null);
    assert.equal(midFlight.otherActorAlpha, 1);

    const beforeImpact = sampleBattleCamera({ ...input, progress: 0.699 });
    const afterImpact = sampleBattleCamera({ ...input, progress: 0.701 });
    assert.ok(Math.abs(afterImpact.focus.x - beforeImpact.focus.x) < 12, 'focus must track smoothly into impact');
    assert.ok(Math.abs(afterImpact.zoom - beforeImpact.zoom) < 0.08, 'zoom must settle smoothly at impact');
    assert.equal(afterImpact.focusId, 'enemy');
});

test('2.5D disk projection culls transparent corners and offscreen triangles for real images and viewports', () => {
    const full = spyContext();
    const culled = spyContext();
    const camera = {
        active: true, blend: 1, center: { x: 500, y: 320 }, focus: { x: 240, y: 240 },
        yaw: 0.42, pitch: 0.32, focusHeight: 48, distance: 2400, zoom: 2.8,
        screenX: 500, screenY: 320, width: 1000, height: 640,
    };
    drawBattleDisk(full.ctx, {}, { ...camera, width: undefined, height: undefined }, { cx: 500, cy: 320, r: 400 });
    drawBattleDisk(culled.ctx, { width: 1024, height: 554 }, camera, { cx: 500, cy: 320, r: 400 });
    const fullDraws = full.ops.filter(([k]) => k === 'drawImage').length;
    const culledDraws = culled.ops.filter(([k]) => k === 'drawImage').length;
    assert.equal(fullDraws, 320);
    assert.ok(culledDraws > 40 && culledDraws < fullDraws * 0.75, `expected substantial culling, got ${culledDraws}/${fullDraws}`);
    assert.equal(culled.depth(), 0);
});

test('2.5D battle background parallax stays inside canvas bounds across yaw, pitch and zoom', () => {
    const spy = spyContext();
    const image = { width: 1280, height: 720 };
    const camera = { active: true, blend: 1, yaw: 0.75, pitch: 0.25, zoom: 2.6 };
    drawBattleBackground(spy.ctx, image, 1000, 640, camera);
    const draw = spy.ops.find(([k]) => k === 'drawImage');
    assert.ok(draw);
    const [, , dx, dy, dw, dh] = draw;
    assert.ok(dx <= 0.01 && dx + dw >= 999.99, `horizontal gap exposed: dx=${dx}, dw=${dw}`);
    assert.ok(dy <= 0.01 && dy + dh >= 639.99, `vertical gap exposed: dy=${dy}, dh=${dh}`);
    assert.equal(spy.depth(), 0);
});

test('shared 2.5D VFX primitives stay deterministic, balanced, and never touch Math.random', () => {
    const origRandom = Math.random;
    Math.random = () => { throw new Error('VFX primitives must never call Math.random'); };
    try {
        const camera = {
            active: true, blend: 0.85, center: { x: 500, y: 320 }, focus: { x: 500, y: 320 },
            yaw: 0.35, pitch: 0.4, focusHeight: 50, distance: 2400, zoom: 1.3,
            screenX: 500, screenY: 320, width: 1000, height: 640,
        };
        const worldFrom = { x: 240, y: 340 }, worldTo = { x: 760, y: 270 };
        const from = projectBattlePoint(camera, worldFrom), to = projectBattlePoint(camera, worldTo);
        const bodyFrom = projectBattlePoint(camera, worldFrom, 52), bodyTo = projectBattlePoint(camera, worldTo, 52);

        const mid = sampleArcPoint({ t: 0.5, from, to, bodyFrom, bodyTo, arcHeight: 75, lateral: 20, camera, worldFrom, worldTo });
        assert.ok(mid.y < mid.groundY, 'airborne point must sit above its projected ground shadow');
        assert.ok(Number.isFinite(mid.scale) && mid.scale > 0);

        const runOnce = () => {
            const spy = spyContext();
            const pts = [0, 0.25, 0.5, 0.75, 1].map(t => sampleArcPoint({ t, from, to, bodyFrom, bodyTo, arcHeight: 70, camera, worldFrom, worldTo }));
            drawPerspectiveMagicCircle(spy.ctx, from.x, from.y, 70, 0.4, ['#ff873e', '#fff0a5']);
            drawEnergyRibbon(spy.ctx, pts, { primary: '#ff873e', light: '#fff0a5', headWidth: 14 });
            drawBranchingLightning(spy.ctx, bodyFrom.x, bodyFrom.y, bodyTo.x, bodyTo.y, { palette: ['#c08aff', '#fff5ac'], seed: 42, phase: 0.5 });
            drawImpactShockwave(spy.ctx, { x: bodyTo.x, y: bodyTo.y, groundY: to.y, radius: 75, hit: 0.22, palette: ['#76ddff', '#d6faff'], school: 'ice', seed: 9 });
            drawSchoolBurstParticles(spy.ctx, { x: bodyTo.x, y: bodyTo.y, groundY: to.y, radius: 85, hit: 0.35, school: 'fire', palette: ['#ff873e', '#fff0a5', '#d62e45'], seed: 9 });
            drawFlightWakeParticles(spy.ctx, t => sampleArcPoint({ t, from, to, bodyFrom, bodyTo, arcHeight: 65, camera, worldFrom, worldTo }), 0.65, { school: 'storm', palette: ['#c08aff', '#fff5ac'], seed: 9 });
            drawOrbiting3DRings(spy.ctx, bodyTo.x, bodyTo.y, 65, 0.5, ['#8be777', '#f8ffd2']);
            drawUnitHitFlash(spy.ctx, bodyTo.x, bodyTo.y, 0.25, { scale: 1.2 });
            assert.equal(spy.depth(), 0);
            return JSON.stringify(spy.ops);
        };
        assert.equal(runOnce(), runOnce(), 'all VFX primitives must be deterministic');
    } finally {
        Math.random = origRandom;
    }
});

test('9-frame hero animation crossfades smoothly during playback while keeping crisp single-frame card art', async () => {
    const oldImage = globalThis.Image;
    globalThis.Image = class {
        set src(_) { queueMicrotask(() => this.onload?.()); }
        async decode() {}
    };
    try {
        const art = await loadSkillArt(effects, 'local', async p => read(p));
        await art.ensure('Ice_SingleAttack_Level6');
        const cardSpy = spyContext();
        assert.equal(art.drawSubject(cardSpy.ctx, 'Ice_SingleAttack_Level6', 0, 0, 120, 120, null), true);
        assert.equal(cardSpy.ops.filter(([k]) => k === 'drawImage').length, 1, 'card face must draw exactly one frame');

        const animSpy = spyContext();
        assert.equal(art.drawSubject(animSpy.ctx, 'Ice_SingleAttack_Level6', 0, 0, 180, 180, 0.52), true);
        const animDraws = animSpy.ops.filter(([k]) => k === 'drawImage').length;
        assert.ok(animDraws >= 2, 'strike animation should render layered motion/crossfade frames');
        assert.equal(animSpy.depth(), 0);
    } finally {
        globalThis.Image = oldImage;
    }
});

test('party relay arcs and spell effects accept active 3D camera projection cleanly across schools', () => {
    const camera = {
        active: true, blend: 0.7, center: { x: 500, y: 320 }, focus: { x: 500, y: 320 },
        yaw: 0.28, pitch: 0.42, focusHeight: 55, distance: 2400, zoom: 1.25,
        screenX: 500, screenY: 320, width: 1000, height: 640,
    };
    const worldFrom = { x: 250, y: 330 }, worldTo = { x: 740, y: 260 };
    const from = projectBattlePoint(camera, worldFrom), to = projectBattlePoint(camera, worldTo);
    const fx = createSpellEffects({ effects, media: read('data/adventure/media.json'), draw() {}, tile() {} });

    for (const school of ['fire', 'ice', 'storm', 'life', 'death']) {
        const spec = { palette: effects.palettes[school], area: true, school };
        for (const p of [0.15, 0.45, 0.72, 0.9]) {
            const spy = spyContext();
            drawPartyArc(spy.ctx, {
                from, to, progress: p, targets: [to, { x: to.x - 40, y: to.y + 35, scale: to.scale }],
                camera, worldFrom, worldTo, school, reducedMotion: false,
            }, spec, 0.65);
            assert.equal(spy.depth(), 0);
            assert.ok(spy.ops.length > 5);
        }
    }
    const spy = spyContext();
    const fireCard = Object.values(cards).find(c => effects.cards[c.key]?.base === 'Fire_SingleAttack_Level1');
    assert.ok(fireCard);
    fx.draw(spy.ctx, {
        card: fireCard, progress: 0.55, from, to,
        center: projectBattlePoint(camera, { x: 500, y: 320 }),
        width: 1000, height: 640, camera, worldFrom, worldTo, seed: '3d-test', enchanted: true,
    });
    assert.equal(spy.depth(), 0);
    assert.ok(spy.ops.length > 20);
});

test('all offensive painterly styles and party arcs visibly traverse mid-arena during flight rather than popping directly on the enemy', async () => {
    const manifest = read('data/adventure/painterly-spells.json');
    const { drawPainterlySpell } = await import('../js/painterly_spell_art.js');
    const sampleBases = [
        'Fire_SingleAttack_Level1',        // comet
        'Fire_SingleAttackWithDOT_Level2', // meteor
        'Fire_SingleAttack_Level6',        // vines
        'Ice_AreaAttack_Level4',           // icecrown
        'Storm_SingleAttack_Level1',       // lightning
        'Storm_SingleAttack_Level6',       // cyclone
        'Death_SingleAttack_Level1',       // seal
    ];
    for (const base of sampleBases) {
        const row = manifest.bases[base];
        assert.ok(row, base);
        const xs = [];
        let tx = 0;
        const stack = [];
        const ctx = new Proxy({ globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1 }, {
            get(o, k) {
                if (k in o) return o[k];
                if (k === 'save') return () => stack.push(tx);
                if (k === 'restore') return () => { tx = stack.pop(); };
                if (k === 'translate') return x => { tx += x; };
                if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
                if (k === 'moveTo' || k === 'lineTo' || k === 'arc') return x => { if (Number.isFinite(x)) xs.push(tx + x); };
                if (k === 'drawImage') return () => { xs.push(tx); };
                return () => {};
            },
            set(o, k, v) { o[k] = v; return true; },
        });
        drawPainterlySpell(ctx, {}, row, {
            spec: { base, variantAura: { rings: 0 } },
            p: 0.36,
            a: { x: 200, y: 260 },
            b: { x: 820, y: 240 },
            caster: { x: 200, y: 260 },
            from: { x: 200, y: 310 },
            to: { x: 820, y: 290 },
            radius: 65,
            scale: 1,
            timeline: effects.timeline,
            width: 1000,
            height: 600,
            seed: 11,
        });
        assert.equal(stack.length, 0);
        const midArena = xs.filter(x => x > 310 && x < 710);
        assert.ok(midArena.length >= 6, `${base} (${row.style}) should draw visible mid-arena flight geometry at p=0.36, got ${midArena.length} points`);
    }
});

test('battle motion preference defaults to full 2.5D on Windows and honors explicit reduced overrides', async () => {
    const { getBattleMotionMode, setBattleMotionMode, isBattleReducedMotion, BATTLE_MOTION_KEY } = await import('../js/battle_motion_pref.js');
    const store = new Map();
    const storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    assert.equal(getBattleMotionMode(storage, ''), 'full');
    assert.equal(isBattleReducedMotion(storage, ''), false);
    assert.equal(getBattleMotionMode(storage, '?reducedMotion=1'), 'reduced');
    assert.equal(isBattleReducedMotion(storage, '?reducedMotion=1'), true);
    setBattleMotionMode('reduced', storage);
    assert.equal(store.get(BATTLE_MOTION_KEY), 'reduced');
    assert.equal(isBattleReducedMotion(storage, ''), true);
    assert.equal(isBattleReducedMotion(storage, '?fullMotion=1'), false);
    setBattleMotionMode('full', storage);
    assert.equal(isBattleReducedMotion(storage, ''), false);
});

test('actor cast pose delivers distinct wind-up, forward thrust release, and damped follow-through recovery', async () => {
    const { actorPose, battleActorAction } = await import('../js/actor_animation_core.js');
    const windup = actorPose('cast', 0.22, 1, false);
    const thrust = actorPose('cast', 0.36, 1, false);
    const followThrough = actorPose('cast', 0.72, 1, false);
    const settled = actorPose('cast', 1, 1, false);
    assert.ok(windup.x < -5 && windup.y > 0 && windup.rotation < -0.05, 'wind-up must lean back and crouch');
    assert.ok(thrust.x > 14 && thrust.y < -8 && thrust.rotation > 0.1, 'release must thrust forward and upward');
    assert.ok(Math.abs(followThrough.x) < Math.abs(thrust.x), 'follow-through must damp back toward stance');
    assert.equal(settled.x, 0);
    assert.equal(settled.y, 0);
    assert.equal(settled.rotation, 0);
    assert.equal(settled.brightness, 1);
    assert.equal(battleActorAction('hero', 100, { type: 'cast', caster: 'hero' }, 0.75).progress, 0.75);
});

test('0-pip bullets and support spells enforce wind-up -> mid-arena travel -> target manifestation across full and reduced motion', async () => {
    const manifest = read('data/adventure/painterly-spells.json');
    const { drawPainterlySpell } = await import('../js/painterly_spell_art.js');
    const fx = createSpellEffects({ effects, media: read('data/adventure/media.json'), draw() {}, tile() {} });
    const collectX = fn => {
        const xs = [];
        let tx = 0;
        const stack = [];
        const ctx = new Proxy({ globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1 }, {
            get(o, k) {
                if (k in o) return o[k];
                if (k === 'save') return () => stack.push(tx);
                if (k === 'restore') return () => { tx = stack.pop(); };
                if (k === 'translate') return x => { tx += x; };
                if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => ({ addColorStop() {} });
                if (k === 'moveTo' || k === 'lineTo' || k === 'arc' || k === 'ellipse') return x => { if (Number.isFinite(x)) xs.push(tx + x); };
                if (k === 'drawImage') return () => { xs.push(tx); };
                return () => {};
            },
            set(o, k, v) { o[k] = v; return true; },
        });
        fn(ctx);
        assert.equal(stack.length, 0);
        return xs;
    };

    // 1. 0-pip quickAttack bullet: stays at caster during wind-up (0.08), flies mid-arena (0.44) even in reducedMotion
    const quickCard = Object.values(cards).find(c => c.pipcost === 0 && /Attack/.test(c.type));
    assert.ok(quickCard);
    for (const reducedMotion of [false, true]) {
        const windupXs = collectX(c => fx.draw(c, { card: quickCard, progress: 0.08, from: { x: 180, y: 280 }, to: { x: 820, y: 280 }, width: 1000, height: 600, reducedMotion }));
        assert.ok(windupXs.length > 0 && windupXs.every(x => x < 300), `quickAttack wind-up must stay near caster (reduced=${reducedMotion})`);
        const flightXs = collectX(c => fx.draw(c, { card: quickCard, progress: 0.44, from: { x: 180, y: 280 }, to: { x: 820, y: 280 }, width: 1000, height: 600, reducedMotion }));
        assert.ok(flightXs.some(x => x > 360 && x < 680), `quickAttack must visibly fly across mid-arena (reduced=${reducedMotion})`);
    }

    // 2. Support/shield/trap spells: wind-up stays near caster (0.12), travels mid-arena (0.35), manifests on target (0.65)
    const shieldCard = Object.values(cards).find(c => effects.cards[c.key]?.base === 'Fire_FireGreatShield');
    assert.ok(shieldCard);
    const sWindup = collectX(c => fx.draw(c, { card: shieldCard, progress: 0.12, from: { x: 180, y: 280 }, to: { x: 820, y: 280 }, width: 1000, height: 600 }));
    assert.ok(sWindup.length > 0 && sWindup.every(x => x < 420), 'shield wind-up must stay on caster side before release');
    const sTravel = collectX(c => fx.draw(c, { card: shieldCard, progress: 0.35, from: { x: 180, y: 280 }, to: { x: 820, y: 280 }, width: 1000, height: 600 }));
    assert.ok(sTravel.some(x => x > 380 && x < 680), 'cross-unit shield must visibly travel across mid-arena');
    const sArrive = collectX(c => fx.draw(c, { card: shieldCard, progress: 0.65, from: { x: 180, y: 280 }, to: { x: 820, y: 280 }, width: 1000, height: 600 }));
    assert.ok(sArrive.some(x => x > 740), 'shield must manifest on target after transfer');

    // 3. Painterly comet in reducedMotion still glides smoothly from caster to target instead of teleporting
    const row = manifest.bases.Fire_SingleAttack_Level1;
    const rWindup = collectX(c => drawPainterlySpell(c, {}, row, { spec: { base: 'Fire_SingleAttack_Level1' }, p: 0.12, a: { x: 200, y: 260 }, b: { x: 820, y: 240 }, caster: { x: 200, y: 260 }, from: { x: 200, y: 310 }, to: { x: 820, y: 290 }, radius: 65, scale: 1, timeline: effects.timeline, width: 1000, height: 600, reducedMotion: true }));
    assert.ok(rWindup.every(x => x < 340), 'reducedMotion painterly wind-up must stay near caster');
    const rFlight = collectX(c => drawPainterlySpell(c, {}, row, { spec: { base: 'Fire_SingleAttack_Level1' }, p: 0.46, a: { x: 200, y: 260 }, b: { x: 820, y: 240 }, caster: { x: 200, y: 260 }, from: { x: 200, y: 310 }, to: { x: 820, y: 290 }, radius: 65, scale: 1, timeline: effects.timeline, width: 1000, height: 600, reducedMotion: true }));
    assert.ok(rFlight.some(x => x > 360 && x < 680), 'reducedMotion painterly projectile must glide across mid-arena');
});

test('ground cracks, scattered light rays, debris, sparkle field, ground trail and cast pillar stay deterministic and stroke-free where required', () => {
    const origRandom = Math.random;
    Math.random = () => { throw new Error('spectacle VFX primitives must never call Math.random'); };
    try {
        const camera = {
            active: true, blend: 0.9, center: { x: 500, y: 320 }, focus: { x: 740, y: 270 },
            yaw: 0.3, pitch: 0.38, focusHeight: 48, distance: 2400, zoom: 1.4,
            screenX: 500, screenY: 320, width: 1000, height: 640,
        };
        const worldFrom = { x: 240, y: 340 }, worldTo = { x: 740, y: 270 };
        const from = projectBattlePoint(camera, worldFrom), to = projectBattlePoint(camera, worldTo);
        const bodyFrom = projectBattlePoint(camera, worldFrom, 52), bodyTo = projectBattlePoint(camera, worldTo, 52);
        const pointAt = t => sampleArcPoint({ t, from, to, bodyFrom, bodyTo, arcHeight: 70, camera, worldFrom, worldTo });

        const runAll = () => {
            const spy = spyContext();
            for (const school of ['fire', 'ice', 'storm', 'life', 'death', 'balance']) {
                const pal = effects.palettes[school];
                drawScatteredLightRays(spy.ctx, bodyTo.x, bodyTo.y, 90, 0.25, pal, { school, seed: 19, count: 12 });
                drawGroundCracks(spy.ctx, to.x, to.y, 95, 0.35, pal, { school, seed: 23, fissures: 8, camera, worldTarget: worldTo });
                drawImpactDebris(spy.ctx, bodyTo.x, bodyTo.y, to.y, 88, 0.35, pal, { school, seed: 29, count: 12 });
                drawSparkleField(spy.ctx, bodyTo.x, bodyTo.y, 85, 0.55, pal, { school, seed: 31, count: 16 });
                drawGroundElementalTrail(spy.ctx, pointAt, 0.65, pal, { school, seed: 37 });
                drawCastLightPillar(spy.ctx, from.x, from.y, 70, 0.45, pal, { school, height: 220, ribbons: 2 });
            }
            assert.equal(spy.depth(), 0);
            assert.ok(spy.ops.every(([k]) => !['drawImage', 'fillRect', 'stroke'].includes(k)), 'new spectacle primitives must be pure filled/arc geometry');
            assert.ok(spy.ops.filter(([k]) => k === 'fill').length > 40);
            return JSON.stringify(spy.ops);
        };
        assert.equal(runAll(), runAll(), 'spectacle VFX primitives must be strictly deterministic');
    } finally {
        Math.random = origRandom;
    }
});

test('pixelfx-inspired volumetric smoke, bouncing sparks, crescents, crystals, void sphere, sun iris and depth passes are deterministic and cleanly split', async () => {
    const manifest = read('data/adventure/painterly-spells.json');
    const { drawPainterlySpell } = await import('../js/painterly_spell_art.js');
    const origRandom = Math.random;
    Math.random = () => { throw new Error('pixelfx primitives must never call Math.random'); };
    try {
        for (const school of ['fire', 'ice', 'storm', 'life', 'death', 'balance']) {
            assert.equal(SCHOOL_RAMPS[school].length, 7);
            assert.equal(schoolRamp(school).length, 7);
        }
        assert.equal(schoolRamp('fire', true), SCHOOL_RAMPS.enchanted);
        assert.ok(SMOKE_RAMP.rim && DUST_RAMP.rim);

        const runPrimitives = () => {
            const spy = spyContext();
            for (const school of ['fire', 'ice', 'storm', 'life', 'death', 'balance']) {
                const pal = effects.palettes[school];
                drawCrescentShockFronts(spy.ctx, 500, 320, 88, 0.32, pal, { school });
                drawVolumetricSmokePlume(spy.ctx, 500, 320, 82, 0.38, pal, { school, seed: 11, mode: 'plume' });
                drawVolumetricSmokePlume(spy.ctx, 500, 320, 82, 0.38, pal, { school, seed: 17, mode: 'dust' });
                drawBouncingSparks(spy.ctx, 500, 270, 320, 86, 0.42, pal, { school, seed: 23 });
                drawFacetedCrystals(spy.ctx, 500, 320, 84, 0.44, pal, { school, seed: 29, pass: 'back' });
                drawFacetedCrystals(spy.ctx, 500, 320, 84, 0.44, pal, { school, seed: 29, pass: 'front' });
                drawVoidSphere(spy.ctx, 500, 268, 76, 0.36, pal, { school, seed: 31 });
                drawSunIrisPillar(spy.ctx, 500, 320, 82, 0.42, pal, { school, seed: 37, pass: 'back' });
                drawSunIrisPillar(spy.ctx, 500, 320, 82, 0.42, pal, { school, seed: 37, pass: 'front' });
            }
            assert.equal(spy.depth(), 0);
            assert.ok(spy.ops.every(([k]) => !['drawImage', 'fillRect', 'stroke'].includes(k)), 'new pixelfx primitives must be pure filled/arc geometry');
            return JSON.stringify(spy.ops);
        };
        assert.equal(runPrimitives(), runPrimitives(), 'new pixelfx primitives must be strictly deterministic');

        // Verify progressive self-drawing magic circle & shockwave split cleanly into back and front passes
        for (const pass of ['back', 'front', 'both']) {
            const spy = spyContext();
            drawPerspectiveMagicCircle(spy.ctx, 260, 310, 74, 0.22, ['#ff6420', '#ffe97a', '#7c1816'], { school: 'fire', pass, reveal: 0.42 });
            drawImpactShockwave(spy.ctx, { x: 740, y: 260, groundY: 310, radius: 78, hit: 0.08, palette: ['#ff6420', '#ffe97a', '#7c1816'], school: 'fire', seed: 9, pass });
            assert.equal(spy.depth(), 0);
            assert.ok(spy.ops.length > 6, `pass=${pass} must emit geometry`);
        }

        // Verify painterly spell back pass stays strictly behind actors (floor cracks + veil, zero sprites)
        // while front pass renders sprites & foreground sparks without redrawing the background veil.
        const fireRow = manifest.bases.Fire_SingleAttack_Level1;
        const backSpy = spyContext();
        const frontSpy = spyContext();
        const opts = {
            spec: { base: 'Fire_SingleAttack_Level1', variantAura: { rings: 0 } },
            p: 0.78,
            a: { x: 200, y: 260 },
            b: { x: 820, y: 240 },
            caster: { x: 200, y: 260 },
            from: { x: 200, y: 310 },
            to: { x: 820, y: 290 },
            radius: 68,
            scale: 1,
            timeline: effects.timeline,
            width: 1000,
            height: 600,
            seed: 19,
        };
        drawPainterlySpell(backSpy.ctx, {}, fireRow, { ...opts, layer: 'back' });
        drawPainterlySpell(frontSpy.ctx, {}, fireRow, { ...opts, layer: 'front' });
        assert.equal(backSpy.depth(), 0);
        assert.equal(frontSpy.depth(), 0);
        assert.equal(backSpy.ops.filter(([k]) => k === 'drawImage').length, 0, 'back layer must not draw foreground impact sprites');
        assert.ok(backSpy.ops.some(([k]) => k === 'fillRect'), 'back layer owns atmospheric contrast veil');
        assert.ok(frontSpy.ops.filter(([k]) => k === 'drawImage').length >= 2, 'front layer draws living painted impact sprites');
        assert.equal(frontSpy.ops.filter(([k]) => k === 'fillRect').length, 0, 'front layer must not darken actors with background veil');
    } finally {
        Math.random = origRandom;
    }
});
