import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function fixture() {
    let instance;
    const body = {};
    class DetailDialog {
        constructor(parent) {
            instance = this; this.parent = parent; this.destroyed = 0; this.listeners = {};
            this.dialog = { addEventListener: (name, fn) => { this.listeners[name] = fn; } };
            this.body = { append() {} }; this.footer = { append: (...buttons) => { this.buttons = buttons; } };
        }
        open() { this.opened = true; }
        destroy() { this.destroyed++; this.listeners.close(); }
    }
    const source = readFileSync(new URL('../js/ui/confirm_dialog.js', import.meta.url), 'utf8')
        .replace(/^import .*;\r?\n/gm, '').replace('export function', 'function');
    const context = vm.createContext({ DetailDialog, getDoc: () => ({ body }), tr: text => text,
        el: () => ({}), button: (label, click) => ({ label, click }) });
    vm.runInContext(source + '\nthis.ask=askAdventureConfirm;', context);
    return { body, ask: context.ask, get dialog() { return instance; } };
}

for (const action of ['confirm', 'cancel', 'close']) test(`adventure confirmation ${action} settles once and removes its modal`, async () => {
    const f = fixture(); const pending = f.ask({ message: 'Travel?' });
    assert.equal(f.dialog.parent, f.body); assert.equal(f.dialog.opened, true);
    if (action === 'close') f.dialog.listeners.close();
    else f.dialog.buttons[action === 'confirm' ? 1 : 0].click();
    assert.equal(await pending, action === 'confirm');
    assert.equal(f.dialog.destroyed, 1);
    f.dialog.listeners.close(); assert.equal(f.dialog.destroyed, 1);
});
