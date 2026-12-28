// A fresh guest, two seats and an independent visitor. Advance only through
// the visible controls. The time zone belongs to the test tab, not the host.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';
import {visitorNames} from '../js/echo_day_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const {HAQI_PLAYWRIGHT,HAQI_BROWSER_PATH,HAQI_ECHO_URL}=process.env;

test('a shared discovery travels inside the right surprise and leads back to that place after a reload',{
    skip:!HAQI_PLAYWRIGHT||!HAQI_ECHO_URL,timeout:370000
},async t=>{
    const base=new URL(HAQI_ECHO_URL);
    assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
    const {chromium}=createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser=await chromium.launch({headless:true,args:['--mute-audio','--disable-background-networking'],
        ...(HAQI_BROWSER_PATH?{executablePath:HAQI_BROWSER_PATH}:{channel:'msedge'})});
    t.after(()=>browser.close());
    const errors=[];
    const portrait={width:390,height:844},landscape={width:568,height:320};
    async function newGuest() {
        const context=await browser.newContext({viewport:portrait,hasTouch:true,reducedMotion:'reduce',locale:'zh-CN'});
        await context.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
        const page=await context.newPage();
        page.on('pageerror',e=>errors.push(e.message));
        page.setDefaultTimeout(22000);
        const cdp=await context.newCDPSession(page);
        const zone=timezoneId=>cdp.send('Emulation.setTimezoneOverride',{timezoneId});
        await zone('Pacific/Honolulu');
        await page.goto(new URL('/Haqi.html?assets=local',base).href);
        const q=selector=>page.locator(selector);
        const seat=i=>q('.echo-lane[data-seat="'+i+'"]');
        const button=(id,i)=>(i===undefined?page:seat(i)).locator('[data-echo="'+id+'"]');
        const text=word=>page.getByText(word,{exact:true}).first();
        const tap=async loc=>{
            await loc.waitFor();
            await page.waitForTimeout(515);
            await loc.tap();
        };
        const act=async(...ids)=>{for(const id of ids)await tap(button(id));};
        const panel=()=>q('.echo-paper').innerText();
        const stored=key=>page.evaluate(key=>Object.keys(localStorage)
            .filter(k=>k.startsWith('haqi.echo-'+key+'.v1.')).map(k=>JSON.parse(localStorage.getItem(k))),key);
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
        await tap(text('快速出发'));
        await tap(text('先逛逛'));
        await enter();
        assert.equal(await button('memories').count(),0);
        assert.equal(await button('checkNotes').count(),0);
        assert.deepEqual(await stored('paper'),[]);
        return {page,zone,q,seat,button,tap,act,panel,stored,reload};
    }
    const {page,zone,q,seat,button,tap,act,panel,stored,reload}=await newGuest();
    const say=async(i,id)=>{
        const line=echoPhrase(id).en;
        await tap(seat(i).locator('.echo-send').filter({hasText:line}));
        await q('.echo-bubble').filter({hasText:line}).waitFor();
    };
    const phase=name=>q('.echo-paper[data-phase="'+name+'"]').waitFor();
    const cap=word=>word[0].toUpperCase()+word.slice(1);
    await act('roam','joinTour','readSite','readTrick');
    await button('chooseRoute').waitFor();
    const words=await panel();
    const place=words.includes('By the tree.')?'fireflies':'bells';
    const trick=words.includes('Blow on')?'blow':words.includes('Splash some')?'splash':'tap';
    await act('chooseRoute',place,trick+'It','uncover');
    await button('sun').waitFor();
    const found=await panel();
    const kind=Object.keys(visitorNames).find(key=>found.includes(visitorNames[key]));
    assert.ok(kind,found);
    const friend=visitorNames[kind];
    // Deliberately meet elsewhere: the later echo must follow the event, not the envelope.
    const meeting=place==='bells'?'fireflies':'bells';
    await act('sun','makeSign','star','2','approve','seal','plan',meeting,'agreeMeet','askDay','keepDay','checkNotes');
    await button('writeNote',0).waitFor();
    const [plan]=await stored('day');
    assert.equal(plan.place,meeting);
    const sealed=async()=>{
        const visible=await q('.echo-spring').innerText();
        assert.ok(!visible.includes(friend),visible);
        assert.doesNotMatch(visible,/You make me smile|Remember who we found|We found a|和你在一起/);
        assert.equal(await q('[data-echo^="stamp-"],[data-echo="recallGift"],.echo-wish').count(),0);
    };
    const cover=async()=>{
        await button('take').waitFor();
        assert.equal(await q('.echo-paper').getAttribute('data-phase'),'handoff');
        assert.equal(await q('.echo-bubble:visible,.echo-line,.echo-mark,[data-echo="sealNote"]').count(),0);
        await sealed();
    };
    const pausePrivate=async viewport=>{
        await tap(q('.echo-paper .close-button'));
        await q('.echo-launch').waitFor();
        await page.setViewportSize(viewport);
        await tap(q('.echo-launch'));
        await cover();
        await act('take');
    };
    await tap(button('writeNote',0));
    await cover();
    await act('take','fold-kite','wish-pSmile','addMemory');
    await button('stamp-0').waitFor();
    assert.equal(await q('[data-echo^="stamp-"]').count(),1);
    assert.ok((await panel()).includes(friend));
    await pausePrivate(landscape);
    await act('stamp-0');
    await button('sealNote').waitFor();
    await pausePrivate(portrait);
    await button('sealNote').waitFor();
    assert.equal(await button('wish-pSmile').getAttribute('aria-pressed'),'true');
    assert.deepEqual(await stored('paper'),[]);
    await act('sealNote');
    await button('writeNote',1).waitFor();
    await sealed();
    const [sent]=await stored('paper');
    const packet=sent.notes[1];
    assert.equal(packet.item,'kite');
    assert.equal(packet.wish,'pSmile');
    assert.equal(packet.moment.type,'friend');
    assert.equal(packet.moment.key,kind);
    assert.equal(packet.moment.place,place);
    assert.equal(packet.moment.detail,trick);
    assert.equal(packet.place,meeting);
    t.diagnostic('The private picker and stamped draft survived rotation behind a cover. Only a sealed note persisted.');

    // The other seat can change their mind and send a regular letter.
    await tap(button('writeNote',1));
    await cover();
    await act('take','fold-crown','wish-pBrave','addMemory','stamp-0','addMemory','noStamp','sealNote');
    await button('finish',0).waitFor();
    assert.equal(await button('findNote').count(),0);
    const [both]=await stored('paper');
    assert.equal(both.notes[0].moment,undefined);
    assert.deepEqual(both.notes[1],packet);
    await sealed();
    await reload();
    assert.equal(await button('checkNotes').count(),0);
    await act('manageDay','checkNotes');
    await button('finish',0).waitFor();
    assert.equal(await button('findNote').count(),0);
    await sealed();
    await zone('Pacific/Kiritimati');
    await reload();
    await act('checkNotes');
    await button('findNote',1).waitFor();
    await sealed();
    const open=async(i,item)=>{
        await tap(button('findNote',i));
        await button('peekPaper',i).waitFor();
        await sealed();
        await tap(button('peekPaper',i));
        await tap(button('peekPaper',1-i));
        await tap(button('try-'+item,i));
        await button('tearPaper',i).waitFor();
        assert.equal(await button('tearPaper',1-i).count(),0);
        await sealed();
        await tap(button('tearPaper',i));
        await button('replay',i).waitFor();
    };
    await open(0,'crown');
    assert.match(await panel(),/You're so brave!/);
    assert.equal(await button('recallGift').count(),0);
    assert.ok(!(await panel()).includes(friend));
    assert.deepEqual((await stored('paper'))[0].notes,[null,packet]);
    await open(1,'kite');
    assert.match(await panel(),/You make me smile/);
    await button('recallGift',1).waitFor();
    assert.equal(await button('recallGift',0).count(),0);
    const delivered=await stored('paper');
    assert.deepEqual(delivered[0].notes,[null,null]);
    assert.deepEqual(delivered[0].keepsakes,[{moment:packet.moment,gift:'kite',owner:1}]);
    assert.deepEqual(await stored('day'),[plan]);
    t.diagnostic('The ordinary letter opened first. The companion and the private wish remained hidden until the second recipient unwrapped the kite.');

    await tap(button('seeMemory',1));
    await button('closeMemory',1).waitFor();
    await say(0,'mFriend');
    await say(1,'m'+cap(kind));
    await say(0,'m'+cap(trick));
    assert.deepEqual(await stored('paper'),delivered);
    await act('closeMemory','recallGift');
    await phase('memoryOffer');
    assert.equal(await q('.echo-paper').getAttribute('data-seat'),'0');
    await act('decline');
    await q('.echo-launch').waitFor();
    assert.deepEqual(await stored('paper'),delivered);
    t.diagnostic('The sender could decline another outing after a two-way conversation about the actual guest and the gesture.');

    await reload();
    assert.equal(await button('checkNotes').count(),0);
    await act('memories');
    assert.match(await button('album-0').innerText(),/^二号的风筝/);
    await act('album-0','joinMemory');
    await tap(button('peekMemory',0));
    assert.equal(await button('compareMemory').count(),0);
    await tap(button('peekMemory',1));
    await button('compareMemory',1).waitFor();
    await say(1,'mWhere');
    await say(0,place==='bells'?'mBell':'mTree');
    await say(0,'mWhat');
    await say(1,'m'+cap(trick));
    await act('compareMemory');
    await phase('memoryFind');
    assert.equal(await seat(0).locator('[data-echo^="place-"]').count(),0);
    assert.equal(await seat(1).locator('[data-echo^="trace-"]').count(),0);
    await tap(button('trace-'+(trick==='tap'?'blow':'tap'),0));
    assert.equal(await button('visitMemory').count(),0);
    await tap(button('place-'+meeting,1));
    await tap(button('visitMemory',0));
    await q('.echo-paper .echo-trace').first().waitFor();
    assert.deepEqual(await q('.echo-paper .echo-trace').allInnerTexts(),['再想想','再想想']);
    await tap(button('trace-'+trick,0));
    await tap(button('visitMemory',0));
    await seat(0).locator('.echo-trace').filter({hasText:'对了'}).waitFor();
    assert.deepEqual(await q('.echo-paper .echo-trace').allInnerTexts(),['对了','再想想']);
    await page.waitForTimeout(515);
    await phase('memoryFind');
    assert.equal(await button('wind').count(),0);
    await tap(button('place-'+place,1));
    // The other child's successful gesture is still there.
    await tap(button('visitMemory',0));
    await button('wind',1).waitFor();
    assert.equal(await button('launchMemory').count(),0);
    await say(1,'mWind');
    assert.equal(await button('launchMemory').count(),0);
    await tap(button('wind',1));
    await say(0,'mFly');
    await tap(button('launchMemory',0));
    await button('otherSky',1).waitFor();
    await phase('memoryRise');
    await say(1,'mShip');
    await act('replay','otherSky');
    await button('rain',0).waitFor();
    assert.equal(await button('launchMemory').count(),0);
    await tap(button('rain',0));
    await tap(button('launchMemory',1));
    await button('finish',0).waitFor();
    await phase('memoryRise');
    // The controls swapped. The kite still belongs to the original recipient.
    await say(1,'mFromYou');
    await say(0,'mTogether');
    assert.deepEqual(await stored('paper'),delivered);
    assert.deepEqual(await stored('day'),[plan]);
    await act('finish');
    await q('.echo-launch').waitFor();
    t.diagnostic('Only the original discovery site worked. Correcting one seat retained the other clue. Wind and rain worked with seats reversed.');
    // The next leader and the recipient are both on the right. All four
    // controls and the two speech lines must still fit without scrolling.
    await reload();
    await act('roam','joinTour','readSite','readTrick');
    await button('chooseRoute').waitFor();
    const nextClues=await panel();
    const there=nextClues.includes('By the tree.')?'fireflies':'bells';
    const move=nextClues.includes('Blow on')?'blow':nextClues.includes('Splash some')?'splash':'tap';
    await act('chooseRoute',there,move+'It','uncover','drop');
    await button('bringAlong',1).waitFor();
    assert.equal(await button('bringAlong',0).count(),0);
    assert.equal(await seat(1).locator('[data-echo]').count(),4);
    for(const viewport of [{width:320,height:568},landscape,{width:960,height:600},portrait]){
        await page.setViewportSize(viewport);
        await page.waitForTimeout(350);
        const hidden=await q('.echo-lanes').evaluate(box=>{
            const bounds=box.getBoundingClientRect();
            return Array.from(box.querySelectorAll('button')).filter(b=>{
                const r=b.getBoundingClientRect();
                return r.top<bounds.top-1||r.bottom>bounds.bottom+1||r.left<bounds.left-1||r.right>bounds.right+1;
            }).map(b=>b.innerText);
        });
        assert.deepEqual(hidden,[],JSON.stringify(viewport));
    }
    await say(0,'mRemember');
    await say(1,'mFromYou');
    await act('bringAlong');
    await phase('memoryOffer');
    assert.equal(await q('.echo-paper').getAttribute('data-seat'),'0');
    assert.ok((await panel()).includes(friend));
    await act('decline');
    assert.deepEqual(await stored('paper'),delivered);
    assert.deepEqual(await stored('day'),[plan]);
    t.diagnostic('The next visitor carried the earlier kite. Both lanes fit all four viewports. The original appointment and keepsake survived.');
    // The second seat's opened kite can also bring this encounter to the
    // meeting of two older plans. An album index is not a gift owner.
    await page.setViewportSize(portrait);
    await reload();
    const bothSeats=async id=>{for(const i of [0,1])await tap(button(id,i));};
    for(const choice of [0,1]){
        await act(choice?'tracks':'quickHelp','joinHelp','seeMark','countRipples','skipWho',
            'lookTool','lookObject','skipWhy','unveil','welcome','lend-glow','tend-egg');
        await tap(button('discussWish',0));
        await bothSeats('prefer-'+choice);
        await bothSeats('commitHelp');
        await button('tracks').waitFor();
    }
    await act('crossStart');
    await phase('answerCross');
    assert.match(await panel(),/二号的风筝/);
    await bothSeats('crossPeek');
    await bothSeats('crossHide-0');
    await tap(button('crossPaths',1));
    await bothSeats('crossTrace-0');
    await bothSeats('crossFriend-2');
    await tap(button('crossFollow',1));
    await bothSeats('crossCare-1');
    await tap(button('crossCarry',0));
    await say(0,'xHow');
    await say(1,'m'+cap(trick));
    await bothSeats('crossGuess-2');
    await bothSeats('crossOpen');
    await tap(button('crossTalk',1));
    await bothSeats('crossPick-0');
    await bothSeats('crossYes');
    await button('crossExit').waitFor();
    const saved=(await stored('paper'))[0];
    assert.deepEqual(saved.crosses[0].thread,delivered[0].keepsakes[0]);
    await reload();
    await act('answers','crossReturn');
    await phase('answerCross');
    assert.match(await panel(),/二号的风筝/);
    await bothSeats('crossCall');
    await button('finish').waitFor();
    assert.equal((await stored('paper'))[0].crosses[0].done,true);
    assert.deepEqual(await stored('day'),[plan]);
    t.diagnostic('Both the invitation and the return after a reload showed the second seat’s actual kite.');
    const visitor=await newGuest();
    await visitor.page.context().close();
    assert.deepEqual(errors,[]);
    t.diagnostic('An independent guest has no corresponding letter or memory.');
});
