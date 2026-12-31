// One unfinished local duet per role in this tab. Never write the answer
// preview, a text field, a peer, a visitor's request, or a completed game.
import {startTrail, trailRound, trailSpeaker, TRAIL_LANGUAGES, WISHES} from '../star_trail_core.js';

const fallback = new Map();
const prefix = 'haqi.trail.duet.v1.';
const id = value => typeof value === 'string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const integer = (value,max) => Number.isInteger(value) && value >= 0 && value <= max;
const locale = value => typeof value==='string' && Object.hasOwn(TRAIL_LANGUAGES,value);

// The character screen can show the next role without loading the trail
// atlas or copying an item name into the UI. Resolve the route again on entry.
function valid(mark) {
    if (!mark || !id(mark.receipt) || !id(mark.pilot) || !locale(mark.native) || !locale(mark.language)
        || mark.native===mark.language || typeof mark.trail!=='string' || !/^[a-z0-9-]{1,40}$/.test(mark.trail)) return false;
    const {step, wishes, misses, combo, best, spells, letters, attempts, assisted, swap}=mark;
    if (!integer(step,WISHES*2-1) || typeof swap!=='boolean' || typeof assisted!=='boolean'
        || !integer(attempts,Number.MAX_SAFE_INTEGER) || !integer(best,step) || !integer(combo,best)
        || !integer(spells,step) || !integer(letters,step-spells)) return false;
    const list = items => Array.isArray(items) && items.length<=WISHES && new Set(items).size===items.length &&
        items.every(item=>typeof item==='string' && /^[a-z0-9-]{1,60}$/.test(item));
    return list(wishes) && list(misses) && misses.every(item=>wishes.includes(item))
        && wishes.length>=Math.min(step,WISHES) && wishes.length<=step+1;
}

export function familyCheckpoint({run,receipt,pilot,native,language,attempts,assisted}) {
    if (run?.mode!=='family' || run.visitor || run.step>=WISHES*2) return null;
    const {step,swap,wishes,misses,combo,best,spells,letters}=run;
    return {trail:run.trail.id,receipt,pilot,native,language,step,swap,wishes,misses,combo,best,spells,letters,attempts,assisted};
}

export function familyTurnLabel(mark) {
    const childSpeaks=trailSpeaker(mark);
    if (mark.step<WISHES && mark.wishes.length===mark.step) return childSpeaks?'小朋友出题':'家长出题';
    return childSpeaks?'家长找':'小朋友找';
}

// This is the only information the character picker needs.
export function familySummary(mark) {
    return mark && {step:mark.step, turn:familyTurnLabel(mark), language:mark.language, native:mark.native};
}

export function restoreFamily(mark,trails) {
    if (!valid(mark)) return null;
    const selected=trails.findIndex(trail=>trail.id===mark.trail);
    const trail=trails[selected];
    if (!trail || !mark.wishes.every(item=>trail.items.includes(item))) return null;
    const {receipt,pilot,language,native,swap,step,wishes,misses,combo,best,spells,letters,attempts,assisted}=mark;
    const run={...startTrail(trail,parseInt(receipt.slice(0,8),16),'family',[],[],swap),
        step,wishes,misses,combo,best,spells,letters};
    return {selected,receipt,pilot,language,native,run,attempts,assisted,round:trailRound(run)};
}

export function familySlot(roleStore, roleId=roleStore?.catalog?.activeId) {
    const key=roleId && prefix+JSON.stringify([roleStore?.owner || null,roleId]);
    function read(){
        if (!key) return null;
        try {
            const raw=fallback.has(key)?fallback.get(key):globalThis.sessionStorage.getItem(key);
            const mark=raw && JSON.parse(raw);
            return valid(mark)?mark:null;
        } catch { return null; }
    }
    function write(mark) {
        if (!key) return false;
        const raw=mark?JSON.stringify(mark):null;
        try {
            if (raw) globalThis.sessionStorage.setItem(key,raw);
            else globalThis.sessionStorage.removeItem(key);
            fallback.delete(key);
            return true;
        } catch {
            // If the tab runs out of space, do not resurrect an earlier turn
            // on the next read. Keep the current page playable in memory.
            try { globalThis.sessionStorage.removeItem(key); } catch { /* storage unavailable */ }
            fallback.set(key,raw);
            return false;
        }
    }
    return {read,write};
}

