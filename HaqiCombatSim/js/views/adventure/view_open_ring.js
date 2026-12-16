// views/adventure/view_open_ring.js — Pure DOM views for outside-ring spectator bar, companion follow dock/chat drawer, minimal bottom storybook squad/bilingual popover & clean-HUD toggle.
import { el, button } from './primitives.js';
import { createCloseButton } from '../../ui/controls.js';

/** Outside-ring spectator popup removed to keep world view clean; walking onto or clicking a ring joins directly. */
export function syncSpectatorBar(hudRoot) {
    if (!hudRoot) return;
    hudRoot.querySelector('.open-ring-spectator-bar')?.remove();
}

/**
 * Compact bottom-bar storybook popover (reuses native .battle-chat 48x48 button slot)
 * so the combat screen stays as clean & airy as the original MagicHaqi UI.
 */
export function createOpenRingCommandPopover(ringUi, cb, { disabled = false } = {}) {
    if (!ringUi?.active) return null;
    const panel = el('details', 'battle-chat open-ring-squad-menu');
    const glyph = el('span', 'battle-chat-icon');
    glyph.setAttribute('aria-hidden', 'true');
    glyph.innerHTML = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h18a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H13l-7 5v-5a4 4 0 0 1-3-4V8a4 4 0 0 1 4-4Z"/><circle cx="16" cy="14" r="7"/><path d="M13 12v.5m6-.5v.5m-6 4q3 3 6 0"/></svg>';
    const tag = el('span', 'open-ring-chat-badge', ringUi.listening ? '听' : (ringUi.lang === 'zh' ? '中' : 'EN'));
    const trigger = el('summary', 'secondary open-ring-chat-trigger', glyph, tag);
    const label = ringUi.lang === 'zh' ? '双语指令与伙伴协作' : '外语指挥与伙伴协作';
    trigger.setAttribute('aria-label', label);
    trigger.title = label;

    const menu = el('div', 'battle-chat-menu open-ring-popover-menu');
    menu.append(el('small', '', ringUi.lang === 'zh'
        ? '点击或说出中文暗号，AI 伙伴会听懂并配合出牌。'
        : '点击或开口说英文短语，AI 伙伴会回应并按战术配合出牌。'));

    for (const cmd of ringUi.commands || []) {
        const primary = ringUi.lang === 'zh' ? cmd.zh : cmd.en;
        const hint = ringUi.lang === 'zh' ? cmd.zhHint : cmd.enHint;
        const btn = button(
            [el('span', 'open-ring-cmd-main', primary), el('small', 'open-ring-cmd-hint', hint)],
            () => {
                cb.sendCommand?.(cmd.id);
                panel.open = false;
                trigger.focus();
            },
            `open-ring-cmd-btn${ringUi.activeIntent === cmd.id ? ' is-active' : ''}`,
        );
        btn.disabled = disabled;
        btn.setAttribute('aria-pressed', String(ringUi.activeIntent === cmd.id));
        menu.append(btn);
    }

    const footer = el('div', 'open-ring-popover-footer');
    if (ringUi.speechSupported) {
        const micIcon = el('span', 'open-ring-mic-icon');
        micIcon.setAttribute('aria-hidden', 'true');
        micIcon.innerHTML = '<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="6" height="9.5" rx="3"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.8M7.5 17.8h5"/></svg>';
        const micLabel = ringUi.listening ? '聆听中…' : (ringUi.lang === 'zh' ? '语音暗号' : '语音指挥');
        const mic = button(
            [micIcon, el('span', '', micLabel)],
            () => cb.toggleVoice?.(),
            `open-ring-chip-action open-ring-mic-btn${ringUi.listening ? ' is-listening' : ''}`,
        );
        mic.disabled = disabled;
        mic.setAttribute('aria-pressed', String(!!ringUi.listening));
        footer.append(mic);
    }
    if (ringUi.canCallAlly || ringUi.allyIncoming || ringUi.allyReadyToJoin) {
        const callLabel = ringUi.allyReadyToJoin
            ? '伙伴已就位 · 出牌入阵'
            : ringUi.allyIncoming
                ? '伙伴赶来中…'
                : '+ 呼唤附近伙伴入阵';
        const callBtn = button(callLabel, () => {
            cb.callAlly?.();
            panel.open = false;
        }, 'open-ring-chip-action open-ring-call-btn');
        callBtn.disabled = disabled || ringUi.allyIncoming || ringUi.allyReadyToJoin;
        footer.append(callBtn);
    }
    if (footer.childNodes.length) menu.append(footer);

    panel.append(trigger, menu);
    panel.onkeydown = event => {
        event.stopPropagation();
        if (event.key === 'Escape') {
            event.preventDefault();
            panel.open = false;
            trigger.focus();
        }
    };
    panel.onfocusout = event => {
        if (!panel.contains(event.relatedTarget)) panel.open = false;
    };
    return panel;
}

/** Backwards-compatible alias kept for callers/tests. */
export const createOpenRingBattleBar = createOpenRingCommandPopover;

/** Lightweight bottom-left toggle allowing testers to expand/collapse simplified HUD. */
export function createCleanHudToggle(cleanHud, onToggle) {
    const btn = button(cleanHud ? '显示全部界面' : '恢复极简界面', onToggle, 'open-ring-hud-toggle');
    btn.title = cleanHud ? '当前已隐藏次级入口与旁支栏，点击可展开全部界面' : '隐藏次级入口，保持清爽体验';
    btn.setAttribute('aria-pressed', String(!!cleanHud));
    return btn;
}

function renderCompanionMessages(listEl, messages = [], typingName = '') {
    const sig = `${messages.map(m => m.id).join(',')}|${typingName || ''}`;
    if (listEl.dataset.sig === sig) return;
    listEl.dataset.sig = sig;
    listEl.replaceChildren();
    for (const msg of messages) {
        const bubble = el('div', `open-ring-chat-msg ${msg.sender === 'hero' ? 'is-hero' : 'is-ai'}`);
        const author = el('span', 'open-ring-chat-author', msg.name || (msg.sender === 'hero' ? '你' : '伙伴'));
        const body = el('p', 'open-ring-chat-text', msg.text || '');
        bubble.append(author, body);
        if (msg.hint) bubble.append(el('small', 'open-ring-chat-hint', msg.hint));
        listEl.append(bubble);
    }
    if (typingName) {
        const typing = el('div', 'open-ring-chat-msg is-ai is-typing');
        typing.append(
            el('span', 'open-ring-chat-author', typingName),
            el('p', 'open-ring-chat-text', '正在输入…'),
        );
        listEl.append(typing);
    }
    listEl.scrollTop = listEl.scrollHeight;
}

/**
 * Mount or incrementally update the world-stage AI companion follow bar and expandable bilingual chat drawer.
 * Keeps the free-text <input> element intact across frames so typing never loses focus.
 */
export function syncCompanionBar(hudRoot, companion, cb) {
    if (!hudRoot) return;
    let dock = hudRoot.querySelector('.open-ring-companion-dock');
    if (!companion) {
        if (dock) dock.remove();
        return;
    }

    if (!dock) {
        dock = el('aside', 'open-ring-companion-dock');
        dock.setAttribute('aria-label', '随行伙伴互动栏');
        const drawerSlot = el('div', 'open-ring-companion-drawer-slot');
        const barSlot = el('div', 'open-ring-companion-bar-slot');
        dock.append(drawerSlot, barSlot);
        hudRoot.append(dock);
    }

    const barSlot = dock.querySelector('.open-ring-companion-bar-slot');
    const drawerSlot = dock.querySelector('.open-ring-companion-drawer-slot');
    const barKey = `${companion.partner.id}:${companion.squadCount}:${companion.winsTogether}:${companion.chatOpen}:${companion.canFish}:${companion.lang}`;

    if (barSlot.dataset.key !== barKey) {
        barSlot.dataset.key = barKey;
        const bar = el('div', 'open-ring-companion-bar');
        const titleText = companion.squadCount > 1
            ? `${companion.partner.name} +${companion.squadCount - 1}`
            : companion.partner.name;
        const info = el('div', 'open-ring-companion-info', el('strong', '', titleText));
        const actions = el('div', 'open-ring-companion-actions');
        const chatBtn = button(
            companion.chatOpen ? '收起' : '聊天',
            () => cb.toggleChat?.(),
            `small open-ring-companion-btn${companion.chatOpen ? ' is-active' : ' primary'}`,
        );
        chatBtn.setAttribute('aria-expanded', String(!!companion.chatOpen));
        actions.append(chatBtn);
        bar.append(info, actions);
        barSlot.replaceChildren(bar);
    }

    if (!companion.chatOpen) {
        if (drawerSlot.childNodes.length) {
            drawerSlot.dataset.drawerKey = '';
            drawerSlot.replaceChildren();
        }
        return;
    }

    const drawerKey = `${companion.partner.id}:${companion.lang}:${companion.canFish}:${companion.questSig || ''}`;
    if (drawerSlot.dataset.drawerKey !== drawerKey) {
        drawerSlot.dataset.drawerKey = drawerKey;
        const drawer = el('section', 'open-ring-companion-drawer');
        drawer.setAttribute('aria-label', `${companion.partner.name}的双语随行聊天`);

        const header = el('header', 'open-ring-companion-drawer-header');
        const titleBox = el(
            'div',
            'open-ring-companion-drawer-title',
            el('strong', '', companion.partner.name),
        );
        const headerTools = el('div', 'open-ring-companion-drawer-tools');
        headerTools.append(
            ...(companion.canFish ? [button('去钓鱼', () => cb.activity?.('fish'), 'secondary small open-ring-deep-chat-btn')] : []),
            button('打Boss', () => cb.activity?.('boss'), 'secondary small open-ring-deep-chat-btn'),
            button('离队', () => cb.activity?.('leave'), 'secondary small open-ring-deep-chat-btn'),
            createCloseButton(() => cb.toggleChat?.(false), '关闭伙伴聊天'),
        );
        header.append(titleBox, headerTools);

        const messagesEl = el('div', 'open-ring-companion-messages');
        messagesEl.setAttribute('role', 'log');
        messagesEl.setAttribute('aria-live', 'polite');

        const quickEl = el('div', 'open-ring-companion-quick');
        for (const chip of companion.quickReplies || []) {
            const chipBtn = button(
                [el('span', 'open-ring-quick-main', chip.label), el('small', 'open-ring-quick-hint', chip.hint)],
                () => cb.sendChat?.(chip.label, { input: 'read' }),
                'open-ring-quick-btn',
            );
            quickEl.append(chipBtn);
        }

        const form = el('form', 'open-ring-companion-form');
        const input = el('input', 'open-ring-companion-input');
        input.type = 'text';
        input.maxLength = 140;
        input.autocomplete = 'off';
        input.placeholder = '和伙伴随便聊聊，中英文都行…';
        input.setAttribute('aria-label', '发送给随行伙伴的消息');
        input.onkeydown = event => {
            event.stopPropagation();
            if (event.key === 'Escape') {
                event.preventDefault();
                cb.toggleChat?.(false);
            }
        };
        const sendBtn = el('button', 'primary small open-ring-send-btn', '发送');
        sendBtn.type = 'submit';
        form.onsubmit = event => {
            event.preventDefault();
            const text = input.value.trim();
            if (!text) return;
            input.value = '';
            cb.sendChat?.(text, { input: 'type' });
            input.focus();
        };
        form.append(input, sendBtn);

        drawer.append(header, messagesEl, quickEl, form);
        drawerSlot.replaceChildren(drawer);
    }

    const messagesEl = drawerSlot.querySelector('.open-ring-companion-messages');
    if (messagesEl) renderCompanionMessages(messagesEl, companion.messages, companion.typingName);
}

/** Lightweight bottom-right plaza welcome invite when a solo adventurer meets a friendly complementary AI buddy. */
export function syncWelcomeInviteBar(hudRoot, invite, cb) {
    if (!hudRoot) return;
    let bar = hudRoot.querySelector('.open-ring-welcome-bar');
    if (!invite) {
        if (bar) bar.remove();
        return;
    }
    const key = `${invite.partner.id}:${invite.lang}`;
    if (bar && bar.dataset.key === key) return;
    const next = el('aside', 'open-ring-welcome-bar');
    next.dataset.key = key;
    next.setAttribute('aria-label', '营地伙伴组队邀请');

    const copy = el(
        'div',
        'open-ring-welcome-copy',
        el('strong', '', invite.partner.name),
        el('span', 'open-ring-welcome-en', invite.line.text),
    );
    const actions = el(
        'div',
        'open-ring-welcome-actions',
        button('组队', () => cb.accept?.(), 'primary small'),
        createCloseButton(() => cb.dismiss?.(), '关闭邀请'),
    );
    next.append(copy, actions);
    if (bar) bar.replaceWith(next);
    else hudRoot.append(next);
}
