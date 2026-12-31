// A browser is one participant, including when two people share the screen.
// No role, save, language-tree key, photo, typed text or order is part of this record.
export const MOON_FRAME = Object.freeze({gameId:'haqi2d', planId:'moonframe_v1', priceFen:600});
const KEY = 'haqi.trail.' + MOON_FRAME.planId;
const MAX_EVENTS = 2000;
const choices = ['trail_want', 'trail_withdraw'];
const stages = ['trail_play', 'trail_finish', 'trail_offer', 'trail_preview', ...choices];
const modes = ['solo', 'family', 'online'];
const validId = id => typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id);

// Mobile browsers on a LAN over HTTP may lack randomUUID.
export function trailId() {
    if (globalThis.crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}

// The SDK handles bounded retries. Only new events from an explicitly opted-in
// pilot on the official host are sent. Never backfill local play or QA runs.
async function report(event, allowed) {
    const {loadKeepwork} = await import('../adventure_cloud.js');
    const sdk = await loadKeepwork();
    if (allowed()) await sdk.remoteLog.logAnonymousProductEvent('haqiGame', event.eventName, event);
}

export function createTrailPilot({
    storage = () => globalThis.localStorage, uuid = trailId, now = Date.now,
    send = report, location = globalThis.location,
} = {}) {
    const pilot = new URLSearchParams(location?.search).get('trailPilot') === '1';
    const canShare = pilot && location.protocol === 'https:' && location.hostname === 'keepwork.com';
    let events = [], visitorId, truncated = false, persistent = true, sharing = false, failed = false;
    let active, lastSaved;
    // Another tab may have appended a run, withdrawn interest or disabled
    // reporting since this tab first opened the map.
    function restore() {
        if (!persistent) return;
        try {
            const raw = storage().getItem(KEY);
            if (raw === lastSaved) return;
            lastSaved = raw;
            if (raw === null) {
                visitorId = uuid();
                events = [];
                sharing = truncated = false;
                return;
            }
            const saved = JSON.parse(raw);
            sharing = false;
            if (!saved || !validId(saved.visitorId) || !Array.isArray(saved.events)) return;
            visitorId = saved.visitorId;
            truncated = saved.truncated === true;
            sharing = saved.sharing === true;
            events = saved.events.slice(0, MAX_EVENTS).filter(e =>
                e && validId(e.runId) && validId(e.eventId) && Number.isSafeInteger(e.timestamp)
                && modes.includes(e.mode) && stages.includes(e.eventName)
            ).map(({runId, eventId, timestamp, mode, eventName}) =>
                ({...MOON_FRAME, visitorId, runId, eventId, timestamp, mode, eventName}));
        } catch { persistent = false; sharing = false; }
    }
    function save() {
        if (!persistent) return;
        try {
            lastSaved = JSON.stringify({visitorId, events, truncated, sharing});
            storage().setItem(KEY, lastSaved);
        } catch { persistent = false; }
    }
    function latest(name) {
        return events.findLast(e => e.eventName === name);
    }
    function wanted() {
        return events.findLast(e => choices.includes(e.eventName))?.eventName === 'trail_want';
    }
    function allowed() {
        restore();
        return canShare && sharing;
    }
    function record(eventName, run) {
        restore();
        if (!run || !visitorId) return;
        if (!choices.includes(eventName) && events.some(e => e.runId === run.runId && e.eventName === eventName)) return;
        const {runId, mode} = run;
        const event = {...MOON_FRAME, visitorId, runId, mode, eventId:uuid(), timestamp:now(), eventName};
        if (events.length < MAX_EVENTS) events.push(event);
        else {
            truncated = true;
            if (choices.includes(eventName)) events[MAX_EVENTS - 1] = event;
        }
        save();
        if (canShare && sharing) void Promise.resolve().then(() => send(event,allowed)).catch(() => { failed = true; });
    }
    restore();
    visitorId ??= uuid();
    return {
        start(mode, resumeId) {
            // A bookmark can also be made before the first active choice.
            // Keep the anonymous run id separate from the learning receipt.
            const runId = mode==='family' && validId(resumeId) ? resumeId : uuid();
            active = {runId, mode, played:false, finished:false};
            return runId;
        },
        play() {
            if (active && !active.played) {
                active.played = true;
                record('trail_play',active);
            }
        },
        finish() {
            if (!active?.played || active.finished) return;
            active.finished = true;
            record('trail_finish',active);
        },
        offer() { record('trail_offer', active?.finished ? active : latest('trail_finish')); },
        preview() {
            const run = active?.finished ? active : latest('trail_finish');
            record('trail_offer', run);
            record('trail_preview', run);
        },
        choose(value) {
            restore();
            const run = active?.finished ? active : latest('trail_finish');
            if (run && value !== wanted()) record(value ? 'trail_want' : 'trail_withdraw', run);
            return this.status();
        },
        status() {
            restore();
            return {
                canShare, sharing:canShare && sharing, failed, persistent, truncated,
                wanted:wanted(), played:events.filter(e => e.eventName === 'trail_play').length,
                finished:events.filter(e => e.eventName === 'trail_finish').length,
            };
        },
        share(value) {
            if (!canShare) return;
            restore();
            sharing = value === true;
            save();
        },
        export() {
            restore();
            return {exportedAt:now(), truncated, events:[...events]};
        },
    };
}

let instance;
export function trailPilot() {
    return instance ??= createTrailPilot();
}
