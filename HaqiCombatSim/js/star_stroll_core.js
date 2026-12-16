import {createRng,hashSeed} from './rng_core.js';
import {normalizeLearningAnswer} from './learning_language_core.js';
import {distance,walkable} from './adventure_world_core.js';
import {trailLine} from './star_trail_core.js';
import {TRAIL_GREETINGS,REQUEST_CARD,RESPONSE_CARD,CARD_LIMIT} from './star_trail_pair_core.js';

// Indices are stable across languages. Text is resolved on the receiving device.
export function strollLine(data,card,locale) {
    if (!Number.isInteger(card) || card<0 || card>=CARD_LIMIT) return null;
    if (card<REQUEST_CARD) {
        const entry=TRAIL_GREETINGS[card] ?? data.stroll[card-TRAIL_GREETINGS.length];
        return {card,text:entry[locale]};
    }
    const answer=card>=RESPONSE_CARD;
    const index=card-(answer?RESPONSE_CARD:REQUEST_CARD);
    const route=Math.floor(index/6);
    const id=data.trails[route].items[index%6], line=trailLine(data,id,locale);
    return {card,id,route,answer,word:line.word,text:answer?line.reply:line.request};
}

export function strollRequest(data,badge,language) {
    if (!badge || !(badge.card>=REQUEST_CARD && badge.card<RESPONSE_CARD)) return null;
    const question=strollLine(data,badge.card,language);
    const answer=strollLine(data,badge.card+RESPONSE_CARD-REQUEST_CARD,language);
    const receipt=badge.key+':'+badge.seq;
    const rng=createRng(hashSeed(receipt));
    const other=rng.shuffle(data.trails[question.route].items.filter(id=>id!==question.id));
    return {
        question,answer,receipt,reply:{key:badge.key,seq:badge.seq},
        choices:rng.shuffle([question.id,...other.slice(0,2)]),
    };
}

export function matchesStrollReply(request,input,language) {
    if (!request || typeof input!=='string') return false;
    const clean=value=>normalizeLearningAnswer(value,language);
    const value=clean(input);
    return !!value && [request.answer.word,request.answer.text].some(part=>clean(part)===value);
}

export function answeredStrollRequest(request,badge) {
    return !!request && badge?.card===request.answer.card && badge.reply?.key===request.reply.key
        && badge.reply.seq===request.reply.seq;
}

// Leave some space between talking characters. Reaching an old location
// never starts following another player or teleports the local hero.
export function strollMeetingPoint(world,origin,peer) {
    if (!peer || !Number.isFinite(peer.x) || !Number.isFinite(peer.y)) return null;
    const near=distance(peer,origin)<70;
    const direction=near ? 0 : Math.atan2(origin.y-peer.y,origin.x-peer.x);
    for (const r of [125,95,74]) for (const step of [0,1,-1,2,-2,3,-3,4]) {
        const angle=direction+step*Math.PI/4;
        const point={x:peer.x+r*Math.cos(angle),y:peer.y+r*Math.sin(angle)};
        if (walkable(world,point.x,point.y) && !world.encounters?.some(e=>!e.hidden && distance(point,e)<125)) return point;
    }
    return null;
}

// Side-by-side bubbles keep both lines legible even at a shared spawn point.
export function strollBubbles(self,peer,width,height) {
    const compact=height<500;
    const size=Math.min(compact?202:244,(width-28)/2);
    const margin=size/2+8;
    const clampX=x=>Math.max(margin,Math.min(width-margin,x));
    const clampY=y=>Math.max(compact?135:196,Math.min(height-(compact?74:135),y-(compact?72:94)));
    const first={x:clampX(self.x),y:clampY(self.y),size};
    if (!peer) return [first];
    const second={x:clampX(peer.x),y:clampY(peer.y),size};
    if (Math.abs(first.x-second.x)<size+10 && Math.abs(first.y-second.y)<118) {
        const [left,right]=self.x<peer.x ? [first,second] : [second,first];
        left.x=Math.min(width-margin-size-10,clampX((left.x+right.x-size-10)/2));
        right.x=left.x+size+10;
    }
    return [first,second];
}
