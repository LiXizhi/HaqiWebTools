import {fill,tr} from '../../locale_runtime.js';
import {guests, sharedTrace} from '../../roam_gift_core.js';

const question = {en:'What did you notice? What makes you think so?', zh:'你注意到了什么？为什么这么想？'};

// Only the local sign is in the visit. The other half must come from an
// explicit, already received message, never from a prediction or a seed.
export function openTrailClues({get,el,row,button,act,sheet,placeButton}) {
    const {seat,g,names} = get();
    const {route,sign} = g.reunion;
    const friend = 1 - seat;
    let mounted = true, busy = false;
    const board = el('div','roam-traces');
    const vote = row();
    vote.classList.add('roam-predictions');
    const caption = el('small','roam-guess-note',tr('各自猜，到场才揭晓，也可以直接走。'));

    async function send(action) {
        if (!mounted || busy) return;
        if (action.type === 'guess' && get().g.reunion.guesses[seat] === action.kind) return;
        busy = true;
        refresh();
        try { await act(action); }
        finally {
            busy = false;
            if (mounted) refresh();
        }
    }
    function entry(mine) {
        const label = el('b','',mine ? tr('我的线索') : tr('我想问'));
        const sentence = el('span','roam-observation');
        sentence.lang = 'en';
        const help = el('small');
        const copy = el('span','roam-trace-copy',label,sentence,help);
        const key = mine ? 'trace' : 'ask';
        const control = button('memory-'+key,tr(mine?'说出线索':'问 TA'),()=>send({type:'remember',key}));
        const state = el('b','roam-trace-state');
        const item = el('section','roam-trace',copy,control,state);
        item.dataset.side = mine ? 'me' : 'friend';
        (mine ? label : copy).setAttribute('aria-live','polite');
        board.append(item);
        let prior;
        return (line,status,requested=false) => {
            control.disabled = busy;
            if (prior === line.en + status + requested) return;
            prior = line.en + status + requested;
            if (mine) {
                item.dataset.requested = String(requested);
                label.textContent = requested ? fill('{friend}想听听你的发现',{friend:names[friend]}).text : tr('我的线索');
            } else label.textContent = line === question ? tr('我想问') : tr(names[friend]);
            const gloss = tr(line.zh);
            sentence.textContent = line.en;
            help.textContent = gloss === line.en ? '' : gloss;
            help.hidden = !help.textContent;
            control.hidden = !!status;
            state.hidden = !status;
            state.textContent = status;
        };
    }
    const mine = entry(true), theirs = entry(false);
    const options = sign.options.map(kind=>{
        const choice = button('guess-'+kind,tr(guests[kind]),()=>send({type:'guess',kind}));
        vote.append(choice);
        return {choice,kind};
    });
    vote.append(placeButton('trail',route.id,'去揭晓',false));
    sheet.append(board,caption,vote);

    function refresh() {
        const {messages,reunion} = get().g;
        const other = sharedTrace(messages,friend);
        const asked = by => messages.some(line=>line.from===by && line.en===question.en && line.zh===question.zh);
        const wait = get().peer ? '' : tr('等朋友回来');
        const sent = sharedTrace(messages,seat);
        mine(sign,sent ? tr('已分享') : wait,!sent && asked(friend));
        theirs(other || question,other ? tr('已收到') : asked(seat) ? tr('已问过') : wait);
        for (const {choice,kind} of options) {
            const picked = reunion.guesses[seat] === kind;
            choice.setAttribute('aria-pressed',String(picked));
            choice.disabled = busy;
        }
    }
    refresh();
    return {refresh,detach(){mounted=false;}};
}
