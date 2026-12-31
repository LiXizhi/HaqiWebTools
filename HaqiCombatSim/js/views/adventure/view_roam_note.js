import {fill, tr} from '../../locale_runtime.js';
import {dist} from '../../roam_core.js';
import {askForHint, envelopeRange, letterDestination, letterHint} from '../../roam_note_core.js';
import {pointer, zoneLabel} from './view_roam_navigation.js';

export const withinSight = (m,note) => m.zone === note.zone && dist(m.me,note) <= envelopeRange;
function bearing(m,note) {
    if (m.zone !== note.zone) return zoneLabel(note.zone);
    return pointer(m.me,note) + ' ' + fill('{n} 步',{n:Math.round(dist(m.me,note)/20)}).text;
}

export function roadsideLabel(model,compact=false) {
    const note = model.g.notes[1-model.seat];
    if (!note) return '✉ ' + tr(compact?'我的信':'查看我的信');
    const nearby = withinSight(model,note);
    const what = compact ? (nearby?'信封在附近':'路边来信') : (nearby?'信封在附近':'朋友藏了封信');
    return '✉ ' + tr(what) + '  ' + bearing(model,note);
}

// One short walk can have two simultaneous letters. Keep each open card
// tied to one letter, even if its author replaces it in the exact same spot.
export function openRoadNotes({sheet,heading,preferMine,el,row,button,get,act,show,hide,back,trip,atlas},confirming) {
    const first = get(), mine = first.seat, them = 1-mine;
    const friend = first.names[them];
    if (!confirming) heading.setAttribute('aria-live','polite');
    const panel = el('section','roam-road-card');
    sheet.append(panel);
    let mounted = true, busy = false, selected = -1, tabs, update;

    function choose(slot) {
        if (!mounted || busy) return;
        const {g} = get();
        const note = g.notes[slot], n = g.noteIds?.[slot];
        if (!note) return;
        selected = slot;
        panel.replaceChildren();
        const stillHere = () => {
            const now = get().g;
            return now.notes[slot] && now.noteIds?.[slot] === n;
        };
        const own = slot === mine;
        const caption = own ? fill('等{name}来找信',{name:friend}) : fill('{name}给你留了信',{name:friend});
        const seal = el('span','roam-envelope');
        seal.setAttribute('aria-hidden','true');
        seal.dataset.from = String(slot);
        const title = el('b','',caption.text);
        const distance = el('small','roam-bearing');
        panel.append(el('div','roam-letter-head',seal,title,distance));
        let walk, phrase, withdraw;
        const usable = () => mounted && !busy && selected === slot && stillHere();
        async function send(action) {
            if (!usable()) return;
            busy = true;
            refresh();
            const sent = await act({...action,n});
            if (!mounted) return;
            busy = false;
            if (sent) hide();
            else refresh();
        }

        if (confirming) {
            withdraw = button('confirm-takeback',tr('收回信'),()=>send({type:'takeback'}));
            panel.append(el('p','',tr('收回后，朋友就找不到这封信了。')),
                row(button('keep-note',tr('继续留着'),back,'gold'),withdraw));
        } else {
            if (n) {
                const [english,meaning] = own ? letterHint(note) : askForHint;
                const help = meaning.split(' · ').map(tr).join(' · ');
                const copy = el('span','',english,help !== english ? el('small','',help) : '');
                const key = own ? 'hint-note' : 'ask-note';
                phrase = button(key,el('span','roam-prompt',el('span','',tr('说')),copy),
                    ()=>send({type:'say',key}),'roam-offer');
            }
            if (own) {
                withdraw = button('manage-note',tr('收回信'),()=>{
                    if (usable()) show('take-note');
                },'roam-retrieve');
            } else {
                walk = button('approach-note','',()=>{
                    if (!usable()) return;
                    const m = get();
                    if (m.zone !== note.zone) atlas();
                    else trip(letterDestination(m.me,note,{width:globalThis.innerWidth,height:globalThis.innerHeight,sites:m.sites}));
                },'gold');
            }
            if (phrase) panel.append(phrase);
            panel.append(row(walk || withdraw));
        }
        let expired;
        update = m => {
            if (!stillHere() && !busy) {
                if (!expired) {
                    const message = el('p','',tr('这封信已收回或拆开。'));
                    expired = button('new-note',tr('查看新信位置'),()=>choose(slot),'gold');
                    panel.replaceChildren(message,expired);
                }
                expired.hidden = confirming || !m.g.notes[slot];
                return;
            }
            if (phrase) phrase.disabled = busy || m.offline || !m.peer;
            if (withdraw) withdraw.disabled = busy || m.offline;
            if (walk) {
                walk.disabled = busy;
                const next = m.zone !== note.zone ? tr('世界地图') :
                    tr(withinSight(m,note) ? '走近拆信' : '跟着箭头走一段');
                if (walk.textContent !== next) walk.textContent = next;
            }
            const label = own ? '' : bearing(m,note);
            if (distance.textContent !== label) distance.textContent = label;
            distance.hidden = !label;
        };
        refresh();
    }

    // Use the existing header row. A late arrival must never replace the
    // action the other player is touching, or move a button off screen.
    function refresh() {
        if (!mounted) return;
        const m = get();
        if (!confirming && !tabs && m.g.notes[1-selected]) {
            const incoming = button('show-incoming',tr('来信'),()=>choose(them));
            const own = button('show-mine',tr('我的信'),()=>choose(mine));
            tabs = [[them,incoming],[mine,own]];
            const group = el('span','roam-letter-tabs',incoming,own);
            group.setAttribute('role','group');
            group.setAttribute('aria-label',tr('路边的信'));
            heading.replaceChildren(group);
        }
        for (const [slot,tab] of tabs || []) {
            tab.disabled = busy || !m.g.notes[slot];
            if (tab.dataset.chosen !== String(slot===selected)) {
                tab.dataset.chosen = String(slot===selected);
                tab.setAttribute('aria-pressed', tab.dataset.chosen);
            }
        }
        update?.(m);
    }
    const mineFirst = confirming || (preferMine && first.g.notes[mine]) || !first.g.notes[them];
    choose(mineFirst ? mine : them);
    if (!update) panel.append(el('p','',tr('这封信已收回或拆开。')));
    return {refresh,detach() { mounted = false; }};
}
