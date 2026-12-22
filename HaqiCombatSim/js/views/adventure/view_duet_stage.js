import { drawAnimatedActor } from '../../actor_animation.js';
import { paintSoftShadow } from '../../adventure_shadows.js';
import { drawMagicStarIcon } from '../../adventure_star.js';
import { createBattleScenery, drawBattleBackground } from '../../battle_scenery.js';
import { tr } from '../../locale_runtime.js';
import { createSpellEffects } from '../../spell_effects.js';
import { circleRune, TAU } from '../../adventure/renderer/primitives.js';
import { partnerBloom } from './view_partner_bloom.js';

const CAMP = { zone: 'camp' };
const ATTACK = { ink: '#953818', light: '#ffbe53', title: '主攻' };
const GUARD = { ink: '#105678', light: '#65efff', title: '守护' };
const BOLTS = {
    fire: 'Fire_SingleAttack_Level0_120_adv',
    ice: 'Ice_SingleAttack_Level0_120_adv',
    storm: 'Storm_SingleAttack_Level0_120_adv',
    life: 'Life_SingleAttack_Level0_120_adv',
};
const CREATURES = { 'fire-scout': 0, 'ice-scout': 1, 'life-scout': 3 };
const clamp = x => Math.min(1, Math.max(0, x));

function drawName(c, player, at, role, me, font, maxWidth) {
    c.save();
    c.font = `bold ${font}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const title = tr(role.title);
    const roleWidth = Math.min(maxWidth * .43, Math.ceil(c.measureText(title).width) + font * 1.3);
    const prefix = me ? tr('我') + ' · ' : '';
    const name = player.name || tr('队友');
    const room = maxWidth - roleWidth - font * 1.35;
    const letters = Array.from(name);
    let label = prefix + name;
    while (letters.length > 1 && c.measureText(label).width > room) {
        letters.pop();
        label = prefix + letters.join('') + '…';
    }
    const w = Math.min(maxWidth, roleWidth + c.measureText(label).width + font * 1.35);
    const h = Math.round(font * 1.94);
    c.translate(Math.round(at.x - w / 2), Math.round(at.y + 10));
    c.fillStyle = me ? '#fff2ad' : '#fffbe9';
    c.strokeStyle = me ? '#ffda57' : '#f4dfad';
    c.lineWidth = 2;
    c.shadowColor = '#32210688';
    c.shadowBlur = 4;
    c.shadowOffsetY = 2;
    c.beginPath();
    c.roundRect(0, 0, w, h, h / 2);
    c.fill();
    c.stroke();
    c.shadowColor = 'transparent';
    c.fillStyle = role.ink;
    c.beginPath();
    c.roundRect(1, 1, roleWidth, h - 2, h / 2);
    c.fill();
    c.fillStyle = '#fffbe9';
    c.fillText(title, roleWidth / 2 + 1, h / 2 + 1, roleWidth - font * .7);
    c.fillStyle = '#422716';
    c.fillText(label, (roleWidth + w) / 2, h / 2 + 1, w - roleWidth - font);
    c.restore();
}

function drawStarTrail(c, x, y, spread, size, t) {
    // Follow the moving feet on a high five. A pair of sparks traces the
    // same parabolic arc from both ends without crossing the nameplates.
    const rise = size * .19;
    c.save();
    c.translate(x, y);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-spread, 0);
    c.quadraticCurveTo(0, -rise * 2, spread, 0);
    c.lineWidth = size * .048;
    c.strokeStyle = '#ffad2780';
    c.stroke();
    c.lineWidth = size * .016;
    c.strokeStyle = '#fffbb8';
    c.stroke();
    const phase = (t * .4 + .52) % 1;
    const r = size * .048;
    c.fillStyle = '#fffed8';
    c.strokeStyle = '#ed9a1a';
    c.lineWidth = 1.4;
    for (const s of [-phase, 0, phase]) {
        const px = s * spread, py = rise * (s * s - 1);
        const radius = s ? r * Math.sin(phase * Math.PI) : r * 1.5;
        c.beginPath();
        c.moveTo(px, py - radius);
        c.lineTo(px + radius * .28, py - radius * .28);
        c.lineTo(px + radius, py);
        c.lineTo(px + radius * .28, py + radius * .28);
        c.lineTo(px, py + radius);
        c.lineTo(px - radius * .28, py + radius * .28);
        c.lineTo(px - radius, py);
        c.lineTo(px - radius * .28, py - radius * .28);
        c.closePath();
        c.stroke();
        c.fill();
    }
    c.restore();
}

function drawVictory(c, assets, at, size, t, reveal, bloom, meeting) {
    c.save();
    // Give the high five the foreground and lift the pot above their heads.
    const lift = bloom ? meeting : 0;
    c.translate(at.x, at.y - size * (.49 + lift * .19) + 3 * Math.sin(t * 3));
    const scale = reveal * (1 - lift * .36);
    c.scale(scale, scale);
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, size * .8);
    glow.addColorStop(0, '#fffde5');
    glow.addColorStop(.55, '#ffed8688');
    glow.addColorStop(1, '#ffbd2100');
    c.fillStyle = glow;
    c.fillRect(-size, -size, size * 2, size * 2);
    if (bloom) c.drawImage(bloom, -size * .42, -size * .42, size * .84, size * .84);
    else drawMagicStarIcon(c, assets, 1, -size * .32, -size * .32, size * .64, false);
    c.rotate(t * .33);
    for (let i = 0; i < 12; i++) {
        c.rotate(TAU / 12);
        const r = size * (.43 + .05 * Math.sin(t * 4 + i));
        const s = size * (i % 2 ? .035 : .065);
        c.fillStyle = i % 2 ? '#fffde8' : '#ffdc52';
        c.beginPath();
        c.moveTo(r - s, 0);
        c.lineTo(r, -s * .48);
        c.lineTo(r + s, 0);
        c.lineTo(r, s * .48);
        c.fill();
    }
    c.restore();
}

// Both seats stay fixed even when duties swap. Only the resolution sequence
// reads the hidden target and weakness, never poses or effects during play.
export function createDuetStage(canvas, assets) {
    const c = canvas.getContext('2d');
    const scenery = createBattleScenery();
    const effects = createSpellEffects(assets);
    const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    // Use the original scout atlas. The catalogue's pet aliases give two of
    // the three opponents the same appearance.
    void assets.ensureImage('creatures').catch(() => {});
    let previous, started, cheerStart, bloom, bloomLevel;

    function draw(model, now) {
        const { width: w, height: h } = canvas.getBoundingClientRect();
        if (!w || !h) return;
        const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
        const width = Math.round(w * dpr), height = Math.round(h * dpr);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        c.setTransform(width / w, 0, 0, height / h, 0, 0);
        c.clearRect(0, 0, w, h);
        if (!model?.players) return;
        const { key, game, turn, phase, players, me, attacker, enemy } = model;
        const stamp = [key, game, turn, phase].join('/');
        if (previous !== stamp) {
            previous = stamp;
            started = now;
            cheerStart = null;
        }
        if (model.cheer && model.peerCheer && cheerStart === null) cheerStart = now;
        const reduced = !!motion?.matches;
        const t = reduced ? 0 : now / 1000;
        const elapsed = reduced ? Infinity : now - started;
        const result = phase === 'play' ? null : model.last;
        const win = phase === 'won';
        const font = Math.max(12, Math.min(18, Math.round(w / 31), Math.round(h / 17)));
        const size = Math.min(h * .52, w * .32, 212);
        const spread = Math.min(w * .26, h * .72);
        const floor = h - font * 2 - 19;
        const seats = [-1, 1].map(side => ({ x: w / 2 + side * spread, y: floor }));
        const cheer = reduced || cheerStart === null ? 0 : clamp((now - cheerStart) / 1400);
        const meeting = Math.sin(clamp(cheer * 1.6) * Math.PI / 2)
            * Math.cos(clamp((cheer - .63) / .37) * Math.PI / 2);
        const foe = { x: w / 2, y: h * .54 };
        const monster = assets.content.monsters[enemy];
        const scene = scenery.get(CAMP, CAMP, assets.content);
        if (scene) {
            drawBattleBackground(c, scene.background, w, h);
            const radius = Math.min(w * .51, h * 1.27);
            const depth = Math.min(h * .41, radius * .65);
            c.drawImage(scene.disk, w / 2 - radius, h * .68 - depth, radius * 2, depth * 2);
        } else {
            c.fillStyle = '#8cb76e';
            c.fillRect(0, 0, w, h);
        }

        const impact = assets.effects.timeline.impact;
        const counter = elapsed / 820, attack = (elapsed - 370) / 900;
        const hit = result?.attackOK && result.guardOK ? clamp((attack - impact) * 2) : 0;
        const vanish = win ? hit : 0;
        const enemySize = Math.min(w * .36, h * .51);
        paintSoftShadow(c, foe.x, foe.y, size * .49, size * .12, .54 * (1 - vanish));
        if (vanish < 1) {
            drawAnimatedActor(c, foe, hit ? (win ? 'death' : 'hit') : 'idle', hit, -1, reduced, () => {
                const bob = Math.sin(t * 2.8) * 3;
                const box = [-enemySize / 2, -enemySize + bob, enemySize, enemySize];
                if (assets.images.has('creatures')) assets.tile(c, 'creatures', CREATURES[enemy], ...box);
                else assets.drawMonster(c, monster, ...box);
            });
        }
        const linked = model.partner?.together === true && model.partner.days >= 2;
        if (vanish > .45) {
            const level = linked ? Math.min(3, model.partner.days) : 0;
            if (level !== bloomLevel) {
                bloomLevel = level;
                bloom = level ? partnerBloom(level, 192) : null;
            }
            drawVictory(c, assets, foe, enemySize, t, (vanish - .45) / .55, bloom, meeting);
        }
        if (linked) drawStarTrail(c, w / 2, floor, spread + (size * .26 - spread) * meeting, size, t);

        const roles = seats.map((_, i) => i === attacker ? ATTACK : GUARD);
        seats.forEach((at, i) => {
            const x = at.x + (i ? 1 : -1) * (size * .26 - spread) * meeting;
            c.save();
            c.translate(x - at.x, 0);
            paintSoftShadow(c, at.x, at.y, size * .53, size * .13, .55);
            circleRune(c, at.x, at.y, size * .44, t * 6, roles[i].light);
            const hurt = result && !result.guardOK && i === model.target && counter >= impact;
            const progress = hurt ? (counter - impact) * 1.7 : (i === attacker ? attack : counter) * 2;
            const jump = meeting * size * .17 + (win && vanish && !reduced ? Math.abs(Math.sin(t * 4 + i * .45)) * size * .09 * vanish : 0);
            drawAnimatedActor(c, at, hurt ? 'hit' : 'cast', result ? progress : 0, i ? -1 : 1, reduced, () => {
                assets.hero.drawSave(c, players[i], -size / 2, -size - jump, t + i * 1.4, false, 1, {
                    portraitFrame: { w: size, h: size, padding: 0 },
                    facing: vanish === 1 && meeting < .05 ? 0 : i ? 1 : 2,
                    mounted: false, reducedMotion: reduced,
                });
            });
            c.restore();
        });
        if (cheer > .44 && cheer < 1) {
            const burst = (cheer - .44) / .56;
            c.save();
            c.translate(w / 2, floor - size * .6);
            c.globalAlpha = 1 - burst;
            for (let j = 0; j < 10; j++) {
                c.rotate(TAU / 10);
                c.fillStyle = j % 2 ? '#fff8c4' : '#ffcd44';
                c.beginPath();
                c.ellipse(0, size * (.1 + .6 * burst), size * .019, size * .085, 0, 0, TAU);
                c.fill();
            }
            c.restore();
        }
        if (result && !reduced && elapsed < 1300) {
            const target = seats[model.target];
            const defended = seats[model.choices[1 - attacker]];
            const visualScale = size / (115 * Math.min(1, w / 650, h / 330));
            const cast = (id, from, to, progress, failed = false) => effects.draw(c, {
                card: assets.dataset.cards[id], from, to, progress, failed, visualScale,
                width: w, height: h, seed: turn,
            });
            cast(BOLTS[monster.school], foe, target, counter);
            cast('Ice_GlobalShield', seats[1 - attacker], defended, elapsed / 1030);
            cast(BOLTS[model.choices[attacker]], seats[attacker], foe, attack, !result.attackOK || !result.guardOK);
        }
        const maxWidth = Math.min(w / 2 - 12, 2 * spread - 10, w - 2 * spread - 10);
        seats.forEach((at, i) => drawName(c, players[i], at, roles[i], me === i, font, maxWidth));
    }

    return { draw, dispose() { previous = bloom = bloomLevel = null; } };
}
