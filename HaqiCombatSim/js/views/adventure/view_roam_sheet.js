// Only intercept escape while the walk owns the page. Keep Enter and
// Escape for the IME until it has committed or cancelled its composition.
export function bindRoamSheet({layer, panel, sheet, back, close}) {
    let trigger;
    const composing = new WeakSet();
    function escape(e, action) {
        if (e.key !== 'Escape' || e.defaultPrevented || e.repeat || e.isComposing ||
            e.keyCode === 229 || composing.has(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
        action();
    }
    function unfocused(e) {
        if (!sheet.hidden && (e.target === document.body || e.target === document.documentElement)) escape(e,back);
    }
    for (const host of [panel, layer]) {
        for (const event of ['keyup','pointerdown','pointerup']) host.addEventListener(event,e=>e.stopPropagation());
        host.addEventListener('compositionstart',e=>composing.add(e.target));
        host.addEventListener('compositionend',e=>composing.delete(e.target));
        host.addEventListener('keydown',e=>{
            e.stopPropagation();
            if (host === panel) escape(e,close);
            else if (!sheet.hidden) escape(e,back);
        });

        // A second touch can land on a new action after the previous button
        // was removed. Do not debounce intentional taps elsewhere or keys.
        let lastTouch;
        host.addEventListener('click', e=>{
            const target = e.target.closest('button');
            if (host === layer && sheet.hidden) trigger = e.detail ? null : target;
            if (!e.detail || !(e.pointerType === 'touch' || e.sourceCapabilities?.firesTouchEvents)) return;
            if (lastTouch && !lastTouch.button.isConnected && e.timeStamp - lastTouch.at < 350 &&
                Math.hypot(e.clientX - lastTouch.x, e.clientY - lastTouch.y) < 24) {
                e.preventDefault();
                e.stopImmediatePropagation();
                return;
            }
            lastTouch = target ? {button:target, x:e.clientX, y:e.clientY, at:e.timeStamp} : null;
        },true);
    }

    // The visual viewport can shrink without a layout resize on phones.
    // Account for its offset as the browser pans to the focused field.
    const viewport = globalThis.visualViewport;
    function fit() {
        if (!viewport || sheet.hidden || viewport.scale !== 1) return;
        const inset = Math.max(0,layer.getBoundingClientRect().bottom - viewport.offsetTop - viewport.height);
        sheet.style.setProperty('--walk-keyboard', Math.round(inset) + 'px');
        sheet.style.setProperty('--walk-visible', Math.floor(viewport.height) + 'px');
        sheet.classList.toggle('roam-keyboard',inset > 50);
        sheet.classList.toggle('roam-short',viewport.height < 290);
    }
    sheet.tabIndex = -1;
    sheet.setAttribute('role','dialog');
    return {
        open() {
            globalThis.addEventListener?.('keydown',unfocused,true);
            viewport?.addEventListener('resize',fit);
            viewport?.addEventListener('scroll',fit);
            fit();
            sheet.scrollTop = 0;
            sheet.focus({preventScroll:true});
        },
        hide() {
            globalThis.removeEventListener?.('keydown',unfocused,true);
            viewport?.removeEventListener('resize',fit);
            viewport?.removeEventListener('scroll',fit);
            if (!layer.hidden && trigger?.isConnected) trigger.focus({preventScroll:true});
            trigger = null;
        },
    };
}
