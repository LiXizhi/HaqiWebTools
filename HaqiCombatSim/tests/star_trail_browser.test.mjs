import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
    '.json':'application/json','.txt':'text/plain; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml'};

async function localGame(t,options={}) {
    const {chromium}=createRequire(path.resolve(process.env.HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser=await chromium.launch({headless:true,args:['--mute-audio'],
        ...(process.env.HAQI_BROWSER_PATH ? {executablePath:process.env.HAQI_BROWSER_PATH} : {channel:'msedge'})});
    const server=http.createServer(async(req,res)=>{
        try {
            const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));
            if (!file.startsWith(root)) throw Error();
            res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
            res.end(await readFile(file));
        } catch {res.writeHead(404).end();}
    });
    t.after(async()=>{await browser.close();await new Promise(resolve=>server.close(resolve));});
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const origin='http://127.0.0.1:'+server.address().port;
    const page=await browser.newPage({viewport:{width:1280,height:800},locale:'zh-CN',serviceWorkers:'block',...options});
    await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await page.routeWebSocket('**/*',socket=>socket.close());
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(15000);
    const click=text=>page.getByText(text,{exact:true}).first().click();
    const el=selector=>page.locator(selector);
    const open=async()=>{await el('.trail-launch').click();await el('.trail-lobby').waitFor();};
    const saved=()=>page.evaluate(async()=>{
        const {languageTreeContext,languageTreeStore}=await import('./js/learning/language_tree_capture.js');
        const {state}=await languageTreeStore.read(languageTreeContext().key);
        return {
            journeys:state.starTrails?.picnic?.trips,
            practice:Object.fromEntries(Object.entries(state.words||{}).filter(([,word])=>word.practiceCount>0).map(([id,w])=>[id,w.practiceCount])),
            garden:state.starGarden?.trips,
            pond:state.starPond?.trips,
        };
    });
    await page.goto(origin+'/Haqi.html?assets=local');
    return {page,errors,el,click,open,saved};
}

async function checkTouchTargets(buttons) {
    const missed=await buttons.evaluateAll(nodes=>nodes.filter(node=>{
        const r=node.getBoundingClientRect(),x=r.x+r.width/2;
        return r.height<44 || r.width<44 || node.scrollWidth>node.clientWidth+2 ||
            [r.top+3,r.top+r.height/2,r.bottom-3].some(y=>!node.contains(document.elementFromPoint(x,y)));
    }).map(node=>node.innerText));
    assert.ok(await buttons.count()>0);
    assert.deepEqual(missed,[]);
}

test('a first-time pair can open the picker in one tap, leave for camp and resume the same guest normally',
    {skip:!process.env.HAQI_PLAYWRIGHT,timeout:60000},async t=>{
        const {page,el,errors}=await localGame(t,{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
        const tap=name=>page.getByRole('button',{name,exact:true}).tap();
        const language=el('.entry-language-toggle');
        await language.tap();
        assert.equal(await el('.entry-second-locale').isVisible(),true);
        await page.keyboard.press('Escape');
        assert.equal(await language.getAttribute('aria-expanded'),'false');
        assert.ok(await language.evaluate(node=>document.activeElement===node));
        await tap('双人寻宝');
        await el('.trail-picks').waitFor();
        // On this viewport a second tap on a bottom-row item lands on the handoff button.
        await page.setViewportSize({width:320,height:568});
        await page.touchscreen.tap(250,450);
        await page.touchscreen.tap(250,450);
        assert.ok(await el('.trail-choose .primary').isVisible());
        await tap('重选宝物');
        await page.setViewportSize({width:390,height:844});
        await tap('apple');
        await tap('藏好答案，换人找');
        await el('.trail-object[data-item="apple"]').tap();
        await tap('milk');
        // Items shuffle. Milk or banana can occupy the very same point as the
        // reselect button. These are deliberate choices, outside the double tap above.
        await page.waitForTimeout(400);
        await tap('重选宝物');
        await el('.trail-picks').waitFor();
        assert.equal(await el('.trail-stars .lit').count(),1);
        assert.match(await el('.trail-choose').innerText(),/小朋友出题/);
        await page.waitForTimeout(400);
        await tap('banana');
        await tap('藏好答案，换人找');
        assert.doesNotMatch(await el('.trail-bubble').innerText(),/banana|香蕉/);
        await el('.trail-object[data-item="banana"]').tap();
        await el('.trail-picks').waitFor();
        assert.equal(await el('.trail-stars .lit').count(),2);
        await tap('退出星愿寻宝');
        await tap('先逛逛');
        await page.reload();
        await el('.role-card').waitFor();
        assert.equal(await el('.role-card').count(),1);
        await tap('继续旅程');
        await tap('先逛逛');
        assert.equal(await el('.star-trail').count(),0);
        await el('.trail-launch').tap();
        await el('.trail-lobby').waitFor();
        assert.deepEqual(errors,[]);
    });

test('a title language confirmation does not cover the first family turn on a small phone',
    {skip:!process.env.HAQI_PLAYWRIGHT,timeout:60000},async t=>{
        const {el,errors}=await localGame(t,{viewport:{width:320,height:568},hasTouch:true,isMobile:true});
        await el('.entry-language-toggle').tap();
        await el('.entry-locale-stack button[lang="ko"]').tap();
        await el('#toast.visible[data-zh="界面语言已更新"]').waitFor();
        await el('.entry-family-start').tap();
        await el('.trail-picks').waitFor();
        assert.match(await el('.trail-choose h2').innerText(),/부모님/);
        assert.equal(await el('#toast.visible[data-zh="界面语言已更新"]').count(),0);
        assert.deepEqual(errors,[]);
    });

test('a family leaving before the dictionary loads keeps the selected native language',
    {skip:!process.env.HAQI_PLAYWRIGHT,timeout:60000},async t=>{
        const {page,el,errors}=await localGame(t,{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
        let release;
        const delayed=new Promise(resolve=>{release=resolve;});
        await page.route('**/locale/ja.txt*',async route=>{await delayed;await route.fallback();});
        try{
            await el('.entry-language-toggle').tap();
            await el('.entry-locale-stack button[lang="ja"]').tap();
            await el('.entry-family-start').tap();
        }finally{release();}
        await el('.trail-picks').getByText('apple',{exact:true}).tap();
        assert.equal(await el('.trail-choose>strong').getAttribute('lang'),'en');
        assert.equal(await el('.trail-choose>p:last-of-type').getAttribute('lang'),'ja');
        assert.deepEqual(errors,[]);
    });

test('a lit star survives a late dictionary, a return to camp and a role reload without leaking the next clue',
    {skip:!process.env.HAQI_PLAYWRIGHT,timeout:90000},async t=>{
        const {page,el,errors,saved}=await localGame(t,{viewport:{width:390,height:844},hasTouch:true,isMobile:true});
        const pick=word=>el('.trail-picks').getByText(word,{exact:true}).tap();
        const handoff=()=>el('.trail-choose .primary').tap();
        let release,requests=0;
        const delayed=new Promise(resolve=>{release=resolve;});
        await page.route('**/locale/word_en.txt*',async route=>{requests++;await delayed;await route.fallback();});
        try{
            await el('.entry-family-start').tap();
            await pick('apple');
            await handoff();
            await el('.trail-spell input').fill('apple');
            await el('.trail-spell .primary').tap();
            await el('.trail-object.found').waitFor();
            await el('.trail-top .trail-chip').tap();
            await el('.trail-resume').waitFor();
        }finally{release();}
        assert.ok(requests>0);
        assert.match(await el('.trail-resume').innerText(),/小朋友出题/);
        await el('.trail-resume').tap();
        await pick('banana');
        await handoff();
        await el('.trail-spell input').fill('private');
        const close=await el('.trail-top .close-button').boundingBox();
        for(let i=0;i<2;i++)await page.touchscreen.tap(close.x+close.width/2,close.y+close.height/2);
        await el('.trail-launch .trail-count').waitFor();
        assert.equal(await el('#overlay.visible').count(),0);
        await el('.trail-launch').press('Enter');
        await el('.trail-resume').waitFor();
        await page.keyboard.press('Escape');
        await page.setViewportSize({width:568,height:320});
        await page.reload();
        const ticket=el('.role-card .role-trail');
        await ticket.waitFor();
        assert.doesNotMatch(await ticket.innerText(),/banana|香蕉|private/);
        assert.match(await ticket.innerText(),/家长找/);
        assert.ok(await ticket.evaluate(b=>{
            const r=b.getBoundingClientRect();
            return r.top>=0 && r.bottom<=innerHeight && b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        }));
        await ticket.tap();
        await el('.trail-bubble').waitFor();
        assert.equal(await el('.trail-spell input').inputValue(),'');
        assert.doesNotMatch(await el('.trail-bubble').innerText(),/banana|香蕉/);
        assert.equal(await el('.trail-stars .lit').count(),1);
        await el('.trail-top .trail-chip').tap();
        await el('.trail-header .trail-chip').tap();
        const picker=el('.trail-language-picker');
        await checkTouchTargets(picker.locator('button'));
        await picker.locator('.trail-language-row:last-of-type [lang="ja"]').tap();
        await picker.locator('.secondary').tap();
        assert.match(await picker.locator('.trail-help').innerText(),/中文 → English/);
        await picker.locator('.primary').tap();
        await el('.trail-resume').waitFor();
        assert.equal(await el('.trail-header .trail-chip').innerText(),'日本語 → 中文');
        assert.match(await el('.trail-resume').innerText(),/中文 → English/);
        await el('.trail-depart button:nth-child(2)').tap();
        await el('.trail-restart').waitFor();
        await page.keyboard.press('Escape');
        await el('.trail-resume').tap();
        await el('.trail-object[data-item="banana"]').tap();
        await el('.trail-picks').waitFor();
        assert.equal(await el('.trail-stars .lit').count(),2);
        assert.deepEqual((await saved()).practice,{apple:1});
        assert.deepEqual(errors,[]);
    });

test('a guest plays a family relay, switches roles, returns to the world and keeps personal progress',
    {skip:!process.env.HAQI_PLAYWRIGHT,timeout:120000},async t=>{
        const {page,el,click,open,saved,errors}=await localGame(t);
        await click('本地访客');
        await el('#hero-name').fill('星星');
        await click('下一步 · 选择抱抱龙');
        await click('下一步 · 选择系别');
        await click('确认选择烈火 · 开始冒险');
        await el('.trail-launch').waitFor();
        const guide=page.getByText('一起出发',{exact:true});
        if (await guide.isVisible()) await guide.click();
        await open();
        await click('在线语伴');
        const guestMeet=el('.trail-meet');
        await guestMeet.getByText('拿到朋友的六位房码了？',{exact:true}).waitFor();
        await guestMeet.getByText(/会合码需要双方先登录 Keepwork/).waitFor();
        assert.ok(await guestMeet.getByRole('button',{name:'去潮汐邮局',exact:true}).isVisible());
        assert.equal(await guestMeet.getByText('重新连接语伴',{exact:true}).count(),0);
        await click('返回地图');
        await click('同屏双人 · 轮流说');
        const wishes=['apple','banana','milk-bottle'];
        for (let i=0;i<6;i++) {
            const id=wishes[i%3];
            if (i<3) {
                await el('.trail-picks').waitFor();
                await click(id.split('-')[0]);
                await click('藏好答案，换人找');
            }
            const target=el('.trail-object[data-item="'+id+'"]');
            await target.waitFor();
            if (i>=3) {
                await checkTouchTargets(el('.trail-object'));
                assert.match(await el('.trail-sentence small').innerText(),i%2?/家长找/:/小朋友找/);
            }
            if (i===0) {
                await click('拼句回信');
                await page.setViewportSize({width:568,height:320});
                await checkTouchTargets(el('.trail-piece,.trail-letter-actions button'));
                for (let j=0;j<await el('.trail-piece').count();j++) await el('.trail-piece[data-index="'+j+'"]').click();
                await checkTouchTargets(el('.trail-letter-actions button'));
                await click('送出回信');
            } else if (i===1 || i===4) {
                const input=el('.trail-spell input');
                if (i===1) {await input.fill('wrong');await click('施法');assert.match(await el('.trail-note').innerText(),/再试/);}
                await input.fill('banana');
                await click('施法');
            } else await target.click();
            await el('.trail-object.found').waitFor();
            await el('.trail-object.found').waitFor({state:'detached'});
        }
        await el('.trail-victory').waitFor();
        await checkTouchTargets(el('.trail-rematch button'));
        assert.equal(await el('.trail-thanks strong').getAttribute('lang'),'en');
        assert.equal(await el('.trail-thanks small').getAttribute('lang'),'zh');
        assert.equal(await el('.trail-finds button').count(),3);
        const offer = el('.trail-frame-offer');
        const frame = el('.trail-frame-popup');
        const beforePreview = await saved();
        await page.setViewportSize({width:320,height:568});
        await checkTouchTargets(el('.trail-rematch button'));
        await offer.click();
        await frame.getByText('仅调查购买意向，未开售，不扣款。').waitFor();
        assert.equal(await frame.locator('.moonlight').isVisible(),true);
        await click('原图');
        assert.equal(await frame.locator('.moonlight').isVisible(),false);
        await click('相框预览');
        const colors = await frame.locator('.frame-switch button').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).backgroundColor));
        assert.notEqual(colors[0],colors[1]);
        await click('愿意花 ¥6 买');
        await page.setViewportSize({width:844,height:390});
        await frame.getByText('已记录购买意向，没有扣款。').waitFor();
        assert.equal(await frame.locator('.frame-content').evaluate(n=>n.scrollWidth<=n.clientWidth),true);
        await page.keyboard.press('Escape');
        await frame.waitFor({state:'detached'});
        assert.ok(await offer.evaluate(n=>n===document.activeElement));
        assert.deepEqual(await saved(),beforePreview);
        await page.setViewportSize({width:1280,height:800});
        assert.match(await el('.trail-first').innerText(),/小朋友先说/);
        assert.match(await el('.trail-rematch .primary').innerText(),/魔法开学日/);
        await el('.trail-rematch .primary').click();
        await el('.trail-choose').getByText(/小朋友出题/).waitFor();
        await page.keyboard.press('Escape');
        await page.reload();
        await click('继续旅程');
        await open();
        assert.equal(await el('.trail-sticker:enabled').count(),3);
        const after=await saved();
        assert.equal(after.journeys,1);
        assert.deepEqual(after.practice,{banana:2});

        await page.setViewportSize({width:390,height:844});
        await offer.getByText('已记意向').click();
        await click('撤回意向');
        await frame.getByText('已撤回，没有扣款。').waitFor();
        await frame.locator('.close-button').click();
        await click('试玩记录');
        const [download]=await Promise.all([page.waitForEvent('download'),click('导出匿名记录')]);
        const log=JSON.parse(await readFile(await download.path(),'utf8'));
        assert.deepEqual(log.events.map(e=>e.eventName),['trail_play','trail_finish','trail_offer','trail_preview','trail_want','trail_withdraw']);
        assert.ok(log.events.every(e=>e.mode==='family' && e.priceFen===600));
        assert.doesNotMatch(JSON.stringify(log),/星星|banana|wrong/);
        await frame.locator('.close-button').click();
        await click('星光飞毯');
        await click('双人一起飞');
        await el('.star-flight[data-phase="play"]').waitFor();
        assert.equal(await el('.flight-track').count(),2);
        await page.keyboard.press('Escape');
        await click('返回地图');

        await click('萤火花园');
        const data=JSON.parse(await readFile(path.join(root,'data/adventure/star-trail.json'),'utf8'));
        for (let i=0;i<3;i++) {
            await el('.star-garden[data-phase="play"][data-round="'+i+'"]').waitFor();
            const prompt=await el('.garden-copy span').textContent();
            const word=Object.values(data.items).find(item=>item.zh[1]===prompt).en[0];
            for (const letter of word) await el('.garden-light:not(.touched)').filter({hasText:letter}).first().click();
        }
        await el('.garden-finish').waitFor();
        const garden=await saved();
        assert.equal(garden.garden,1);
        assert.deepEqual(garden.practice,after.practice);
        await el('.garden-finish').getByText('荷叶指路').click();
        await page.setViewportSize({width:320,height:568});
        let typed;
        for (let step=0;step<8;step++) {
            await el('.star-pond[data-step="'+step+'"]:not([data-phase="hop"])').waitFor();
            const clipped=await el('.star-pond button:visible:enabled').evaluateAll(nodes=>nodes.filter(button=>{
                const r=button.getBoundingClientRect();
                return r.left<0 || r.right>innerWidth || r.top<0 || r.bottom>innerHeight ||
                    !button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            }).map(button=>button.className));
            assert.deepEqual(clipped,[]);
            if (step<4) {
                const sentence=await el('.pond-sentence').innerText();
                const dir=['north','east','south','west'].find(id=>data.pond[id].en[1]===sentence);
                await el('.pond-pad[data-dir="'+dir+'"]').click();
            } else {
                const dir=await el('.pond-pad.goal').getAttribute('data-dir');
                if (step===5) {
                    typed=dir;
                    await el('.pond-form input').fill(dir);
                    await el('.pond-form input').press('Enter');
                } else await el('.pond-words button[data-dir="'+dir+'"]').click();
            }
        }
        await el('.pond-win').waitFor();
        const won=await saved();
        assert.equal(won.pond,1);
        assert.deepEqual(won.practice,{...after.practice,[typed]:1});
        await click('带它回岛');
        await el('.pond-buddy').click();
        await el('[aria-label="送花园来客回家"]').click();
        assert.equal(await el('.pond-buddy').count(),0);
        await open();
        await click('星光快递');
        await el('.courier-layer[data-step="0"] .courier-site:enabled').first().waitFor();
        await el('[aria-label="结束星光快递"]').click();
        await el('.courier-layer').waitFor({state:'hidden'});
        assert.deepEqual(errors,[]);
    });
