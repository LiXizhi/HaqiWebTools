// Run against a local Haqi.html with HAQI_ECHO_URL and HAQI_PLAYWRIGHT.
// Decisions come from the visible clues and buttons. Storage is read only
// to check what the two taps persisted across a real page reload.
import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
import path from 'node:path';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const {HAQI_ECHO_URL,HAQI_PLAYWRIGHT,HAQI_BROWSER_PATH}=process.env;
const narrow={width:320,height:568},wide={width:568,height:320},portrait={width:390,height:844};
const situations=[
    {scene:'fog',id:'wFog',choices:['照亮小路','找小猫'],done:['小路亮了','找到小猫啦']},
    {scene:'rain',id:'wRain',choices:['给兔撑伞','放纸船'],done:['小兔有伞了','纸船漂走啦']},
    {scene:'heat',id:'wHeat',choices:['浇小苗','给鸟喝水'],done:['小苗挺起来了','小鸟喝到水了']}
];

test('a new guest pair can ask why, change their minds and return for the other wish without any mail',{
    skip:!HAQI_ECHO_URL||!HAQI_PLAYWRIGHT,timeout:185000
},async t=>{
    const base=new URL(HAQI_ECHO_URL);
    assert.ok(['localhost','127.0.0.1'].includes(base.hostname));
    const {chromium}=createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking'],
        ...(HAQI_BROWSER_PATH?{executablePath:HAQI_BROWSER_PATH}:{channel:'msedge'})});
    t.after(()=>browser.close());
    const context=await browser.newContext({viewport:narrow,hasTouch:true,reducedMotion:'reduce',
        locale:'zh-CN',serviceWorkers:'block'});
    await context.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
    const page=await context.newPage(),errors=[];
    page.setDefaultTimeout(17000);
    page.on('pageerror',e=>errors.push(e.message));
    const cdp=await context.newCDPSession(page);
    const q=selector=>page.locator(selector);
    const seat=i=>q('.echo-lane[data-seat="'+i+'"]');
    const button=(id,i)=>(i===undefined?page:seat(i)).locator('[data-echo="'+id+'"]');
    const text=label=>page.getByText(label,{exact:true}).first();
    const title=q('.echo-paper header strong');
    const panel=()=>q('.echo-paper').innerText();
    const paper=()=>page.evaluate(()=>{
        const key=Object.keys(localStorage).find(k=>k.startsWith('haqi.echo-paper.v1.'));
        return key?JSON.parse(localStorage.getItem(key)):null;
    });
    async function tap(loc){
        await loc.waitFor();
        await page.waitForTimeout(485); // ordinary taps respect the handoff and seat-switch guards
        await loc.tap();
    }
    const choose=(id,i)=>tap(button(id,i));
    async function say(i,id){
        const line=echoPhrase(id,'en').text;
        await tap(seat(i).locator('.echo-send').filter({hasText:line}));
        await q('.echo-bubble:visible').filter({hasText:line}).waitFor();
    }
    async function enter(){
        await tap(q('.echo-launch'));
        await button('quickHelp').waitFor();
    }
    async function together(left,right){
        await page.waitForTimeout(485);
        const points=[];
        for(const [i,id] of [left,right].entries()){
            const point=await button(id,i).evaluate(b=>{
                const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
                return b.contains(document.elementFromPoint(x,y))?{x,y}:null;
            });
            assert.ok(point,'covered button '+id+' at seat '+i);
            points.push({...point,id:i+1});
        }
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    async function checkLayout(){
        for(const viewport of [wide,narrow,portrait]){
            await page.setViewportSize(viewport);
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
            const bad=await q('.echo-lane button:visible').evaluateAll(buttons=>buttons.filter(b=>{
                const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
                return b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||
                    !b.contains(document.elementFromPoint(x,y));
            }).map(b=>b.dataset.echo||b.getAttribute('aria-label')||b.innerText));
            assert.deepEqual(bad,[],JSON.stringify({viewport,bad}));
            const tops=await button('prefer-0').evaluateAll(rows=>rows.map(b=>b.getBoundingClientRect().top));
            assert.equal(tops.length,2);
            assert.ok(Math.abs(tops[0]-tops[1])<=1,JSON.stringify({viewport,tops}));
        }
    }
    async function solve(who){
        await together(who?'seeMark':'lookTool',who?'countRipples':'lookObject');
        const chooser=who?1:0;
        const cards=seat(chooser).locator(who?'[data-echo^="predict-"]':'[data-echo^="purpose-"]');
        await cards.first().waitFor();
        const left=await seat(0).locator('.echo-trace').innerText();
        const right=await seat(1).locator('.echo-trace').innerText();
        const clue=who?left:{胶带:'修补',彩带:'装饰',包裹:'送回'}[left];
        const match=cards.filter({hasText:clue}).filter({hasText:right});
        assert.equal(await match.count(),1);
        const chosen=await match.getAttribute('data-echo');
        await tap(match);
        await choose(who?'checkWho':'checkWhy',1-chooser);
        return chosen;
    }
    async function votes(left,right){
        for(const [i,v] of [left,right].entries()){
            await seat(i).locator('[data-echo="prefer-'+v+'"][aria-pressed="true"]').waitFor();
            assert.equal(await button('prefer-'+(1-v),i).getAttribute('aria-pressed'),'false');
        }
        assert.equal(await button('commitHelp').count(),left===right?2:0);
        assert.equal(await button('waitHelp').count(),0);
    }

    await page.goto(new URL('/Haqi.html?assets=local',base).href);
    await tap(text('快速出发'));
    await tap(text('先逛逛'));
    await enter();
    assert.equal(await paper(),null);
    assert.equal(await button('answers').count(),0);
    await choose('quickHelp');
    await button('joinHelp',1).waitFor();
    assert.equal(await button('joinHelp',0).count(),0);
    await say(1,'maybeNext');
    await choose('decline',1);
    await enter();
    assert.equal(await paper(),null);
    await choose('quickHelp');
    await say(0,'cWho');
    await say(1,'aYes');
    assert.equal(await button('seeMark').count(),0);
    await choose('joinHelp',1);
    await button('seeMark',0).waitFor();
    const who=await solve(true);
    await button('lookTool',0).waitFor();
    const why=await solve(false);
    await button('unveil',0).waitFor();
    assert.equal(await paper(),null);
    await choose('unveil',0);
    await button('welcome',1).waitFor();
    const found=await paper();
    assert.equal(found.projects,undefined);
    assert.equal(found.answers,undefined);
    assert.equal(found.endings,undefined);
    const {key,object,tool}=found.clueBook[0];
    assert.equal(who,'predict-'+key);
    assert.equal(why,'purpose-'+tool+'-'+object);
    await choose('welcome',1);
    await button('lend-glow',0).waitFor();
    await together('lend-glow','tend-bud');
    await choose('discussWish',0);
    await button('prefer-0',0).waitFor();
    const firstChoice=await button('prefer-0',0).innerText();
    const story=situations.find(x=>x.choices[0]===firstChoice);
    assert.ok(story,firstChoice);
    const {scene,id,choices,done}=story;
    assert.equal(await button('prefer-1',1).innerText(),choices[1]);
    await say(0,'wFirst');
    await choose('prefer-0',1);
    await say(1,id+'0Pick');
    await checkLayout();
    await choose('prefer-1',0);
    await votes(1,0);
    await say(0,id+'1Pick');
    await say(0,id+'0Why');
    await checkLayout();
    await say(1,id+'0A');
    await say(1,id+'1Why');
    await say(0,id+'1B');
    await say(1,'wOkay');
    await votes(1,0);
    assert.deepEqual(await paper(),found);
    await tap(q('.echo-paper .close-button'));
    await tap(q('.echo-launch'));
    await button('take').waitFor();
    assert.equal(await q('.echo-lane,.echo-bubble:visible').count(),0);
    await choose('take');
    await votes(1,0);

    // Change the first voter's mind immediately after that same seat nodded.
    await choose('prefer-1',1);
    await votes(1,1);
    await choose('commitHelp',0);
    await button('waitHelp',0).waitFor();
    await button('prefer-0',0).tap();
    await votes(0,1);
    // Two fingers land together. A change must beat the last approval.
    await choose('prefer-0',1);
    await votes(0,0);
    await choose('commitHelp',1);
    await button('waitHelp',1).waitFor();
    await together('commitHelp','prefer-1');
    await votes(0,1);
    assert.deepEqual(await paper(),found);
    await choose('reviseHelp',0);
    await button('lend-wind',0).waitFor();
    await together('lend-wind','tend-egg');
    await choose('discussWish',1);
    await button('prefer-0',0).waitFor();
    assert.equal(await button('prefer-0',0).innerText(),choices[0]);
    assert.equal(await q('[data-echo^="prefer-"][aria-pressed="true"]').count(),0);
    await together('prefer-1','prefer-1');
    await votes(1,1);
    await checkLayout();
    await together('commitHelp','commitHelp');
    await button('tracks',1).waitFor();
    assert.match(await title.innerText(),/蓝脑袋/);
    const outcome=await panel();
    assert.ok(outcome.includes(done[1])&&outcome.includes(choices[0]),outcome);
    const saved=await paper();
    assert.deepEqual(saved,{...found,projects:[{key,place:'spring',object,tool,leader:0,power:'wind',target:'egg',scene,first:1}]});
    await say(1,'wTomorrow');
    await say(0,'wPromise');
    assert.deepEqual(await paper(),saved);

    await page.reload();
    await tap(text('继续旅程'));
    await q('.echo-launch:visible').or(text('先逛逛')).first().waitFor();
    if(await text('先逛逛').isVisible())await tap(text('先逛逛'));
    await enter();
    assert.equal(await button('meet').count(),0);
    await choose('answers');
    assert.equal(await title.innerText(),'我们帮过的伙伴');
    await choose('visitChild',1);
    await button('callChild',0).waitFor();
    assert.ok((await panel()).includes(choices[1]));
    await choose('callChild',1);
    await say(1,'wRemember');
    await say(0,id+'0Pick');
    assert.equal(await button('replayThanks').count(),0);
    await choose('callChild',0);
    await button('replayThanks',0).waitFor();
    const thanks=await panel();
    assert.ok(thanks.includes('蓝羽毛')&&thanks.includes(done[0]),thanks);
    await say(1,'wNow');
    await choose('finish',1);
    await enter();
    await choose('answers');
    assert.equal(await title.innerText(),'我们帮过的伙伴');
    await choose('finish',0);
    await enter();
    await choose('side');
    await choose('accept');
    await choose('touch');
    await choose('touch');
    await button('look').waitFor();
    assert.equal(await button('prefer-0').count(),0);
    assert.deepEqual(await paper(),saved);
    assert.deepEqual(errors,[]);
});
