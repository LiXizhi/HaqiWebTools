// Device-local preference for battle spell VFX & 2.5D camera motion.
// Windows often sets SPI_GETCLIENTAREAANIMATION=false (performance mode / RDP / battery saver),
// which makes Chromium report prefers-reduced-motion: reduce even when players want full RPG
// spell wind-up, projectile flight, and follow-through. Default to full 2.5D battle presentation
// unless explicitly opted into reduced mode via in-game settings or ?reducedMotion=1.
export const BATTLE_MOTION_KEY = 'haqi.battle-motion.v1';

export function getBattleMotionMode(storage = globalThis.localStorage, search = globalThis.location?.search) {
    try {
        const params = typeof search === 'string' && search ? new URLSearchParams(search) : null;
        const flag = params?.get('reducedMotion') ?? params?.get('reduced');
        if (flag === '1' || flag === 'true') return 'reduced';
        if (flag === '0' || flag === 'false' || params?.get('fullMotion') === '1') return 'full';
    } catch { /* ignore malformed location.search */ }
    try {
        const saved = storage?.getItem?.(BATTLE_MOTION_KEY);
        if (saved === 'reduced' || saved === 'full') return saved;
    } catch { /* storage may be unavailable in restricted contexts */ }
    return 'full';
}

export function setBattleMotionMode(mode, storage = globalThis.localStorage) {
    const normalized = mode === 'reduced' ? 'reduced' : 'full';
    try {
        storage?.setItem?.(BATTLE_MOTION_KEY, normalized);
    } catch { /* ignore storage quota or privacy-mode failures */ }
    return normalized;
}

export function isBattleReducedMotion(storage = globalThis.localStorage, search = globalThis.location?.search) {
    return getBattleMotionMode(storage, search) === 'reduced';
}

export function createBattleReducedMotionMedia(storage = globalThis.localStorage, search = globalThis.location?.search) {
    return {
        get matches() {
            return isBattleReducedMotion(storage, search);
        },
    };
}
