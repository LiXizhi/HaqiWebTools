import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';

// Two fresh visitors on a local test server, never a production room.
// HAQI_ROAM_URL is the URL of Haqi.html on the developer's loopback server.
const {HAQI_PLAYWRIGHT,HAQI_BROWSER_PATH,HAQI_ROAM_URL}=process.env;
const control=(p,key)=>p.locator('[data-roam="'+key+'"]:visible').first();
const press=async(p,key)=>control(p,key).tap();
const wait=async(p,key)=>control(p,key).waitFor();
const text=(p,label)=>p.getByText(label,{exact:true}).first();

async function inReach(locator) {
    const result=await locator.evaluate(el=>{
        const r=el.getBoundingClientRect(),x=r.left+r.width/2;
        return {
            hit:[r.top+2,r.top+r.height/2,r.bottom-2].every(y=>el.contains(document.elementFromPoint(x,y))),
            size:r.width>=44&&r.height>=44, fits:el.tagName==='INPUT'||el.scrollWidth<=el.clientWidth+1,
        };
    });
    assert.deepEqual(result,{hit:true,size:true,fits:true});
}

test('two visitors can refuse, request again and choose different circles with the original draft intact',
    {skip:!HAQI_ROAM_URL||!HAQI_PLAYWRIGHT,timeout:300000},async t=>{
        const url=new URL(HAQI_ROAM_URL);
        assert.ok(['127.0.0.1','localhost','[::1]'].includes(url.hostname));
        assert.equal(url.pathname,'/Haqi.html');
        url.search='?assets=local';
        const {chromium}=createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
        const browser=await chromium.launch({headless:true,args:['--mute-audio'],
            ...(HAQI_BROWSER_PATH?{executablePath:HAQI_BROWSER_PATH}:{channel:'msedge'})});
        t.after(()=>browser.close());
        const errors=[];
        async function visit(width,height) {
            const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,
                locale:'zh-CN',serviceWorkers:'block',deviceScaleFactor:1});
            await context.route('**/*',route=>new URL(route.request().url()).origin===url.origin
                ?route.continue():route.abort());
            const p=await context.newPage();
            p.on('pageerror',e=>errors.push(e.message));
            await p.goto(url.href,{waitUntil:'domcontentloaded',timeout:90000});
            for (const label of ['快速出发','先逛逛']) await text(p,label).tap({timeout:90000});
            await p.locator('.roam-chat').tap();
            await wait(p,'create');
            return p;
        }
        const [host,guest]=await Promise.all([visit(390,844),visit(320,480)]);
        const both=fn=>Promise.all([host,guest].map(fn));
        await press(host,'create');
        const digits=(await host.locator('.roam-panel output').innerText()).trim();
        const code=guest.locator('.roam-number');
        await code.fill(digits.slice(0,3)+' '+digits.slice(3));
        assert.equal(await code.inputValue(),digits);
        await press(guest,'join');
        await press(host,'accept');
        await both(async(p,i)=>{
            await press(p,'paths');
            await press(p,'spot-'+i);
            await wait(p,'call');
        });

        // Each friend has hidden a note. “My note” must open its own
        // controls, while a seal on the map must open the friend's clue.
        await both(async(p,i)=>{
            await press(p,'chat');
            await p.locator('.roam-input').fill(i?'Look up!':'By the fire.');
            await press(p,'note');
        });
        await both(async p=>{
            const seal=p.locator('.roam-clue:visible').filter({hasText:'朋友藏了封信'});
            await seal.waitFor();
            await press(p,'chat');
            assert.equal(await control(p,'note').innerText(),'我的信');
            await press(p,'note');
            await wait(p,'show-mine');
            assert.equal(await control(p,'show-mine').getAttribute('aria-pressed'),'true');
            await inReach(control(p,'manage-note'));
            await press(p,'back');
            await wait(p,'send');
            await p.keyboard.press('Escape');
            await seal.tap();
            assert.equal(await control(p,'show-incoming').getAttribute('aria-pressed'),'true');
            await inReach(control(p,'ask-note'));
            await press(p,'show-mine');
            await press(p,'manage-note');
            await press(p,'keep-note');
            await inReach(control(p,'manage-note'));
            await press(p,'manage-note');
        });
        await both(p=>press(p,'confirm-takeback'));
        await both(p=>p.locator('.roam-clue').waitFor({state:'hidden'}));

        await press(guest,'chat');
        const editor=guest.locator('.roam-input'),draft='Give me a moment.';
        await editor.fill(draft);
        await press(host,'call');
        await wait(guest,'review-call');
        assert.ok(await editor.evaluate(el=>document.activeElement===el));
        await press(guest,'review-call');
        await press(guest,'defer-call');
        await wait(host,'call');
        assert.equal(await editor.inputValue(),draft);
        await press(host,'call');
        await press(guest,'review-call');
        await press(guest,'accept-call');
        await both(p=>wait(p,'go-a'));
        await both(p=>press(p,'go-a'));
        await both(p=>p.locator('[data-pair=together]').waitFor());
        assert.equal(await control(host,'go-b').evaluate(el=>el.classList.contains('gold')),false);
        assert.equal(await control(guest,'go-b').evaluate(el=>el.classList.contains('gold')),true);

        await press(guest,'chat');
        assert.equal(await editor.inputValue(),draft);
        const log=guest.locator('.roam-log');
        assert.ok(await log.evaluate(el=>el.scrollHeight>el.clientHeight&&
            el.lastElementChild.getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom+1));
        await inReach(editor);
        for (const id of ['say-other','say-wait','send','leave']) await inReach(control(guest,id));
        await guest.keyboard.press('Escape');
        await press(host,'stop');
        // A marked circle can be outside the radius of the original find.
        await guest.locator('.roam-bubble:visible').filter({hasText:'Let’s try again later.'}).waitFor();
        await both(p=>p.locator('[data-pair]').waitFor({state:'detached'}));
        await press(guest,'chat');
        await press(guest,'leave');
        await press(guest,'bye');
        await both(p=>p.locator('.roam-layer').waitFor({state:'hidden'}));
        for (const p of [host,guest]) assert.equal(await p.locator('.roam-bubble').textContent(),'');
        assert.deepEqual(errors,[]);
    });
