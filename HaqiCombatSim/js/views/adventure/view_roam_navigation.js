import {fill, tr} from '../../locale_runtime.js';
import {dist} from '../../roam_core.js';

const arrows = ['→','↘','↓','↙','←','↖','↑','↗'];
export const pointer = (me, p) => arrows[(8 + Math.round(Math.atan2(p.y - me.y, p.x - me.x) * 4 / Math.PI)) % 8];
export const zoneLabel = zone => tr(({camp:'魔法营地', town:'哈奇小镇', fire:'火鸟岛'})[zone] || '另一张地图');
const steps = (me, p) => fill('{n} 步', {n:Math.round(dist(me, p) / 20)}).text;

export function createRoamBar({el, row, button, get, trip, atlas, open}) {
    const name = el('strong'), location = el('small'), verb = el('span', 'roam-find-verb');
    const target = el('span', 'roam-friend', name, location);
    const find = button('find', target, () => {
        const {peer, same} = get();
        if (peer) same ? trip(peer) : atlas();
    }, 'roam-find');
    find.append(verb);
    const paths = button('paths', tr('路标'), () => open('paths'));
    const chat = button('chat', tr('聊聊'), () => open('chat'), 'gold');
    const bar = row(find, paths, chat);
    bar.classList.add('roam-bar');
    function draw({peer, me, names, seat, same, activity, offline}) {
        // The bar exists before language selection on the title screen.
        const routes = tr('路标'), talk = tr('聊聊');
        if (paths.textContent !== routes) paths.textContent = routes;
        if (chat.textContent !== talk) chat.textContent = talk;
        const near = dist(me, peer) < 115;
        const friend = tr(names[1 - seat]);
        const action = tr(peer && !same ? '地图' : '找 TA');
        const where = !peer ? tr(offline ? '重连中' : '离线') : !same ? zoneLabel(peer.zone)
            : near ? tr('在身边') : pointer(me, peer) + ' ' + steps(me, peer);
        const doing = peer && activity && activity !== '在附近' ? tr(activity) : '';
        const text = doing && near && same ? doing : where;
        const full = [action, friend, where, doing].filter(Boolean).join(' · ');
        if (find.title !== full) {
            find.title = full;
            find.setAttribute('aria-label', full);
            find.dataset.friend = String(1 - seat);
            name.textContent = friend;
            location.textContent = text;
            verb.textContent = action;
        }
        find.disabled = !peer;
    }
    return {bar, draw};
}

// Keep a stable order under a moving finger. A marker only shows discoveries
// this player has seen, or a place already named in the partner's invitation.
export function roamSigns(model, {el, button, trip}) {
    const list = el('div', 'roam-paths');
    const signs = new Map();
    const labels = {invited:'朋友在等', live:'一起帮忙', done:'有回忆', found:'已发现'};
    for (const site of model.sites) {
        const direction = el('span', 'roam-sign-arrow'), detail = el('small');
        const copy = el('span', 'roam-sign-copy', el('b', '', tr(site.name)), detail);
        const signpost = button('spot-' + site.id, el('span', 'roam-sign', direction, copy), () => trip(site));
        list.append(signpost);
        signs.set(site.id, {direction,detail,signpost});
    }
    // A request may arrive or be withdrawn while this page is open. Keep
    // the exact same buttons, scroll position and focus throughout the walk.
    function refresh({me, g, sites, seat}) {
        const call = g.calls[1 - seat];
        for (const site of sites) {
            const marker = signs.get(site.id);
            if (!marker) continue;
            const {direction,detail,signpost} = marker;
            const here = dist(me, site) <= 105;
            const sign = call?.id === site.id ? 'invited' : site.phase;
            const arrow = pointer(me, site);
            const distance = here ? 0 : Math.round(dist(me, site) / 20);
            const key = sign + ':' + arrow + ':' + distance;
            if (marker.key === key) continue;
            marker.key = key;
            direction.textContent = arrow;
            const state = labels[sign];
            detail.textContent = [here ? tr('在这里') : steps(me, site), state ? tr(state) : ''].filter(Boolean).join(' · ');
            signpost.dataset.sign = sign;
            signpost.setAttribute('aria-current', here ? 'location' : 'false');
        }
    }
    refresh(model);
    return {list,refresh};
}
