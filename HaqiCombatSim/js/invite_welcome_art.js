import {inviteImageUrl} from './invite_image_url.js';
import {linkedWalkCode} from './social/roam_link.js';

// Only files that the default welcome screen will request anyway. The browser
// can overlap them with parsing the game module. No third-party or custom art.
export function hintInviteArt(read) {
    const doc = globalThis.document;
    if (!linkedWalkCode(globalThis.location?.hash) ||
        doc?.head?.querySelector?.('meta[name="haqi-invite-images"]')?.content !== 'verified-v1') return;
    const seen = new Set();
    function hint(row) {
        const href = inviteImageUrl(row?.cdn);
        if (!href?.startsWith('/__invite/images/') || seen.has(href)) return;
        seen.add(href);
        const link = doc.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.crossOrigin = 'anonymous';
        link.href = href;
        doc.head.append(link);
    }
    function prepare(file, use) {
        // A hint can fail. Each real loader still owns validation and retries.
        return read('data/adventure/' + file + '.json').then(use).catch(() => {});
    }
    return Promise.all([
        prepare('media', media => hint(media.entries.sprites)),
        prepare('ui-art', hint),
        prepare('school-icons', hint),
        prepare('hero-art', hero => {
            for (const key of ['male-walk','female-walk']) {
                const body = hero.bodies[key];
                hint(body?.walk || body);
                hint(hero.heads[body?.defaultHead]);
            }
        }),
    ]);
}
