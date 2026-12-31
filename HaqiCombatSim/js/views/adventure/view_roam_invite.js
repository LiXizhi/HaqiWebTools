import {tr} from '../../locale_runtime.js';
import {isLocalWalkLink, roamLink} from '../../social/roam_link.js';

// Only normalize separators and full-width digits. Never truncate a longer
// value into a different guest's six-digit invitation.
export function meetingDigits(value) {
    return value.replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xfee0)).replace(/[\s-]/g, '');
}

export function bindMeetingCode(input, join, hint, request) {
    let composing = false, pending = false;
    const valid = () => /^\d{6}$/.test(input.value);
    function update() {
        if (!composing) {
            const code = meetingDigits(input.value);
            if (code !== input.value) input.value = code;
        }
        const invalid = !composing && !/^\d{0,6}$/.test(input.value);
        input.setAttribute('aria-invalid', String(invalid));
        join.disabled = pending || composing || !valid();
        hint.hidden = !invalid;
        hint.textContent = invalid ? tr('请核对会合码，需六位数字。') : '';
    }
    input.addEventListener('compositionstart', () => { composing = true; update(); });
    input.addEventListener('compositionend', () => { composing = false; update(); });
    input.addEventListener('input', e => {
        if (e.isComposing) join.disabled = true;
        else update();
    });
    input.addEventListener('keydown', e => {
        if (e.key !== 'Enter' || composing || e.isComposing || e.keyCode === 229 || e.repeat) return;
        e.preventDefault();
        join.click();
    });
    join.onclick = async () => {
        if (pending || composing || join.disabled || !valid()) return;
        pending = true;
        join.disabled = true;
        try { await request(input.value); }
        finally { pending = false; join.disabled = composing || !valid(); }
    };
    update();
}

export function renderRoamInvite(panel, room, {el, button, connect, leave, offline, retry}) {
    const title = label => el('strong', 'roam-invite-title', tr(label));
    const note = label => el('small', '', tr(label));
    const actions = (...items) => el('div', 'roam-row roam-invite-actions', ...items);
    const action = (id, label, fn, primary = false) =>
        button(id, tr(label), fn, primary ? 'roam-primary' : 'roam-light');
    const hint = el('small', 'roam-issue');
    hint.setAttribute('role', 'status');
    hint.hidden = true;
    panel.dataset.phase = room?.status || 'start';
    if (!room) {
        const input = el('input', 'roam-number');
        input.value = retry?.code ?? '';
        input.inputMode = 'numeric';
        input.enterKeyHint = 'go';
        input.placeholder = tr('六位码');
        input.setAttribute('aria-label', tr('朋友的六位会合码'));
        input.autocomplete = 'off';
        const join = el('button', 'roam-primary', tr('加入'));
        join.type = 'button';
        join.dataset.roam = 'join';
        bindMeetingCode(input, join, hint, code => connect('join', code));
        const incoming = retry?.type === 'link';
        panel.append(title(incoming ? '朋友的邀请 · 点「加入」敲门' : '两台设备，一起散步'),
            actions(action('create', '邀请朋友', () => connect('create'), !incoming), input, join),
            note('只约认识的朋友。双方同意后共享位置和动态。'));
    } else if (room.status === 'confirm' && !room.seat) {
        const accept = action('accept', '一起散步', () => connect('accept', room.code), true);
        accept.disabled = room.online === false;
        panel.append(title('朋友来敲门了'),
            note(accept.disabled ? '朋友暂时离线，回来后再确认。' : '确认是朋友再同行。双方将共享位置和动态。'),
            actions(action('decline', '婉拒并换码', () => connect('decline', room.code)), accept));
    } else if (room.seat) {
        const status = note(!offline && room.online === false
            ? '朋友暂时离线，请提醒对方回到游戏。' : '同意后，你是薄荷，朋友是橘子。');
        status.setAttribute('role', 'status');
        panel.append(title('已敲门，等朋友同意'), status,
            actions(action('cancel', '撤回请求', leave)));
    } else {
        const digits = el('output', '', room.code);
        digits.setAttribute('aria-label', tr('散步会合码'));
        const link = roamLink(globalThis.location?.href, room.code);
        const status = note('你是橘子。等薄荷敲门后，由你确认。');
        status.setAttribute('role', 'status');
        const cancel = action('cancel', '取消', leave);
        if (!link) {
            panel.append(title('请朋友在「找朋友」里输入'),
                actions(el('b', '', tr('会合码')), digits, cancel), status);
        } else {
            const manual = el('input', 'roam-copy-link');
            manual.readOnly = true;
            manual.hidden = true;
            manual.value = link;
            manual.setAttribute('aria-label', tr('散步邀请链接'));
            manual.onclick = () => manual.select();
            const copy = action('copy-link', '复制邀请链接', async () => {
                try {
                    // Safari requires the clipboard write in the original tap.
                    await navigator.clipboard.writeText(link);
                    manual.hidden = true;
                    status.textContent = tr('链接已复制。朋友敲门后，由你确认。');
                } catch {
                    if (!manual.isConnected) return;
                    status.textContent = tr('请长按复制链接，或发给朋友六位码。');
                    manual.hidden = false;
                    manual.focus();
                    manual.select();
                    manual.setSelectionRange(0, link.length);
                }
            }, true);
            const local = isLocalWalkLink(link);
            panel.append(title(local ? '会合码' : '把链接或会合码私发给朋友'), actions(digits, copy, cancel), manual);
            if (local) panel.append(note('这是本机链接，只能在这台设备上打开。'));
            panel.append(status);
        }
    }
    panel.append(hint);
    if (offline) {
        const offlineHint = note(retry?.type === 'join' ? '还没收到回音，点「加入」用原码重试。'
            : retry?.type === 'create' ? '还没收到回音，再点「邀请朋友」重试。' : '网络中断，请稍后重试。');
        offlineHint.setAttribute('role','status');
        panel.append(offlineHint);
    }
}
