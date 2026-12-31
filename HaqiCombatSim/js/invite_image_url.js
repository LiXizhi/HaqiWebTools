// Keep this in sync with scripts/invite_image_index.mjs. Only the invite
// server adds this marker, after checking every file against its manifest.
// Apply it at the point of loading static artwork, never to saved metadata.
const permanent = /^https:\/\/cdn\.keepwork\.com\/(?:haqi|keepwork|maisi)\/(?:[\w-]+\/)*[\w.-]+\.webp$/;

export function inviteImageUrl(url) {
    if (typeof url !== 'string' || !permanent.test(url) || url.includes('..')) return url;
    const tag = globalThis.document?.head?.querySelector?.('meta[name="haqi-invite-images"]');
    if (tag?.content !== 'verified-v1' || new URLSearchParams(globalThis.location?.search).get('assets') === 'local') return url;
    return '/__invite/images' + new URL(url).pathname;
}
