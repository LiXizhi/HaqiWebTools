import {cleanLetter} from '../roam_promise_core.js';

// Only the current visitor's live walk owns this unsent text. Neither the
// room nor a later visitor receives it until the author explicitly sends.
export function createRoamDraft() {
    let text = '', revision = 0, pending = null, unknown = null;

    function change(value) {
        text = value;
        revision++;
        unknown = null;
    }

    function clear() {
        pending = null;
        change('');
    }

    async function submit(action, model, act) {
        if (pending || !model || model.offline || (!model.peer && action.type !== 'takeback')) return;
        const writing = action.type === 'text' || action.type === 'note';
        const value = writing ? cleanLetter(text) : '';
        if (writing && !value) return;
        const attempt = {revision, value, seat:model.seat, since:model.g.messages.at(-1)?.n || 0};
        pending = attempt;
        let ok;
        try {
            ok = await act(writing ? {...action, text:value} : action);
            if (pending !== attempt) return; // left the room or changed roles
            const unchanged = attempt.revision === revision;
            if (unchanged && writing) {
                if (ok) change('');
                else if (action.type === 'text') unknown = attempt;
            }
            return {ok, unchanged};
        } finally {
            if (pending === attempt) pending = null;
        }
    }

    // Lost receipt: use only a later echo of this visitor's actual message.
    // A peer's words or a previously sent identical line cannot clear a draft.
    function reconcile(model) {
        if (!unknown || !model || model.offline || model.seat !== unknown.seat) return false;
        const confirmed = model.g.messages.some(line => line.n > unknown.since && line.from === unknown.seat &&
            !line.zh && line.en === unknown.value);
        if (confirmed) change('');
        return confirmed;
    }

    return {get text() { return text; }, get busy() { return !!pending; }, change, clear, submit, reconcile};
}

// Unsent letters and replies survive closing the editor, but never cross
// a visitor, an appointment, or the end of a walk. No text is persisted.
function letterPage(id) {
    let value, retired = false, sending = false;
    return {
        id,
        get value() { return value; },
        edit(next) { if (!retired) value = {...next}; },
        retire() { retired = true; value = undefined; },
        async save(action, act) {
            if (retired || sending) return false;
            sending = true;
            const sent = value;
            try {
                if (!await act(action) || retired || value !== sent) return false;
                value = undefined;
                return true;
            } finally {
                sending = false;
            }
        },
    };
}

export function createLetterDrafts() {
    let letter, reply;
    function current(page, id) {
        if (page?.id === id) return page;
        page?.retire();
        return id ? letterPage(id) : undefined;
    }
    function sync({plan,reunion},seat,today) {
        letter = current(letter, plan?.yes && today < plan.day
            ? [seat,plan.day,plan.n].join('/') : undefined);
        reply = current(reply, reunion ? [seat,reunion.day].join('/') : undefined);
    }
    return {
        sync, clear() { sync({},0,0); },
        get letter() { return letter; },
        get reply() { return reply; },
    };
}
