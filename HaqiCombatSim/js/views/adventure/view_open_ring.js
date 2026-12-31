// views/adventure/view_open_ring.js — Pure DOM views for outside-ring spectator bar, companion follow dock/chat drawer, minimal bottom storybook squad/bilingual popover & clean-HUD toggle.
import { watchTreeText } from '../../learning/language_tree_capture.js';
import { tr } from '../../locale_runtime.js';
import { ringCommandHint } from '../../open_ring_dialogue_core.js';
import { el, button } from './primitives.js';
import { createCloseButton } from '../../ui/controls.js';

// The HUD and the canvas share one viewport. Measure once per frame with
// speech, including the translated spectator dock and multi-line quests.
export function measureWorldSpeechHud(hud, bubbles, rings, spectatedRing = null, worldFocus = null) {
    const event = spectatedRing?.presentation?.event;
    const casting = event?.type === 'cast' || event?.type === 'fizzle';
    // A nearby letter may displace an ambient cast even without dialogue.
    const needsRoom = worldFocus && rings.some(r => !r.isPlayerRing &&
        (r.picking?.cards?.length || ['cast','fizzle'].includes(r.presentation?.event?.type)));
    if (!casting && !needsRoom && !bubbles.some(b => !b.pairedJump)
        && !rings.some(r => !r.isPlayerRing && !r.live && r.bubbles?.length)) return null;
    const top = '.hero-status, .trail-launch, .quest-tracker, .roam-bar, .roam-bubble, .roam-clue, .roam-today';
    const controls = top + ', .location-label, .interact-button, .utility-button, .open-ring-hud-toggle, .open-ring-welcome-bar, .open-ring-spectator-bar, .open-ring-companion-bar, .game-nav';
    const origin = hud.getBoundingClientRect();
    const hudRects = [];
    let hudBottom = 0;
    const friends = hud.parentElement?.querySelector('.roam-layer:not([hidden])');
    const blockers = friends?.querySelectorAll('.roam-bar, .roam-bubble, .roam-clue, .roam-today, .roam-dock, .roam-sheet') || [];
    for (const node of [...hud.querySelectorAll(controls), ...blockers]) {
        const {x, y, width, height} = node.getBoundingClientRect();
        if (!width || !height) continue;
        hudRects.push({x:x-origin.x, y:y-origin.y, width, height});
        if (node.matches(top)) hudBottom = Math.max(hudBottom, y-origin.y+height);
    }
    return {hudRects, hudBottom, worldFocus};
}

function liveSummary(summary) {
    if (!summary) return null;
    const box=el('div','live-ring-summary',el('div','',summary.hero),el('b','',summary.ally),
        summary.notice?el('div','live-ring-notice',summary.notice):null);
    box.setAttribute('role','status');
    return box;
}

export function syncLiveHost(root,live) {
    const model=live.hostModel();
    const old=root.querySelector('.live-ring-control');
    if (!model) {old?.remove();return;}
    const key=JSON.stringify(model);
    if (old?.dataset.key===key) return;
    const control=el('div','live-ring-control',liveSummary(model.summary));
    control.dataset.key=key;
    if (model.label) {
        control.classList.add('is-picking');
        const btn=button(model.label,live.toggle,'secondary small live-ring-host');
        btn.title=model.active?'收起助战，结束同岛观战':'同岛公开战况，允许一人接手 AI 伙伴的手牌';
        btn.setAttribute('aria-pressed',String(!!model.active));
        if (model.status) control.append(el('div','live-ring-status',model.status));
        if (model.summary) {
            const review=button('上回合',()=>{
                review.setAttribute('aria-expanded',String(review.getAttribute('aria-expanded')!=='true'));
            },'secondary small live-ring-review');
            review.setAttribute('aria-expanded',old?.querySelector('.live-ring-review')?.getAttribute('aria-expanded')||'false');
            control.append(review);
        }
        control.append(btn);
    }
    old?.remove();
    if (model.finished) root.querySelector('.battle-result-content h2')?.after(control);
    else root.append(control);
}

function markOption(btn,model,index) {
    const chosen=model.pick===index;
    const requested=model.helping && model.shieldRequest?.index===index;
    btn.className=(requested || (chosen && !model.pending)?'primary':'secondary')+' small';
    if (requested) btn.setAttribute('aria-describedby','ai-shield-request');
    if (chosen && model.pending) btn.classList.add('is-pending');
    btn.setAttribute('aria-pressed',String(chosen));
}

export function syncSpectatorBar(root,model,cb) {
    if (!root) return;
    const old=root.querySelector('.open-ring-spectator-bar');
    if (!model) {old?.remove();return;}
    const ai=!!model.ringId && !model.helping;
    const handActive=!model.ringId && model.options?.length;
    const key=ai?['ai',model.ringId,model.joinable].join(':'):JSON.stringify([model.key,model.ringId,model.turn,model.title,model.signal,model.recap,model.again,model.leave,model.joinable,model.joined,model.options,model.summary,
        handActive?null:[model.hint,model.pick,model.shieldRequest]]);
    const selection=handActive?JSON.stringify([model.hint,model.pick,model.pending]):'';
    if (old?.dataset.key===key) {
        // A cast must not remove a button between focus and activation.
        // Only the request for a hand is tied to the current AI turn.
        if (ai && old.dataset.turn!==String(model.turn)) {
            old.dataset.turn=String(model.turn);
            old.querySelector('.ai-ring-help').onclick=()=>cb.help(model,'ask');
        }
        // Acknowledgements can arrive between finger down and up on a different
        // card. Keep the same buttons, focus and scroll position for this hand.
        if (handActive && old.dataset.selection!==selection) {
            const hint=old.querySelector('.open-ring-spectator-info small');
            hint.textContent=model.hint;
            hint.classList.toggle('live-ring-notice',model.pending);
            old.querySelectorAll('.live-ring-options button').forEach(btn=>markOption(btn,model,Number(btn.dataset.index)));
            old.dataset.selection=selection;
        }
        return;
    }
    const bar=el('aside','open-ring-spectator-bar '+(ai?'ai-ring-watch':'live-ring-watch'));
    // Let focused buttons handle Enter/Space before the world controller
    // treats them as keyboard commands for the second local player.
    bar.onkeydown=bar.onkeyup=event=>{
        if (event.key==='Enter' || event.key===' ') event.stopPropagation();
    };
    bar.dataset.key=key;
    bar.dataset.selection=selection;
    if (ai) {
        bar.dataset.turn=String(model.turn);
        bar.append(el('strong','','AI 切磋'),button('喝彩',cb.cheer,'secondary small'),button('帮一回合',()=>cb.help(model,'ask'),'secondary small ai-ring-help'));
        if (model.joinable) bar.append(button('一起打',()=>cb.join(model.ringId),'primary small'));
    } else {
        const act=action=>model.helping?cb.help(model,action):cb.act(model,action);
        const request=model.helping && model.shieldRequest;
        const hint=el('small',model.pending?'live-ring-notice':'',request?null:model.hint);
        if (request) {
            hint.id='ai-shield-request';
            hint.classList.add('ai-shield-request');
            const phrase=el('b','');
            phrase.lang=model.lang;
            phrase.textContent=request.text;
            hint.append(request.name+'：',phrase,' ',request.hint);
            watchTreeText(phrase,{source:'open-ring',label:'法阵求助',locale:model.lang,text:request.text});
        }
        hint.setAttribute('role','status');
        bar.append(el('div','open-ring-spectator-info',el('strong','',model.title),liveSummary(model.summary),
            model.signal?el('b','live-ring-signal',model.signal):null,model.hint||request?hint:null));
        if (!model.helping && model.joinable) bar.append(button('踏入法阵',()=>act('join'),'primary small'));
        if (model.recap) {
            bar.classList.add('is-recap');
            const actions=el('div','open-ring-spectator-actions');
            if (model.again) actions.append(button(model.again,()=>act('again'),'primary small'));
            actions.append(button(model.leave,()=>act('leave'),'secondary small'));
            bar.append(actions);
        } else if (model.helping) {
            bar.classList.add('is-ai-help');
            bar.append(createCloseButton(()=>act('leave'),tr('结束帮忙')));
        } else if (model.joined) bar.append(button('离阵',()=>act('leave'),'secondary small'));
        else bar.append(createCloseButton(()=>act('close'),'收起观战'));
        if (model.options.length) {
            if (model.helping) bar.classList.add('is-ai-hand');
            const hand=el('div','live-ring-options');
            model.options.forEach((name,i)=>{
                if (!name) return;
                const btn=button(name,()=>act(i+1));
                btn.dataset.index=String(i+1);
                markOption(btn,model,i+1);
                hand.append(btn);
            });
            bar.append(hand);
        }
    }
    if (old) old.replaceWith(bar);
    else root.append(bar);
}

/**
 * Compact bottom-bar storybook popover (reuses native .battle-chat 48x48 button slot)
 * so the combat screen stays as clean & airy as the original MagicHaqi UI.
 */
export function createOpenRingCommandPopover(ringUi, cb, { disabled = false, cooperation = false } = {}) {
    if (!ringUi?.active) return null;
    const panel = el('details', 'battle-chat open-ring-squad-menu');
    const glyph = el('span', 'battle-chat-icon');
    glyph.setAttribute('aria-hidden', 'true');
    glyph.innerHTML = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h18a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H13l-7 5v-5a4 4 0 0 1-3-4V8a4 4 0 0 1 4-4Z"/><circle cx="16" cy="14" r="7"/><path d="M13 12v.5m6-.5v.5m-6 4q3 3 6 0"/></svg>';
    const tag = el('span', 'open-ring-chat-badge', ringUi.listening ? '听' : (ringUi.lang === 'zh' ? '中' : ringUi.lang.toUpperCase()));
    const trigger = el('summary', 'secondary open-ring-chat-trigger', glyph, tag);
    if (cooperation) trigger.append(el('span', 'opening-chat-label', '配合'));
    const label = tr(cooperation ? '伙伴配合 · 战斗口令' : '战斗口令');
    trigger.setAttribute('aria-label', label);
    trigger.title = label;

    const menu = el('div', 'battle-chat-menu open-ring-popover-menu');
    menu.append(el('small', '', cooperation
        ? '你攻击或喊进攻，伙伴就能跟上。开放助战时，同岛玩家也能看到口令。'
        : '点口令指挥伙伴。开放助战时，同岛玩家也能看到口令。'));

    for (const cmd of ringUi.commands || []) {
        const primary = el('span', 'open-ring-cmd-main');
        primary.lang = ringUi.lang;
        primary.textContent = cmd[ringUi.lang];
        const hint = ringCommandHint(cmd,ringUi.lang,tr);
        const btn = button(
            [primary, el('small', 'open-ring-cmd-hint', hint)],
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
        const micLabel = ringUi.listening ? '聆听中…' : '语音指挥';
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
    btn.title = tr(cleanHud ? '当前已隐藏次级入口与旁支栏，点击可展开全部界面' : '隐藏次级入口，保持清爽体验');
    btn.setAttribute('aria-pressed', String(!!cleanHud));
    return btn;
}

// Chat, unlike interface copy, must keep the original wording. Never
// capture a player's free text or name as a WordTree example.
function chatPhrase(tag, cls, text, lang, authored = false) {
    const node = el(tag, cls);
    node.lang = lang;
    node.textContent = text;
    if (authored) watchTreeText(node, {source:'companion-chat', label:'伙伴聊天', locale:lang, text});
    return node;
}

function renderCompanionMessages(listEl, messages = [], typingName = '', lang) {
    const sig = `${messages.map(m => m.id).join(',')}|${typingName || ''}`;
    if (listEl.dataset.sig === sig) return;
    listEl.dataset.sig = sig;
    const history = el('div', 'open-ring-chat-history');
    for (const msg of messages) {
        const bubble = el('div', `open-ring-chat-msg ${msg.sender === 'hero' ? 'is-hero' : 'is-ai'}`);
        const author = el('span', 'open-ring-chat-author', msg.name || (msg.sender === 'hero' ? '你' : '伙伴'));
        const body = chatPhrase('p', 'open-ring-chat-text', msg.text, msg.lang, msg.sender === 'ai' && msg.lang === lang);
        bubble.append(author, body);
        if (msg.hint) bubble.append(el('small', 'open-ring-chat-hint', msg.hint));
        history.append(bubble);
    }
    if (typingName) {
        const typing = el('div', 'open-ring-chat-msg is-ai is-typing');
        typing.append(
            el('span', 'open-ring-chat-author', typingName),
            el('p', 'open-ring-chat-text', '正在输入…'),
        );
        history.append(typing);
    }
    listEl.replaceChildren(history);
    listEl.scrollTop = 0;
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
        dock.setAttribute('aria-label', tr('随行伙伴互动栏'));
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
        const info = el('div', 'open-ring-companion-info', el('strong', '', titleText+' · AI'));
        const actions = el('div', 'open-ring-companion-actions');
        const chatBtn = button(
            companion.chatOpen ? '收起' : '聊天',
            () => cb.toggleChat?.(),
            `small open-ring-companion-btn${companion.chatOpen ? ' is-active' : ' primary'}`,
        );
        chatBtn.setAttribute('aria-expanded', String(!!companion.chatOpen));
        if(!companion.opening) actions.append(button('回家合练',()=>cb.activity?.('home'),'secondary small open-ring-companion-btn'));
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

    const drawerKey = `${companion.partner.id}:${companion.lang}:${companion.native}:${companion.canFish}:${companion.questSig || ''}`;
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
            ...(!companion.opening ? [button('打Boss', () => cb.activity?.('boss'), 'secondary small open-ring-deep-chat-btn')] : []),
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
                [chatPhrase('span', 'open-ring-quick-main', chip.label, companion.lang, true),
                    el('small', 'open-ring-quick-hint', chip.hint)],
                () => cb.sendChat?.(chip.label, {input:'read', keepDraft:!!input.value}),
                'open-ring-quick-btn',
            );
            if (chip.intent === 'greet' || chip.intent === 'jump') chipBtn.classList.add('is-social');
            quickEl.append(chipBtn);
        }

        const form = el('form', 'open-ring-companion-form');
        const input = el('input', 'open-ring-companion-input');
        input.type = 'text';
        input.maxLength = 140;
        input.autocomplete = 'off';
        input.placeholder = tr('打出上面的问候，或随便聊聊…');
        input.setAttribute('aria-label', tr('发送给随行伙伴的消息'));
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
    if (messagesEl) renderCompanionMessages(messagesEl, companion.messages, companion.typingName, companion.lang);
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
    next.setAttribute('aria-label', tr('营地伙伴组队邀请'));

    const copy = el(
        'div',
        'open-ring-welcome-copy',
        el('strong', '', invite.partner.name+' · AI'),
        chatPhrase('span', 'open-ring-welcome-en', invite.line.text, invite.lang),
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
