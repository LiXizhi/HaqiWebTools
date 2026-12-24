// Opt-in like echo_spring_side_browser.test.mjs. A new guest uses the UI
// only. Change the page's local calendar by one day, not the system clock,
// game speed, progress, application timers or stored character.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
const {HAQI_PLAYWRIGHT,HAQI_BROWSER_PATH,HAQI_ECHO_URL}=process.env;
test('friends book, reopen early, return tomorrow, postpone and meet their guest with a gift', {
    skip:!HAQI_PLAYWRIGHT||!HAQI_ECHO_URL,timeout:170000
},async t=>{
    const base=new URL(HAQI_ECHO_URL);
    assert.ok(['localhost','127.0.0.1'].includes(base.hostname));
    const {chromium}=createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser=await chromium.launch({headless:true,args:['--mute-audio'],
        ...(HAQI_BROWSER_PATH?{executablePath:HAQI_BROWSER_PATH}:{channel:'msedge'})});
    t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,
        reducedMotion:'reduce',locale:'zh-CN'});
    const dev=await page.context().newCDPSession(page);
    const zone=timezoneId=>dev.send('Emulation.setTimezoneOverride',{timezoneId});
    await zone('Pacific/Honolulu');
    await page.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(24000);
    const q=s=>page.locator(s),button=id=>q('[data-echo="'+id+'"]');
    const panel=()=>q('.echo-paper').innerText();
    const tap=async b=>{await b.waitFor();await page.waitForTimeout(515);await b.tap();};
    const act=async(...ids)=>{for(const id of ids)await tap(button(id));};
    const enter=async()=>{
        await tap(q('.echo-launch'));
        await button('invite').waitFor();
    };
    const text=s=>page.getByText(s,{exact:true}).first();
    const reset=async()=>{
        await page.reload();await tap(text('继续旅程'));
        await q('.echo-launch:visible').or(text('先逛逛')).first().waitFor();
        if(await text('先逛逛').isVisible())await tap(text('先逛逛'));
        await enter();
    };
    const saved=()=>page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('haqi.echo-day.v1.')).map(k=>JSON.parse(localStorage.getItem(k))));
    await page.goto(new URL('/Haqi.html?assets=local',base).href);
    await tap(text('快速出发'));await tap(text('先逛逛'));
    await enter();await act('roam','decline');assert.deepEqual(await saved(),[]);
    await enter();await act('roam','joinTour','readTrick','readSite');
    await button('chooseRoute').waitFor();
    const clue=await panel();
    const place=clue.includes('By the tree.')?'fireflies':'bells';
    const how=clue.includes('Blow on')?'blowIt':clue.includes('Splash some')?'splashIt':'tapIt';
    await act('chooseRoute',place,how,'uncover');
    await button('sun').waitFor();
    const name=(await q('.echo-paper header strong').innerText()).slice(1,-1);
    await act('sun','makeSign','star','3','approve','seal','plan','bells','counter','agreeMeet','askDay','noDay');
    assert.deepEqual(await saved(),[]);
    // A proposal left open over midnight must ask both people again.
    await act('askDay');
    await zone('Pacific/Kiritimati');await act('keepDay');
    await button('askDay').waitFor();
    assert.match(await panel(),/午夜/);
    assert.deepEqual(await saved(),[]);
    await zone('Pacific/Honolulu');
    await act('askDay','keepDay','finish');await q('.echo-launch').waitFor();
    const [plan]=await saved();
    assert.equal(plan.place,'fireflies');assert.equal(plan.guest.gift,'sun');
    await reset();
    await button('manageDay').waitFor();
    assert.equal(await button('meet').count(),0);
    await act('manageDay','cancelDay','finish');
    assert.deepEqual(await saved(),[plan]);
    await zone('Pacific/Kiritimati');await reset();
    await button('meet').waitFor();assert.match(await panel(),/还记得树洞旁/);
    await act('meet','decline');await enter();assert.deepEqual(await saved(),[plan]);
    await act('meet','attend','cool','warm','dimWarm','warm');
    assert.deepEqual(await saved(),[plan]);await act('link');await button('plan').waitFor();
    assert.deepEqual(await saved(),[]);
    const story=await panel();assert.ok(story.includes(name));assert.ok(story.includes('It remembers us!'));
    await act('plan','bells','agreeMeet','askDay','keepDay','finish');
    await reset();assert.equal((await saved()).length,1);
    await act('manageDay','cancelDay','forget');await enter();assert.deepEqual(await saved(),[]);
    assert.equal(await button('manageDay').count(),0);
    assert.match(await panel(),/星星.*阳光.*树洞旁/);
    await act('roam');await button('joinTour').waitFor();
    assert.ok((await panel()).includes(name));assert.deepEqual(errors,[]);
});
