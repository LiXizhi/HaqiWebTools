// Opt-in, local-only browser test. Move the guest calendar, never the host clock.
// All progress comes from touch input. Local storage is read only for assertions.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';

const {HAQI_PLAYWRIGHT, HAQI_BROWSER_PATH, HAQI_ECHO_URL} = process.env;
const options = {skip:!HAQI_PLAYWRIGHT || !HAQI_ECHO_URL, timeout:260000};

async function bookAsGuest(t) {
    const base = new URL(HAQI_ECHO_URL);
    assert.ok(['localhost','127.0.0.1'].includes(base.hostname));
    const {chromium} = createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser = await chromium.launch({headless:true, args:['--mute-audio','--disable-background-networking'],
        ...(HAQI_BROWSER_PATH ? {executablePath:HAQI_BROWSER_PATH} : {channel:'msedge'})});
    t.after(()=>browser.close());
    const context = await browser.newContext({viewport:{width:568,height:320},
        hasTouch:true, reducedMotion:'reduce', locale:'zh-CN'});
    await context.route('**/*', r => new URL(r.request().url()).origin===base.origin ? r.continue() : r.abort());
    const errors = [];
    const url = new URL('/Haqi.html?assets=local',base).href;
    let page, cdp;
    const zone = timezoneId => cdp.send('Emulation.setTimezoneOverride',{timezoneId});
    async function tab(existing) {
        if (existing) {
            ({page,cdp} = existing);
            await page.bringToFront();
        } else {
            page = await context.newPage();
            page.on('pageerror', e=>errors.push(e.message));
            page.setDefaultTimeout(21000);
            cdp = await context.newCDPSession(page);
            await zone('Pacific/Honolulu');
            await page.goto(url);
        }
        return {page,cdp};
    }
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
    const reopen = async (reload=true) => {
        if (reload) await page.reload();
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

    const notes = () => stored('paper');
    const noWishes = async () => {
        assert.doesNotMatch(await q('.echo-spring').innerText(),/You make me smile|You're so brave|another adventure|remembered what you like|和你在一起|你真勇敢/);
        assert.equal(await q('.echo-wish').count(),0);
    };
    const covered = async () => {
        await button('take').waitFor();
        await noWishes();
        assert.doesNotMatch(await panel(),/风筝|王冠|灯笼/);
        assert.equal(await q('.echo-bubble:visible,.echo-mark,.echo-line,[data-echo="sealNote"]').count(),0);
        assert.equal(await q('.echo-paper').getAttribute('data-phase'),'handoff');
    };
    const kite = {item:'kite', wish:'pSmile', clues:['It flies.','It has a string.'], extra:'It has a tail.'};
    const crown = {item:'crown', wish:'pBrave', clues:['It goes above your head.','It has pointy tips.'], extra:'You wear it on your head.'};
    async function write(owner,{item,wish}) {
        await tap(button('writeNote',owner));
        await covered();
        await act('take');
        await button('fold-'+item).waitFor();
        assert.equal(await q('[data-echo^="fold-"]').count(),8);
        await act('fold-'+item);
        await button('wish-'+wish).waitFor();
        assert.equal(await q('.echo-wish').count(),4);
        assert.equal(await button('sealNote').count(),0);
        await act('wish-'+wish);
        await button('sealNote').waitFor();
        assert.equal(await button('wish-'+wish).getAttribute('aria-pressed'),'true');
        assert.equal(await q('.echo-bubble:visible,.echo-send').count(),0);
    }
    async function lockedDesk() {
        await button('finish',0).waitFor();
        assert.equal(await q('[data-echo="findNote"],[data-echo="writeNote"]').count(),0);
        assert.doesNotMatch(await panel(),/风筝|王冠/);
        await noWishes();
        assert.match(await panel(),/No peeking until tomorrow!/);
    }
    async function midnight(...recipients) {
        // Keep the desk, including the sender's last speech bubble, open.
        // Waiting for tomorrow must not require quitting or reloading.
        const wait = 'No peeking until tomorrow!';
        await tap(seat(0).locator('.echo-send').filter({hasText:wait}));
        await q('.echo-bubble').filter({hasText:wait}).waitFor();
        await zone('Pacific/Kiritimati');
        for (const i of recipients) await button('findNote',i).waitFor();
        assert.equal(await button('findNote').count(),recipients.length);
        assert.equal(await button('writeNote').count(),0);
        assert.equal(await q('.echo-bubble:visible').count(),0);
        assert.ok(!(await panel()).includes(wait));
        await noWishes();
    }
    async function prepare(recipient,{item,clues,extra}) {
        const sender = 1-recipient;
        await tap(button('findNote',recipient));
        await button('peekPaper',recipient).waitFor();
        await noWishes();
        assert.equal(await q('[data-echo^="try-"]').count(),0);
        await together(button('peekPaper',0),button('peekPaper',1));
        await button('try-'+item,recipient).waitFor();
        const words = await panel();
        for (const clue of clues) assert.ok(words.includes(clue),words);
        assert.equal(await q('[data-echo^="try-"]').count(),3);
        assert.equal(await seat(sender).locator('[data-echo^="try-"]').count(),0);
        await tap(button('holdLight',sender));
        await seat(sender).locator('.echo-send').filter({hasText:extra}).waitFor();
        await tap(seat(sender).locator('.echo-send').filter({hasText:extra}));
        await q('.echo-bubble').filter({hasText:extra}).waitFor();
        assert.equal(await button('tearPaper').count(),0);
        const wrong = seat(recipient).locator('[data-echo^="try-"]:not([data-echo="try-'+item+'"])').first();
        await tap(wrong);
        await button('tearPaper',recipient).waitFor();
        assert.equal(await wrong.getAttribute('aria-pressed'),'true');
        await tap(button('try-'+item,recipient));
        await seat(recipient).locator('[data-echo="try-'+item+'"][aria-pressed="true"]').waitFor();
        assert.equal(await button('tearPaper',sender).count(),0);
        await noWishes();
    }
    async function staleAction(action,expected) {
        await act(action);
        await q('.echo-launch').waitFor();
        assert.equal(await q('.echo-paper:visible').count(),0);
        await noWishes();
        assert.deepEqual(await notes(),expected);
    }

    const main = await tab();
    await tap(text('快速出发'));
    await tap(text('先逛逛'));
    await enter();
    assert.deepEqual(await notes(),[]);
    await act('roam','joinTour');
    await together(button('readSite'),button('readTrick'));
    await button('chooseRoute').waitFor();
    const words = await panel();
    const place = words.includes('By the tree.') ? 'fireflies' : 'bells';
    const how = words.includes('Blow on') ? 'blowIt' : words.includes('Splash some') ? 'splashIt' : 'tapIt';
    await act('chooseRoute',place,how,'uncover','sun','makeSign','star','2','approve','seal',
        'plan','bells','agreeMeet','askDay','keepDay','checkNotes');
    const [plan] = await stored('day');
    assert.equal(plan.place,'bells');
    const note = ({item,wish}) => ({item,wish,day:plan.day,place:plan.place});
    return {main,context,errors,tab,zone,q,seat,button,panel,act,stored,notes,reopen,noWishes,
        covered,kite,crown,write,lockedDesk,midnight,prepare,staleAction,together,plan,note};
}

test('sealed paper gifts stay private, survive the bridge, and open only once across two tabs', options, async t => {
    const {main,context,errors,tab,zone,q,seat,button,panel,act,stored,notes,reopen,noWishes,
        covered,kite,crown,write,lockedDesk,midnight,prepare,staleAction,together,plan,note} = await bookAsGuest(t);
    const both = [{bag:[],notes:[note(crown),note(kite)]}];
    const one = [{bag:[],notes:[note(crown),null]}];

    // Keep a conflicting draft ready in a second tab of this same guest.
    const stale = await tab();
    await reopen(false);
    assert.equal(await button('checkNotes').count(),0);
    await act('manageDay','checkNotes');
    await write(0,{item:'lantern',wish:'pAdventure'});

    await tab(main);
    await write(0,kite);
    await q('.echo-paper .close-button').tap();
    await q('.echo-launch').tap();
    await covered();
    assert.deepEqual(await notes(),[]);
    await act('take');
    await button('sealNote').waitFor();
    assert.equal(await button('wish-pSmile').getAttribute('aria-pressed'),'true');
    await act('sealNote');
    await button('writeNote',1).waitFor();
    await noWishes();
    assert.equal(await button('writeNote',0).count(),0);
    assert.deepEqual(await notes(),[{bag:[],notes:[null,note(kite)]}]);
    await write(1,crown);
    await act('sealNote');
    await lockedDesk();
    assert.deepEqual(await notes(),both);
    await tab(stale);
    await staleAction('sealNote',both);
    t.diagnostic('An interrupted draft reopened behind a cover. A stale writer could not replace the two sealed gifts.');

    await tab(main);
    await reopen();
    await noWishes();
    assert.equal(await button('checkNotes').count(),0);
    await act('manageDay','checkNotes');
    await lockedDesk();
    assert.deepEqual(await stored('day'),[plan]);

    // Shift the device calendar forward one date. Both tabs pick the same
    // letter but only the first tear can reveal or consume the dedication.
    await midnight(0,1);
    assert.deepEqual(await notes(),both);
    t.diagnostic('Both recipients could find their gifts at midnight without leaving the open desk.');
    await reopen();
    await act('checkNotes');
    await button('findNote',1).waitFor();
    assert.equal(await button('findNote').count(),2);
    await prepare(1,kite);
    await tab(stale);
    await zone('Pacific/Kiritimati');
    await reopen();
    await act('checkNotes');
    await prepare(1,kite);
    assert.deepEqual(await notes(),both);
    await tab(main);
    await act('tearPaper');
    await button('replay',1).waitFor();
    assert.match(await seat(0).innerText(),/You make me smile\./);
    assert.match(await seat(1).innerText(),/Did you make this\?/);
    assert.doesNotMatch(await panel(),/You're so brave/);
    assert.deepEqual(await notes(),one);
    assert.deepEqual(await stored('day'),[plan]);
    await tab(stale);
    await staleAction('tearPaper',one);
    await stale.page.close();
    t.diagnostic('Both tabs saw the two clues. Only the recipient in the first tab opened the kite.');

    // Leave the second gift several calendar days late, with normal timer
    // progression. Visiting the bridge spends the booking but not the mail.
    await tab(main);
    await context.clock.install({time:new Date(Date.parse(plan.day+'T12:00:00+14:00')+4*86400000)});
    await reopen();
    assert.deepEqual(await notes(),one);
    await act('meet','attend');
    await together(button('warm'),button('cool'));
    await act('link');
    await button('checkNotes').waitFor();
    assert.deepEqual(await stored('day'),[]);
    assert.deepEqual(await notes(),one);
    await act('checkNotes');
    await button('findNote',0).waitFor();
    assert.equal(await button('findNote',1).count(),0);
    assert.doesNotMatch(await panel(),/No peeking until tomorrow!/);
    assert.match(await panel(),/一号来拆/);
    assert.match(await panel(),/You open it this time!/);
    await prepare(0,crown);
    await act('tearPaper');
    await button('replay',0).waitFor();
    assert.match(await seat(1).innerText(),/You're so brave!/);
    assert.doesNotMatch(await panel(),/You make me smile/);
    assert.equal(await button('findNote').count(),0);
    assert.deepEqual(await notes(),[{bag:[],notes:[null,null]}]);
    await act('finish');
    await reopen();
    assert.equal(await button('checkNotes').count(),0);
    assert.equal(await button('meet').count(),0);
    await button('giftPath').waitFor();
    assert.deepEqual(errors,[]);
    t.diagnostic('Four days late, the bridge left the unopened crown intact. Both gifts were gone after the final reload.');
});

test('cancelling in another tab blocks an unfinished draft but preserves a sealed gift', options, async t => {
    const {main,errors,tab,zone,button,panel,act,stored,notes,reopen,noWishes,
        kite,crown,write,midnight,prepare,staleAction,plan,note} = await bookAsGuest(t);
    const one = [{bag:[],notes:[null,note(kite)]}];
    await write(0,kite);
    await act('sealNote');
    await button('writeNote',1).waitFor();
    assert.equal(await button('findNote').count(),0);
    await midnight(1);
    assert.match(await panel(),/二号来拆/);
    assert.match(await panel(),/You open it this time!/);
    assert.deepEqual(await notes(),one);
    t.diagnostic('A single gift switched to the correct recipient at midnight, without a reload.');

    // No one opened the kite. Revisit the booking date to exercise a
    // simultaneous cancellation with both tabs on the same calendar day.
    await zone('Pacific/Honolulu');
    await reopen();
    await act('manageDay','checkNotes');
    await write(1,crown);
    assert.deepEqual(await notes(),one);
    const partner = await tab();
    await reopen(false);
    assert.deepEqual(await stored('day'),[plan]);
    await act('manageDay','cancelDay','forget');
    await partner.page.locator('.echo-launch').waitFor();
    assert.deepEqual(await stored('day'),[]);
    assert.deepEqual(await notes(),one);
    await tab(main);
    await staleAction('sealNote',one);
    await partner.page.close();
    assert.deepEqual(await stored('day'),[]);

    await zone('Pacific/Kiritimati');
    await reopen();
    await noWishes();
    assert.equal(await button('meet').count(),0);
    assert.doesNotMatch(await panel(),/各自找一份/);
    await act('checkNotes');
    await button('findNote',1).waitFor();
    assert.equal(await button('findNote',0).count(),0);
    assert.equal(await button('writeNote').count(),0);
    await prepare(1,kite);
    await act('tearPaper');
    await button('replay',1).waitFor();
    assert.match(await panel(),/You make me smile\./);
    assert.doesNotMatch(await panel(),/You're so brave/);
    assert.deepEqual(await notes(),[{bag:[],notes:[null,null]}]);
    assert.deepEqual(await stored('day'),[]);
    assert.deepEqual(errors,[]);
    t.diagnostic('The stale crown could not be sealed. The kite was still delivered without an appointment.');
});
