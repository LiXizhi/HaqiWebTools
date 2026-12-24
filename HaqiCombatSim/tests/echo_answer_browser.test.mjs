// Start with an empty browser. Advance only the browser's calendar. All letters,
// discoveries and endings come from visible controls, including the two-finger tap.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {visitorNames} from '../js/echo_day_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const {HAQI_PLAYWRIGHT,HAQI_BROWSER_PATH,HAQI_ECHO_URL}=process.env;

test('the recipient leaves a private reply, the sender chooses a sky and both hands free their star',{
    skip:!HAQI_PLAYWRIGHT||!HAQI_ECHO_URL,timeout:320000
},async t=>{
    const base=new URL(HAQI_ECHO_URL);
    assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
    const {chromium}=createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking'],
        ...(HAQI_BROWSER_PATH?{executablePath:HAQI_BROWSER_PATH}:{channel:'msedge'})});
    t.after(()=>browser.close());
    const portrait={width:390,height:844},landscape={width:568,height:320};
    const context=await browser.newContext({viewport:portrait,hasTouch:true,reducedMotion:'reduce',locale:'zh-CN',timezoneId:'UTC'});
    await context.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
    const day=n=>context.clock.setSystemTime(new Date(Date.UTC(2027,0,n,12)));
    await day(1);
    const page=await context.newPage(),cdp=await context.newCDPSession(page);
    page.setDefaultTimeout(24000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const q=selector=>page.locator(selector);
    const seat=i=>q('.echo-lane[data-seat="'+i+'"]');
    const button=(id,i)=>(i===undefined?page:seat(i)).locator('[data-echo="'+id+'"]');
    const text=label=>page.getByText(label,{exact:true}).first();
    const panel=()=>q('.echo-paper').innerText();
    const stored=key=>page.evaluate(key=>{
        const path=Object.keys(localStorage).find(k=>k.startsWith('haqi.echo-'+key+'.v1.'));
        return path?JSON.parse(localStorage.getItem(path)):null;
    },key);
    const tap=async loc=>{
        await loc.waitFor();
        await page.waitForTimeout(510); // allow the handoff guard to expire
        await loc.tap();
    };
    const act=async(...ids)=>{for(const id of ids)await tap(button(id));};
    const say=async(i,id)=>{
        const line=echoPhrase(id).en;
        await tap(seat(i).locator('.echo-send').filter({hasText:line}));
        await q('.echo-bubble').filter({hasText:line}).waitFor();
    };
    const enter=async()=>{
        await tap(q('.echo-launch'));
        await button('invite').waitFor();
    };
    const reload=async()=>{
        await page.reload();
        await tap(text('继续旅程'));
        await q('.echo-launch:visible').or(text('先逛逛')).first().waitFor();
        if(await text('先逛逛').isVisible())await tap(text('先逛逛'));
        await enter();
    };
    const sealed=async()=>{
        assert.doesNotMatch(await panel(),/羽毛|贝壳|favorite part|laugh|something new|逗笑|试点新花样/);
        assert.equal(await q('.echo-answer-letter,[data-echo^="ink-"],[data-echo="feather"],[data-echo="shell"]').count(),0);
    };
    const cover=async()=>{
        await button('take').waitFor();
        assert.equal(await q('.echo-paper').getAttribute('data-phase'),'handoff');
        assert.equal(await q('.echo-line,.echo-bubble:visible,[data-echo="delayAnswer"]').count(),0);
        await sealed();
    };
    const rescueTogether=async()=>{
        // A speech bubble replaces both lanes on the next game frame. Read
        // the two live hit targets in one frame, after the handoff guard.
        await page.waitForTimeout(510);
        const hitTargets=await page.waitForFunction(()=>{
            const points=[];
            for(const [id,action] of ['untie','steady'].entries()){
                const b=document.querySelector('.echo-lane[data-seat="'+id+'"] [data-echo="'+action+'"]');
                if(!b)return false;
                const box=b.getBoundingClientRect();
                const x=box.left+box.width/2,y=box.top+box.height/2;
                if(!box.width||!box.height||!b.contains(document.elementFromPoint(x,y)))return false;
                points.push({id,x,y});
            }
            return points;
        });
        const points=await hitTargets.jsonValue();
        await hitTargets.dispose();
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await button('launchAnswer',1).waitFor();
        assert.equal(await button('launchAnswer',0).count(),0);
    };

    await page.goto(new URL('/Haqi.html?assets=local',base).href);
    await tap(text('快速出发'));
    await tap(text('先逛逛'));
    await enter();
    assert.equal(await stored('paper'),null);
    assert.equal(await button('answers').count(),0);
    await act('roam','joinTour','readSite','readTrick');
    await button('chooseRoute').waitFor();
    const clues=await panel();
    const place=clues.includes('By the tree.')?'fireflies':'bells';
    const trick=clues.includes('Blow on')?'blow':clues.includes('Splash some')?'splash':'tap';
    await act('chooseRoute',place,trick+'It','uncover');
    await button('sun').waitFor();
    const discovery=await panel();
    const friend=Object.keys(visitorNames).find(key=>discovery.includes(visitorNames[key]));
    assert.ok(friend,discovery);
    await act('sun','makeSign','star','2','approve','seal','plan','fireflies','agreeMeet','askDay','keepDay','checkNotes');
    await tap(button('writeNote',0));
    await act('take','fold-kite','wish-pSmile','addMemory','stamp-0','sealNote');
    await button('writeNote',1).waitFor();
    const plan=await stored('day'),{moment}=(await stored('paper')).notes[1];
    assert.equal(moment.key,friend);
    assert.equal(moment.place,place);
    assert.equal(moment.detail,trick);

    await day(2);
    await reload();
    await act('checkNotes','findNote');
    await tap(button('peekPaper',1));
    await tap(button('peekPaper',0));
    await act('try-kite','tearPaper');
    await button('writeAnswer',1).waitFor();
    assert.equal(await button('writeAnswer',0).count(),0);
    const opened=await stored('paper');
    await act('seeMemory','writeAnswer');
    await cover();
    await act('take','ink-aNext','shell','cancelAnswer');
    await button('writeAnswer',1).waitFor();
    await sealed();
    await act('writeAnswer','take','ink-aLaugh','feather');
    await button('delayAnswer').waitFor();
    await tap(q('.echo-paper .close-button'));
    await q('.echo-launch').waitFor();
    await page.setViewportSize(landscape);
    await tap(q('.echo-launch'));
    await cover();
    await act('take');
    await button('delayAnswer').waitFor();
    for(const id of ['ink-aLaugh','feather'])assert.equal(await button(id).getAttribute('aria-pressed'),'true');
    const clipped=await q('[data-echo^="ink-"]').evaluateAll(buttons=>buttons
        .filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)
        .map(b=>b.innerText));
    assert.deepEqual(clipped,[],'横屏选回信时应完整显示英文和选中标记');
    assert.deepEqual(await stored('paper'),opened);
    await act('delayAnswer');
    await button('backGift').waitFor();
    await sealed();
    const sent=await stored('paper');
    const reply={day:'2027-01-03',gift:'kite',token:'feather',word:'aLaugh',place:'fireflies',moment,guest:friend};
    assert.deepEqual(sent.answers,[reply,null]);
    await act('backGift','writeAnswer');
    await button('backGift').waitFor();
    assert.match(await panel(),/没寄出/);
    assert.equal(await q('.echo-send').count(),0);
    assert.deepEqual(await stored('paper'),sent);
    await page.setViewportSize(portrait);
    await reload();
    await act('answers');
    await button('finish').waitFor();
    await sealed();
    assert.match(await seat(0).innerText(),/明天拆/);
    assert.equal(await button('readAnswer').count(),0);
    assert.equal(await button('againAnswer').count(),0);
    t.diagnostic('Cancel discarded the first draft. Rotation and resume kept the second behind a cover. A reload did not unlock it early.');

    // Remain at the desk across midnight. Opening and declining are reversible.
    await day(3);
    await button('readAnswer',0).waitFor();
    assert.equal(await button('readAnswer',1).count(),0);
    await sealed();
    await act('readAnswer');
    await button('starPath',0).waitFor();
    assert.equal(await button('joinAnswer').count(),0);
    assert.ok((await panel()).includes(visitorNames[friend]));
    assert.match(await q('.echo-answer-letter').innerText(),/That made me laugh!/);
    for(const size of [landscape,{width:320,height:568},portrait]){
        await page.setViewportSize(size);
        const detail=q('.echo-paper header span').first();
        await detail.waitFor({state:'visible'});
        assert.ok((await detail.innerText()).includes(visitorNames[friend]));
        const cropped=await q('.echo-lane .echo-line button').evaluateAll(rows=>rows
            .filter(b=>b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1)
            .map(b=>b.innerText));
        assert.deepEqual(cropped,[]);
    }
    await say(0,'aRemember');
    await say(1,'m'+friend[0].toUpperCase()+friend.slice(1));
    await act('moonPath','decline');
    await q('.echo-launch').waitFor();
    assert.deepEqual(await stored('paper'),sent);
    await reload();
    await act('answers','readAnswer','starPath');
    await button('joinAnswer',1).waitFor();
    assert.equal(await button('joinAnswer',0).count(),0);
    await act('joinAnswer');
    await say(0,'aWhere');
    await say(1,'mBell');
    await act('go-fireflies','go-bells');
    await say(0,'aHelp');
    await say(1,'aUntie');
    await rescueTogether();
    assert.deepEqual(await stored('paper'),sent);
    await act('letGo');
    await button('steady',1).waitFor();
    assert.equal(await button('launchAnswer').count(),0);
    await act('steady','launchAnswer');
    await button('otherEnding',1).waitFor();
    assert.match(await panel(),/星星风筝/);
    await say(0,'aAgain');
    await say(1,'aYes');
    const completed=await stored('paper');
    assert.equal(completed.answers,undefined);
    assert.deepEqual(completed.endings,[{...reply,place:'bells',sky:'star'},null]);
    assert.deepEqual(completed.keepsakes,opened.keepsakes);
    t.diagnostic('The real guest was remembered. A two-finger rescue prepared both roles. Only the writer could choose the reveal.');

    // The reader can reply too. Revisit a different ending without consuming it.
    await tap(button('writeAnswer',0));
    await act('take','shell','ink-aBest','sendAnswer');
    await button('backGift').waitFor();
    const chained=await stored('paper');
    assert.equal(chained.answers[1].token,'shell');
    assert.deepEqual(chained.answers[1].moment,moment);
    await reload();
    await act('answers');
    await button('readAnswer',1).waitFor();
    await tap(button('againAnswer',0));
    await act('moonPath','joinAnswer','go-fireflies','steady','untie','launchAnswer');
    await button('otherEnding',1).waitFor();
    assert.match(await panel(),/月亮热气球/);
    assert.deepEqual(await stored('paper'),chained);
    assert.deepEqual(await stored('day'),plan);
    await act('finish');
    await enter();
    await act('answers','readAnswer');
    await button('moonPath',1).waitFor();
    assert.match(await q('.echo-answer-letter').innerText(),/That was my favorite part!/);
    await act('moonPath','joinAnswer','go-bells','pop','steady');
    await tap(button('launchAnswer',0));
    await button('otherEnding',0).waitFor();
    assert.match(await panel(),/月亮鲸/);
    const last=await stored('paper');
    assert.deepEqual(last.endings[0],completed.endings[0]);
    assert.deepEqual(last.endings[1],{...chained.answers[1],place:'bells',sky:'moon'});
    assert.equal(last.answers,undefined);
    assert.deepEqual(await stored('day'),plan);
    assert.deepEqual(errors,[]);
    t.diagnostic('Switching the sky changed the outcome. Both readers kept independent endings and the original invitation.');
});
