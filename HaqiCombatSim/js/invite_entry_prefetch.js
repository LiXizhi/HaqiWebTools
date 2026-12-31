// Kick off both required packs while the language files and game module are
// still in flight. The first consumer inherits the very same attempt, including
// retries and errors. A later, explicit restart gets a new attempt.
import {createJsonReader} from './runtime_data.js';
import {hintInviteArt} from './invite_welcome_art.js';

let firstRead;
export function startInvitePacks(makeReader = createJsonReader) {
    if (firstRead) return;
    let listener;
    const latest = new Map();
    const read = makeReader({
        packed: true, retryTransient: true,
        onProgress(event) {
            latest.set(event.url, event);
            listener?.(event);
        },
    });
    // Tiny keys, one in each pack. The reader shares packs, not the mutable
    // objects returned to the game. Other datasets stay lazy.
    const ready = Promise.all([read('data/adventure/checkin.json'), read('data/kids/card_names.json')]);
    void hintInviteArt(read);
    ready.catch(() => {}); // Consumed by loadResources even if it failed before the app imported.
    firstRead = async onProgress => {
        listener = onProgress;
        for (const event of latest.values()) listener?.(event);
        try { await ready; }
        finally { listener = null; }
    };
}

export function takeInvitePacks(onProgress) {
    const consume = firstRead;
    firstRead = undefined;
    return consume?.(onProgress);
}
