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

async function localGame(t) {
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
    const page=await browser.newPage({viewport:{width:1280,height:800}});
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
    await page.goto('http://127.0.0.1:'+server.address().port+'/Haqi.html?assets=local');
    await click('本地访客');
    await el('#hero-name').fill('星星');
    await click('下一步 · 选择抱抱龙');
    await click('下一步 · 选择系别');
    await click('确认选择烈火 · 开始冒险');
    await el('.trail-launch').waitFor();
    const guide=page.getByText('一起出发',{exact:true});
    if (await guide.isVisible()) await guide.click();
    return {page,errors,el,click,open,saved};
}

test('a guest plays a family relay, switches roles, returns to the world and keeps personal progress',
    {skip:!process.env.HAQI_PLAYWRIGHT,timeout:120000},async t=>{
        const {page,el,click,open,saved,errors}=await localGame(t);
        await open();
        await click('在线语伴');
        await el('.trail-meet').getByText('本地访客可以先玩同屏双人').waitFor();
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
            if (i===0) {
                await click('拼句回信');
                for (let j=0;j<await el('.trail-piece').count();j++) await el('.trail-piece[data-index="'+j+'"]').click();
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
        assert.equal(await el('.trail-finds button').count(),3);
        await click('下一站 · 换人先说');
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
