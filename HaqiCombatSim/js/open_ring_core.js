// open_ring_core.js — Pure geometry, seat layout, proximity & ambient anchor logic for open-world battle rings.
import { defaultParams } from './combat_params_core.js';
import { createRng, hashSeed } from './rng_core.js';
import { snapshotUnit } from './adventure_social_core.js';

export const OPEN_RING_DEFAULTS = Object.freeze(defaultParams('kids').openRing);

export function openRingParams(content) {
    return { ...OPEN_RING_DEFAULTS, ...(content?.balanceParams?.openRing || {}) };
}

/** Open battle rings are active on open island worlds (not closed dungeons, Earth streets, PvP, or local duo). */
export function openRingSupportsWorld(world, { localDuo = false, redMushroom = false, tacticsField = false } = {}) {
    if (!world || world.isDungeon || world.isEarth || world.isCityDungeon) return false;
    if (localDuo || redMushroom || tacticsField) return false;
    return true;
}

/**
 * Compute world-space coordinates for the 8 seats around an open battle ring.
 * Matches battle_canvas_renderer's 4v4 near/far opposing arc layout so actors stand cleanly on the ring.
 */
export function openRingSlotPoint(ring, side, slot = 0) {
    const rx = ring.rx || OPEN_RING_DEFAULTS.ringRx;
    const ry = ring.ry || OPEN_RING_DEFAULTS.ringRy;
    const angles = [-152, -112, 152, 112];
    const deg = angles[((slot % 4) + 4) % 4];
    const rad = (deg * Math.PI) / 180;
    const dir = side === 'near' ? 1 : -1;
    return {
        x: ring.x + Math.cos(rad) * rx * 0.7 * dir,
        y: ring.y + Math.sin(rad) * ry * 0.68,
    };
}

/** Classify a point relative to an open battle ring: 'inside' | 'spectate' | 'far'. */
export function openRingProximity(ring, point, params = OPEN_RING_DEFAULTS) {
    if (!ring || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return 'far';
    const rx = (ring.rx || params.ringRx) + (params.walkInPadding || 0);
    const ry = (ring.ry || params.ringRy) + (params.walkInPadding || 0) * 0.6;
    const dx = point.x - ring.x;
    const dy = point.y - ring.y;
    const ellipseNorm = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
    if (ellipseNorm <= 1) return 'inside';
    const dist = Math.hypot(dx, dy);
    if (dist <= (params.spectateRadius || OPEN_RING_DEFAULTS.spectateRadius)) return 'spectate';
    return 'far';
}

/** Check whether a point hits an open (empty) friendly seat rune or the joinable friendly half of the ring. */
export function pickOpenRingSeat(ring, point, occupiedSlots = new Set(), params = OPEN_RING_DEFAULTS) {
    if (!ring || !point) return null;
    for (let slot = 0; slot < 4; slot++) {
        if (occupiedSlots.has(slot)) continue;
        const at = openRingSlotPoint(ring, 'near', slot);
        if (Math.hypot(point.x - at.x, point.y - at.y) <= 34) return { slot, ...at };
    }
    if (openRingProximity(ring, point, params) === 'inside') {
        for (let slot = 0; slot < 4; slot++) {
            if (!occupiedSlots.has(slot)) return { slot, ...openRingSlotPoint(ring, 'near', slot) };
        }
    }
    return null;
}

/** Pick 1..N visible, non-blocked island encounters to host ambient live open battle rings. */
export function selectAmbientRingAnchors(world, heroPos, params = OPEN_RING_DEFAULTS, seed = 1) {
    if (!openRingSupportsWorld(world)) return [];
    const candidates = (world.encounters || []).filter(e =>
        e && !e.hidden && !e.blocked?.length && !e.legacyOnly && Number.isFinite(e.x) && Number.isFinite(e.y),
    );
    if (!candidates.length) return [];
    const maxCount = Math.max(1, Math.min(params.ambientMaxPerZone || 2, candidates.length));
    const rng = createRng(hashSeed(`${seed}:${world.zone}:ambient-rings`));
    const scored = candidates.map(enc => {
        const dist = heroPos ? Math.hypot(enc.x - heroPos.x, enc.y - heroPos.y) : 0;
        // Prefer encounters close enough to stumble upon naturally (but not directly on top of spawn).
        const idealBand = dist >= 160 && dist <= 1300 ? 0 : dist < 160 ? 1 : 2;
        return { enc, idealBand, dist, tie: rng.float() };
    });
    scored.sort((a, b) => a.idealBand - b.idealBand || a.dist - b.dist || a.tie - b.tie);
    const chosen = [];
    const minGap = (params.ringRx || OPEN_RING_DEFAULTS.ringRx) * 2.4;
    for (const item of scored) {
        if (chosen.length >= maxCount) break;
        if (chosen.some(prev => Math.hypot(prev.x - item.enc.x, prev.y - item.enc.y) < minGap)) continue;
        chosen.push(item.enc);
    }
    return chosen;
}

/** Convert a social actor profile with snapshot into a validated PvE ally unit spec with avatar appearance. */
export function buildRingAllySpec(profile, dataset, { id, slot } = {}) {
    if (!profile || !dataset) return null;
    try {
        const unit = snapshotUnit(profile, dataset, id || `ally_${slot ?? 1}`, slot ?? 1);
        return {
            ...unit,
            id: id || `ally_${slot ?? 1}`,
            slot: slot ?? 1,
            name: profile.name || unit.name || '伙伴',
            arenaProfile: {
                id: profile.id,
                name: profile.name || unit.name || '伙伴',
                school: profile.school || unit.school,
                level: profile.level || unit.level || 1,
                appearance: profile.appearance || 'boy',
                headId: profile.headId,
                bodyId: profile.bodyId,
                customHead: profile.customHead,
                mountId: null,
                native: profile.native || 'en',
                target: profile.target || 'zh',
                kind: profile.kind || 'companion',
            },
        };
    } catch {
        return null;
    }
}

/** Free near-side slot index (0..3), or -1 if full. */
export function nextFreeRingSlot(units = []) {
    const used = new Set(units.map(u => u.slot));
    for (let slot = 0; slot < 4; slot++) {
        if (!used.has(slot)) return slot;
    }
    return -1;
}

const ACTIVE_SPECTATOR_ANGLES_DEG = Object.freeze([
    -136, -44, -122, -58,
    -148, -32, -160, -20,
    146, 34, 158, 22,
]);

const AMBIENT_SPECTATOR_ANGLES_DEG = Object.freeze([
    -157.5, -135, -112.5, -90, -67.5, -45, -22.5, 0,
    22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180,
]);

/**
 * Check whether a world point sits on (or inside the clearance ellipse of) an open battle ring disk.
 * When `bottomPadY` is larger than `padY`, gives extra vertical clearance below the disk so standing
 * sprites' heads do not intrude onto the lower stone rim.
 */
export function isPointOnRingDisk(ring, point, { padX = 1.22, padY = 1.30, bottomPadY = null, frontCanopy = 0 } = {}) {
    if (!ring || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
    const baseRx = ring.rx || OPEN_RING_DEFAULTS.ringRx;
    const baseRy = ring.ry || OPEN_RING_DEFAULTS.ringRy;
    const dx = point.x - ring.x;
    const dy = point.y - ring.y;
    const rx = baseRx * padX;
    const ry = baseRy * (dy > 0 && bottomPadY !== null ? bottomPadY : padY);
    if (!(rx > 0) || !(ry > 0)) return false;
    if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) < 1) return true;
    return frontCanopy > 0
        && Math.abs(dx) < baseRx * 0.98
        && dy >= -baseRy * 0.95
        && dy <= baseRy * frontCanopy;
}

/**
 * Sprite facing direction (down=0, left=1, right=2, up=3) looking inward from a spectator spot
 * toward the center of a battle ring.
 */
export function spectatorFacingToward(from, target) {
    if (!from || !target || !Number.isFinite(from.x) || !Number.isFinite(from.y)) return 0;
    const dx = target.x - from.x;
    const dy = target.y - from.y;
    if (Math.abs(dx) >= Math.abs(dy) * 0.85) return dx < 0 ? 1 : 2;
    return dy < 0 ? 3 : 0;
}

function angularDistance(a, b) {
    let diff = Math.abs(a - b) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    return diff;
}

/**
 * Compute a clean outer spectator position outside an open battle ring disk, facing inward.
 * Displaces unrelated bystanders out onto the nearest open rim slot without stacking on `taken`
 * spectators or intruding onto the golden battle disk.
 */
export function spectatorSpotOutsideRing(
    ring,
    point = null,
    {
        slotIndex = 0,
        padX = 1.34,
        padY = 1.44,
        bottomPadY = null,
        avoidTopBottom = false,
        taken = [],
        minSpacing = 54,
        bounds = null,
        canStand = null,
    } = {},
) {
    const rx = ring?.rx || OPEN_RING_DEFAULTS.ringRx;
    const ry = ring?.ry || OPEN_RING_DEFAULTS.ringRy;
    const cx = ring?.x || 0;
    const cy = ring?.y || 0;
    const useBottomPadY = bottomPadY !== null ? bottomPadY : Math.max(padY, padY + 0.28);
    const angles = avoidTopBottom ? ACTIVE_SPECTATOR_ANGLES_DEG : AMBIENT_SPECTATOR_ANGLES_DEG;

    let originAngle = ((slotIndex * 137.5) % 360) * (Math.PI / 180) - Math.PI;
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
        const dx = point.x - cx;
        const dy = point.y - cy;
        if (Math.hypot(dx, dy) >= 8) originAngle = Math.atan2(dy, dx);
    }

    let best = null;
    let bestScore = Infinity;

    for (const ringMult of [1, 1.18]) {
        for (let i = 0; i < angles.length; i++) {
            const rad = (angles[i] * Math.PI) / 180;
            const sin = Math.sin(rad);
            const cos = Math.cos(rad);
            const effPadY = sin > 0.12 ? useBottomPadY : padY;
            const x = cx + cos * rx * padX * ringMult;
            const y = cy + sin * ry * effPadY * ringMult;

            const angCost = angularDistance(rad, originAngle);
            const tooClose = taken.some(other => Math.hypot((other.x ?? 0) - x, (other.y ?? 0) - y) < minSpacing);
            const outOfBounds = bounds
                ? x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY
                : false;
            const unwalkable = canStand ? !canStand(x, y) : false;

            const score = angCost
                + (ringMult > 1 ? 2.4 : 0)
                + (tooClose ? 8.5 : 0)
                + (outOfBounds ? 5.2 : 0)
                + (unwalkable ? 12.0 : 0)
                + i * 0.002;

            if (score < bestScore) {
                bestScore = score;
                best = { x, y };
            }
        }
    }

    const chosen = best || { x: cx + rx * padX, y: cy };
    return {
        x: chosen.x,
        y: chosen.y,
        facing: spectatorFacingToward(chosen, { x: cx, y: cy }),
    };
}

/**
 * Compute an outward companion pet spot standing beside a relocated spectator, strictly outside the ring.
 * Returns null if no clean spot outside the ring disk is available.
 */
export function spectatorPetSpotOutsideRing(ring, ownerSpot, { offset = 30, padX = 1.08, padY = 1.16, bottomPadY = null } = {}) {
    if (!ring || !ownerSpot || !Number.isFinite(ownerSpot.x) || !Number.isFinite(ownerSpot.y)) return null;
    const dx = ownerSpot.x - ring.x;
    const dy = ownerSpot.y - ring.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    // Step slightly outward + sideways from the spectator so the pet stands beside them off the ring.
    const candidates = [
        { x: ownerSpot.x + ux * (offset * 0.65) - uy * (offset * 0.8), y: ownerSpot.y + uy * (offset * 0.65) + ux * (offset * 0.8) },
        { x: ownerSpot.x + ux * (offset * 0.65) + uy * (offset * 0.8), y: ownerSpot.y + uy * (offset * 0.65) - ux * (offset * 0.8) },
        { x: ownerSpot.x + ux * offset, y: ownerSpot.y + uy * offset },
    ];
    for (const c of candidates) {
        if (!isPointOnRingDisk(ring, c, { padX, padY, bottomPadY })) {
            return { x: c.x, y: c.y, facing: ring.x >= c.x ? 1 : -1 };
        }
    }
    return null;
}

/**
 * Check whether a battle ring spot (or encounter) is inside a post-battle clearing cooldown so finished
 * combat arenas disappear immediately and wait several seconds before a new monster/ring reappears.
 */
export function isRingSpotCoolingDown(cooldowns = [], { zone = null, x, y, encounterId = null } = {}, now = 0, radius = 360) {
    for (const entry of cooldowns || []) {
        if (!entry || now >= entry.until) continue;
        if (zone && entry.zone && entry.zone !== zone) continue;
        if (encounterId && entry.encounterId && entry.encounterId === encounterId) return true;
        if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(entry.x) && Number.isFinite(entry.y)) {
            if (Math.hypot(x - entry.x, y - entry.y) <= (entry.radius || radius)) return true;
        }
    }
    return false;
}
