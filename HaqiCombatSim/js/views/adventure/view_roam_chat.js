import {tr} from '../../locale_runtime.js';
import {walkHelp} from './view_roam_words.js';
import {dist,lines} from '../../roam_core.js';
import {cleanLetter} from '../../roam_promise_core.js';

export function walkMessage(line, model, el) {
    // A visitor's first line may be a private message. Only translate game
    // copy. User text never enters the dictionary or its example collector.
    const main = line.from === -1 ? tr(line.en) : line.en;
    const help = walkHelp(line.zh);
    const speaker = line.from === -1 ? '✦' : line.from === model.seat ? tr('我') : tr(model.names[line.from]);
    return el('span', 'roam-speech', el('b', '', speaker), ' ' + main,
        help && help !== main ? el('small', '', help) : '');
}

function historyView(el) {
    const log = el('div', 'roam-log');
    log.setAttribute('role', 'log');
    log.setAttribute('aria-label', tr('同行消息'));
    log.tabIndex = 0;
    let last = -1;
    function refresh(model) {
        const messages = model.g.messages;
        const n = messages.at(-1)?.n || 0;
        if (last === n) return;
        const follow = last < 1 || log.scrollHeight - log.clientHeight - log.scrollTop < 12;
        const items = messages.slice(-18);
        // Receiving a line while reading earlier ones should not jump to
        // the end. Reuse the existing rows rather than replaying the log.
        const anchor = !follow && Array.from(log.children).find(row => row.getBoundingClientRect().bottom > log.getBoundingClientRect().top);
        const y = anchor && anchor.getBoundingClientRect().top;
        while (log.firstElementChild && +log.firstElementChild.dataset.n < items[0]?.n) log.firstElementChild.remove();
        for (const message of items) {
            if (message.n <= last) continue;
            const entry = el('p', message.from === model.seat ? 'mine' : '', walkMessage(message, model, el));
            entry.dataset.n = message.n;
            log.append(entry);
        }
        log.hidden = !n;
        if (follow) log.scrollTop = log.scrollHeight;
        else if (anchor?.isConnected) log.scrollTop += anchor.getBoundingClientRect().top - y;
        last = n;
    }
    return {log,refresh};
}

function command(el,key,label,handler,style='') {
    const control = el('button',style,tr(label));
    control.type = 'button';
    control.dataset.roam = key;
    control.onclick = handler;
    return control;
}

// The controller keeps the draft for this room only. Each panel owns its
// own input and focus: an older completion must never close a newer sheet.
export function openRoamChat({sheet,el,row,button,get,act,draft,hide,toast,openNotes,extras}) {
    let active = true, composing = false, group;
    const history = historyView(el);
    const quick = el('div', 'roam-lines');
    const body = el('div','roam-talk-body',history.log,quick);
    const input = el('input','roam-input');
    input.maxLength = 96;
    input.placeholder = tr('想说什么？中英文都可以');
    input.setAttribute('aria-label', tr('写给同行朋友'));
    input.autocomplete = 'off';
    input.enterKeyHint = 'send';
    input.value = draft.text;
    const status = el('small','roam-chat-status');
    status.setAttribute('role','status');
    const send = command(el,'send','发送',()=>submit({type:'text'}),'gold');
    const note = command(el,'note','藏信',()=>{
        const m = get();
        if (m.g.notes[m.seat]) return openNotes('mine');
        if (m.same && dist(m.me,m.peer)<155) return toast(tr('先分开一小段路，悄悄留给朋友。'));
        if (!cleanLetter(input.value)) {
            input.focus();
            return toast(tr('写一句话，朋友走到这里才会收到。'));
        }
        return submit({type:'note'});
    });
    const composer = row(input,send,note);
    composer.classList.add('roam-compose');
    const more = el('div','roam-conversation-actions');
    const letters = button('letters',tr('路边的信'),()=>openNotes('incoming'));
    more.append(letters);
    extras(more,quick);
    sheet.append(body,status,composer,more);

    function controls() {
        if (!active) return;
        const m = get(), away = !m.peer || m.offline, placed = !!m.g.notes[m.seat];
        const waiting = draft.busy || composing;
        send.disabled = waiting || away || !cleanLetter(input.value);
        note.disabled = waiting || m.offline || (away && !placed);
        letters.hidden = !(m.g.notes[1 - m.seat] && (m.g.plan || m.g.reunion));
        const label = tr(placed ? '我的信' : '藏信');
        if (note.textContent !== label) note.textContent = label;
        const hint = m.offline ? tr('网络中断，正在重连')
            : away ? tr('朋友暂时离线。可以先写，回来后再发送。')
            : draft.busy ? tr('正在发送…') : '';
        if (status.textContent !== hint) status.textContent = hint;
        status.hidden = !hint;
        quick.inert = waiting || away;
        quick.setAttribute('aria-busy', String(draft.busy));
        const appointment = more.querySelector('[data-roam=date]');
        if (appointment) appointment.hidden = !m.peer && !m.g.plan;
    }

    async function submit(action) {
        if (!active || composing || draft.busy) return;
        const response = draft.submit(action,get(),act);
        controls();
        const receipt = await response;
        if (!active) return;
        if (receipt?.ok && receipt.unchanged && !composing) {
            hide();
            if (action.type === 'note') toast(tr('已藏好，朋友能看到信的方向。'));
        } else controls();
    }

    function edit() {
        if (!active) return;
        draft.change(input.value);
        controls();
    }
    input.addEventListener('compositionstart', () => { composing = true; edit(); });
    input.addEventListener('compositionend', () => { composing = false; edit(); });
    input.addEventListener('input',edit);
    input.addEventListener('keydown',e=>{
        if (e.key !== 'Enter' || composing || e.isComposing || e.keyCode === 229 || e.repeat) return;
        e.preventDefault();
        send.click();
    });

    function refresh() {
        if (!active) return;
        const m = get(), together = !!m.g.job;
        if (group !== together) {
            group = together;
            const keys = together ? ['other','wait','first','ready','help','why','thanks','split','again','yes']
                : ['look','help','why','wait','fish','thanks','split','again','yes'];
            for (const old of quick.querySelectorAll('[data-roam^="say-"]')) old.remove();
            for (const key of keys) {
                const [text,meaning] = lines[key], help = tr(meaning);
                const phrase = el('span','',text,help === text ? '' : el('small','',help));
                quick.append(button('say-'+key,phrase,()=>submit({type:'say',key})));
            }
        }
        if (!composing && input.value !== draft.text) input.value = draft.text;
        controls();
        history.refresh(m);
    }
    refresh();
    return {refresh, detach() { active = false; }};
}
