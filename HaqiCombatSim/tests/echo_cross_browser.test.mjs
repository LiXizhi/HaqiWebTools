// Run against a local Haqi.html with HAQI_ECHO_URL and HAQI_PLAYWRIGHT.
// Generate every memory through visible controls. The guest's journal is
// read only for persistence checks, never to choose answers or reveal clues.
import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
import path from 'node:path';

const {HAQI_ECHO_URL,HAQI_PLAYWRIGHT,HAQI_BROWSER_PATH}=process.env;
const portrait={width:390,height:844};
const weather=[['照亮小路','找小猫'],['给兔撑伞','放纸船'],['浇小苗','给鸟喝水']];
const visitors={背灯蜗牛:'snail',月光飞蛾:'moth',荷叶鼓手:'frog',顶球海豹:'seal',送信青鸟:'bird',花帽刺猬:'hedgehog'};

test('two old decisions meet at the spring, and only a shared choice survives a reload',{
    skip:!HAQI_ECHO_URL||!HAQI_PLAYWRIGHT,timeout:220000
},async t=>{
    const base=new URL(HAQI_ECHO_URL);
    assert.ok(['localhost','127.0.0.1'].includes(base.hostname));
    const {chromium}=createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking'],
        ...(HAQI_BROWSER_PATH?{executablePath:HAQI_BROWSER_PATH}:{channel:'msedge'})});
    t.after(()=>browser.close());
    const context=await browser.newContext({viewport:portrait,hasTouch:true,reducedMotion:'reduce',
        locale:'zh-CN',serviceWorkers:'block'});
    await context.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
    const page=await context.newPage(),errors=[];
    const cdp=await context.newCDPSession(page);
    page.setDefaultTimeout(17000);
    page.on('pageerror',e=>errors.push(e.message));
    const q=selector=>page.locator(selector);
    const seat=i=>q('.echo-lane[data-seat="'+i+'"]');
    const button=(id,i)=>(i===undefined?page:seat(i)).locator('[data-echo="'+id+'"]');
    const text=label=>page.getByText(label,{exact:true}).first();
    const panel=()=>q('.echo-paper header').innerText();
    const trace=i=>seat(i).locator('.echo-trace');
    const painted=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    const paper=()=>page.evaluate(()=>{
        const key=Object.keys(localStorage).find(k=>k.startsWith('haqi.echo-paper.v1.'));
        return key?JSON.parse(localStorage.getItem(key)):null;
    });
    async function tap(loc){
        await loc.waitFor();
        await page.waitForTimeout(470); // Respect the seat change and handoff guards.
        await loc.tap();
    }
    const choose=(id,i)=>tap(button(id,i));
    async function say(i,pattern){
        await painted(); // Speech updates the bubble before the other seat's suggestions.
        const talk=seat(i).locator('.echo-send').filter({hasText:pattern}).first();
        const phrase=await talk.locator('b').innerText();
        await tap(talk);
        await q('.echo-bubble:visible').filter({hasText:phrase}).waitFor();
        return phrase;
    }
    async function together(left,right){
        await page.waitForTimeout(470);
        const points=[];
        for(const [i,id] of [left,right].entries()){
            const point=await button(id,i).evaluate(node=>{
                const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
                return node.contains(document.elementFromPoint(x,y))?{x,y}:null;
            });
            assert.ok(point,'covered '+id+' at seat '+i);
            points.push({...point,id:i+1});
        }
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    async function checkLayout(){
        for(const viewport of [{width:568,height:320},{width:320,height:568},portrait]){
            await page.setViewportSize(viewport);
            await painted();
            const buttons=q('.echo-lane button:visible');
            assert.ok(await buttons.count());
            const bad=await buttons.evaluateAll(all=>all.filter(b=>{
                const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
                return b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||
                    !b.contains(document.elementFromPoint(x,y));
            }).map(b=>b.dataset.echo||b.getAttribute('aria-label')||b.innerText));
            assert.deepEqual(bad,[],JSON.stringify({viewport,bad}));
        }
    }
    async function tracks(talk){
        await button('crossTrace-0',0).waitFor();
        await together('crossTrace-2','crossTrace-1');
        await q('.echo-guide').waitFor();
        assert.equal(await q('.echo-guide td').count(),9);
        await checkLayout();
        if(talk){
            await say(1,/hear|tracks/i);
            await choose('crossReport',0);
            await painted();
            assert.equal(await q('.echo-guide .heard').count(),1);
            await choose('crossReport',1);
            await painted();
            assert.equal(await q('.echo-guide .heard').count(),2);
        }
        await together('crossFriend-2','crossFriend-0');
        await button('crossFollow',1).waitFor();
        await checkLayout();
        if(talk){
            await say(1,/makes you/i);
            await say(0,/tree|bridge|boat/i);
        }
        await choose('crossFollow',1);
        await together('crossCare-0','crossCare-1');
        await painted();
        assert.equal(await button('crossCarry').count(),0);
        if(talk){
            await say(0,/makes you/i);
            await say(1,/./);
        }
        await choose('crossCare-1',0);
        await checkLayout();
        await choose('crossCarry',1);
    }
    async function desk(){
        await tap(q('.echo-launch'));
        await choose('answers');
        await button('visitChild',1).waitFor();
    }
    async function returnToDesk(){
        await page.reload();
        await tap(text('继续旅程'));
        await q('.echo-launch:visible').or(text('先逛逛')).first().waitFor();
        if(await text('先逛逛').isVisible())await tap(text('先逛逛'));
        await desk();
    }
    const memories=[];
    async function makeMemory(n){
        await choose(n?'tracks':'quickHelp');
        await choose('joinHelp');
        await button('seeMark').waitFor();
        const finder=await button('seeMark',0).count()?0:1,guide=1-finder;
        const inspect=(a,b)=>finder?together(b,a):together(a,b);
        await inspect('seeMark','countRipples');
        await choose('skipWho',finder);
        await inspect('lookTool','lookObject');
        await choose('skipWhy',guide);
        await choose('unveil',finder);
        await button('welcome',guide).waitFor();
        const guest=(await q('.echo-paper header strong').innerText()).split(' · ')[0];
        assert.ok(Object.hasOwn(visitors,guest),guest);
        await choose('welcome',guide);
        await button('lend-glow',finder).waitFor();
        await inspect('lend-glow','tend-egg');
        await choose('discussWish',guide);
        await button('prefer-0',0).waitFor();
        const choices=await seat(0).locator('[data-echo^="prefer-"]').allInnerTexts();
        const scene=weather.findIndex(pair=>pair.every((action,i)=>choices[i]===action));
        assert.ok(scene!==-1&&!memories.some(p=>p.scene===scene),JSON.stringify({guest,choices,memories}));
        const first=n%2;
        await together('prefer-'+first,'prefer-'+first);
        await button('commitHelp',0).waitFor();
        await together('commitHelp','commitHelp');
        await button('tracks').waitFor();
        assert.ok((await panel()).includes(choices[1-first]));
        memories.push({guest,scene,choice:choices[first]});
        if(n===2)await choose('finish',finder);
    }
    const selected=(id,i)=>seat(i).locator('[data-echo="'+id+'"][aria-pressed="true"]').waitFor();
    async function uncover(first){
        const other=1-first;
        await choose('crossStart',0);
        await button('crossPeek',first).waitFor();
        if(first){
            // The same guest can try a different pair without carrying a
            // revealed clue or an approval from the previous invitation.
            await choose('crossPeek',0);
            await trace(0).waitFor();
            await choose('crossSwap',0);
            await button('crossPeek',0).waitFor();
            assert.equal(await trace(0).count(),0);
        }
        assert.equal(await trace(other).count(),0);
        await choose('crossPeek',first);
        const piece=await trace(first).innerText();
        assert.ok(memories.some(p=>p.choice===piece),piece);
        assert.equal(await trace(other).count(),0);
        await choose('crossPeek',other);
        await button('crossHide-0',first).waitFor();
        await checkLayout();
        const scout=await button('crossHide-5',0).count()?1:0,pack=1-scout;
        await choose('crossHide-0',scout);
        await q('.echo-folded').waitFor();
        await checkLayout();
        assert.equal(await button('crossHide-1',scout).count(),0);
        await choose('crossHide-2',pack);
        await button('crossShare',first).waitFor();
        assert.equal(await q('.echo-folded').count(),0);
        assert.equal(await trace(first).innerText(),'还没说');
        if(first){
            await say(pack,/notice/i);
            await choose('crossThink',scout);
            await choose('crossOffer-2',scout);
            await say(pack,/makes you/i);
            await choose('crossShare',scout);
            await say(scout,/basket/i);
            await choose('crossShare',pack);
            await say(scout,/where will/i);
        }else{
            await together('crossShare','crossShare');
            await painted();
            await checkLayout();
        }
        await choose('crossPaths',first);
        await tracks(first);
        await button('crossGuess-0',first).waitFor();
        // Coming back to ask again must keep both reports and the agreed
        // plan. Either seat can repeat the actual words after giving consent.
        const remembered=await panel();
        await choose('crossChat',other);
        await button('crossShare',first).waitFor();
        assert.equal(await button('crossThink').count(),0);
        assert.match(await panel(),/小黄鼠|小兔|小鸟/);
        await say(first,/look again/i);
        await say(other,/Go ahead/i);
        const repeated=await say(other,/^(?!.*look again).+/i);
        assert.doesNotMatch(repeated,/again|Go ahead/i);
        await choose('crossPaths',other);
        await button('crossGuess-0',first).waitFor();
        assert.equal(await panel(),remembered);
        const clues=await q('.echo-paper header strong').innerText();
        const pair=clues.split(' × ');
        assert.equal(pair.length,2,clues);
        assert.equal(new Set(pair).size,2,clues);
        assert.equal(pair[first],piece);
        assert.ok(pair.every(choice=>memories.some(p=>p.choice===choice)),clues);
        if(!first){
            await checkLayout();
            const question=await say(first,/\?/);
            const reply=await say(other,/./);
            t.diagnostic(clues+' / '+question+' '+reply);
            // A skipped guess can be changed.
            await choose('crossGuess-2',first);
            await selected('crossGuess-2',first);
            assert.equal(await button('crossOpen').count(),0);
        }else{
            // Guessing before a partner asks must leave the pace replies available.
            await choose('crossGuess-1',1);
            await selected('crossGuess-1',1);
            await together('crossHint','crossHint');
            await button('crossHint',0).waitFor({state:'hidden'});
            const question=await say(0,/How far/i);
            const reply=await say(1,/step/i);
            await say(0,/move right/i);
            await say(1,/wait|wind|go now/i);
            await checkLayout();
            t.diagnostic(clues+' / '+question+' '+reply);
            const beats=await say(0,/How many beats/);
            await say(1,/I have .* beat/);
            await say(0,/I have .* beat/);
            const sum=await say(1,/beats together!/);
            await say(0,/Who gets the star/);
            t.diagnostic(beats+' '+sum);
        }
        await choose('crossGuess-0',first);
        await selected('crossGuess-0',first);
        await choose(first?'crossGuess-2':'crossGuess-1',other);
        await button('crossOpen',first).waitFor();
        if(!first)await checkLayout();
        await choose('crossOpen',other);
        await button('crossOpen',other).waitFor({state:'hidden'});
        assert.equal(await button('crossTalk').count(),0);
        await choose('crossOpen',first);
        await choose('crossTalk',other);
        await button('crossPick-0',first).waitFor();
        const picks=await seat(first).locator('[data-echo^="crossPick-"]').allInnerTexts();
        assert.equal(picks.length,2);
        assert.notEqual(picks[0],picks[1]);
        assert.deepEqual(await seat(other).locator('[data-echo^="crossPick-"]').allInnerTexts(),picks);
        return {clues,picks};
    }
    await page.goto(new URL('/Haqi.html?assets=local',base).href);
    await tap(text('快速出发'));
    await tap(text('先逛逛'));
    await tap(q('.echo-launch'));
    await button('quickHelp').waitFor();
    assert.equal(await paper(),null);
    for(let n=0;n<3;n++)await makeMemory(n);
    await desk();
    const before=await paper();
    assert.equal(before.projects.length,3);
    // A single nod, even after sharing two guesses, never records a decision.
    const initial=await uncover(0);
    await choose('crossPick-0',0);
    await choose('crossPick-0',1);
    await choose('crossYes',1);
    await button('crossWait',1).waitFor();
    // A quick change of mind must bypass the normal double-tap guard.
    await button('crossPick-1',1).tap();
    await painted();
    assert.equal(await button('crossYes').count(),0);
    await choose('crossPick-0',1);
    await choose('crossYes',1);
    await button('crossWait',1).waitFor();
    await choose('crossExit',0);
    await button('crossStart',0).waitFor();
    assert.deepEqual(await paper(),before);

    // Reverse the order of the reveals. This time the players disagree.
    const {clues,picks}=await uncover(1);
    assert.notEqual(clues,initial.clues);
    await choose('crossCheck',1);
    await seat(1).locator('.echo-outlook').waitFor();
    assert.equal(await seat(0).locator('.echo-outlook').count(),0);
    await choose('crossCheck',0);
    await seat(0).locator('.echo-outlook').waitFor();
    assert.equal(await q('.echo-outlook').count(),2);
    const signs=await q('.echo-outlook span').allInnerTexts();
    await checkLayout();
    await say(0,/what if we wait/i);
    const warning=await say(1,/^[^?]+[.!]/);
    await say(0,/./);
    t.diagnostic(signs.join(' / ')+' → '+warning);
    assert.equal(await button('crossYes').count(),0);
    await choose('crossPick-0',0);
    await choose('crossPick-1',1);
    await selected('crossPick-1',1);
    assert.equal(await button('crossYes').count(),0);
    await checkLayout();
    const why=await say(0,/Why/i);
    await checkLayout();
    const reason=await say(1,/./);
    assert.equal(await button('crossYes').count(),0);
    t.diagnostic(clues+' / '+why+' '+reason);
    await choose('crossPick-1',0);
    await choose('crossYes',0);
    await button('crossWait',0).waitFor();
    // The second player retracts their explanation. Even a simultaneous
    // vote cannot retain those words or turn the first nod into a promise.
    await checkLayout();
    await together('crossPick-0','crossForget');
    await button('crossForget',1).waitFor({state:'hidden'});
    assert.equal(await button('crossYes').count(),2);
    assert.deepEqual(await paper(),before);
    await say(0,/Why/i);
    assert.equal(await say(1,/./),reason);
    await choose('crossYes',0);
    await button('crossWait',0).waitFor();
    // Changing to a new agreement invalidates the first approval.
    await choose('crossPick-0',1);
    await selected('crossPick-0',1);
    assert.equal(await button('crossYes').count(),0);
    await choose('crossPick-0',0);
    await button('crossYes',0).waitFor();
    assert.equal(await button('crossYes').count(),2);
    await choose('crossYes',1);
    await button('crossWait',1).waitFor();
    // One player's veto and the other player's final tap land simultaneously.
    await together('crossYes','crossWait');
    await button('crossYes',1).waitFor();
    assert.equal(await button('crossYes').count(),2);
    assert.deepEqual(await paper(),before);
    await choose('crossYes',0);
    await button('crossWait',0).waitFor();
    assert.deepEqual(await paper(),before);
    await choose('crossYes',1);
    await button('finish').first().waitFor();
    const promised=await panel();
    assert.ok(promised.includes('下次')&&promised.includes(picks[1]),promised);
    const pending=await paper();
    assert.deepEqual(pending,{...before,crosses:pending.crosses});
    assert.equal(pending.crosses.length,1);
    const [kept]=pending.crosses;
    assert.equal(kept.done,false);
    assert.equal(kept.care.plan,1);
    assert.equal(kept.first,0);
    assert.equal(kept.why[0],null);
    assert.equal(kept.why[1].pick,1);
    assert.ok([0,1].includes(kept.wait));
    assert.deepEqual(kept.from,clues.split(' × ').map(choice=>visitors[memories.find(p=>p.choice===choice).guest]));
    await say(0,/come back/i);
    await say(1,/tomorrow/i);
    assert.deepEqual(await paper(),pending);

    await returnToDesk();
    await choose('crossReturn');
    await button('crossCall',1).waitFor();
    const callback=await panel();
    assert.ok(callback.includes(picks[1]),callback);
    const jobs=await button('crossCall').allInnerTexts();
    assert.equal(new Set(jobs).size,2);
    assert.ok(!jobs.includes('我来叫它'));
    t.diagnostic(callback+' / '+jobs.join(' + '));
    const roles=await q('.echo-lane > b').allInnerTexts();
    assert.ok(roles[0].includes('我来搭手')&&roles[1].includes('我来帮它'));
    assert.equal(await button('crossEcho',1).count(),0);
    await choose('crossHeart',0);
    await button('crossMind-0',0).waitFor();
    await checkLayout();
    assert.equal(await button('crossMind-0',1).count(),0);
    await choose('crossMind-0',0);
    await choose('crossHeartEdit',0);
    await choose('crossMind-1',0);
    await choose('crossTell',1);
    assert.equal(await seat(0).locator('.echo-reason span').innerText(),reason);
    await choose('crossHeartBack',0);
    await choose('crossExit',0);
    await choose('crossReturn',1);
    await say(0,/Remember why/i);
    await choose('crossEcho',0);
    assert.equal(await seat(0).locator('.echo-reason span').innerText(),reason);
    // The saved reason may be the same as an offered task, use exact text.
    assert.equal(await say(1,/./),reason);
    await say(0,/I remember!/i);
    await say(0,/What changed/i);
    await say(1,/Can you/i);
    await say(0,/on it!/i);
    assert.deepEqual(await paper(),pending);
    await checkLayout();
    await choose('crossCall',0);
    await button('crossCall',0).waitFor({state:'hidden'});
    assert.deepEqual(await paper(),pending);
    await choose('crossExit',0);
    await choose('crossReturn');
    await button('crossCall',0).waitFor();
    assert.equal(await button('crossCall').count(),2);
    await choose('crossCall',1);
    await button('crossCall',1).waitFor({state:'hidden'});
    assert.deepEqual(await paper(),pending);
    await choose('crossCall',0);
    await button('finish').first().waitFor();
    assert.match(await panel(),/两件都做到啦/);
    assert.equal(await seat(1).locator('.echo-reason span').innerText(),reason);
    assert.equal(await seat(0).locator('.echo-reason').count(),0);
    const done=await paper();
    assert.deepEqual(done,{...pending,crosses:[{...kept,done:true}]});
    t.diagnostic(picks[0]+' → '+picks[1]+' / '+await panel());
    await choose('crossExit',0);
    await button('crossStart',0).waitFor();
    assert.equal(await button('crossReturn').count(),0);
    await choose('crossStart',0);
    await button('crossPeek',0).waitFor();
    assert.equal(await button('crossPeek').count(),2);
    await together('crossPeek','crossPeek');
    await button('crossHide-1',1).waitFor();
    await together('crossHide-1','crossHide-0');
    await choose('crossPaths',0);
    await tracks(false);
    await button('crossGuess-0',1).waitFor();
    assert.notEqual(await q('.echo-paper header strong').innerText(),clues);
    assert.deepEqual(await paper(),done);
    assert.deepEqual(errors,[]);
});
