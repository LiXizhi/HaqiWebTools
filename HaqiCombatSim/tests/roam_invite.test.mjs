import test from 'node:test';
import assert from 'node:assert/strict';
import {bindMeetingCode, meetingDigits} from '../js/views/adventure/view_roam_invite.js';
import {roamLink,isLocalWalkLink,linkedWalkCode,createWalkLinkReader} from '../js/social/roam_link.js';

test('warn only for loopback hosts and preserve their diagnostic copy button', () => {
    for (const host of ['localhost','localhost:3456','dev.localhost','127.0.0.1','127.1','[::1]:3456']) {
        const link = roamLink('http://' + host + '/Haqi.html','246810');
        assert.ok(isLocalWalkLink(link));
    }
    for (const host of ['localhost.example','play.example','127.0.0.1.example','10.0.0.4:3100']) {
        assert.ok(!isLocalWalkLink(roamLink('https://' + host + '/Haqi.html','246810')));
    }
});

test('only a six-digit room number travels with a walk invitation', () => {
    const url = 'https://a:b@play.example:8443/haqi/Haqi.html?role=private&token=hidden#old';
    const link = roamLink(url,'132465');
    assert.equal(link,'https://play.example:8443/haqi/Haqi.html#roam=132465');
    assert.equal(linkedWalkCode(new URL(link).hash),'132465');
    for (const address of ['https://play.example/HaqiPromo.html','file:///Haqi.html','/Haqi.html','wrong']) {
        assert.equal(roamLink(address, '132465'),'');
    }
    for (const bad of [null, 132465, '123', '1234567', '12345a', '123456&extra', '１２３４５６']) {
        assert.equal(roamLink(url,bad),'');
    }
    for (const bad of [undefined, '', '#haqi-meet=132465', '#roam=1324650', '#roam=132465&token=other', '?roam=132465']) {
        assert.equal(linkedWalkCode(bad),'');
    }
});

test('only consume the walk fragment once and leave the guest’s original query and history state untouched', () => {
    const location = new URL('https://play.example/Haqi.html?assets=local#haqi-meet=123456');
    const history = {state:{route:'camp'},replaceState(state, title, href) {
        assert.equal(state,this.state);
        location.href = href;
    }};
    const read = createWalkLinkReader({location, history});
    assert.equal(read(),'');
    assert.equal(location.hash,'#haqi-meet=123456');
    location.hash = '#roam=123456';
    assert.equal(read(),'123456');
    assert.equal(location.href,'https://play.example/Haqi.html?assets=local');
    assert.equal(read(),'');
    location.hash = '#roam=123456';
    assert.equal(read(),'123456');
    history.replaceState = () => { throw new Error('unsupported'); };
    location.hash = '#roam=456123';
    assert.equal(read(),'456123');
    assert.equal(read(),'');
});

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
