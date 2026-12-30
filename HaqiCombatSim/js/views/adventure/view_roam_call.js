import {tr,fill} from '../../locale_runtime.js';
import {roamPlaces} from '../../roam_places_core.js';
import {zoneLabel} from './view_roam_navigation.js';

function incoming(model) {
    if (!model?.peer || model.offline || model.g.job || model.g.whale) return null;
    return model.g.calls[1 - model.seat] || null;
}

export function callLabel(model, call, sightName) {
    if (call.whale) {
        const place = tr(roamPlaces[call.whale.id].name);
        return fill('去{place}看{sight}',{place,sight:tr(sightName(call.whale))}).text;
    }
    if (call.id == null) return tr(call.fish ? '想一起钓鱼' : '邀请你过去看看');
    // Read only what the sender has already shared, never the hidden sites.
    const clue = model.g.messages.find(v => v.n === call.n)?.zh?.split(' · ')[1];
    return tr(roamPlaces[call.id].name) + ' · ' + tr(clue || '有个新发现');
}

// Opening a request is not consent. Keep the editor mounted and its focus
// until the visitor chooses to inspect the invitation. An expired request
// can never be replaced by a live accept button under the user's finger.
export function createCallReview({el,row,button,sheet,get,show,back,hide,act,atlas,sightName}) {
    let badge, review;
    function unmount() {
        badge = review = null;
    }
    function attach(header) {
        badge = button('review-call','',() => {
            if (incoming(get())) show('request');
        },'gold roam-incoming');
        badge.setAttribute('aria-live','polite');
        header.append(badge);
        refresh();
    }
    function refresh() {
        if (!badge && !review) return;
        const current = incoming(get());
        if (badge) {
            badge.hidden = !current;
            const title = current ? tr(current.id != null ? '查看求助' : '查看邀请') : '';
            if (badge.textContent !== title) badge.textContent = title;
        }
        if (review && !review.sending && current?.n !== review.n) expire(review);
    }
    function expire(page) {
        if (page !== review || page.expired) return;
        page.expired = true;
        page.contents.replaceChildren(el('p','',tr('这次邀请已结束。')));
    }
    function open() {
        const m = get(), call = incoming(m);
        const contents = el('div','roam-request');
        const page = review = {contents, n:call?.n};
        contents.setAttribute('aria-live','polite');
        sheet.append(contents);
        if (!call) return expire(page);
        const same = m.zone === call.zone;
        const yes = same
            ? button('accept-call',tr('On my way! 我来'),() => respond(true),'gold')
            : button('visit-map',fill('先回{zone}',{zone:zoneLabel(call.zone)}).text,atlas);
        const later = button('defer-call',tr('晚点吧'),() => respond(false));
        const request = m.g.messages.find(line => line.n === call.n);
        contents.append(el('strong','',tr(m.names[1 - m.seat]) + ' · ' + callLabel(m,call,sightName)));
        if (request?.en) contents.append(el('p','',request.en));
        contents.append(row(yes,later));
        async function respond(accept) {
            if (page !== review || page.sending || page.expired) return;
            if (incoming(get())?.n !== call.n) return expire(page);
            page.sending = true;
            yes.disabled = later.disabled = true;
            const ok = await act({type:'answer', n:call.n, yes:accept});
            if (page !== review) return;
            if (ok) return accept ? hide() : back();
            page.sending = false;
            yes.disabled = later.disabled = false;
            refresh();
        }
    }
    return {attach,open,refresh,unmount};
}
