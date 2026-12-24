// Local opt-in. The CDP session changes this page's calendar and dispatches
// real touch contacts; only the same UI a guest sees can advance the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';

const {HAQI_PLAYWRIGHT, HAQI_BROWSER_PATH, HAQI_ECHO_URL} = process.env;

test('two hands can follow a booked gift after a reload and agree on a different one', {
    skip:!HAQI_PLAYWRIGHT || !HAQI_ECHO_URL, timeout:200000
}, async t => {
    const base = new URL(HAQI_ECHO_URL);
    assert.ok(['localhost','127.0.0.1'].includes(base.hostname));
    const {chromium} = createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser = await chromium.launch({headless:true, args:['--mute-audio','--disable-background-networking'],
        ...(HAQI_BROWSER_PATH ? {executablePath:HAQI_BROWSER_PATH} : {channel:'msedge'})});
    t.after(()=>browser.close());
    const page = await browser.newPage({viewport:{width:568,height:320},hasTouch:true,
        reducedMotion:'reduce',locale:'zh-CN'});
    const cdp = await page.context().newCDPSession(page);
    const zone = timezoneId => cdp.send('Emulation.setTimezoneOverride',{timezoneId});
    await zone('Pacific/Honolulu');
    await page.route('**/*', r => new URL(r.request().url()).origin===base.origin ? r.continue() : r.abort());
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    page.setDefaultTimeout(18000);

    const q = selector => page.locator(selector);
    const text = value => page.getByText(value,{exact:true}).first();
    const seat = i => q('.echo-lane[data-seat="'+i+'"]');
    const button = (id,i) => (i===undefined ? page : seat(i)).locator('[data-echo="'+id+'"]');
    const panel = () => q('.echo-paper').innerText();
    const tap = async loc => {await loc.waitFor(); await page.waitForTimeout(515); await loc.tap();};
    const act = async (...ids) => {for (const id of ids) await tap(button(id));};
    const stored = key => page.evaluate(key=>Object.keys(localStorage)
        .filter(k=>k.startsWith('haqi.echo-'+key+'.v1.')).map(k=>JSON.parse(localStorage.getItem(k))), key);
    const enter = async () => {
        await tap(q('.echo-launch'));
        await button('invite').waitFor();
    };
    const reopen = async () => {
        await page.reload();
        await tap(text('继续旅程'));
        await q('.echo-launch:visible').or(text('先逛逛')).first().waitFor();
        if (await text('先逛逛').isVisible()) await tap(text('先逛逛'));
        await enter();
    };

    // Both controls must be reachable in the same frame. Sequential tap()
    // calls could hide a broken second contact or a clipped button.
    async function together(a,b) {
        await Promise.all([a.waitFor(), b.waitFor()]);
        await page.waitForTimeout(515);
        const points = [];
        for (const loc of [a,b]) {
            const hit = await loc.evaluate(node=>{
                const box = node.getBoundingClientRect();
                const x = box.left+box.width/2, y = box.top+box.height/2;
                return {x,y,action:node.dataset.echo, seat:node.closest('.echo-lane').dataset.seat,
                    available:node.contains(document.elementFromPoint(x,y))};
            });
            assert.ok(hit.available, JSON.stringify(hit));
            points.push(hit);
        }
        assert.notEqual(points[0].seat, points[1].seat);
        const contacts = points.map(({x,y},i)=>({x,y,id:i+1}));
        const touch = (type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
        await touch('touchStart',contacts.slice(0,1));
        await page.waitForTimeout(70);
        await touch('touchStart',contacts);
        await page.waitForTimeout(115);
        await touch('touchEnd',[]);
    }

    async function discover(gift) {
        await act('roam','joinTour');
        await together(button('readSite'),button('readTrick'));
        await button('chooseRoute').waitFor();
        const words = await panel();
        assert.match(words,/By the (tree|bell)\./);
        assert.match(words,/Blow on it\.|Tap it gently\.|Splash some water on it\./);
        const place = words.includes('By the tree.') ? 'fireflies' : 'bells';
        const how = words.includes('Blow on') ? 'blowIt' : words.includes('Splash some') ? 'splashIt' : 'tapIt';
        await act('chooseRoute',place,how,'uncover');
        await button(gift).waitFor();
        const name = (await q('.echo-paper header strong').innerText()).slice(1,-1);
        await act(gift);
        await button('giftPath').waitFor();
        return name;
    }

    async function follow(returning) {
        await act('giftPath','enterTrail');
        await button('traceSide').waitFor();
        const guide = returning ? 1 : 0, other = 1-guide;
        assert.match(await seat(guide).innerText(),/What did we give it\?/);
        assert.ok((await seat(other).innerText()).includes(returning?'We gave it sunshine!':'We gave it water!'));
        await together(button('traceSide',guide),button('countTrail',other));
        await button('compareTrail').waitFor();
        const direction = await seat(guide).locator('.echo-trace').innerText();
        const quantity = await seat(other).locator('.echo-trace').innerText();
        assert.match(direction,/左边|右边/);
        const n = Number(quantity.match(/[123]/)?.[0]);
        assert.ok(n>=1 && n<=3);
        const aim = direction.includes('左边') ? 'aimLeft' : 'aimRight';
        if (returning) {
            assert.equal(aim,'aimRight');
            assert.equal(n,2);
        }
        await act('compareTrail');
        // Try the wrong side first on the return trip. A chord only sets up
        // the attempt. Even a correct first try still needs a separate tap.
        const first = returning ? 'aimLeft' : aim;
        await together(button('addPower',guide),button(first,other));
        await button('testTrail').waitFor();
        assert.equal(await button(first).getAttribute('aria-pressed'),'true');
        assert.match(await seat(guide).locator('.echo-trace').innerText(),/1$/);
        assert.equal(await button('studyBud').count(),0);
        if (returning) {
            await act('testTrail');
            await text('另一边动了').waitFor();
            await act(aim,'testTrail');
            await text('找对地方了').waitFor();
            await together(button('addPower',guide),button('aimRight',other));
            await seat(guide).locator('.echo-trace').filter({hasText:'2'}).waitFor();
        } else {
            for (let i=1; i<n; i++) await act('addPower');
        }
        await act('testTrail');
        await button('studyBud',other).waitFor();
        const clues = /Look, a petal!|It's spinning!/;
        assert.doesNotMatch(await panel(),clues);
        let hint;
        if (returning) {
            await act('studyBud');
            await seat(other).locator('.echo-send').filter({hasText:clues}).waitFor();
            hint = (await panel()).includes('petal') ? 'flower' : 'wheel';
            assert.doesNotMatch(await seat(guide).innerText(),clues);
            assert.equal(await button('openBud').count(),0);
        }
        const before = await stored('trails');
        await together(button('guessFlower',0),button('guessWheel',1));
        await button('openBud').waitFor();
        assert.equal(await button('guessFlower',0).getAttribute('aria-pressed'),'true');
        assert.equal(await button('guessWheel',1).getAttribute('aria-pressed'),'true');
        assert.deepEqual(await stored('trails'),before);
        assert.equal(await button('sowSun').count(),0);
        if (returning) {
            await tap(button('guessWheel',0));
            await button('openBud',1).waitFor();
            assert.equal(await button('openBud',0).count(),0);
            assert.equal(await button('guessWheel',1).getAttribute('aria-pressed'),'true');
        }
        await act('openBud');
        await button('sowSun',guide).waitFor();
        const [after] = await stored('trails');
        assert.equal(after.guide,other);
        assert.equal(after.waiting,null);
        if (returning) {
            assert.equal(after.sun,hint);
            assert.match(await panel(),hint==='flower'?/A sunflower!/:/A pinwheel!/);
            assert.equal(after.drop,before[0].drop);
        } else {
            assert.match(await panel(),/A water lily!|A water wheel!/);
            assert.equal(after.sun,null);
        }
        t.diagnostic((returning?'booked gift':'same-day gift')+' · '+aim+' × '+n+' · '+(returning?after.sun:after.drop));
    }

    await page.goto(new URL('/Haqi.html?assets=local',base).href);
    await tap(text('快速出发'));
    await tap(text('先逛逛'));
    await enter();
    const friend = await discover('sun');
    await act('makeSign','star','2','approve','seal','plan','bells','agreeMeet','askDay','keepDay','finish');
    await q('.echo-launch').waitFor();
    const [plan] = await stored('day');
    assert.equal(plan.guest.gift,'sun');
    assert.equal(plan.place,'bells');

    await enter();
    const later = await discover('drop');
    assert.notEqual(friend,later);
    await follow(false);
    await act('finish');
    assert.deepEqual(await stored('day'),[plan]);
    await zone('Pacific/Kiritimati');
    await reopen();
    await act('meet','attend');
    await together(button('warm'),button('cool'));
    await button('link').waitFor();
    assert.deepEqual(await stored('day'),[plan]);
    await act('link');
    await button('giftPath').waitFor();
    assert.ok((await panel()).includes(friend));
    assert.deepEqual(await stored('day'),[]);
    const [pending] = await stored('trails');
    assert.deepEqual(pending.waiting, {...plan.guest, shape:'star', count:2, place:'bells'});
    await act('giftPath','decline');
    await q('.echo-launch').waitFor();
    await reopen();
    assert.deepEqual(await stored('trails'),[pending]);
    assert.ok((await panel()).includes(friend));
    assert.equal(await button('meet').count(),0);
    await follow(true);

    await act('sowSun','switchGift');
    // Both proposals have a takeGift button. Wait for the counteroffer to render.
    await button('switchGift').filter({hasText:'想换阳光'}).waitFor();
    await button('takeGift').waitFor();
    assert.match(await panel(),/带水滴/);
    assert.deepEqual(await stored('day'),[]);
    await act('takeGift','bells','counter','agreeMeet','askDay');
    await button('keepDay').waitFor();
    assert.ok((await panel()).includes(friend));
    assert.deepEqual(await stored('day'),[]);
    await act('keepDay','finish');
    await reopen();
    await button('manageDay').waitFor();
    const [renewed] = await stored('day');
    assert.deepEqual(renewed.guest,{kind:plan.guest.kind, gift:'drop'});
    assert.equal(renewed.place,'fireflies');
    assert.ok(renewed.day>plan.day);
    assert.equal(await button('giftPath').count(),0);
    assert.equal(await button('meet').count(),0);
    assert.deepEqual(errors,[]);
});
