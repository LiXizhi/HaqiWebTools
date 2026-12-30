import test from 'node:test';
import assert from 'node:assert/strict';
import {bindMeetingCode, meetingDigits} from '../js/views/adventure/view_roam_invite.js';

function form(onSubmit) {
    const input = new EventTarget();
    input.value = '';
    input.setAttribute = (key, value) => { input[key] = value; };
    const hint = {}, join = {click() { if (!join.disabled) return join.onclick(); }};
    bindMeetingCode(input, join, hint, onSubmit);
    const fire = (type, data = {}) => {
        const e = Object.assign(new Event(type, {cancelable:true}), data);
        input.dispatchEvent(e);
        return e;
    };
    const enter = options => fire('keydown', {key:'Enter', ...options});
    const type = value => { input.value = value; fire('input'); };
    return {input, hint, join, enter, type, fire};
}

test('walk code preserves the last pasted digit and never silently picks a different room', () => {
    for (const raw of ['123456', '１２３　４５６', ' 123-456 ', '1 2 3 4 5 6', '123\u00a0456']) {
        assert.equal(meetingDigits(raw), '123456');
    }
    const requests = [];
    const {input, hint, join, enter, type} = form(code => requests.push(code));
    assert.equal(join.disabled, true);
    for (const wrong of ['1234567', '1A23456', '123 45', '123-4*56', '123,456', '１２３－４５６７']) {
        type(wrong);
        assert.equal(join.disabled, true);
        assert.equal(hint.hidden, wrong === '123 45');
        join.click();
        enter();
    }
    assert.deepEqual(requests, []);
    type('１２３ ４５６');
    assert.equal(input.value, '123456');
    assert.equal(input['aria-invalid'], 'false');
    assert.equal(hint.hidden, true);
    assert.equal(join.disabled, false);
    enter({repeat:true});
    assert.deepEqual(requests, []);
    assert.ok(enter().defaultPrevented);
    assert.deepEqual(requests, ['123456']);
});

test('finishing or cancelling composition can update the button without another input event', () => {
    const requests = [];
    const {input, join, enter, type, fire} = form(code => requests.push(code));
    type('210 987');
    fire('compositionstart');
    assert.equal(join.disabled, true);
    input.value = '２１０９８７';
    fire('input', {isComposing:true});
    enter({isComposing:true});
    enter({keyCode:229});
    join.click();
    assert.deepEqual(requests, []);
    assert.equal(input.value, '２１０９８７');
    fire('compositionend');
    assert.equal(input.value, '210987');
    assert.equal(join.disabled, false);
    enter({keyCode:229});
    assert.deepEqual(requests, []);
    fire('compositionstart');
    fire('compositionend');
    enter();
    assert.deepEqual(requests, ['210987']);
});

test('while knocking, repeated input cannot create a second knock or enable a shortened code', async () => {
    let release;
    const requests = [];
    const {join, enter, type} = form(code => {
        requests.push(code);
        return new Promise(resolve => { release = resolve; });
    });
    type('232323');
    const sent = join.click();
    type('765432');
    enter();
    join.click();
    type('765');
    release();
    await sent;
    assert.deepEqual(requests, ['232323']);
    assert.equal(join.disabled, true);
    type('765432');
    assert.equal(join.disabled, false);
});
