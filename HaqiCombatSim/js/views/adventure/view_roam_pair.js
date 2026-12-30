import {fill, tr} from '../../locale_runtime.js';
import {lines, suggestCircle, wonders} from '../../roam_core.js';
import {giftMovement} from '../../roam_gift_core.js';
import {threadName} from './view_roam_words.js';
import {roamPlaces} from '../../roam_places_core.js';

const digit = n => n === 1 ? '❶' : '❷';
const label = (pattern, vars) => fill(pattern, vars).text;

export function renderRoamPair(model, spot, stop, {el, row, button, trip, act, openMap, zoneLabel}) {
    const {g, seat, names} = model;
    const job = g.job, place = roamPlaces[job.id], kind = g.sites[job.id].kind;
    const friend = names[1 - seat];
    const block = el('div', 'roam-pair'), controls = row();
    const heading = el('strong');
    heading.setAttribute('role', 'status');
    block.append(heading);
    const target = giftMovement(spot?.way);
    const task = target ? threadName(spot) : tr(wonders[kind][0]);
    const progress = el('progress');
    progress.max = 1;
    progress.value = job.progress;
    progress.setAttribute('aria-label', tr('一起站稳三秒'));

    // Speech is a separate, voluntary action. Neither moving nor waiting
    // sends a message or grants credit for a language exercise.
    function offerLine(key) {
        const [text, meaning] = lines[key];
        const verb = el('span', '', tr('说'));
        const phrase = el('span', '', text);
        phrase.lang = 'en';
        let sent = false;
        const say = button('offer-' + key, el('span', 'roam-prompt', verb, phrase), async () => {
            if (sent || !await act({type:'say', key})) return;
            sent = true;
            verb.textContent = tr('已说');
            say.setAttribute('aria-disabled', 'true');
        }, 'roam-offer');
        say.title = tr(meaning);
        say.setAttribute('aria-label', tr('说') + ' ' + text + ' ' + tr(meaning));
        block.append(say);
    }

    function hold() {
        block.dataset.pair = 'hold';
        heading.textContent = task + ' · ' + tr('站稳 3 秒，不用再点');
        block.append(progress);
    }

    if (!spot) {
        block.dataset.pair = 'away';
        heading.textContent = label('回到{zone} · {where}', {zone:zoneLabel(place.zone), where:place.name});
        controls.append(button('return-map', tr('世界地图'), openMap, 'gold'));
    } else if (!job.stage) {
        const mine = job.circles?.[seat], other = job.circles?.[1 - seat];
        const suggested = suggestCircle(job, seat);
        if (mine && mine === other) {
            const stay = job.host === seat;
            block.dataset.pair = 'together';
            heading.textContent = label(stay ? '我留在 {here}，{friend}去 {there}' : '{friend}留在 {here}，我去 {there}',
                {friend, here:digit(mine), there:digit(3 - mine)});
            offerLine(stay ? 'first' : 'other');
        } else if (job.taken.every(Boolean)) {
            hold();
        } else {
            block.dataset.pair = 'choose';
            const hint = mine ? label('我已到，等{friend}站到 {there}', {friend, there:digit(3 - mine)})
                : tr(target ? '一人一边' : wonders[kind][3]);
            heading.textContent = task + ' · ' + hint;
        }
        for (const [i, key] of ['a', 'b'].entries()) {
            const n = i + 1, here = mine === n, them = other === n;
            const move = !here && n === suggested;
            const action = here && them ? tr('都在') : here ? tr('我在') : them ? label('{friend}在', {friend})
                : !job.circles && job.taken[i] ? tr('有人在') : move ? tr('我去') : tr('走到');
            const go = button('go-' + key, action + ' ' + digit(n), () => trip(spot[key]), move ? 'gold' : '');
            go.disabled = here;
            if (them && !here) go.title = label('也可以走到 {n}', {n:digit(n)});
            controls.append(go);
        }
    } else {
        const escort = target ? target !== 'center' : kind === 'duck' || kind === 'star';
        const dest = target === 'a' ? spot.a : escort ? spot.b : spot;
        const here = job.taken[seat];
        if (job.taken.every(Boolean)) {
            hold();
        } else {
            block.dataset.pair = 'meet';
            const hint = here ? label('等{friend}来会合', {friend}) : target ? tr('跟着回信会合') :
                escort ? tr(job.runner === seat ? '带它去双心圈' : '去双心圈接应') : tr('把两份心意带到中间');
            heading.textContent = task + ' · ' + hint;
        }
        const move = target ? {a:'循声到 ❶', b:'顺风到 ❷', center:'到中间点灯'}[target]
            : escort ? '去双心圈' : '回到中间';
        const go = button('center', tr(here ? '我已到' : move), () => trip(dest), here ? '' : 'gold');
        go.disabled = here;
        controls.append(go);
    }
    controls.append(stop);
    block.append(controls);
    return block;
}
