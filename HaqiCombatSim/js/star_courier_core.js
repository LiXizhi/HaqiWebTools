import {createRng} from './rng_core.js';
import {clearSegment, distance, walkable} from './adventure_world_core.js';
import {isClearOfRings} from './open_ring_world_life_core.js';
import {startTrail, trailLine, WISHES} from './star_trail_core.js';

export function startCourier(data, trail, seed, wishes, album) {
    const friends = Object.keys(data.courier.friends);
    const route = startTrail(trail, seed, 'solo', album?.review, album?.stickers);
    const orders = wishes?.length === WISHES && wishes.every(id=>trail.items.includes(id))
        ? createRng(seed).shuffle([...wishes]) : route.order.slice(0,WISHES);
    return {trail, seed, orders, friends:createRng(seed+13).shuffle(friends), step:0, combo:0, best:0, missed:[]};
}

export function courierRound(run) {
    const {step, trail, orders, friends, seed} = run;
    if (step >= 2 * WISHES) return {phase:'won'};
    const order = Math.floor(step / 2);
    const item = orders[order], friend = friends[order];
    const delivery = step % 2 === 1;
    const target = delivery ? friend : item;
    const rng = createRng(seed + step * 2197);
    const others = rng.shuffle((delivery ? friends : trail.items).filter(id=>id !== target));
    return {phase:delivery?'give':'pick', order, item, friend, target, choices:rng.shuffle([target, ...others.slice(0,2)])};
}

export function courierLine(data, round, language) {
    const item = trailLine(data, round.item, language);
    if (round.phase === 'pick') return item;
    const [word, reply] = data.courier.friends[round.friend][language];
    const request = data.courier.deliver[language].replace('{item}',item.word).replace('{friend}',word)
        .replace('{object}',(item.word.charCodeAt(item.word.length-1)-0xac00)%28 ? '을' : '를');
    return {word, request, reply};
}

export function visitCourierSite(run, id) {
    const round = courierRound(run);
    if (!round.choices?.includes(id)) return run;
    if (id !== round.target) {
        return {...run, combo:0, missed:[...new Set([...run.missed,round.target])]};
    }
    return {...run, step:run.step+1, combo:run.combo+1, best:Math.max(run.best,run.combo+1)};
}

// Cosmetic unlocks stay with the local learner. A delivery counts towards
// sticker discovery, but never completes an additional six-star hunt.
export function finishCourier(state, run, id) {
    if (courierRound(run).phase !== 'won') return false;
    const key = run.trail.id;
    const book = state.starCourier ??= {};
    if (book[key]?.id === id) return false;
    book[key] = {id, trips:(book[key]?.trips || 0)+1, best:Math.max(book[key]?.best || 0,run.best)};
    const album = state.starTrails ??= {};
    const previous = album[key] || {};
    const review = (previous.review || []).filter(item=>!run.orders.includes(item));
    album[key] = {...previous, stickers:[...new Set([...(previous.stickers || []), ...run.orders])],
        review:[...review, ...run.missed.filter(item=>run.orders.includes(item))]};
    return true;
}

// Sample short, unobstructed spokes in screen pixels. Keep the top clear for
// the spoken clue and vary the radius to fit a phone, a shoreline or a zoom.
export function courierSites(world, origin, {width, height, scale, center}, seed, rings=[]) {
    if (!world || world.isDungeon || world.isEarth || !(scale > 0)) return [];
    const rng = createRng(seed);
    const points = [];
    const endX = Math.min(292, width * .33);
    const endY = Math.min(186, height * .25);
    const angles = [-.86, -2.28, 1.57, .28, 2.86, -1.57, .86, 2.28, -.28, -2.86, 0, Math.PI];
    const crowded = p => world.npcs?.some(n=>distance(n,p) < 64) || world.landmarks?.some(n=>distance(n,p) < 46);
    const tight = height < 520;
    for (const [factor, separate] of [[1, true],[.8, true],[1, false],[.65, false],[.5, false]]) {
        for (const angle of angles) {
            const a = angle + rng.float() * .22 - .11;
            const dx = Math.cos(a) * endX * factor, dy = Math.sin(a) * endY * factor;
            const x = center.x + dx, y = center.y + dy;
            if (x < 42 || x > width-42 || y < (tight ? 128 : 170) || y > height-(tight ? 42 : 72)) continue;
            const p = {x:origin.x+dx/scale, y:origin.y+dy/scale};
            if (distance(p,origin) < 76 || Math.hypot(dx,dy) < 70
                || points.some(q=>distance(q,p)*scale < (tight ? 78 : 96))
                || (separate && crowded(p)) || world.encounters?.some(e=>!e.hidden && distance(p,e) < 125)
                || !isClearOfRings(p,rings) || !walkable(world,p.x,p.y) || !clearSegment(world,origin,p)) continue;
            points.push(p);
            if (points.length === 3) return rng.shuffle(points);
        }
    }
    return [];
}

// An offscreen landmark remains a usable button at the edge, including when
// the child walks away from all three choices in the same direction.
export function projectCourierSites(points, width, height) {
    const compact = width<=680 || height<=540;
    const side = height<=520 ? 64 : compact ? 80 : 102;
    const x0 = side/2+5, x1 = width-x0;
    const y0 = height<=520 ? 144 : compact ? 196 : 214;
    const y1 = height-(height<=520 ? 65 : compact ? 90 : 114);
    const placed=[];
    for (const p of points) {
        const x = Math.max(x0, Math.min(x1,p.x));
        const y = Math.max(y0, Math.min(y1,p.y));
        const fits = q=>placed.every(point=>distance(q,point)>=side-2);
        let nearest = {x,y};
        if (!fits(nearest)) {
            let best = Infinity;
            for (const dx of [-2,-1,0,1,2]) for (const dy of [-2,-1,0,1,2]) {
                const q = {x:Math.max(x0,Math.min(x1,x+dx*side)),y:Math.max(y0,Math.min(y1,y+dy*side))};
                const d = distance(q,p);
                if (d < best && fits(q)) { nearest=q; best=d; }
            }
        }
        placed.push({...nearest,edge:distance(nearest,p)>4});
    }
    return placed;
}
