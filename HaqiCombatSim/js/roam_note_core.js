import {roamPlaces} from './roam_places_core.js';

// A roadside letter can be found without speaking. The two optional lines
// use only its already shared position. The words inside stay in the room.
export const askForHint = ['Can I have a hint?', '能给个提示吗？'];
export const envelopeRange = 280;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Letters lean away from nearby scenery. The renderer, the tap target
// and the plaza's speech layout must agree even while an envelope bobs.
export function envelopeLean({note,sites}) {
    const beside = sites?.find(s => s && distance(note,s) < 62);
    return beside ? (note.x >= beside.x ? 24 : -24) : 0;
}

export function envelopeBox(scene) {
    const {note} = scene;
    return {x:note.x+envelopeLean(scene)-29, y:note.y-56, w:58, h:68};
}

export function hitsEnvelope(scene,p) {
    const {x,y,w,h} = envelopeBox(scene);
    return distance(scene.note,p) < 50 || (p.x >= x && p.x <= x+w && p.y >= y && p.y <= y+h);
}

export function letterHint(note) {
    let nearest, gap = 165;
    for (const place of roamPlaces) {
        if (place.zone !== note.zone) continue;
        const d = distance(place, note);
        if (d > gap) continue;
        nearest = place;
        gap = d;
    }
    return nearest ? ['It’s ' + nearest.en + '!', '藏信提示 · ' + nearest.name]
        : ['Follow the arrow to my note.', '跟着箭头找我的信。'];
}

export function noteReply(notes, seat, action) {
    if (action.key !== 'hint-note' && action.key !== 'ask-note') return null;
    const mine = action.key === 'hint-note';
    const letter = notes[mine ? seat : 1 - seat];
    if (!letter || !Number.isSafeInteger(action.n) || action.n !== letter.n) return null;
    return mine ? letterHint(letter) : askForHint;
}

// Stop inside the envelope's visible radius, outside its opening radius.
// Reaching the last few steps remains the finder's own choice.
export function letterDestination(me, note, {width=0,height=0,sites}={}) {
    const d = distance(me, note);
    if (d <= envelopeRange) return note;
    // A tall approach in landscape put the envelope directly underneath
    // the bottom action bar. Approach from the nearer side, keeping the
    // segment clear of the 105-unit opening circle even from due south.
    if (width >= 464 && height > 0 && height < width && height <= 530) {
        const side = me.x >= note.x ? 1 : -1;
        return {zone:note.zone, x:note.x+176*side, y:note.y-90};
    }
    // Allow for the envelope leaning away from an adjacent landmark.
    const t = (width > 0 && width <= 380 ? 144 : 190) / d;
    const straight = {zone:note.zone, x:note.x+(me.x-note.x)*t, y:note.y+(me.y-note.y)*t};
    if (width < 320 || width >= 650 || height < 480 || height < width) return straight;

    // The normal phone camera looks 50 map units below the player at
    // scale .82. Keep the seal below the two top rows and a short hint.
    const seal = envelopeBox({note,sites});
    const margin = width/2 - .82*Math.abs(seal.x+seal.w/2-straight.x);
    const top = height/2 + .82*(seal.y-straight.y-50);
    if (margin >= 28 && top >= 230) return straight;

    const lean = envelopeLean({note,sites});
    const side = me.x >= note.x ? 1 : -1;
    for (const dx of [118*side,160*side,-160*side]) {
        const end = {zone:note.zone, x:note.x+lean+dx, y:note.y-94};
        // A stop outside the radius is insufficient if the walk to it
        // crosses the letter. Check the closest point along the segment.
        const vx=end.x-me.x, vy=end.y-me.y;
        const u=Math.max(0,Math.min(1,((note.x-me.x)*vx+(note.y-me.y)*vy)/(vx*vx+vy*vy)));
        if (Math.hypot(me.x+u*vx-note.x,me.y+u*vy-note.y) >= 108) return end;
    }
    return straight;
}
