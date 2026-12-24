// Opt in via HAQI_ECHO_URL and HAQI_PLAYWRIGHT. The private draft, first find
// and replay all come from taps in one local guest page. Only the tab's day
// changes. Storage reads verify what survived a reload, never steer a choice.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const {HAQI_PLAYWRIGHT,HAQI_BROWSER_PATH,HAQI_ECHO_URL}=process.env;

test('a guest pair can uncover a visitor, revise their plan and call their friend back after a reload',{
    skip:!HAQI_PLAYWRIGHT||!HAQI_ECHO_URL,timeout:340000
},async t=>{
    const base=new URL(HAQI_ECHO_URL);
    assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
    const {chromium}=createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking'],
        ...(HAQI_BROWSER_PATH?{executablePath:HAQI_BROWSER_PATH}:{channel:'msedge'})});
    t.after(()=>browser.close());
    const portrait={width:390,height:844},landscape={width:568,height:320};
    const context=await browser.newContext({viewport:portrait,hasTouch:true,reducedMotion:'reduce',locale:'zh-CN',
        timezoneId:'UTC',serviceWorkers:'block'});
    await context.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
    const day=n=>context.clock.setSystemTime(new Date(Date.UTC(2028,1,n,12)));
    await day(27);
    const page=await context.newPage(),errors=[];
    page.setDefaultTimeout(24000);
    page.on('pageerror',e=>errors.push(e.message));
    const q=selector=>page.locator(selector);
    const seat=i=>q('.echo-lane[data-seat="'+i+'"]');
    const button=(id,i)=>(i===undefined?page:seat(i)).locator('[data-echo="'+id+'"]');
    const text=value=>page.getByText(value,{exact:true}).first();
    const panel=()=>q('.echo-paper').innerText();
    const paper=()=>page.evaluate(()=>{
        const key=Object.keys(localStorage).find(k=>k.startsWith('haqi.echo-paper.v1.'));
        return key?JSON.parse(localStorage.getItem(key)):null;
    });
    async function tap(loc){
        await loc.waitFor();
        await page.waitForTimeout(515); // expire the handoff guard
        await loc.tap();
    }
    async function act(...ids){
        for(const id of ids)await tap(button(id));
    }
    async function say(i,id){
        const line=echoPhrase(id).en;
        await tap(seat(i).locator('.echo-send').filter({hasText:line}));
        await q('.echo-bubble').filter({hasText:line}).waitFor();
    }
    async function enter(){
        await tap(q('.echo-launch'));
        await button('invite').waitFor();
    }
    async function reload(){
        await page.reload();
        await tap(text('继续旅程'));
        await q('.echo-launch:visible').or(text('先逛逛')).first().waitFor();
        if(await text('先逛逛').isVisible())await tap(text('先逛逛'));
        await enter();
    }
    async function sealed(){
        assert.doesNotMatch(await panel(),/有你陪我|you were there|没想到|一起做到|藏好啦/i);
        assert.equal(await q('[data-echo^="part-"],[data-echo^="why-"],[data-echo="keepPin"],.echo-answer-letter').count(),0);
    }
    async function release(){
        await act('readOn','starPath','joinAnswer','go-bells','untie','steady','launchAnswer');
        await button('tracks',1).waitFor();
        assert.match(await panel(),/星星风筝/);
    }
    async function together(left,right){
        await page.waitForTimeout(520);
        const points=await page.waitForFunction(ids=>{
            const hits=[];
            for(const [id,name] of ids.entries()){
                const attribute=name.startsWith('say:')?'data-stop-help':'data-echo';
                const b=document.querySelector('.echo-lane[data-seat="'+id+'"] ['+attribute+'="'+name+'"]');
                if(!b)return false;
                const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
                if(!b.contains(document.elementFromPoint(x,y)))return false;
                hits.push({id,x,y});
            }
            return hits;
        },[left,right]);
        const cdp=await context.newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await points.jsonValue()});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await points.dispose();
        await cdp.detach();
    }
    async function checkCards(cards){
        await cards.first().waitFor();
        assert.equal(await cards.count(),4);
        for(const size of [landscape,{width:320,height:568},portrait]){
            await page.setViewportSize(size);
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
            const cropped=await cards.evaluateAll(rows=>rows.filter(b=>{
                const r=b.getBoundingClientRect();
                return b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||
                    !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
            }).map(b=>b.innerText));
            assert.deepEqual(cropped,[],JSON.stringify({size,cropped}));
            if(size.width===320){
                // Bounding boxes alone miss a solitary 圈 on the second line.
                const split=await cards.evaluateAll(rows=>rows.filter(b=>{
                    if(!b.dataset.echo.startsWith('predict-'))return false;
                    const text=b.firstChild,range=document.createRange(),lines=[];
                    for(let i=0;i<text.length;i++){
                        if(!text.data[i].trim())continue;
                        range.setStart(text,i);
                        range.setEnd(text,i+1);
                        lines.push(Math.round(range.getBoundingClientRect().top));
                    }
                    return lines.length!==6||lines[0]!==lines[1]||lines[1]===lines[2]||lines.slice(2).some(y=>y!==lines[2]);
                }).map(b=>b.innerText));
                assert.deepEqual(split,[],JSON.stringify({size,split}));
            }
        }
    }
    async function investigate(finder,who){
        const helper=1-finder,quiet=finder===1,chooser=who?helper:finder,checker=1-chooser;
        const first=who?'seeMark':'lookTool',second=who?'countRipples':'lookObject';
        const check=who?'checkWho':'checkWhy',skip=who?'skipWho':'skipWhy';
        const cards=seat(chooser).locator(who?'[data-echo^="predict-"]':'[data-echo^="purpose-"]');
        await button(first,finder).waitFor();
        await button(second,helper).waitFor();
        assert.equal(await q('.echo-trace').count(),0);
        assert.equal(await cards.count(),0);
        assert.equal(await button('unveil').count(),0);
        const trace=i=>seat(i).locator('.echo-trace');
        if(quiet){
            await together(second,first);
        }else{
            await say(helper,who?'cMark':'cCarrying');
            await tap(button(first,finder));
            await trace(finder).waitFor();
            assert.equal(await trace(helper).count(),0);
            assert.equal(await cards.count(),0);
            const reply={星星:'cStar',月牙:'cMoon',爱心:'cHeart',胶带:'cTape',彩带:'cRibbon',包裹:'cParcel'};
            await say(finder,reply[await trace(finder).innerText()]);
            await say(finder,who?'cCount':'cFor');
            await tap(button(second,helper));
            const answer={'1圈':'cOne','2圈':'cTwo','3圈':'cThree',叶船:'cBoat',风筝:'pFoundKite',风铃:'cBell'};
            await say(helper,answer[await trace(helper).innerText()]);
        }
        await cards.first().waitFor();
        const a=await trace(finder).innerText(),b=await trace(helper).innerText();
        const hint=who?a:{胶带:'修补',彩带:'装饰',包裹:'送回'}[a];
        // Only the two visible observations together should identify one card.
        const pair=cards.filter({hasText:hint}),solution=pair.filter({hasText:b});
        assert.equal(await pair.count(),2);
        assert.equal(await cards.filter({hasText:b}).count(),2);
        assert.equal(await solution.count(),1);
        assert.equal(await button(check).count(),0);
        if(quiet){
            assert.equal(await q('.echo-bubble:visible').count(),0);
            await tap(button(skip,checker));
            return;
        }
        await checkCards(cards);
        const wrong=pair.filter({hasNotText:b});
        await tap(wrong);
        await button(check,checker).waitFor();
        assert.equal(await wrong.getAttribute('aria-pressed'),'true');
        assert.equal(await button(check,chooser).count(),0);
        await tap(button(check,checker));
        await q('.echo-paper header').filter({hasText:who?'水纹对不上':'物件对不上'}).waitFor();
        assert.equal(await button('unveil').count(),0);
        assert.equal(await trace(finder).innerText(),a);
        assert.equal(await trace(helper).innerText(),b);
        await say(helper,'cWrong');
        await tap(solution);
        await button(check,checker).waitFor();
        assert.equal(await solution.getAttribute('aria-pressed'),'true');
        assert.equal(await wrong.getAttribute('aria-pressed'),'false');
        const choice=await solution.getAttribute('data-echo');
        await tap(button(check,checker));
        return choice;
    }
    async function help(finder,found,place){
        const helper=1-finder;
        await button('lend-wind',finder).waitFor();
        await button('tend-egg',helper).waitFor();
        assert.equal(await button('lend-glow',helper).count(),0);
        assert.equal(await button('tend-bud',finder).count(),0);
        assert.equal(await button('commitHelp').count(),0);
        const agree=async()=>{
            await tap(button('discussWish',finder));
            await together('prefer-0','prefer-0');
            await button('commitHelp',finder).waitFor();
        };
        if(finder===0){
            await say(finder,'hWho');
            await say(helper,'hHow');
            await tap(button('lend-wind',finder));
            await say(finder,'hWind');
            assert.equal(await button('commitHelp').count(),0);
            await tap(button('tend-egg',helper));
            await agree();
            // Both fingers land before either button is released. A stop must win from either side.
            for(const [first,stop] of [[helper,'waitHelp'],[finder,'say:hWait'],[helper,'reviseHelp']]){
                await tap(button('commitHelp',first));
                await button('waitHelp',first).waitFor();
                if(first===0)await together(stop,'commitHelp');
                else await together('commitHelp',stop);
                if(stop==='reviseHelp'){
                    await agree();
                }
                await button('commitHelp',first).waitFor();
                assert.equal(await button('commitHelp').count(),2);
                assert.equal(await button('waitHelp').count(),0);
                if(stop==='say:hWait')await q('.echo-bubble').filter({hasText:echoPhrase('hWait').en}).waitFor();
                assert.deepEqual(await paper(),found);
            }
            await tap(button('commitHelp',finder));
            await button('waitHelp',finder).waitFor();
            assert.equal(await button('commitHelp',finder).count(),0);
            await say(helper,'hInstead');
            await button('commitHelp',finder).waitFor();
            assert.equal(await button('waitHelp').count(),0);
            await say(finder,'hChange');
            await tap(button('reviseHelp',finder));
            await tap(button('lend-glow',finder));
            await say(finder,'hLight');
            await say(helper,'hLike');
            await say(finder,'hReady');
            await say(helper,'hTogether');
            await agree();
            assert.equal(await button('commitHelp').count(),2);
            assert.equal(await button('prefer-0',finder).getAttribute('aria-pressed'),'true');
            assert.equal(await button('prefer-1',finder).getAttribute('aria-pressed'),'false');
            assert.equal(await button('prefer-0',helper).getAttribute('aria-pressed'),'true');
            await tap(button('commitHelp',helper));
            await button('waitHelp',helper).waitFor();
            assert.deepEqual(await paper(),found);
            await tap(button('commitHelp',finder));
        }else{
            await together('tend-bud','lend-wind');
            await agree();
            await button('commitHelp',helper).waitFor();
            assert.equal(await q('.echo-bubble:visible').count(),0);
            assert.deepEqual(await paper(),found);
            await together('commitHelp','commitHelp');
        }
        await q('.echo-paper[data-phase="answerHelped"]').waitFor();
        await button('tracks',helper).waitFor();
        assert.equal(await button('welcome').count(),0);
        assert.match(await panel(),finder?/蒲公英/:/萤火虫/);
        const {tool,object,key}=found.clueBook[0];
        const project={key,place,tool,object,leader:finder,power:finder?'wind':'glow',target:finder?'bud':'egg'};
        const saved=await paper();
        assert.ok(['fog','rain','heat'].includes(saved.projects[0].scene));
        assert.deepEqual(saved,{...found,projects:[{...project,scene:saved.projects[0].scene,first:0},...(found.projects||[])]});
        return saved;
    }
    async function visitAgain(saved){
        await tap(button('visitChild',1));
        await button('callChild',0).waitFor();
        await button('callChild',1).waitFor();
        assert.equal(await button('olderChild').count(),0);
        await say(0,'hWhich');
        await say(1,'hSavedEgg');
        await say(1,'hPower');
        await say(0,'hUsedLight');
        await tap(button('callChild',0));
        await say(0,'hCall');
        assert.equal(await button('callChild',0).count(),0);
        assert.equal(await button('replayThanks').count(),0);
        await say(1,'hHere');
        await tap(button('callChild',1));
        await button('replayThanks',0).waitFor();
        assert.match(await panel(),/点亮一条小路/);
        assert.equal(await button('bringChild').count(),0);
        // The day changes while the desk's original inbox is off screen.
        await day(30);
        await page.waitForTimeout(1700);
        await say(0,'hLantern');
        await say(1,'wNow');
        await tap(button('backVisit',0));
        await button('visitChild',1).waitFor();
        await button('chaseAgain',1).waitFor();
        await button('readAnswer',0).waitFor();
        assert.deepEqual(await paper(),saved);
    }
    async function discover(finder){
        const helper=1-finder;
        await tap(button(finder?'chaseAgain':'tracks',1));
        await button('followTracks',0).waitFor();
        assert.equal(await button('followTracks',1).count(),0);
        await act('followTracks');
        const clue=seat(helper).locator('.echo-trace');
        const target=await clue.innerText();
        const seek=seat(finder).locator('[data-echo^="seek-"]').filter({hasText:target});
        await tap(seek);
        await button('shine',helper).waitFor();
        const gesture=await clue.innerText();
        if(finder===0){
            assert.equal(gesture,'浇树根');
            await say(finder,'dGlow');
            await say(helper,'dWater');
        }
        await tap(button('shine',helper));
        assert.equal(await button('unveil').count(),0);
        await tap(seat(finder).locator('[data-echo]').filter({hasText:gesture}));
        if(gesture==='敲两下')await tap(button('knock',finder));
        const before=await paper();
        const who=await investigate(finder,true);
        const why=await investigate(finder,false);
        await button('unveil',finder).waitFor();
        assert.equal(await button('unveil',helper).count(),0);
        assert.deepEqual(await paper(),before);
        await tap(button('unveil',finder));
        await button('lookAgain',finder).waitFor();
        const found=await paper();
        assert.deepEqual(found.endings,before.endings);
        assert.equal(found.tracks.length,finder+1);
        assert.equal(new Set(found.tracks).size,found.tracks.length);
        assert.ok((await panel()).includes((finder+1)+'/6'));
        const newest=found.clueBook[0];
        assert.equal(newest.key,found.tracks.at(-1));
        assert.equal(newest.finder,finder);
        if(finder===0){
            assert.equal(who,'predict-'+newest.key);
            assert.equal(why,'purpose-'+newest.tool+'-'+newest.object);
        }
        await tap(button('lookAgain',finder));
        await tap(button('welcome',helper));
        return help(finder,found,{风铃:'bells',树洞:'fireflies',回声泉:'spring'}[target]);
    }

    await page.goto(new URL('/Haqi.html?assets=local',base).href);
    await tap(text('快速出发'));
    await tap(text('先逛逛'));
    await enter();
    assert.equal(await paper(),null);
    await act('roam','joinTour','readSite','readTrick');
    await button('chooseRoute').waitFor();
    const clues=await panel();
    const place=clues.includes('By the tree.')?'fireflies':'bells';
    const trick=clues.includes('Blow on')?'blow':clues.includes('Splash some')?'splash':'tap';
    await act('chooseRoute',place,trick+'It','uncover','sun','makeSign','star','2','approve','seal',
        'plan','fireflies','agreeMeet','askDay','keepDay','checkNotes');
    await tap(button('writeNote',1));
    await act('take','fold-kite','wish-pSmile','addMemory','stamp-0','sealNote');
    await button('writeNote',0).waitFor();
    await day(28);
    await reload();
    await act('checkNotes','findNote');
    for(const i of [0,1])await tap(button('peekPaper',i));
    await act('try-kite','tearPaper');
    await button('writeAnswer',0).waitFor();
    const opened=await paper();
    await act('writeAnswer','take','feather','ink-aBest','pinDetail','part-0');
    await button('why-2').waitFor();
    assert.equal(await button('keepPin').count(),0);
    await act('why-2');
    await button('keepPin').waitFor();
    const selected=await button('part-0').innerText(),other=await button('part-1').innerText();
    await tap(q('.echo-paper .close-button'));
    await q('.echo-launch').waitFor();
    await page.setViewportSize(landscape);
    await tap(q('.echo-launch'));
    await button('take').waitFor();
    await sealed();
    assert.equal(await q('.echo-lane,.echo-bubble:visible').count(),0);
    await act('take');
    await button('keepPin').waitFor();
    for(const id of ['part-0','why-2'])assert.equal(await button(id).getAttribute('aria-pressed'),'true');
    assert.deepEqual(await paper(),opened);
    await act('keepPin','delayAnswer');
    await button('backGift').waitFor();
    await sealed();
    const sent=await paper();
    assert.deepEqual(sent.answers[1].pin,{part:0,why:2});
    await page.setViewportSize(portrait);
    await reload();
    await act('answers');
    await button('finish').waitFor();
    await sealed();
    assert.equal(await button('readAnswer').count(),0);

    await day(29);
    await tap(button('readAnswer',1));
    await button('tryDetail-1',1).waitFor();
    await sealed();
    assert.equal(await button('giveHint',1).count(),0);
    assert.equal(await q('[data-echo^="tryDetail-"][aria-pressed="true"]').count(),0);
    await say(1,'dClue');
    await act('giveHint');
    await say(0,'dFirst');
    await act('tryDetail-1');
    await say(1,'dWhy');
    await act('tryWhy-1');
    await button('revealDetail',0).waitFor();
    assert.equal(await button('revealDetail',1).count(),0);
    assert.doesNotMatch(await panel(),/有你陪我|you were there/i);
    await act('revealDetail');
    await button('flipMemory',0).waitFor();
    assert.ok((await panel()).includes(selected));
    assert.match(await panel(),/有你陪我/);
    await say(0,'dCare');
    await act('flipMemory');
    await say(0,'dWhy');
    await say(1,'dMine');
    assert.ok((await panel()).includes(other));
    assert.deepEqual(await paper(),sent);
    await release();
    const first=await discover(0);
    assert.deepEqual(first.endings[1].pin,sent.answers[1].pin);
    assert.equal(first.answers,undefined);

    await reload();
    await act('answers','againAnswer','tellMe','revealDetail');
    await release();
    assert.deepEqual(await paper(),first);
    await act('writeAnswer','take','feather','ink-aBest','delayAnswer');
    await button('backGift').waitFor();
    const waiting=await paper();
    assert.deepEqual(waiting.projects,first.projects);
    assert.equal(waiting.answers[0].day,'2028-03-01');
    await reload();
    await act('answers');
    await button('chaseAgain',1).waitFor();
    assert.equal(await button('chaseAgain',0).count(),0);
    assert.equal(await button('readAnswer').count(),0);
    await visitAgain(waiting);
    await tap(button('readAnswer',0));
    await act('starPath','joinAnswer','go-bells','untie','steady','launchAnswer');
    await button('tracks',0).waitFor();
    const read=await paper();
    assert.equal(read.answers,undefined);
    assert.deepEqual(read.projects,first.projects);
    await reload();
    await act('answers');
    await button('chaseAgain',1).waitFor();
    assert.deepEqual(await paper(),read);
    const second=await discover(1);
    assert.equal(second.tracks[0],first.tracks[0]);
    await tap(button('plan',0));
    await act('bells','agreeMeet','askDay','keepDay');
    await button('checkNotes').waitFor();
    assert.deepEqual(await paper(),second);
    // With no new letters, the appointment still leads back to the pair's latest friend.
    await day(31);
    await reload();
    await act('meet','attend');
    await together('warm','cool');
    await act('link');
    await tap(button('answers',0));
    await button('visitChild',1).waitFor();
    assert.equal(await button('readAnswer').count(),0);
    await tap(button('visitChild',1));
    await together('callChild','callChild');
    await button('replayThanks',1).waitFor();
    assert.match(await panel(),/蒲公英/);
    await tap(button('backVisit',1));
    await button('visitChild',1).waitFor();
    assert.deepEqual(await paper(),second);
    assert.deepEqual(errors,[]);
});
