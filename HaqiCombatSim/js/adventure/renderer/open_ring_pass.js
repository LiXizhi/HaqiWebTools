// adventure/renderer/open_ring_pass.js — Renders classic MagicHaqi open-world battle rings, sculpted 3D stone disks, standing actors, card casts, spell VFX & storybook bilingual bubbles directly on #world.
import { drawAnimatedActor } from '../../actor_animation.js';
import { battleActorAction } from '../../actor_animation_core.js';
import { petBattleMood } from '../../adventure_pet_mood_core.js';
import { petAppearanceStage } from '../../adventure_pets_core.js';
import { battleDamageFeedback } from '../../battle_damage_feedback_core.js';
import {sparkProtected} from './control_spark.js';
import {drawPartyArc,drawPartyAmounts} from './party_effects.js';
import { drawBattlePointer } from '../../battle_pointer.js';
import { nextBattlePointer } from '../../battle_pointer_core.js';
import { createBattleScenery } from '../../battle_scenery.js';
import { battleDiskRect } from '../../battle_scenery_core.js';
import { battleTargetRects } from '../../battle_target_pick_core.js';
import { drawSchoolIcon } from '../../card_renderer.js';
import { tr } from '../../locale_runtime.js';
import { openRingSlotPoint } from '../../open_ring_core.js';
import { spellEffect } from '../../spell_effects_core.js';
import { speechPlacement } from '../../views/adventure/view_actor_speech.js';
import { drawOverheadStatus, drawStatusFeedback } from '../../views/adventure/view_adventure_overhead_status.js';
import { drawPetMood } from '../../views/adventure/view_adventure_pet_mood.js';
import { drawBattlePips } from '../../views/adventure/view_battle_pips.js';
import { drawUnitHitFlash } from '../../spell_vfx_primitives.js';
import { COLORS, PLATE, TAU, circleRune, ellipse, plate, text } from './primitives.js';

export function openRingDiskId(zone = 'camp') {
    if (['ice', 'dark', 'float'].includes(zone)) return 'disk-b';
    if (['fire', 'desert'].includes(zone)) return 'disk-c';
    return 'disk-a';
}

function clearingGroundColor(zone = 'camp') {
    if (zone === 'ice') return { inner: 'rgba(218, 232, 238, 0.78)', mid: 'rgba(206, 224, 232, 0.45)', edge: 'rgba(206, 224, 232, 0)' };
    if (zone === 'desert') return { inner: 'rgba(214, 189, 138, 0.78)', mid: 'rgba(204, 178, 128, 0.44)', edge: 'rgba(204, 178, 128, 0)' };
    if (zone === 'fire') return { inner: 'rgba(176, 124, 92, 0.74)', mid: 'rgba(164, 114, 84, 0.40)', edge: 'rgba(164, 114, 84, 0)' };
    if (zone === 'dark') return { inner: 'rgba(66, 90, 92, 0.76)', mid: 'rgba(56, 78, 82, 0.42)', edge: 'rgba(56, 78, 82, 0)' };
    return { inner: 'rgba(128, 158, 108, 0.74)', mid: 'rgba(122, 152, 104, 0.40)', edge: 'rgba(122, 152, 104, 0)' };
}

/** Compact miniature card preview hovering beside a fighter during an outside ambient ring's picking phase. */
function drawMiniPickedCard(ctx, assets, { x, y, card, school, reveal = 1, time = 0, reduced = false, layout }) {
    if (!card || reveal <= 0.02) return;
    const pop = reduced ? 1 : 0.78 + 0.22 * Math.sin(Math.min(1, reveal) * Math.PI * 0.5);
    const bob = reduced ? 0 : Math.sin(time * 0.004 + x * 0.03) * 2;
    const accent = COLORS[school] || '#c39a4e';
    const w = 38;
    const h = 50;
    const pos = layout?.avoidFocus({x:x-w/2, y:y-h/2-2, w, h:h+4});
    if (pos?.hidden) return;
    if (pos) { x = pos.left+w/2; y = pos.top+h/2+2; }
    const cost = card.pipcost === undefined ? '' : (Number(card.pipcost) < 0 || Number(card.pipcost) === 114 ? 'X' : String(card.pipcost));
    const shortName = tr(card.name || '').slice(0, 4);

    ctx.save();
    ctx.globalAlpha *= Math.min(1, reveal * 1.4);
    ctx.translate(x, y + bob);
    ctx.scale(pop, pop);

    // Warm storybook miniature card body
    ctx.shadowColor = 'rgba(18, 34, 24, 0.34)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#fff9e8';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 5.5);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Miniature upper spell art window
    const artX = -w / 2 + 3.5;
    const artY = -h / 2 + 3.5;
    const artW = w - 7;
    const artH = 26;
    ctx.fillStyle = `${accent}26`;
    ctx.beginPath();
    ctx.roundRect(artX, artY, artW, artH, 3);
    ctx.fill();

    const base = assets?.effects?.cards?.[card.key]?.base;
    const drewArt = base && assets?.skillArt?.drawSubject?.(ctx, base, artX + 2, artY + 1, artW - 4, artH - 2);
    if (!drewArt) {
        drawSchoolIcon(ctx, school || 'balance', 0, artY + artH / 2, 18);
    }

    // Pip cost corner jewel
    if (cost !== '') {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(w / 2 - 5, -h / 2 + 5.5, 6.2, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#fff9e8';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#fffdf7';
        ctx.font = '800 8px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cost, w / 2 - 5, -h / 2 + 5.8);
    }

    // Compact spell name at bottom of mini card
    ctx.fillStyle = '#382918';
    ctx.font = '700 8px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortName, 0, h / 2 - 9, w - 5);
    ctx.restore();
}

function ringInView(ring, viewRect) {
    if (!ring || !viewRect) return false;
    const padX = (ring.rx || 168) + 140;
    const padY = (ring.ry || 96) + 150;
    return (
        ring.x + padX >= viewRect.x
        && ring.x - padX <= viewRect.x + viewRect.w
        && ring.y + padY >= viewRect.y
        && ring.y - padY <= viewRect.y + viewRect.h
    );
}

function drawMiniCastCard(ctx, { x, y, card, school, progress, failed = false, reduced = false, layout, spectated }) {
    const alpha = Math.min(1, progress / 0.14, (1 - progress) / 0.18);
    if (alpha <= 0.02) return;
    const maxLift = reduced ? 0 : 14;
    const lift = maxLift * Math.sin(Math.min(1, progress / 0.3) * Math.PI * 0.5);
    const label = tr(card?.name || (failed ? '失误' : '魔法'));
    const cost = card?.pipcost === undefined ? '' : (Number(card.pipcost) < 0 || Number(card.pipcost) === 114 ? 'X' : String(card.pipcost));
    const accent = failed ? '#d68263' : (COLORS[school] || '#e4c267');

    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = '700 12px "PingFang SC", "Microsoft YaHei", sans-serif';
    const textWidth = Math.min(126, ctx.measureText(label).width);
    const w = Math.max(82, textWidth + 48);
    const h = 30;
    // Reserve the whole rise once per frame, so speech stays still as the card lifts.
    if (layout) {
        const pos = layout.banner({x:x-w/2, y:y-h/2-maxLift, w, h:h+maxLift}, spectated);
        if (pos?.hidden) { ctx.restore(); return; }
        if (pos) {
            x = pos.left + w/2;
            y = pos.top + h/2 + maxLift;
        }
    }
    ctx.translate(x, y - lift);
    ctx.shadowColor = 'rgba(13, 35, 31, 0.45)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#fff9e6';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 9);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    drawSchoolIcon(ctx, school || 'balance', -w / 2 + 15, 0, 20);
    ctx.fillStyle = '#263a31';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, -w / 2 + 28, 0.5, w - 48);

    if (cost !== '') {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(w / 2 - 12, 0, 8.5, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fffdf7';
        ctx.font = '800 10px "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(cost, w / 2 - 12, 0.5);
    }
    ctx.restore();
}

export function drawBilingualWorldBubble(ctx, {
    x, y, text: mainText, hint = '', alpha = 1, bounds = null, below = false,
    place = null, compactWidth = null, screenScale = null, compact = false,
}) {
    if (!mainText || alpha <= 0.02) return null;
    ctx.save();
    ctx.globalAlpha *= alpha;
    // The AI help camera zooms out to fit the whole ring. Keep the
    // spectator's own exchange at HUD text sizes in CSS pixels.
    const bodySize = screenScale ? Math.max(12, (compact ? 12 : 14) / screenScale) : 12;
    const hintSize = screenScale ? Math.max(10, (compact ? 10 : 12) / screenScale) : 10;
    const bodyFont = `700 ${bodySize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    const hintFont = `500 ${hintSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    const bodyStep = bodySize + 2.5;
    const hintStep = hintSize + 2.5;
    const maxW = Math.min(screenScale ? 248 / screenScale : 248, compactWidth ?? Infinity,
        bounds?.maxX > bounds?.minX ? bounds.maxX - bounds.minX : Infinity);
    const wrap = (str, font) => {
        ctx.font = font;
        // In the narrow space beside the hand, prefer Korean word and
        // Chinese/Japanese phrase boundaries before splitting a long phrase.
        const grouped = screenScale && /[ぁ-んァ-ヶ가-힣。！？]/.test(str);
        const tokens = grouped
            ? str.match(/[^\s，。？！、；：:?!.,;]+[，。？！、；：:?!.,;]*|\s+|./gu)
            : str.match(/[\p{Script=Latin}0-9'-]+[?!.,;:]*|\s+|.[，。？！、；：:]*/gu);
        const lines = [];
        let cur = '';
        const append = token => {
            if (ctx.measureText(cur + token).width > maxW - 22 && cur.trim()) {
                lines.push(cur.trim());
                cur = token.trimStart();
            } else {
                cur += token;
            }
        };
        for (const token of tokens || [str]) {
            if (grouped && token.length > 1 && ctx.measureText(token).width > maxW - 22) {
                for (const part of token.match(/.[，。？！、；：:?!.,;]*/gu)) append(part);
            } else append(token);
        }
        if (cur.trim()) lines.push(cur.trim());
        return lines;
    };
    const mainLines = wrap(mainText, bodyFont);
    const hintLines = hint ? wrap(hint, hintFont) : [];
    if (!screenScale) {
        mainLines.splice(3);
        if (!compactWidth) hintLines.splice(2);
    }

    ctx.font = bodyFont;
    let innerW = Math.max(...mainLines.map(l => ctx.measureText(l).width), 46);
    if (hintLines.length) {
        ctx.font = hintFont;
        innerW = Math.max(innerW, ...hintLines.map(l => ctx.measureText(l).width));
    }
    const w = Math.min(maxW, innerW + 22);
    const h = mainLines.length * bodyStep + (hintLines.length ? hintLines.length * hintStep + 2 : 0) + 10;
    let left = x - w / 2;
    let top = below ? y + 8 : y - h - 8;
    if (bounds) {
        if (Number.isFinite(bounds.minX)) left = Math.max(bounds.minX, left);
        if (Number.isFinite(bounds.maxX)) left = Math.min(bounds.maxX - w, left);
        if (Number.isFinite(bounds.minY)) top = Math.max(bounds.minY, top);
        if (Number.isFinite(bounds.maxY)) top = Math.min(bounds.maxY - h, top);
    }
    if (place) {
        const position = place({x:left, y:top, w, h, below});
        if (!position) {
            ctx.restore();
            return null;
        }
        ({left, top, below} = position);
    }
    const centerX = left + w / 2;
    const tailX = Math.max(left + 14, Math.min(left + w - 14, x));

    // Warm MagicHaqi storybook parchment speech callout (matches adventure_storybook.css)
    const paperGrad = ctx.createLinearGradient(left, top, left, top + h);
    paperGrad.addColorStop(0, '#fffaf0');
    paperGrad.addColorStop(1, '#f3e1b6');
    ctx.shadowColor = 'rgba(32, 22, 10, 0.28)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = paperGrad;
    ctx.strokeStyle = '#b6893e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(left, top, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // Inner subtle parchment highlight + school accent bar on top edge
    ctx.strokeStyle = 'rgba(255, 253, 244, 0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(left + 1.5, top + 1.5, w - 3, h - 3, 8.5);
    ctx.stroke();

    // Speech tail matching parchment fill & gold rim
    const rim = below ? top : top + h;
    const direction = below ? -1 : 1;
    ctx.fillStyle = below ? '#fffaf0' : '#f3e1b6';
    ctx.strokeStyle = '#b6893e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tailX - 6, rim - direction);
    ctx.lineTo(tailX, rim + 6 * direction);
    ctx.lineTo(tailX + 6, rim - direction);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cover seam between tail and box
    ctx.fillRect(tailX - 5.5, rim - (below ? 0.5 : 2.5), 11, 3);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#3b2917';
    ctx.font = bodyFont;
    mainLines.forEach((line, i) => ctx.fillText(line, centerX, top + 5 + i * bodyStep, w - 14));
    if (hintLines.length) {
        ctx.fillStyle = '#79603f';
        ctx.font = hintFont;
        hintLines.forEach((line, i) => ctx.fillText(line, centerX, top + 6 + mainLines.length * bodyStep + i * hintStep, w - 14));
    }
    ctx.restore();
    return { x: left, y: top, w, h };
}

// Convert the measured bubble to CSS pixels once, just like DOM actor speech.
// A camera shift or rotation starts a fresh layout with the new HUD footprint.
function plazaSpeechLayout(cam, canvas, bubbles, hero, time, hud, placements, spectatedRing) {
    const controls = hud?.hudRects;
    if (!controls || !cam || !canvas?.clientHeight) return null;
    const {scale} = cam;
    const viewport = {width:canvas.clientWidth, height:canvas.clientHeight};
    const project = ({x, y, w, h}) => ({
        x:(x-cam.x)*scale, y:(y-cam.y)*scale, width:w*scale, height:h*scale,
    });
    const occupied = [...controls];
    const focus = hud.worldFocus && project(hud.worldFocus);
    if (focus) occupied.push(focus);
    const actors = [], faces = [];
    const personal = [], replies = [], chatter = [], casts = [];
    const actor = (at, foot) => project({x:at.x-32, y:at.y-88, w:64, h:88+foot});
    if (hero) occupied.push(actor(hero, 32));
    for (const b of bubbles) {
        if (b.actorId && time <= b.until) actors.push(actor(b, 48));
    }

    // Hold the current reply or named cast steady as the banner fades.
    // A new utterance has its own identity, even if the words are identical.
    const focused = spectatedRing?.bubbles?.find(b => (b.cheerReply || b.helpReply) && time <= b.until)
        ?? spectatedRing?.bubbles?.find(b => b.ambientCast && time <= b.until);
    function recall(key) {
        const last = placements.get(key);
        if (!last || last.scale !== scale || last.camX !== cam.x || last.camY !== cam.y
            || last.width !== viewport.width || last.height !== viewport.height) return null;
        return clearOf(last.rect, occupied) && clearOf(last.rect, faces) ? last : null;
    }
    function remember(key, box, style) {
        placements.set(key, {...viewport, scale, camX:cam.x, camY:cam.y, box, rect:project(box), ...style});
    }
    const gap = 8;
    function clearOf(rect, obstacles) {
        // Projecting a world position back to CSS pixels can turn 508 into 507.99999999999994.
        const separation = gap - 1e-6;
        return obstacles.every(r => rect.x + rect.width + separation <= r.x || r.x + r.width + separation <= rect.x
            || rect.y + rect.height + separation <= r.y || r.y + r.height + separation <= rect.y);
    }
    function fit(target, avoidFaces = false, blocked = occupied) {
        const size = {width:target.width, height:target.height};
        const center = target.x + size.width/2;
        const y = target.y + size.height + 10;
        // A short landscape screen may have space diagonally across from
        // the speaker, with both the head and the column below it blocked.
        const edges = center < viewport.width/2 ? [0, viewport.width] : [viewport.width, 0];
        const required = avoidFaces ? blocked.concat(faces) : blocked;
        for (const obstacles of [blocked.concat(actors), required]) {
            for (const x of [center, ...edges]) {
                const rect = speechPlacement({x, y}, size, viewport, obstacles);
                if (!rect) continue;
                return {left:cam.x + rect.x/scale, top:cam.y + rect.y/scale};
            }
        }
        // A narrow gap between other lines may be away from both edges
        // and the speaker. Probe its left edge with room for the speech tail.
        const lefts = [gap, ...required.map(r => r.x + r.width + gap)];
        for (const left of lefts) {
            if (left < gap || left + size.width > viewport.width - gap) continue;
            const anchor = {x:left + size.width/2, y:gap*2 + size.height};
            const rect = speechPlacement(anchor, size, viewport, required, gap);
            if (rect) return {left:cam.x + rect.x/scale, top:cam.y + rect.y/scale};
        }
        return null;
    }
    function place(bubble, preferred, avoidFaces) {
        const pos = fit(project(preferred), avoidFaces);
        if (pos) return {...pos, below:pos.top+preferred.h/2 > bubble.y-48};
        // Keep the farewell in its original HUD-safe band even if the scene
        // fills up. Passive chatter can wait until the next animation frame.
        return bubble.farewell ? {left:preferred.x, top:preferred.y, below:preferred.below} : null;
    }
    function reserve(box) {
        if (box) occupied.push(project(box));
    }
    // Leave room for the second voice. Try stacking narrow cheers from
    // the top, then reflow beside the hand before covering a fighter.
    function drawExchange(ctx, at, options, bubble) {
        const previous = bubble && bubble === focused && recall(bubble);
        if (previous) {
            const {box, compact, compactWidth} = previous;
            const kept = drawBilingualWorldBubble(ctx, {
                ...options, screenScale:scale, compact, compactWidth,
                place:rect => rect.w === box.w && rect.h === box.h
                    ? {left:box.x, top:box.y, below:box.y+box.h/2 > at.y-48} : null,
            });
            if (kept) return kept;
        }
        const widths = at.spectatorCheer ? [248, 112, 144, 96] : [248, 144, 112, 96];
        // A three-line response can also fit beside the HUD switch on
        // a 320px phone. Actual control bounds still decide whether it fits.
        if (!at.spectatorCheer && viewport.width < viewport.height) widths.splice(1, 0, 190);
        // A passive cast may wait for room. It never covers a face.
        const faceOptions = bubble?.ambientCast ? [true] : faces.length ? [true, false] : [false];
        for (const avoidFaces of faceOptions) {
            for (const compact of [false, true]) {
                for (const width of widths) {
                    const stack = at.spectatorCheer && width < 248;
                    const box = drawBilingualWorldBubble(ctx, {
                        ...options, screenScale:scale, compact, compactWidth:width/scale,
                        place:rect => place(at, stack ? {...rect, y:cam.y} : rect, avoidFaces),
                    });
                    if (box) {
                        if (bubble && bubble === focused) remember(focused, box, {compact, compactWidth:width/scale});
                        return box;
                    }
                }
            }
        }
        return null;
    }
    // A walking player may be about to touch something in the world.
    // Keep incidental labels near their caster or omit the label for this
    // frame if there is no space. The spell and player battles are unchanged.
    function avoidFocus(box) {
        if (!focus || clearOf(project(box), [focus])) return null;
        const pos = fit(project(box), true);
        if (!pos || Math.abs(pos.left-box.x) > box.w/2+45 || Math.abs(pos.top-box.y) > box.h+52) {
            return {hidden:true};
        }
        reserve({...box, x:pos.left, y:pos.top});
        return pos;
    }
    return {
        reserve,
        avoidFocus,
        banner(box, spectated) {
            const target = project(box);
            if (target.x+target.width <= 0 || target.x >= viewport.width
                || target.y+target.height <= 0 || target.y >= viewport.height) return null;
            if (!spectated) {
                const pos = avoidFocus(box);
                if (pos) return pos;
                occupied.push(target);
                return null;
            }
            // The presentation copies its event each frame. Keep a displaced
            // banner with the original cast through the end of its fade.
            const animation = spectatedRing.animation;
            const cast = animation?.events?.[animation.index];
            const pinned = recall(cast);
            if (pinned && pinned.box.w === box.w && pinned.box.h === box.h) {
                occupied.push(pinned.rect);
                return {left:pinned.box.x, top:pinned.box.y};
            }
            const previous = recall(focused);
            const alternate = previous && fit(target, true, occupied.concat(previous.rect));
            const pos = alternate || fit(target);
            if (pos) {
                const placed = {...box, x:pos.left, y:pos.top};
                reserve(placed);
                if (alternate && cast) remember(cast, placed);
            } else occupied.push(target);
            return pos;
        },
        fighter(at, spectated) {
            actors.push(actor(at, 34));
            // When a hand leaves little space, the area below a face
            // can still fit a reply without hiding the expression.
            if (spectated) faces.push(project({x:at.x-24, y:at.y-78, w:48, h:44}));
        },
        ringLine(at, bubble, options) {
            const priority = bubble === focused || bubble.cheerReply || bubble.helpReply;
            (priority ? replies : casts).push({at, options, bubble});
        },
        worldLine(at, options) {
            (at.speakerName && !at.companionCue ? chatter : personal).push({at, options});
        },
        draw(ctx) {
            for (const group of [personal, replies, chatter, casts]) {
                for (const {at, options, bubble} of group) {
                    const direct = at.spectatorCheer || at.companionCue || group === replies;
                    const passive = group === chatter || group === casts;
                    // Zooming out for the hand can otherwise shrink a
                    // bystander's hint to less than six CSS pixels.
                    const screenScale = passive && spectatedRing ? scale : null;
                    reserve(direct ? drawExchange(ctx, at, options, bubble)
                        : drawBilingualWorldBubble(ctx, {
                            ...options, screenScale, compact:true,
                            place:rect => place(at, rect, passive),
                        }));
                }
            }
        },
    };
}

export function createOpenRingPass({ assets, ctx, cam, effects, reducedMotion, avatar, monster, creature }) {
    const battleScenery = createBattleScenery();
    const placements = new WeakMap();
    let lastPlayerProjection = null;

    function collectSceneState(rings = [], viewRect) {
        const visibleRings = [];
        const hiddenEncounterIds = new Set();
        const hiddenSocialIds = new Set();
        const ringObjects = [];
        let hideHeroInWorld = false;
        let activePlayerRing = null;

        for (const ring of rings || []) {
            if (!ring?.battle) continue;
            if (ring.encounterId) hiddenEncounterIds.add(ring.encounterId);
            for (const id of ring.socialIds || []) hiddenSocialIds.add(id);
            if (ring.incomingAlly?.profileId) hiddenSocialIds.add(ring.incomingAlly.profileId);
            if (ring.mine) hideHeroInWorld = true;
            if (ring.isPlayerRing) {
                hideHeroInWorld = true;
                activePlayerRing = ring;
            }
        }
        for (const ring of rings || []) {
            if (!ring?.battle) continue;
            // While inside the player's own battle, #battle-canvas renders the full cinematic battle stage over #world;
            // suppress world-space ring objects so there are zero double sprites or background ring leaks.
            if (activePlayerRing) continue;
            if (!ringInView(ring, viewRect)) continue;
            visibleRings.push(ring);

            for (const side of ['near', 'far']) {
                for (const [idx, unit] of ring.battle.sides[side].entries()) {
                    const at = openRingSlotPoint(ring, side, unit.slot ?? idx);
                    ringObjects.push({
                        kind: 'ring-unit',
                        x: at.x,
                        y: at.y,
                        ring,
                        unit,
                        isPlayerRing: false,
                    });
                }
            }
            if (ring.incomingAlly) {
                ringObjects.push({
                    kind: 'ring-incoming',
                    x: ring.incomingAlly.x,
                    y: ring.incomingAlly.y,
                    ring,
                    incoming: ring.incomingAlly,
                });
            }
        }
        return { visibleRings, hiddenEncounterIds, hiddenSocialIds, ringObjects, hideHeroInWorld, activePlayerRing };
    }

    /** Softly masks baked ground stones/pebbles around the active battle site during combat while keeping live island edges visible. */
    function drawClearing(activePlayerRing, { save = null } = {}) {
        if (!activePlayerRing) return;
        const rx = (activePlayerRing.rx || 204) * 1.95;
        const ry = (activePlayerRing.ry || 110) * 2.05;
        const palette = clearingGroundColor(save?.zone || 'camp');
        ctx.save();
        ctx.translate(activePlayerRing.x, activePlayerRing.y);
        ctx.scale(1, ry / rx);
        const grad = ctx.createRadialGradient(0, 0, rx * 0.22, 0, 0, rx);
        grad.addColorStop(0, palette.inner);
        grad.addColorStop(0.62, palette.mid);
        grad.addColorStop(1, palette.edge);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, TAU);
        ctx.fill();
        ctx.restore();
    }

    function drawGround(visibleRings, { time, save = null, activePlayerRing = null }) {
        lastPlayerProjection = null;
        const t = time / 1000;
        const diskImage = battleScenery.getDisk(openRingDiskId(save?.zone || 'camp'));
        for (const ring of visibleRings) {
            const rx = ring.rx || 204;
            const ry = ring.ry || 110;
            const battle = ring.battle;
            const pres = ring.presentation;
            const ev = pres?.event;
            const p = pres?.progress || 0;
            const active = !!ring.isPlayerRing;
            const backgroundDuringBattle = !!activePlayerRing && !active;

            ctx.save();
            if (backgroundDuringBattle) ctx.globalAlpha *= 0.58;

            // Soft warm magic aura blending the sculpted 3D stone disk organically onto the island grass
            const halo = ctx.createRadialGradient(ring.x, ring.y, rx * 0.42, ring.x, ring.y, rx * 1.16);
            halo.addColorStop(0, active ? 'rgba(255, 238, 178, 0.28)' : 'rgba(246, 224, 154, 0.20)');
            halo.addColorStop(0.72, active ? 'rgba(222, 186, 102, 0.14)' : 'rgba(130, 182, 150, 0.10)');
            halo.addColorStop(1, 'rgba(30, 77, 59, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.ellipse(ring.x, ring.y + 4, rx * 1.16, ry * 1.2, 0, 0, TAU);
            ctx.fill();

            // Grounded drop shadow beneath the sculpted stone battle stage
            ellipse(ctx, ring.x, ring.y + 11, rx * 1.01, ry * 1.02, active ? 'rgba(14, 34, 28, 0.36)' : 'rgba(14, 34, 28, 0.26)');

            if (diskImage) {
                const rect = battleDiskRect(ring.x, ring.y, rx);
                ctx.drawImage(diskImage, rect.x, rect.y, rect.w, rect.h);
            } else {
                // Warm stone & gold vector fallback while WebP disk decodes
                ellipse(ctx, ring.x, ring.y + 3, rx, ry, '#8d7a55');
                ellipse(ctx, ring.x, ring.y, rx - 5, ry - 4, '#eadec0');
                circleRune(ctx, ring.x, ring.y, rx * 0.94, reducedMotion.matches ? 0 : t * 0.4, '#e5c16b');
                circleRune(ctx, ring.x, ring.y, rx * 0.6, reducedMotion.matches ? 0 : -t * 0.6, '#b89b62');
            }

            // Active spell aura environment (if any)
            const aura = pres && Object.hasOwn(pres, 'aura') ? pres.aura : battle.aura;
            if (aura?.cardKey) {
                effects.drawEnvironment(ctx, {
                    card: battle.resolved.cards[aura.cardKey],
                    center: { x: ring.x, y: ring.y },
                    radius: rx * 0.92,
                    time: t,
                    reducedMotion: reducedMotion.matches,
                });
            }

            // 8 seat runes (clean subtle gold accents on active player ring; clear join hint on outside-viewed ambient rings)
            const occupiedNear = new Map(battle.sides.near.map((u, i) => [u.slot ?? i, u]));
            const occupiedFar = new Map(battle.sides.far.map((u, i) => [u.slot ?? i, u]));
            const pulse = reducedMotion.matches ? 1 : 0.72 + 0.28 * Math.sin(t * 3.0);

            for (let slot = 0; slot < 4; slot++) {
                const nearAt = openRingSlotPoint(ring, 'near', slot);
                const nearUnit = occupiedNear.get(slot);
                if (nearUnit) {
                    const schoolColor = COLORS[nearUnit.school] || '#e8c468';
                    ctx.save();
                    ctx.globalAlpha *= 0.62;
                    ellipse(ctx, nearAt.x, nearAt.y + 2, 24, 12, `${schoolColor}36`);
                    circleRune(ctx, nearAt.x, nearAt.y + 1, 22, reducedMotion.matches ? 0 : t * 0.24, schoolColor);
                    ctx.restore();
                } else if (!backgroundDuringBattle) {
                    ctx.save();
                    ctx.globalAlpha *= (active ? 0.34 : (ring.joinable ? 0.78 : 0.38)) * pulse;
                    ellipse(ctx, nearAt.x, nearAt.y + 2, 22, 11, active ? 'rgba(232, 198, 114, 0.18)' : 'rgba(130, 238, 210, 0.22)');
                    circleRune(ctx, nearAt.x, nearAt.y + 1, 20, reducedMotion.matches ? 0 : -t * 0.35, active ? '#d8b664' : '#92f0d6');
                    if (!active && ring.joinable && slot === [0, 1, 2, 3].find(s => !occupiedNear.has(s))) {
                        ctx.globalAlpha = 0.92;
                        text(ctx, '加入', nearAt.x, nearAt.y + 18, 10, '#fff8de');
                    }
                    ctx.restore();
                }

                const farAt = openRingSlotPoint(ring, 'far', slot);
                const farUnit = occupiedFar.get(slot);
                if (farUnit) {
                    ctx.save();
                    ctx.globalAlpha *= 0.56;
                    ellipse(ctx, farAt.x, farAt.y + 2, 24, 12, 'rgba(218, 118, 92, 0.30)');
                    circleRune(ctx, farAt.x, farAt.y + 1, 22, reducedMotion.matches ? 0 : -t * 0.24, '#e69b7b');
                    ctx.restore();
                }
            }

            if (!ring.isPlayerRing) {
                text(ctx, ring.live?'在线 · 第 '+battle.turn+' 回合':'AI 切磋 · 第 '+battle.turn+' 回合',ring.x,ring.y+ry+18,13,'#fff8de');
            }
            // Active turn pointer inside the sculpted compass center
            const worldPositions = {};
            for (const side of ['near', 'far']) {
                for (const [i, u] of battle.sides[side].entries()) {
                    worldPositions[u.id] = openRingSlotPoint(ring, side, u.slot ?? i);
                }
            }
            const pointer = pres?.pointer || (ev?.type === 'movearrow' ? { from: ev.from, to: ev.caster, progress: p } : { to: ev?.caster || nextBattlePointer(battle) });
            if (!battle.finished || pres) {
                drawBattlePointer(ctx, {
                    center: { x: ring.x, y: ring.y },
                    radius: rx * 0.85,
                    from: worldPositions[pointer.from],
                    to: worldPositions[pointer.to],
                    progress: pointer.progress,
                    reduced: reducedMotion.matches,
                });
            }

            // True 2.5D depth sandwich (back pass): floor cracks, trails & back ring arcs behind standing ring fighters.
            if (ev?.type === 'cast' || ev?.type === 'fizzle') {
                const card = battle.resolved.cards[ev.card];
                const spec = card ? spellEffect(assets.effects, card) : null;
                const affectedIds = ev.type === 'cast' && ev.label !== 'reflection' && ev.sourceType !== 'reflection' && spec?.area
                    ? Object.values(battle.unitsById)
                        .filter(u => u.side === (battle.unitsById[ev.target]?.side || battle.unitsById[ev.caster]?.side) && (pres?.hp?.[u.id] ?? u.hp) > 0)
                        .map(u => u.id)
                    : [];
                const center = { x: ring.x, y: ring.y };
                const from = worldPositions[ev.caster] || center;
                const to = worldPositions[ev.target] || from;
                if (ev.relay && spec) {
                    drawPartyArc(ctx, {
                        from, to, progress: p, targets: affectedIds.map(id => worldPositions[id]),
                        school: card?.spellSchool, painterly: assets.skillArt?.painterly,
                        reducedMotion: reducedMotion.matches, layer: 'back',
                    }, spec, spec.kind === 'summon' ? assets.effects.timeline.summonImpact : assets.effects.timeline.impact);
                } else {
                    effects.draw(ctx, {
                        card,
                        progress: p,
                        from,
                        to,
                        center,
                        width: (ring.rx || 204) * 2.5,
                        height: (ring.ry || 110) * 2.9,
                        visualScale: ring.isPlayerRing ? 0.96 : 0.72,
                        targets: affectedIds.map(id => worldPositions[id]).filter(Boolean),
                        seed: `${ev.round || battle.turn}:${ev.caster}:${ev.card}`,
                        reducedMotion: reducedMotion.matches,
                        failed: ev.type === 'fizzle',
                        reflection: ev.label === 'reflection',
                        environmentManaged: true,
                        layer: 'back',
                    });
                }
            }

            ctx.restore();
        }
    }

    function beginPlayerProjection() {
        lastPlayerProjection = {
            positions: {},
            actorBounds: {},
            speechAnchors: {},
            statusTargets: [],
        };
    }

    function drawRingUnit(o, { save, time }) {
        const { ring, unit, isPlayerRing } = o;
        const battle = ring.battle;
        const pres = ring.presentation;
        const ev = pres?.event;
        const p = pres?.progress || 0;
        const t = time / 1000;
        const hp = pres?.hp?.[unit.id] ?? unit.hp;
        const hit = pres?.reactions?.find(r => r.target === unit.id);
        const joiningNow = ev?.type === 'ally_join' && ev.unit === unit.id;
        const pose = joiningNow
            ? { action: 'idle', progress: 0 }
            : hp > 0 && hit
                ? { action: 'hit', progress: hit.progress }
                : battleActorAction(unit.id, hp, ev, p);

        const facing = unit.side === 'far' ? 1 : 2;
        const bounds = {};
        const worldAt = { x: o.x, y: o.y };
        const actorScale = isPlayerRing ? 1.08 : 0.88;

        ctx.save();
        if (joiningNow) {
            const beamAlpha = Math.sin(p * Math.PI);
            const grad = ctx.createLinearGradient(o.x, o.y - 160, o.x, o.y + 12);
            grad.addColorStop(0, 'rgba(130, 232, 255, 0)');
            grad.addColorStop(0.65, `rgba(130, 232, 255, ${(0.55 * beamAlpha).toFixed(2)})`);
            grad.addColorStop(1, `rgba(255, 236, 152, ${(0.85 * beamAlpha).toFixed(2)})`);
            ctx.fillStyle = grad;
            ctx.fillRect(o.x - 28, o.y - 160, 56, 172);
        }

        drawAnimatedActor(ctx, worldAt, pose.action, pose.progress, unit.side === 'near' ? 1 : -1, reducedMotion.matches, () => {
            if (isPlayerRing && unit.id === 'hero') {
                avatar(ctx, { ...save, facing, mountId: null }, 0, 0, t, false, actorScale, false, null, bounds);
                // Render the hero's support pet beside them on the ring just like the original battle stage
                const supportId = save?.formation?.[save.heroSlot];
                const support = save?.pets?.[supportId];
                if (support && assets.content?.pets?.[support.speciesId]?.art) {
                    ctx.save();
                    ctx.translate(32, 2);
                    drawPetMood(ctx, petBattleMood(hp, unit.maxHp, assets.content), time, reducedMotion.matches, 42, column =>
                        assets.drawPet(ctx, support.speciesId, petAppearanceStage(support, assets.content), -21, -42, 42, 42, column));
                    ctx.restore();
                }
            } else if (unit.arenaProfile) {
                avatar(ctx, { ...unit.arenaProfile, facing, mountId: null }, 0, 0, t, false, actorScale, false, null, bounds);
            } else if (unit.isMob) {
                monster(ctx, unit.template, 0, 0, t, 0.92 * actorScale, { facing: -1, shell:sparkProtected(unit,pres?.status?.[unit.id]) });
            } else if (unit.speciesId && assets.content.pets?.[unit.speciesId]?.art) {
                assets.drawPet(ctx, unit.speciesId, 0, -34 * actorScale, -68 * actorScale, 68 * actorScale, 68 * actorScale);
            } else {
                creature(ctx, unit.isMob ? unit.template?.id : 'pet', 0, 0, t, 0.78 * actorScale);
            }
        });
        ctx.restore();

        if (!Number.isFinite(bounds.hitTop)) Object.assign(bounds, { left: -46, right: 46, hitTop: -92, bottom: 0 });

        // Original battle_canvas_renderer crisp nameplate & rounded HP bar directly on the stone ring
        const bw = isPlayerRing ? 92 : 66;
        const barTop = o.y + 25;
        const plateStyle = isPlayerRing && unit.id === 'hero'
            ? PLATE.hero
            : unit.isMob
                ? PLATE.mob
                : PLATE.social;
        plate(ctx, unit.name, o.x, o.y + 15, plateStyle, unit.school || 'balance');
        ctx.fillStyle = '#173843';
        ctx.beginPath();
        ctx.roundRect(o.x - bw / 2, barTop, bw, 9, 4.5);
        ctx.fill();
        ctx.fillStyle = unit.isMob ? '#d39a7a' : '#8ccc8a';
        ctx.beginPath();
        ctx.roundRect(o.x - bw / 2 + 1.5, barTop + 1.5, Math.max(0, (bw - 3) * Math.max(0, hp) / Math.max(1, unit.maxHp)), 6, 3);
        ctx.fill();

        const statusHits = drawOverheadStatus(ctx, unit, battle, {
            x: o.x,
            y: o.y,
            statusBottom: o.y + (bounds.top ?? bounds.hitTop ?? -88) - 10,
        }, 900, hp, pres?.status?.[unit.id]);
        drawBattlePips(ctx, worldAt, pres?.pips?.[unit.id] ?? unit.pips, { hp });

        if (isPlayerRing) {
            if (!lastPlayerProjection) beginPlayerProjection();
            const sx = (o.x - cam.x) * cam.scale;
            const sy = (o.y - cam.y) * cam.scale;
            lastPlayerProjection.positions[unit.id] = { x: sx, y: sy };
            lastPlayerProjection.actorBounds[unit.id] = {
                left: bounds.left * cam.scale,
                right: bounds.right * cam.scale,
                hitTop: bounds.hitTop * cam.scale,
                bottom: bounds.bottom * cam.scale,
            };
            lastPlayerProjection.speechAnchors[unit.id] = {
                x: sx,
                y: sy + (bounds.hitTop ?? -88) * cam.scale,
            };
            for (const hitBox of statusHits) {
                lastPlayerProjection.statusTargets.push({
                    ...hitBox,
                    x: (hitBox.x - cam.x) * cam.scale,
                    y: (hitBox.y - cam.y) * cam.scale,
                    width: hitBox.width * cam.scale,
                    height: hitBox.height * cam.scale,
                });
            }
        }
    }

    function drawIncomingAlly(o, { time }) {
        const { incoming } = o;
        const t = time / 1000;
        ctx.save();
        circleRune(ctx, o.x, o.y + 2, 24, reducedMotion.matches ? 0 : t * 2.5, '#8ceeff');
        avatar(ctx, { ...incoming.profile, facing: incoming.facing ?? 2, mountId: null }, o.x, o.y, t, true, 0.98, false);
        plate(ctx, `${incoming.profile.name} · 赶来助阵`, o.x, o.y + 18, PLATE.social, incoming.profile.school);
        ctx.restore();
    }

    function drawEffectsAndBubbles(visibleRings, { time, worldBubbles = [], hero = null, speechHud = null, spectatedRing = null, activePlayerRing = null }) {
        const layout = activePlayerRing ? null
            : plazaSpeechLayout(cam, ctx.canvas, worldBubbles, hero, time, speechHud, placements, spectatedRing);
        for (const ring of visibleRings) {
            const backgroundDuringBattle = !!activePlayerRing && !ring.isPlayerRing;
            const battle = ring.battle;
            const pres = ring.presentation;
            const ev = pres?.event;
            const p = pres?.progress || 0;
            const worldPositions = {};
            for (const side of ['near', 'far']) {
                for (const [i, u] of battle.sides[side].entries()) {
                    worldPositions[u.id] = openRingSlotPoint(ring, side, u.slot ?? i);
                    layout?.fighter(worldPositions[u.id], ring === spectatedRing);
                }
            }
            const center = { x: ring.x, y: ring.y };
            const feedback = battleDamageFeedback(ev, p, pres?.reactions || [], reducedMotion.matches);

            if (ev?.type === 'cast' || ev?.type === 'fizzle') {
                const card = battle.resolved.cards[ev.card];
                const spec = card ? spellEffect(assets.effects, card) : null;
                const affectedIds = ev.type === 'cast' && ev.label !== 'reflection' && ev.sourceType !== 'reflection' && spec?.area
                    ? Object.values(battle.unitsById)
                        .filter(u => u.side === (battle.unitsById[ev.target]?.side || battle.unitsById[ev.caster]?.side) && (pres?.hp?.[u.id] ?? u.hp) > 0)
                        .map(u => u.id)
                    : [];
                const from = worldPositions[ev.caster] || center;
                const to = worldPositions[ev.target] || from;
                if (ev.relay && spec) {
                    drawPartyArc(ctx,{from,to,progress:p,targets:affectedIds.map(id=>worldPositions[id]),
                        school:card?.spellSchool,painterly:assets.skillArt?.painterly,reducedMotion:reducedMotion.matches,layer:'front'},spec,spec.kind==='summon'?assets.effects.timeline.summonImpact:assets.effects.timeline.impact);
                } else effects.draw(ctx, {
                    card,
                    progress: p,
                    from,
                    to,
                    center,
                    width: (ring.rx || 204) * 2.5,
                    height: (ring.ry || 110) * 2.9,
                    visualScale: ring.isPlayerRing ? 0.96 : 0.72,
                    targets: affectedIds.map(id => worldPositions[id]).filter(Boolean),
                    seed: `${ev.round || battle.turn}:${ev.caster}:${ev.card}`,
                    reducedMotion: reducedMotion.matches,
                    failed: ev.type === 'fizzle',
                    reflection: ev.label === 'reflection',
                    environmentManaged: true,
                    layer: 'front',
                });
                // Mini card-cast banner (skip on dimmed background rings while player is actively battling)
                if (!backgroundDuringBattle) {
                    const casterUnit = battle.unitsById[ev.caster];
                    drawMiniCastCard(ctx, {
                        layout,
                        spectated: ring === spectatedRing,
                        x: from.x,
                        y: from.y - 102,
                        card: assets.dataset.cards[ev.card] || card,
                        school: card?.spellSchool || casterUnit?.school || 'balance',
                        progress: p,
                        failed: ev.type === 'fizzle',
                        reduced: reducedMotion.matches,
                    });
                }
            }

            // Outside spectator picking-phase miniature card previews (no camera animation, compact & watchable)
            if (!ring.isPlayerRing && !backgroundDuringBattle && ring.picking?.cards?.length && !ring.animation) {
                for (const pick of ring.picking.cards) {
                    const at = worldPositions[pick.unitId];
                    if (!at || time < pick.revealAt) continue;
                    const reveal = Math.min(1, (time - pick.revealAt) / 260);
                    const cardObj = assets?.dataset?.cards?.[pick.key] || battle.resolved?.cards?.[pick.key];
                    const unit = battle.unitsById[pick.unitId];
                    const sideOffset = unit?.side === 'far' ? 30 : -30;
                    drawMiniPickedCard(ctx, assets, {
                        layout,
                        x: at.x + sideOffset,
                        y: at.y - 78,
                        card: cardObj ? { ...cardObj, key: pick.key } : null,
                        school: cardObj?.spellSchool || unit?.school || 'balance',
                        reveal,
                        time,
                        reduced: reducedMotion.matches,
                    });
                }
            }

            if (ev?.type === 'ally_join' && !backgroundDuringBattle) {
                const at = worldPositions[ev.unit];
                if (at) {
                    const alpha = Math.min(1, p / 0.15, (1 - p) / 0.2);
                    ctx.save();
                    ctx.globalAlpha *= alpha;
                    text(ctx, `${ev.name} 踏入法阵助阵！`, at.x, at.y - 114 - p * 18, 15, '#fff6cf');
                    ctx.restore();
                }
            }

            if (!pres?.amounts && ['damage', 'dot', 'heal', 'hot'].includes(ev?.type) && !backgroundDuringBattle) {
                const at = worldPositions[ev.target];
                if (at) {
                    const isHeal = ['heal', 'hot'].includes(ev.type);
                    ctx.save();
                    ctx.globalAlpha = 1 - p * 0.65;
                    text(
                        ctx,
                        `${isHeal ? '+' : '−'}${ev.amount}${ev.mark === 'c' ? ' 暴击' : ''}`,
                        at.x,
                        at.y - 88 - p * 34,
                        ring.isPlayerRing ? 24 : 18,
                        isHeal ? '#adf8a0' : '#fff0b4',
                    );
                    ctx.restore();
                }
            }

            for (const u of Object.values(battle.unitsById)) {
                if (worldPositions[u.id] && !backgroundDuringBattle) {
                    drawStatusFeedback(ctx, (pres?.statusFeedback || []).filter(ch => ch.id === u.id), worldPositions[u.id], time, reducedMotion.matches, 900);
                }
            }

            const hitCard = ev?.card ? battle.resolved.cards[ev.card] : null;
            const hitSpec = hitCard ? spellEffect(assets.effects, hitCard) : null;
            for (const hit of feedback.hits) {
                if (backgroundDuringBattle) continue;
                const at = worldPositions[hit.target];
                if (!at) continue;
                drawUnitHitFlash(ctx, at.x, at.y - 42, hit.progress, {
                    scale: 0.9,
                    school: hitCard?.spellSchool || 'balance',
                    color: hitSpec?.palette?.[1],
                    accent: hitSpec?.palette?.[0],
                    ink: hitSpec?.palette?.[2],
                });
            }

            // World-space storybook bilingual speech bubbles (suppress on background ambient rings during player battle)
            if (backgroundDuringBattle) continue;
            const placedBubbles = [];
            const latestBySpeaker = new Map();
            for (const bubble of ring.bubbles || []) {
                if (time > bubble.until) continue;
                const key = bubble.unitId || `${Math.round(bubble.x || 0)}:${Math.round(bubble.y || 0)}`;
                latestBySpeaker.set(key, bubble);
            }
            const scale = cam?.scale || 1;
            const minSideBottomY = cam ? cam.y + (ring.isPlayerRing ? 156 : 78) / scale : -Infinity;
            const minCenterBottomY = cam ? cam.y + (ring.isPlayerRing ? 214 : 78) / scale : -Infinity;
            for (const bubble of latestBySpeaker.values()) {
                const at = bubble.unitId ? worldPositions[bubble.unitId] : { x: bubble.x, y: bubble.y };
                if (!at) continue;
                const fade = Math.min(1, (bubble.until - time) / 380);
                let bx = at.x;
                let by = at.y - 98;
                // Keep top-center completely clear for the compact storybook enemy-intent pill
                const nearCenter = Math.abs(bx - ring.x) < 126;
                if (ring.isPlayerRing && nearCenter && by < minCenterBottomY) {
                    by = minCenterBottomY;
                } else if (by < minSideBottomY) {
                    by = minSideBottomY;
                }
                for (const prev of placedBubbles) {
                    if (Math.abs(bx - (prev.x + prev.w / 2)) < prev.w * 0.88 && Math.abs(by - (prev.y + prev.h)) < 54) {
                        bx = bx <= prev.x + prev.w / 2 ? prev.x - 76 : prev.x + prev.w + 76;
                    }
                }
                const options = {
                    x: bx,
                    y: by,
                    text: bubble.text,
                    hint: bubble.hint,
                    accent: COLORS[bubble.school] || '#b6893e',
                    alpha: fade,
                };
                if (layout && !ring.isPlayerRing && !ring.live) {
                    // The spectator can still cheer from the far side of a narrow
                    // screen. Only their current ring may bring a reply into view.
                    const answering = ring === spectatedRing && (bubble.cheerReply || bubble.helpReply);
                    const nearby = at.x >= cam.x && at.x <= cam.x + ctx.canvas.clientWidth/scale
                        && at.y >= cam.y && at.y <= cam.y + ctx.canvas.clientHeight/scale + 98;
                    // Skip offscreen chatter even after walking away. Falling
                    // through to world space can leave half a line at the edge.
                    // The reply may need to move across the ring, even while
                    // another teammate is casting. Identify the actual speaker.
                    // A cast may also be placed well away from its caster.
                    const identify = answering || (ring === spectatedRing && bubble.ambientCast);
                    const speaker = identify && battle.unitsById[bubble.unitId]?.name;
                    if (speaker) options.text = `${speaker}: ${bubble.text}`;
                    if (answering || nearby) layout.ringLine(at, bubble, options);
                    continue;
                }
                const box = drawBilingualWorldBubble(ctx, options);
                if (box) {
                    placedBubbles.push(box);
                    layout?.reserve(box);
                }
            }
            if (pres?.amounts?.length) {
                drawPartyAmounts(ctx,pres.amounts,worldPositions,time,battle,reducedMotion.matches,{
                    x:cam?.x,y:cam?.y,scale,width:ctx.canvas.clientWidth,height:ctx.canvas.clientHeight,
                },placedBubbles);
            }
        }

        // World-space bilingual bubbles for outside spectators, strolling playground friends & post-battle buddies
        if (!activePlayerRing) {
            const placedWorld = [];
            const scale = cam?.scale || 1;
            const viewW = ctx.canvas?.clientWidth || ctx.canvas?.width || 1280;
            const bubbleBounds = cam
                ? {
                    minX: cam.x + 12 / scale,
                    maxX: cam.x + (viewW - 12) / scale,
                    minY: cam.y + 56 / scale,
                }
                : null;
            const viewH = ctx.canvas?.clientHeight;
            for (const bubble of worldBubbles || []) {
                if (time > bubble.until) continue;
                const fade = Math.min(1, (bubble.until - time) / 380);
                let bx = bubble.x;
                // Leave room above both raised hands and their jump icons.
                let by = bubble.y - (bubble.pairedJump ? 136 : 96);
                // Keep outside crowd bubbles from covering fighters standing inside nearby ambient battle rings
                for (const ring of visibleRings || []) {
                    const rx = ring.rx || 204;
                    const ry = ring.ry || 110;
                    if (Math.abs(bx - ring.x) < rx * 1.05 && by > ring.y - ry * 1.15 && by < ring.y + ry * 1.1) {
                        if (bubble.y >= ring.y + ry * 0.55) {
                            by = Math.max(by, ring.y + ry * 1.48);
                        } else {
                            bx = bx >= ring.x ? Math.max(bx, ring.x + rx * 1.22) : Math.min(bx, ring.x - rx * 1.22);
                        }
                    }
                }
                for (const prev of placedWorld) {
                    if (Math.abs(bx - (prev.x + prev.w / 2)) < prev.w * 0.92 && Math.abs(by - (prev.y + prev.h)) < 58) {
                        by = prev.y - 12;
                    }
                }
                // A short portrait screen has a quest tracker above the hero.
                // If the two-line count-in would sit under it, point up from
                // below the nameplates instead of covering either jumper.
                let below = bubble.pairedJump && cam && viewW <= viewH && (by - cam.y - 48) * scale < 160;
                let bounds = bubble.pairedJump && bubbleBounds && viewH < 540
                    ? {...bubbleBounds, minY:cam.y + 8 / scale} : bubbleBounds;
                if (bubble.farewell && bubbleBounds && viewH && speechHud) {
                    // The partner can walk under the tracker while saying goodbye.
                    // Keep the two-line reply above the bottom HUD toggle as well.
                    const minY = cam.y + (speechHud.hudBottom + 12) / scale;
                    below = by - 48 < minY;
                    bounds = {...bubbleBounds, minY, maxY:cam.y + (viewH - 48) / scale};
                }
                const labelText = bubble.speakerName ? `${bubble.speakerName}: ${bubble.text}` : bubble.text;
                const options = {
                    x: bx,
                    y: below ? bubble.y + 54 : by,
                    below,
                    text: labelText,
                    hint: bubble.hint,
                    accent: COLORS[bubble.school] || '#b6893e',
                    alpha: fade,
                    bounds,
                };
                if (layout && !bubble.pairedJump) {
                    layout.worldLine(bubble, options);
                    continue;
                }
                const box = drawBilingualWorldBubble(ctx, options);
                if (box) placedWorld.push(box);
                layout?.reserve(box);
            }
            layout?.draw(ctx);
        }
    }

    function playerBattleProjection() {
        if (!lastPlayerProjection) return null;
        return {
            positions: lastPlayerProjection.positions,
            targetRects: battleTargetRects(lastPlayerProjection.positions, lastPlayerProjection.actorBounds, 1),
            speechAnchors: lastPlayerProjection.speechAnchors,
            statusRects: lastPlayerProjection.statusTargets,
        };
    }

    return {
        collectSceneState,
        drawClearing,
        drawGround,
        drawRingUnit,
        drawIncomingAlly,
        drawEffectsAndBubbles,
        playerBattleProjection,
    };
}
