// open_ring_world_life_core.js — Pure human-like island routines & reasonable MMO AFK spot planner
// so non-party AI players either do real activities (visiting NPCs, errands, plaza/porch/shore walks)
// or AFK at sensible landmarks (plaza rim, cabin/tent porch, NPC shopfront, portal) — never standing like
// frozen statues on empty grass beside battle rings.
import { createRng, hashSeed } from './rng_core.js';
import { distance, nearestWalkable, walkable } from './adventure_world_core.js';
import { fishingSpot } from './adventure_fishing_spot_core.js';
import { isPointOnRingDisk } from './open_ring_core.js';

const RING_CLEAR_OPTS = Object.freeze({ padX: 1.52, padY: 1.62, bottomPadY: 1.92 });
const STATIC_MOB_CLEARANCE = 115;

/**
 * Deterministically classify each non-party AI player as either:
 * - 'active' (~70%): walks along roads between NPCs, shops, plaza, tents, shore & landmarks
 * - 'afk' (~30%): parks calmly at a realistic MMO AFK spot (plaza rim, cabin/tent porch, NPC front, portal)
 */
export function assignWorldPlayerRole(profile, seed = 1) {
    const key = `${seed}:${profile?.id || profile?.name || 'peer'}:world-role`;
    return (hashSeed(key) % 10) < 3 ? 'afk' : 'active';
}

/** True when `point` sits safely outside every unfinished open battle ring (plus generous grass margin). */
export function isClearOfRings(point, rings = [], opts = RING_CLEAR_OPTS) {
    if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
    for (const ring of rings || []) {
        if (!ring || ring.battle?.finished) continue;
        if (isPointOnRingDisk(ring, point, opts)) return false;
    }
    return true;
}

/** True when a walking polyline stays off every live battle ring disk. */
export function pathAvoidsRings(path = [], rings = [], opts = { padX: 1.24, padY: 1.34, bottomPadY: 1.62 }) {
    if (!Array.isArray(path) || !path.length) return true;
    const live = (rings || []).filter(r => r && !r.battle?.finished);
    if (!live.length) return true;
    for (let i = 0; i < path.length; i++) {
        const pt = path[i];
        if (!isClearOfRings(pt, live, opts)) return false;
        if (i > 0) {
            const prev = path[i - 1];
            const mid = { x: (prev.x + pt.x) * 0.5, y: (prev.y + pt.y) * 0.5 };
            if (!isClearOfRings(mid, live, opts)) return false;
        }
    }
    return true;
}

function clearOfStaticMonsters(world, pt) {
    for (const enc of world?.encounters || []) {
        if (!enc || enc.hidden || enc.legacyOnly) continue;
        if (Math.hypot(enc.x - pt.x, enc.y - pt.y) < STATIC_MOB_CLEARANCE) return false;
    }
    return true;
}

function resolveValidSpot(world, rawX, rawY, rings) {
    if (!world || !Number.isFinite(rawX) || !Number.isFinite(rawY)) return null;
    const cand = walkable(world, rawX, rawY)
        ? { x: rawX, y: rawY }
        : nearestWalkable(world, rawX, rawY);
    if (!cand || !walkable(world, cand.x, cand.y)) return null;
    if (!isClearOfRings(cand, rings)) return null;
    if (!clearOfStaticMonsters(world, cand)) return null;
    return cand;
}

function dedupeSpots(spots, minGap = 44) {
    const out = [];
    for (const spot of spots) {
        if (out.some(prev => Math.hypot(prev.x - spot.x, prev.y - spot.y) < minGap)) continue;
        out.push(spot);
    }
    return out;
}

/**
 * Collect realistic MMO AFK locations across any island:
 * - Main plaza / signpost stone edge (asymmetric, organic positions)
 * - Front porch / doorway of real buildings (cabin, academy, observatory, tents, harbor)
 * - Right in front of town/camp NPCs (facing the NPC as if reading dialogue/shop)
 * - Teleport gate / harbor entrance
 * Strictly excludes battle-ring perimeters and monster zones.
 */
export function collectReasonableAfkSpots(world, { rings = [] } = {}) {
    if (!world) return [];
    const spots = [];
    const push = (kind, rawX, rawY, extra = {}) => {
        const pt = resolveValidSpot(world, rawX, rawY, rings);
        if (!pt) return;
        spots.push({ kind, x: pt.x, y: pt.y, ...extra });
    };

    // 1. Plaza / landmark hangouts (asymmetric natural offsets around plaza rim & signposts)
    const plazaOffsets = [
        { dx: 118, dy: 42 },
        { dx: -146, dy: -52 },
        { dx: 74, dy: -88 },
        { dx: -92, dy: 86 },
    ];
    for (const lm of world.landmarks || []) {
        if (!lm || lm.dungeonId) continue;
        const isPlaza = /广场|plaza|academy/i.test(`${lm.id || ''}${lm.name || ''}`);
        const offsets = isPlaza ? plazaOffsets : [{ dx: -68, dy: 34 }, { dx: 72, dy: 28 }];
        for (const off of offsets) {
            push('afk_plaza', lm.x + off.dx, lm.y + off.dy, {
                label: lm.name || '广场',
                facePoint: { x: lm.x, y: lm.y },
                weight: isPlaza ? 3.2 : 1.8,
            });
        }
    }

    // 2. Cozy building porches / camp tents / observatory / harbor doorways
    for (const b of world.buildings || []) {
        if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.y) || b.frame === 'boat') continue;
        const frontY = b.y + 38;
        push('afk_porch', b.x - 42, frontY, {
            label: b.frame || '建筑门前',
            facePoint: { x: b.x, y: b.y + 120 },
            weight: b.frame === 'cabin' || b.frame === 'tent' ? 2.6 : 1.7,
        });
        push('afk_porch', b.x + 48, frontY + 12, {
            label: b.frame || '建筑门前',
            facePoint: { x: b.x + 48, y: b.y + 140 },
            weight: 1.5,
        });
    }

    // 3. Standing right in front of real NPCs (mentors, pet helpers, shopkeepers) as if reading dialogue/shop
    for (const npc of world.npcs || []) {
        if (!npc || npc.hidden || !Number.isFinite(npc.x) || !Number.isFinite(npc.y)) continue;
        const approachOffsets = [
            { dx: 54, dy: 62 },
            { dx: -58, dy: 58 },
        ];
        const isMentor = npc.id === 36211 || /青龙|导师|杰西卡|莫尼|茜茜/.test(npc.name || '');
        for (const off of approachOffsets) {
            push('afk_npc', npc.x + off.dx, npc.y + off.dy, {
                label: npc.name || 'NPC',
                npcId: npc.id,
                facePoint: { x: npc.x, y: npc.y },
                weight: isMentor ? 2.8 : 1.4,
            });
        }
    }

    // 4. Teleport gate / island portal waiting spot
    for (const gate of [world.portal, world.entrancePortal]) {
        if (!gate || !Number.isFinite(gate.x) || !Number.isFinite(gate.y)) continue;
        push('afk_portal', gate.x - 76, gate.y - 36, {
            label: '传送门',
            facePoint: { x: gate.x, y: gate.y },
            weight: 1.8,
        });
    }

    return dedupeSpots(spots, 46);
}

/**
 * Collect real destinations for active AI players (talking to quest NPCs, visiting porches/shops,
 * strolling Mentor Plaza, hanging out by the shore, checking the harbor/portal).
 * Strictly excludes battle-ring perimeters so AI players never loiter beside rings like statues.
 */
export function collectActiveErrandSpots(world, { rings = [], questCtx = null } = {}) {
    if (!world) return [];
    const spots = [];
    const base = collectReasonableAfkSpots(world, { rings });
    for (const s of base) {
        const isQuestNpc = questCtx?.targetNpc && String(s.npcId) === String(questCtx.targetNpc.id);
        spots.push({
            ...s,
            kind: s.kind === 'afk_npc' ? 'npc_visit' : s.kind === 'afk_porch' ? 'porch_visit' : s.kind === 'afk_portal' ? 'portal_visit' : 'plaza_visit',
            weight: isQuestNpc ? (s.weight || 1) * 2.2 : (s.weight || 1),
        });
    }

    // Add a couple of real shoreline spots on islands with water so chill players walk to the beach
    const origin = world.layout?.spawn || world.center;
    if (origin && !world.isDungeon && !world.isEarth) {
        for (let i = 0; i < 6; i++) {
            const angle = (i * Math.PI * 2) / 6 + 0.35;
            const probe = { x: origin.x + Math.cos(angle) * 2200, y: origin.y + Math.sin(angle) * 2200 };
            const found = fishingSpot(world, origin, probe);
            if (!found?.shore) continue;
            const pt = resolveValidSpot(world, found.shore.x, found.shore.y, rings);
            if (!pt) continue;
            spots.push({
                kind: 'shore_visit',
                x: pt.x,
                y: pt.y,
                label: '水边',
                facePoint: found.water || { x: pt.x, y: pt.y + 80 },
                weight: 1.3,
            });
        }
    }

    return dedupeSpots(spots, 48);
}

/**
 * Pick the next believable human destination + dwell time for a non-party AI player.
 * - 'afk' peers pick a reasonable AFK landmark (plaza rim, cabin/tent porch, NPC shop, portal) and stay calmly 20-38s.
 * - 'active' peers walk between distinct real activities (NPC dialogue 4-7.5s, porch/plaza/shore errands 2.5-5.5s).
 */
export function pickNextHumanRoutine({
    actor,
    world,
    rings = [],
    questCtx = null,
    occupied = [],
    heroPos = null,
    preferNearHero = false,
    rng = null,
    role = 'active',
} = {}) {
    if (!world) return null;
    const rand = rng || createRng(hashSeed(`${actor?.profile?.id || 'peer'}:${world.zone}:${role}`));
    const pool = role === 'afk'
        ? collectReasonableAfkSpots(world, { rings })
        : collectActiveErrandSpots(world, { rings, questCtx });
    if (!pool.length) return null;

    const pos = actor?.position || heroPos || world.layout?.spawn || world.center;
    const candidates = pool
        .filter(spot => !occupied.some(o => Math.hypot(o.x - spot.x, o.y - spot.y) < 68))
        .filter(spot => {
            if (!pos) return true;
            const d = Math.hypot(spot.x - pos.x, spot.y - pos.y);
            if (role === 'active' && d < 135) return false;
            return true;
        });
    const list = candidates.length ? candidates : pool;

    const weighted = list.map(spot => {
        let w = spot.weight || 1;
        if (heroPos) {
            const dh = distance(spot, heroPos);
            if (preferNearHero) {
                if (dh >= 130 && dh <= 620) w *= 4.2;
                else if (dh < 130) w *= 0.25;
                else if (dh > 950) w *= 0.2;
            } else if (dh <= 780) {
                w *= 1.8;
            }
        }
        if (pos && role === 'active') {
            const travel = distance(spot, pos);
            if (travel >= 180 && travel <= 680) w *= 1.9;
            else if (travel > 1200) w *= 0.35;
        }
        return { spot, w };
    });

    const total = weighted.reduce((sum, item) => sum + item.w, 0);
    let roll = rand.float() * (total || 1);
    let chosen = weighted[weighted.length - 1].spot;
    for (const item of weighted) {
        roll -= item.w;
        if (roll <= 0) {
            chosen = item.spot;
            break;
        }
    }

    const dwellSec = role === 'afk'
        ? 20 + rand.int(0, 18)
        : (chosen.kind === 'npc_visit' ? 3.8 + rand.float() * 3.6 : 2.4 + rand.float() * 3.2);

    return {
        ...chosen,
        role,
        afk: role === 'afk',
        dwellSec,
    };
}

function clearOfVisualCover(world, pt) {
    for (const tree of world?.trees || []) {
        if (!tree || !Number.isFinite(tree.x) || !Number.isFinite(tree.y)) continue;
        const r = Math.max(48, (tree.size || 90) * 0.58);
        if (Math.hypot(tree.x - pt.x, (tree.y - r * 0.35) - pt.y) < r) return false;
    }
    for (const b of world?.buildings || []) {
        if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.y)) continue;
        if (Math.abs(pt.x - b.x) < (b.w || 160) * 0.62 && pt.y <= b.y + 24 && pt.y >= b.y - (b.h || 150) - 20) return false;
    }
    return true;
}

/**
 * Compute distinct, walkable, non-overlapping safe dispersal spots pushed outside a cleared battle ring
 * so non-team co-fighters separate cleanly after combat and act independently instead of lining up behind the hero.
 */
export function computeSafeDispersalSpots(world, ring, heroPos, count = 1, { rng = null } = {}) {
    if (!world || !ring || count <= 0) return [];
    const rx = Math.max(150, ring.rx || 204);
    const ry = Math.max(92, ring.ry || 110);
    const hero = heroPos || { x: ring.x, y: ring.y + ry };
    const heroAngle = Math.atan2(hero.y - ring.y, hero.x - ring.x);
    const rand = rng || createRng(hashSeed(`disperse:${Math.round(ring.x)}:${Math.round(ring.y)}:${count}`));
    const jitter = (rand.float() - 0.5) * 0.4;
    // Fan angles cleanly away from the hero around the outer safe perimeter of the former battle ring
    const baseOffsets = [2.15, -2.05, 1.25, -1.2, 2.85, -2.85, 0.78, -0.78];
    const taken = [{ x: hero.x, y: hero.y }];
    const spots = [];

    for (let i = 0; i < count; i++) {
        let picked = null;
        for (let probe = 0; probe < baseOffsets.length; probe++) {
            const angle = heroAngle + baseOffsets[(i + probe) % baseOffsets.length] + jitter;
            for (const mult of [0.85, 1.05, 1.25, 1.48]) {
                const rawX = ring.x + Math.cos(angle) * rx * mult;
                const rawY = ring.y + Math.sin(angle) * ry * mult;
                const pt = walkable(world, rawX, rawY) ? { x: rawX, y: rawY } : nearestWalkable(world, rawX, rawY);
                if (!pt || !walkable(world, pt.x, pt.y)) continue;
                if (!clearOfStaticMonsters(world, pt)) continue;
                if (!clearOfVisualCover(world, pt)) continue;
                if (taken.some(t => Math.hypot(t.x - pt.x, t.y - pt.y) < 96)) continue;
                picked = {
                    x: pt.x,
                    y: pt.y,
                    facing: Math.abs(pt.x - ring.x) >= Math.abs(pt.y - ring.y)
                        ? (pt.x >= ring.x ? 2 : 1)
                        : (pt.y >= ring.y ? 0 : 3),
                };
                break;
            }
            if (picked) break;
        }
        if (!picked) {
            const fallback = nearestWalkable(world, ring.x + (i % 2 ? 125 : -125), ring.y + 30)
                || { x: ring.x + (i % 2 ? 125 : -125), y: ring.y + 30 };
            picked = { x: fallback.x, y: fallback.y, facing: i % 2 ? 2 : 1 };
        }
        taken.push({ x: picked.x, y: picked.y });
        spots.push(picked);
    }
    return spots;
}
