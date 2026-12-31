import { startInvitePacks } from './invite_entry_prefetch.js';
import { configureLocale, loadLocaleFiles } from './locale.js';
import { localeIdsToLoad, normalizeLocaleSave, isLocaleId } from './locale_core.js';
import { setText, tr } from './locale_runtime.js';
import { createEntryEmblem } from './ui/entry_brand.js';

// Read only language preferences; full save validation remains in the app.
// The local display-language choice (homepage or settings) outranks the role save,
// so a title-screen pick survives reloads even before any world is entered.
export function readBootLocale(storage) {
    try {
        const pref = storage.getItem('haqi.locale.v1');
        const owner = storage.getItem('haqi.roles.last-account.v1');
        const raw = storage.getItem(`haqi.roles.v1.${owner ? 'account.' + encodeURIComponent(owner) : 'guest'}`);
        const catalog = raw ? JSON.parse(raw).catalog : null;
        const saved = catalog?.roles?.find(row => row.id === catalog.activeId)?.save
            || (!owner && !raw ? JSON.parse(storage.getItem('haqi.adventure.kids.v1') || 'null') : null);
        return normalizeLocaleSave({ locale: isLocaleId(pref) ? pref : saved?.locale, languageLearning: saved?.languageLearning });
    } catch { return normalizeLocaleSave({}); }
}

export async function bootAdventure() {
    const card = document.getElementById('boot-loading');
    try {
    let preferences;
    try { preferences = readBootLocale(localStorage); }
    catch { preferences = normalizeLocaleSave({}); }
    // Only the standalone H5 invitation build requires these two packs.
    if (typeof __HAQI_INVITE__ !== 'undefined' && __HAQI_INVITE__) startInvitePacks();
    await loadLocaleFiles(localeIdsToLoad(preferences));
    configureLocale(preferences);
    document.documentElement.lang = preferences.locale;
    document.title = tr('魔法哈奇 · 初心之旅');
    document.getElementById('load-brand').replaceChildren(createEntryEmblem('boot-emblem'));
    setText(document.getElementById('load-title'), '魔法哈奇');
    setText(document.getElementById('load-chapter'), '初心之旅');
    setText(document.getElementById('load-note'), '与宠物相伴，与新朋友相遇。');
    setText(document.getElementById('load-caption'), '加载中…');
    setText(document.getElementById('load-status'), '正在准备你的魔法之旅…');
    document.getElementById('load-progress').setAttribute('aria-label', tr('正在准备游戏资源'));
    if(new URLSearchParams(location.search).get('product')==='hanzi'){document.title='字有魔法 · Hanzi Magic';document.getElementById('load-title').textContent=preferences.locale==='en'?'Hanzi Magic':'字有魔法';document.getElementById('load-chapter').textContent=preferences.locale==='en'?'Island of living words':'文字会醒来的地方';document.getElementById('load-note').textContent=preferences.locale==='en'?'Speak, write, and collect your magic.':'说出它，写出它，把魔法珍藏成卡。';}
    card.hidden = false;
    await import('./adventure_app.js');
    }
    catch (error) {
        console.error('冒险启动失败：',error);
        card.setAttribute('aria-busy', 'false');
        setText(document.getElementById('load-caption'), '加载失败');
        setText(document.getElementById('load-status'), '冒险暂时无法开始');
        document.getElementById('load-progress').hidden = true;
        if (!card.querySelector('button.boot-retry')) {
            const retry = document.createElement('button');
            retry.className = 'primary boot-retry';
            setText(retry, '重新尝试');
            retry.onclick = () => location.reload();
            card.append(retry);
        }
    }
}

if (typeof document !== 'undefined') bootAdventure();
