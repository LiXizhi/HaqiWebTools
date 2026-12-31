// A link is only the six digits a friend could have typed. A pose, room
// ticket, account, calendar pass or launch query must never travel with it.
export function roamLink(address, code) {
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return '';
    let page;
    try { page = new URL(address); } catch { return ''; }
    if (!['http:', 'https:'].includes(page.protocol) || !page.pathname.endsWith('/Haqi.html')) return '';
    return page.origin + page.pathname + '#roam=' + code;
}

export function linkedWalkCode(hash) {
    return typeof hash === 'string' ? /^#roam=(\d{6})$/.exec(hash)?.[1] || '' : '';
}

export function isLocalWalkLink(link) {
    if (!link) return false;
    const host = new URL(link).hostname;
    return /^(?:127\.\d+\.\d+\.\d+|\[::1\]|(?:.*\.)?localhost\.?)$/.test(host);
}

// Consume on the first unobstructed world frame, not during loading. This
// keeps an invitation through a failed startup and a manual reload. Reading
// an invitation must not send a knock or overwrite another feature's hash.
export function createWalkLinkReader(page = globalThis) {
    let lastHash = '';
    return () => {
        const hash = page.location?.hash || '';
        if (hash === lastHash) return '';
        lastHash = hash;
        const code = linkedWalkCode(hash);
        if (!code) return '';
        try {
            const {location, history} = page;
            history.replaceState(history.state, '', location.href.split('#')[0]);
            lastHash = location.hash;
        } catch { /* Some embedded browsers forbid replaceState. Still show it only once. */ }
        return code;
    };
}
