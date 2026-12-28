// Opt in with HAQI_ECHO_URL and HAQI_PLAYWRIGHT. No injected progress,
// clock overrides or private game calls. Revisit by the controls on the desk.
import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
import path from 'node:path';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const {HAQI_ECHO_URL,HAQI_PLAYWRIGHT,HAQI_BROWSER_PATH}=process.env;
const portrait={width:390,height:844};
const firstWishes={
    Fog:['照亮小路','找小猫'],
    Rain:['给兔撑伞','放纸船'],
    Heat:['浇小苗','给鸟喝水']
};
const memories={Fog:['Path','Kitten'],Rain:['Bunny','Boat'],Heat:['Plant','Bird']};
const newClues={Path:'一座桥',Kitten:'毛线',Bunny:'大叶子',Boat:'小船',Plant:'大树',Bird:'泉水'};
const followUps={
    Path:['龟','鸭'],Kitten:['围巾','线球'],Bunny:['信','鼠'],Boat:['蚂蚁','草莓'],
    Plant:['秋千','鸟窝'],Bird:['水池','花']
};
const guests=['背灯蜗牛','月光飞蛾','荷叶鼓手','顶球海豹','送信青鸟','花帽刺猬'];

test('the fourth story grows from an earlier decision and a returning friend keeps both promises',{
    skip:!HAQI_ECHO_URL||!HAQI_PLAYWRIGHT,timeout:260000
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
    const title=()=>q('.echo-paper header strong').innerText();
    const panel=()=>q('.echo-paper header').innerText();
    const trace=i=>seat(i).locator('.echo-trace').innerText();
    const choices=i=>seat(i).locator('[data-echo^="prefer-"]').allInnerTexts();
    const line=id=>echoPhrase(id,'en').text;
    const speech=(i,id)=>seat(i).locator('.echo-send').filter({hasText:line(id)});
    const paper=()=>page.evaluate(()=>{
        const key=Object.keys(localStorage).find(k=>k.startsWith('haqi.echo-paper.v1.'));
        return key?JSON.parse(localStorage.getItem(key)):null;
    });
    async function tap(loc){
        await loc.waitFor();
        await page.waitForTimeout(470); // Respect the handoff and seat-change cooldowns.
        await loc.tap();
    }
    const choose=(id,i)=>tap(button(id,i));
    async function say(i,id){
        await tap(speech(i,id));
        await q('.echo-bubble:visible').filter({hasText:line(id)}).waitFor();
    }
    async function both(a,b){
        await page.waitForTimeout(470);
        const points=[];
        for(const [i,id] of [a,b].entries()){
            const point=await button(id,i).evaluate(node=>{
                const r=node.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
                return node.contains(document.elementFromPoint(x,y))?{x,y}:null;
            });
            assert.ok(point,'unreachable '+id+' at seat '+i);
            points.push({...point,id:i+1});
        }
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    async function checkLayout(){
        for(const viewport of [{width:568,height:320},{width:320,height:568},portrait]){
            await page.setViewportSize(viewport);
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
            const bad=await q('.echo-lane button:visible').evaluateAll(buttons=>buttons.filter(b=>{
                const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
                return b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||
                    !b.contains(document.elementFromPoint(x,y));
            }).map(b=>b.dataset.echo||b.getAttribute('aria-label')||b.innerText));
            assert.deepEqual(bad,[],JSON.stringify({viewport,bad}));
        }
    }
    async function enter(){
        await tap(q('.echo-launch'));
        await button('quickHelp').waitFor();
    }
    async function startFromDesk(){
        await page.reload();
        await tap(text('继续旅程'));
        await q('.echo-launch:visible').or(text('先逛逛')).first().waitFor();
        if(await text('先逛逛').isVisible())await tap(text('先逛逛'));
        await enter();
        await choose('answers');
        await choose('visitChild',1);
        await button('callChild',0).waitFor();
    }
    async function checkPlan(plan){
        const head=await panel();
        assert.ok(head.includes(plan.guest)&&head.includes(plan.picks[plan.first]),head);
        assert.equal(await trace(plan.finder),plan.power);
        assert.equal(await trace(1-plan.finder),plan.target);
        assert.equal(await button('callChild').count(),2);
    }
    async function fulfill(plan){
        await checkPlan(plan);
        const other=1-plan.finder,later=1-plan.first;
        await choose('callChild',other);
        await say(other,'wRemember');
        await say(plan.finder,'w'+plan.story+later+'Pick');
        assert.equal(await button('replayThanks').count(),0);
        await choose('callChild',plan.finder);
        await button('replayThanks').waitFor();
        const head=await panel();
        const subject=(followUps[plan.story]||{Fog:['小路','小猫'],Rain:['小兔','纸船'],Heat:['小苗','小鸟']}[plan.story])[later];
        assert.ok(head.includes(subject),head);
        const saved=await paper();
        await say(plan.finder,'kNext');
        await say(other,'kMeet');
        assert.deepEqual(await paper(),saved);
        if(firstWishes[plan.story]){
            await choose('resumeStory',other);
            await button('lookBack',other).waitFor();
            await both(...(other?['lookAhead','lookBack']:['lookBack','lookAhead']));
            await button('lookAhead').waitFor({state:'hidden'});
            assert.ok((await panel()).includes(plan.picks[plan.first]));
            await choose('cancelHelp',other);
            await button('replayThanks').waitFor();
            assert.deepEqual(await paper(),saved);
        }
        await choose('finish',other);
    }
    const history=[];
    async function visit(n){
        if(n===1||n===5){
            await enter();
            await choose('quickHelp');
        }else await choose('tracks');
        await choose('joinHelp');
        await button('seeMark').waitFor();
        const finder=await button('seeMark',0).count()?0:1,guide=1-finder;
        const inspect=(a,b)=>finder?both(b,a):both(a,b);
        await inspect('seeMark','countRipples');
        await choose('skipWho',finder);
        await inspect('lookTool','lookObject');
        await choose('skipWhy',guide);
        await choose('unveil',finder);
        await button('welcome',guide).waitFor();
        // The subtitle can mention a *different* friend who sent the memory.
        const head=await title(),guest=guests.find(name=>head.includes(name));
        assert.ok(guest,head);
        const previous=history.find(p=>p.guest===guest);
        assert.equal(!!previous,n===7);
        await choose('welcome',guide);
        await button('lend-glow',finder).waitFor();
        const before=await paper();
        let remembered;
        if(n===4){
            const sender=await title();
            await checkLayout();
            await choose('lookBack',finder);
            await button('lookBack').waitFor({state:'hidden'});
            assert.equal(await seat(guide).locator('.echo-trace').count(),0);
            const hint=await panel();
            await choose('lookAhead',guide);
            await checkLayout();
            const lines=await seat(finder).locator('.echo-send b').allInnerTexts();
            const original=history.find(p=>lines.includes(line('k'+memories[p.story][p.first]+'Ask')));
            assert.ok(original,JSON.stringify({lines,history}));
            assert.ok(sender.includes(original.guest),sender);
            assert.ok(hint.includes(original.picks[original.first]),hint);
            remembered=memories[original.story][original.first];
            assert.equal(await trace(finder),original.picks[original.first]);
            assert.equal(await trace(guide),newClues[remembered]);
            t.diagnostic(sender+' / '+await trace(finder)+' → '+await trace(guide));
            await say(finder,'k'+remembered+'Ask');
            await say(guide,'k'+remembered+'Then');
            await say(finder,'kWhy');
            await checkLayout();
            await say(guide,'k'+remembered+'B');
            await say(finder,'k'+remembered+'Now');
            assert.deepEqual(await paper(),before);
        }
        // A different combination makes a visitor's two plans distinguishable
        // even before the second player calls the grown child.
        const power=previous?'清风':'微光',target=previous?'花苞':'蛋';
        await inspect(previous?'lend-wind':'lend-glow',previous?'tend-bud':'tend-egg');
        await choose('discussWish',guide);
        await button('prefer-0',finder).waitFor();
        const picks=await choices(finder);
        assert.deepEqual(await choices(guide),picks);
        assert.equal(picks.length,2);
        const story=Object.keys({...firstWishes,...followUps}).find(k=>
            (firstWishes[k]||followUps[k]).every((name,i)=>picks[i].includes(name)));
        assert.ok(story,picks.join(','));
        if(n<4)assert.ok(firstWishes[story]&&!history.some(p=>p.story===story));
        const first=n%2,prefer='prefer-'+first;
        if(n===4){
            assert.equal(story,remembered);
            await inspect('prefer-'+(1-first),prefer);
            await checkLayout();
            assert.equal(await button('commitHelp').count(),0);
            await say(finder,'w'+story+first+'Why');
            await say(guide,'w'+story+first+'A');
            await say(finder,'wOkay');
            assert.equal(await button('commitHelp').count(),0);
            await choose(prefer,finder);
        }else await both(prefer,prefer);
        await button('commitHelp',0).waitFor();
        assert.deepEqual(await paper(),before);
        await both('commitHelp','commitHelp');
        await button('tracks').waitFor();
        const outcome=await panel();
        assert.ok(outcome.includes(picks[1-first]),outcome);
        const plan={guest,finder,power,target,picks,story,first};
        history.push(plan);
        if(n===4||n===7){
            await choose('finish',finder);
            await startFromDesk();
            if(previous){
                await checkPlan(plan);
                await checkLayout();
                await choose('callChild',1-finder);
                await choose('earlierPlan');
                await button('callChild',1-finder).waitFor();
                t.diagnostic(guest+' / '+picks[first]+' → '+previous.picks[previous.first]);
            }
            await fulfill(previous||plan);
        }
    }
    await page.goto(new URL('/Haqi.html?assets=local',base).href);
    await tap(text('快速出发'));
    await tap(text('先逛逛'));
    assert.equal(await paper(),null);
    for(let n=1;n<=7;n++)await visit(n);
    assert.deepEqual(errors,[]);
});
