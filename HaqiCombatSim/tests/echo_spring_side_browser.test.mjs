// Local opt-in, same Playwright variables as echo_spring_browser.test.mjs.
// A fresh touch guest takes the quiet route. Interaction is through visible
// controls, including two real touch contacts. Storage is only read.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';

const {HAQI_PLAYWRIGHT,HAQI_BROWSER_PATH,HAQI_ECHO_URL}=process.env;
test('side by side on a phone, both fingers count and a meeting needs fresh consent', {
    skip:!HAQI_ECHO_URL||!HAQI_PLAYWRIGHT,timeout:165000
},async t=>{
    const base=new URL(HAQI_ECHO_URL);
    assert.ok(['localhost','127.0.0.1'].includes(base.hostname));
    const {chromium}=createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser=await chromium.launch({headless:true,args:['--mute-audio'],
        ...(HAQI_BROWSER_PATH?{executablePath:HAQI_BROWSER_PATH}:{channel:'msedge'})});
    t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,
        reducedMotion:'reduce',locale:'zh-CN'});
    await page.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(13500);
    const q=s=>page.locator(s),button=id=>q('[data-echo="'+id+'"]');
    const screen=()=>q('.echo-paper').innerText();
    const seat=i=>q('.echo-lane[data-seat="'+i+'"]');
    const tap=async b=>{await b.waitFor();await page.waitForTimeout(550);await b.tap();};
    async function act(...ids){for(const id of ids)await tap(button(id));}
    const contact=await page.context().newCDPSession(page);
    async function both(a,b){
        const points=[];
        for(const id of [a,b]){
            const box=await button(id).boundingBox();
            assert.ok(box?.width>26&&box.height>=32,id);
            points.push({id:points.length+1,x:box.x+box.width/2,y:box.y+box.height/2});
        }
        const touch=(type,touchPoints)=>contact.send('Input.dispatchTouchEvent',{type,touchPoints});
        await page.waitForTimeout(580);
        await touch('touchStart',points.slice(0,1));
        await page.waitForTimeout(75);
        await touch('touchStart',points);
        await page.waitForTimeout(125);
        await touch('touchEnd',[]);
    }
    const text=s=>page.getByText(s,{exact:true}).first();
    async function enter(){
        await tap(q('.echo-launch'));
        await button('invite').waitFor();
    }
    await page.goto(new URL('/Haqi.html?assets=local',base).href);
    await tap(text('快速出发'));await tap(text('先逛逛'));
    await enter();await act('side','decline');
    await enter();await act('side','accept','touch','touch','look');
    await button('take').waitFor();
    assert.equal(await q('.echo-send,.echo-mark').count(),0);
    await act('take');await button('tell').waitFor();
    const tree=(await screen()).includes('By the tree.');
    await act('tell');await button('bells').waitFor();
    assert.equal(await q('.echo-heard').count(),0);
    await act(tree?'fireflies':'bells','search','inspect','carry','follow','take');
    await button('request').waitFor();
    const twice=(await screen()).includes('Two flashes');
    await act('request','tap');
    if(twice)await act('tap');
    await act('confirm','rescue');
    await button('boat').waitFor();
    await both('light','boat');
    await button('sail').waitFor();
    for(const i of [0,1]){
        // Use the very first frame where the button is visible. The
        // previous tap's cooldown must never swallow a partner's veto.
        await seat(i).locator('.echo-send').filter({hasText:'Wait!'}).tap();
        await seat(i).locator('[data-echo="resumeBoat"]').waitFor();
    }
    await tap(seat(1).locator('[data-echo="resumeBoat"]'));
    await seat(1).locator('[data-echo="resumeBoat"]').waitFor({state:'hidden'});
    assert.equal(await button('sail').count(),0);
    await tap(seat(0).locator('[data-echo="resumeBoat"]'));
    await act('sail','home','sign','moon','2','approve','seal','plan','bells');
    await page.setViewportSize({width:568,height:320});
    await button('counter').waitFor();
    await q('.echo-send').last().scrollIntoViewIfNeeded();
    assert.ok(await q('.echo-body').evaluate(box=>box.scrollHeight<=box.clientHeight+1));
    await act('counter','agreeMeet','finish');
    await page.setViewportSize({width:390,height:844});
    await q('.echo-launch').waitFor();
    assert.match(await q('.echo-launch').innerText(),/树洞旁/);
    await enter();await act('meet','decline');await enter();await act('meet','attend');
    await button('warm').waitFor();
    await both('warm','cool');
    await act('dimWarm');await button('warm').waitFor();
    assert.equal(await button('link').count(),0);
    await act('warm','link');
    await page.setViewportSize({width:568,height:320});
    await button('plan').waitFor();
    assert.match(await screen(),/桥下/);
    const overlap=await page.evaluate(()=>{
        const left=document.querySelectorAll('.echo-lane')[0].getBoundingClientRect();
        const next=document.querySelectorAll('.echo-lane')[1].getBoundingClientRect();
        const plan=document.querySelector('[data-echo="plan"]').getBoundingClientRect();
        return plan.right>left.right+1||left.right>next.left;
    });
    assert.equal(overlap,false);
    await act('plan','bells','agreeMeet','finish');
    await q('.echo-launch').waitFor();
    assert.match(await q('.echo-launch').innerText(),/风铃旁/);
    await page.setViewportSize({width:390,height:844});
    await page.reload();await tap(text('继续旅程'));await q('.echo-launch').waitFor();
    if(await text('先逛逛').isVisible())await tap(text('先逛逛'));
    await enter();
    assert.equal(await button('meet').count(),0);
    assert.match(await screen(),/月牙/);
    await act('post','sideMail','accept','take');
    await tap(q('.echo-send').filter({hasText:'Thanks for waiting.'}));
    await act('fireflies','left','changeSpot');
    const draft=q('.echo-send[aria-pressed="true"]');
    await draft.waitFor();
    assert.match(await draft.innerText(),/已写/);
    await tap(q('.echo-paper .close-button'));await tap(q('.echo-launch'));
    await button('take').waitFor();
    assert.doesNotMatch(await screen(),/waiting|I had fun/);
    await act('take');await draft.waitFor();
    assert.match(await draft.innerText(),/Thanks for waiting/);
    await act('erase','bells','right','deliver');
    await button('fireflies').waitFor();
    assert.equal(await q('.echo-heard').count(),0);
    await act('bells','right','replyPost','finish');
    const kept=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('haqi.echo-spring.')).map(k=>JSON.parse(localStorage.getItem(k))));
    assert.deepEqual(kept,[{shape:'moon',count:2,complete:true}]);
    assert.deepEqual(errors,[]);
});
