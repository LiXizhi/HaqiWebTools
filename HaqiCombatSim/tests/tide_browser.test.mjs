import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';

// Point HAQI_TIDE_URL at the local Vite Haqi.html?assets=local. Use two
// separate processes, guest profiles and real POSTs, with no external peers.
const {HAQI_PLAYWRIGHT,HAQI_BROWSER_PATH,HAQI_TIDE_URL,HAQI_TIDE_EVIDENCE}=process.env;
const key=(p,k)=>p.locator('[data-tide="'+k+'"]');
const stage=(p,name)=>p.locator('.tp-screen[data-stage="'+name+'"]').waitFor();
const ready=p=>p.locator('.tp-screen:not([aria-busy="true"])').waitFor();
async function inReach(p,k){
    const box=await key(p,k).evaluate(button=>{
        const r=button.getBoundingClientRect();
        const reach=[r.top+3,r.top+r.height/2,r.bottom-3].every(y=>
            button.contains(document.elementFromPoint(r.left+r.width/2,y)));
        return {height:r.height,reach,fits:button.scrollWidth<=button.clientWidth+1};
    });
    assert.ok(box.height>=44&&box.reach&&box.fits,k+' should be in reach: '+JSON.stringify(box));
}
async function tap(p,k){
    await ready(p);
    if(/^(lock-|work-|seal-|say-askAt)/.test(k))await inReach(p,k);
    await key(p,k).tap();
    await ready(p);
}
async function enter(p,returning=false){
    const choices=returning?['继续旅程']:['快速出发','先逛逛'];
    for(const label of [...choices,'星愿寻宝','潮汐邮局']){
        await p.getByText(label,{exact:true}).first().tap({timeout:90000});
    }
}
const phrase=(p,k)=>key(p,'say-'+k).locator('.tp-en').innerText();
async function discovery(p){
    for(const id of ['say-found','say-reason']){
        const button=key(p,id),english=button.locator('.tp-en');
        await english.waitFor();
        const box=await button.boundingBox(),label=await english.boundingBox();
        assert.ok(label.x>=box.x-1&&label.x+label.width<=box.x+box.width+1,
            id+' English must fit its button at '+p.viewportSize().width+'px');
    }
    const mark=async kind=>{
        const label=p.locator('.tp-find .'+kind+' .tm-word');
        const en=await label.locator('small').innerText();
        return {en,zh:(await label.textContent()).replace(en,'').trim()};
    };
    return {sounds:await mark('sounds'),signs:await mark('signs'),
        clue:await phrase(p,'found'),explanation:await phrase(p,'reason')};
}
async function checkRow(row,info,hidden){
    await row.waitFor();
    for(const kind of ['sounds','signs']){
        const mark=row.locator('.'+kind);
        const missing=hidden===kind;
        assert.equal(await mark.locator('.tm-missing').count(),missing?1:0);
        assert.equal(await mark.locator('.tm-word').innerText(),missing?(kind==='sounds'?'声':'景')+'待问':info[kind].zh);
    }
}
const read=(p,text)=>p.locator('.tp-inbox').getByText(text,{exact:true}).waitFor();
const join=async(p,code)=>{
    await p.getByLabel('同伴的六位房码').fill(code);
    await tap(p,'join');
};
async function tell(p,words){
    await tap(p,'chat');
    await p.getByLabel('给对方写一句').fill(words);
    await tap(p,'text');
    await p.locator('.tp-sheet').waitFor({state:'hidden'});
}
// Keep the next IME candidate alive while the first real post is in flight.
async function typeWhileSending(p,peer){
    await tap(p,'chat');
    const field=p.locator('.tp-write'),send=key(p,'text');
    await field.fill('我在码头。');
    const ime=await p.context().newCDPSession(p);
    let release;
    const pending=new Promise(resolve=>{release=resolve;});
    const delay=async route=>{
        const req=route.request();
        if(req.method()==='POST'&&req.postDataJSON()?.action?.type==='text')await pending;
        await route.fallback();
    };
    await p.route('**/__tide',delay);
    try{
        await send.tap();
        await p.locator('.tp-screen[aria-busy=true]').waitFor();
        await field.tap();
        await field.selectText();
        await ime.send('Input.imeSetComposition',{text:'dengni',selectionStart:6,selectionEnd:6});
        release();
        await ready(p);
        await read(peer,'我在码头。');
        assert.ok(await field.isVisible(),'The first acknowledgement must not dismiss the next composition');
        assert.equal(await field.inputValue(),'dengni');
        assert.ok(await send.isDisabled());
        await ime.send('Input.insertText',{text:'等你'});
        assert.equal(await field.inputValue(),'等你');
        assert.ok(await send.isEnabled());
    }finally{
        release();
        await p.unroute('**/__tide',delay);
        await ime.detach();
    }
    await tap(p,'text');
    await read(peer,'等你');
}
async function finishJournal(p,last){
    // Both visitors are at the boat and both have answered the other shore.
    await tap(p,'journal');
    await tap(p,'say-reason');
    const upright=p.viewportSize();
    if(last===0)await p.setViewportSize({width:480,height:320});
    await tap(p,'visit-'+last);
    for(const id of ['say-found','say-reason'])await inReach(p,id);
    await tap(p,'say-reason');
    // A longer "send again" label used to push the last word under chat.
    for(const id of ['say-found','say-reason'])await inReach(p,id);
    if(last===0)await p.setViewportSize(upright);
    await tap(p,'journal');
    // Solve separately on each phone from the visible notebook, never from the room state.
    const rows=async owner=>Promise.all([0,1,2].map(async n=>{
        const row=key(p,owner+'-'+n);
        await row.waitFor();
        assert.equal(await row.locator('.tm-missing').count(),0);
        const sound=await row.locator('.sounds .tm-word').innerText();
        const sign=await row.locator('.signs .tm-word').innerText();
        return [sound,sign].join('/');
    }));
    const mine=await rows('mine'),theirs=await rows('theirs');
    const matches=mine.filter(mark=>theirs.includes(mark));
    assert.equal(matches.length,1);
    const x=mine.indexOf(matches[0]),y=theirs.indexOf(matches[0]);
    await tap(p,'mine-'+x);
    await tap(p,'theirs-'+y);
    return [x,y];
}
async function checkPlan(p,detail){
    const screen=p.locator('.tp-screen[data-stage="plan"]');
    await key(p,'choose-0').waitFor();
    assert.doesNotMatch(await screen.innerText(),/\b(?:true|false|null|undefined|NaN)\b|\[object Object\]/);
    const shared=screen.locator('.tp-tip').filter({hasText:'同伴注意到'});
    assert.equal(await shared.count(),detail?1:0);
    if(detail)assert.ok((await shared.innerText()).includes(detail));
}
async function checkReunion(p,shore,detail,invitation){
    const past=p.locator('.tp-past');
    await past.waitFor();
    assert.match(await p.locator('.tp-head h2').innerText(),/2.*鲸尾港/);
    assert.ok((await p.locator('.tp-shore').innerText()).startsWith(shore));
    const expected=['同伴说过「'+detail+'」'];
    if(invitation)expected.push('同伴当时约你「'+invitation+'」');
    assert.deepEqual(await past.locator('.tp-tip').allInnerTexts(),expected);
    assert.doesNotMatch(await past.innerText(),/你说过|undefined|false|null/);
}

test('two mobile guests consent, exchange private discoveries, resume after reload and leave together',
    {skip:!HAQI_TIDE_URL||!HAQI_PLAYWRIGHT,timeout:300000},async t=>{
        const url=new URL(HAQI_TIDE_URL);
        assert.ok(url.protocol==='http:'&&url.hostname==='127.0.0.1'&&url.port&&
            url.pathname==='/Haqi.html'&&url.search==='?assets=local'&&!url.username&&!url.password&&!url.hash,
            'Use a loopback URL to Haqi.html?assets=local on the local Vite test port.');
        const {chromium}=createRequire(path.resolve(HAQI_PLAYWRIGHT,'package.json'))('playwright');
        const errors=[];
        const snap=async(p,name)=>{
            if(HAQI_TIDE_EVIDENCE)await p.screenshot({path:path.join(HAQI_TIDE_EVIDENCE,name+'.jpg')});
        };
        async function openGuest(side,viewport){
            const dir=HAQI_TIDE_EVIDENCE&&path.join(HAQI_TIDE_EVIDENCE,side);
            if(dir)await mkdir(dir,{recursive:true});
            const b=await chromium.launch({headless:true,
                args:['--mute-audio','--disable-accelerated-2d-canvas','--disable-gpu','--disable-background-networking'],
                ...(HAQI_BROWSER_PATH?{executablePath:HAQI_BROWSER_PATH}:{channel:'msedge'})});
            const context=await b.newContext({viewport,hasTouch:true,isMobile:true,locale:'zh-CN',serviceWorkers:'block',
                ...(dir&&!process.env.HAQI_TIDE_SCREENSHOTS_ONLY?{recordVideo:{dir,size:viewport}}:{})});
            t.after(async()=>{try{await context.close();}finally{await b.close();}});
            assert.equal((await context.cookies()).length,0);
            await context.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
            await context.routeWebSocket('**/*',ws=>{
                const u=new URL(ws.url());
                if(u.protocol==='ws:'&&u.host===url.host)ws.connectToServer();
                else ws.close();
            });
            const p=await context.newPage();
            p.setDefaultTimeout(24000);
            p.on('pageerror',e=>errors.push(e.message));
            await p.goto(url.href,{timeout:90000});
            await enter(p);
            await stage(p,'home');
            return p;
        }
        const [a,b]=await Promise.all([openGuest('host',{width:390,height:844}),openGuest('visitor',{width:360,height:740})]);
        const both=name=>Promise.all([stage(a,name),stage(b,name)]);
        await tap(a,'create');
        const code=()=>a.locator('.tp-number').innerText();
        const first=await code();
        assert.ok(/^[1-9]\d{5}$/.test(first));
        await join(b,first);
        await both('confirm');
        assert.equal(await key(b,'accept').count(),0);
        assert.equal(await key(a,'visit-0').count()+await key(b,'visit-0').count(),0);
        await tap(a,'decline');
        await stage(b,'home');
        await b.locator('.tp-status').getByText(/没有接下邀请/).waitFor();
        const next=await code();
        assert.ok(next!==first,'Declining must invalidate the former code');
        await join(b,first);
        await b.locator('.tp-status').getByText(/不能加入/).waitFor();
        await stage(a,'waiting');
        t.diagnostic('No map or consent button for the invited guest. Declining rotated the code. The old code failed.');
        const address=b.getByLabel('同伴的六位房码');
        await address.fill(next+'9');
        assert.equal(await key(b,'join').isEnabled(),false,'Never truncate to a different room');
        await address.fill(next.slice(0,3)+' '+next.slice(3));
        assert.equal(await address.inputValue(),next);
        await join(b,next.split('').map(c=>String.fromCharCode(c.charCodeAt(0)+0xfee0)).join(''));
        await both('confirm');
        await tap(a,'accept');
        await both('hunt');
        await Promise.all([tap(a,'visit-0'),tap(b,'visit-2')]);
        await a.locator('.tp-shore').getByText(/朝阳岸.*同伴在木码头/).waitFor();
        await b.locator('.tp-shore').getByText(/晚霞岸.*同伴在贝壳滩/).waitFor();
        const [sunrise,sunset]=await Promise.all([discovery(a),discovery(b)]);
        assert.notEqual(sunrise.clue,sunset.clue);
        for(const [i,p] of [a,b].entries()){
            assert.equal(await p.locator('.tm-news,.tp-bubble').count(),0);
            assert.ok(!(await p.locator('.tp-screen').innerText()).includes(i?sunrise.clue:sunset.clue));
            await snap(p,'private-'+i);
        }
        await Promise.all([tap(a,'say-found'),tap(b,'say-found')]);
        assert.ok(sunrise.clue.endsWith(' I heard '+sunrise.sounds.en+'.')&&!sunrise.clue.includes(sunrise.signs.en));
        assert.ok(sunset.clue.endsWith(' I saw '+sunset.signs.en+'.')&&!sunset.clue.includes(sunset.sounds.en));
        await read(b,sunrise.clue);
        await read(a,sunset.clue);
        await checkRow(a.locator('.tm-news'),sunset,'sounds');
        await checkRow(b.locator('.tm-news'),sunrise,'signs');
        await Promise.all([tap(a,'visit-1'),tap(b,'visit-1')]);
        for(const p of [a,b])await p.locator('.tp-shore').getByText(/同伴在红帆船/).waitFor();
        const [boatA,boatB]=await Promise.all([discovery(a),discovery(b)]);
        assert.notEqual(boatA.explanation,sunrise.explanation);
        assert.notEqual(boatB.explanation,sunset.explanation);
        await tap(a,'journal');
        await checkRow(key(a,'theirs-2'),sunset,'sounds');
        assert.equal(await key(a,'theirs-1').count(),0);
        await tap(a,'theirs-2');
        const askA='What did you hear by the wooden pier?';
        assert.equal(await phrase(a,'askAt2'),askA);
        await snap(a,'ask-pier');
        await tap(a,'say-askAt2');
        await read(b,askA);
        assert.equal(await phrase(b,'tellAt2'),sunset.explanation);
        assert.equal(await key(b,'visit-1').getAttribute('aria-pressed'),'true');
        await snap(b,'answer-from-boat');
        // A second question must not displace the first. Keep the second
        // notebook selection intact when the first answer comes back.
        await tap(b,'say-found');
        await read(a,boatB.clue);
        await tap(a,'theirs-1');
        await tap(a,'say-askAt1');
        await key(b,'say-tellAt1').waitFor();
        assert.equal(await key(a,'say-askAt1').count(),0);
        assert.equal(await b.locator('.tm-pending button').count(),2);
        for(const id of [1,2])await inReach(b,'say-tellAt'+id);
        await b.setViewportSize({width:480,height:320});
        const bubble=b.locator('.tp-bubble');
        assert.ok(await bubble.evaluate(n=>n.scrollHeight<=n.clientHeight+1),'The incoming place must not be clipped');
        for(const id of [1,2]){
            const reply=key(b,'say-tellAt'+id);
            await inReach(b,'say-tellAt'+id);
            assert.ok(await reply.locator('.tp-zh').isVisible());
            assert.ok(await reply.locator('.tm-reply-title svg').isVisible());
        }
        await snap(b,'wide-questions');
        await b.setViewportSize({width:360,height:740});
        await snap(b,'two-questions');
        await tap(b,'say-tellAt2');
        await read(a,sunset.explanation);
        await checkRow(key(a,'theirs-2'),sunset);
        await checkRow(key(a,'theirs-1'),boatB,'sounds');
        assert.equal(await key(a,'theirs-1').getAttribute('aria-pressed'),'true');
        assert.equal(await b.locator('.tm-pending button').count(),1);
        await tap(b,'say-tellAt1');
        await read(a,boatB.explanation);
        await checkRow(key(a,'theirs-1'),boatB);
        assert.equal(await b.locator('.tm-pending').count(),0);
        await tap(a,'theirs-2');
        assert.equal(await key(a,'say-askAt2').count(),0);
        await tap(a,'mine-0');
        await tap(b,'journal');
        await checkRow(key(b,'theirs-0'),sunrise,'signs');
        await tap(b,'theirs-0');
        const askB='What did you see at Shell Beach?';
        assert.equal(await phrase(b,'askAt0'),askB);
        await tap(b,'say-askAt0');
        await read(a,askB);
        assert.equal(await key(a,'say-tellAt0').count(),1,
            'An incoming question must not duplicate the selected discovery’s reply button.');
        assert.equal(await phrase(a,'tellAt0'),sunrise.explanation);
        await snap(a,'answer-from-journal');
        await tap(a,'say-tellAt0');
        await read(b,sunrise.explanation);
        await checkRow(key(b,'theirs-0'),sunrise);
        assert.equal(await key(b,'say-askAt0').count(),0);
        t.diagnostic('Each first report showed only one feature. The pier and beach questions were answered from the boat. Both boat and pier replies remained available.');
        const typed="What was your favorite part of the pier?";
        await tell(a,typed);
        await read(b,typed);
        await snap(b,'before-reload');
        await b.reload({timeout:90000});
        await enter(b,true);
        await stage(b,'hunt');
        await read(b,typed);
        assert.deepEqual(await discovery(b),boatB);
        assert.equal(await key(b,'visit-1').getAttribute('aria-pressed'),'true');
        await b.locator('.tp-shore').getByText(/晚霞岸.*同伴在红帆船/).waitFor();
        await tap(b,'journal');
        await checkRow(key(b,'mine-2'),sunset);
        await checkRow(key(b,'theirs-0'),sunrise);
        assert.equal(await key(b,'theirs-0').getAttribute('aria-pressed'),'true');
        await checkRow(key(b,'mine-1'),boatB);
        assert.equal(await key(b,'mine-0').count(),0);
        assert.equal(await key(b,'theirs-1').count(),0);
        // Esc cancels the IME candidate first. Repeated keydown must not
        // dismiss the notebook along with the chat pane on the next Esc.
        await tap(b,'chat');
        const field=b.locator('.tp-write'),ime=await b.context().newCDPSession(b);
        await field.tap();
        await field.fill('I can see ');
        try{
            await ime.send('Input.imeSetComposition',{text:'chuan',selectionStart:5,selectionEnd:5});
            assert.ok(await key(b,'text').isDisabled());
            await b.keyboard.press('Escape');
            assert.ok(await field.isVisible(),'Cancelling a composition must keep chat open');
            await ime.send('Input.imeSetComposition',{text:'',selectionStart:0,selectionEnd:0});
            assert.equal(await field.inputValue(),'I can see ');
            assert.ok(await key(b,'text').isEnabled(),'An existing draft should be ready immediately after cancellation');
        }finally{await ime.detach();}
        await b.keyboard.down('Escape');
        await b.keyboard.down('Escape');
        await b.keyboard.up('Escape');
        assert.equal(await field.count(),0);
        assert.equal(await key(b,'theirs-0').getAttribute('aria-pressed'),'true');
        await b.keyboard.press('Escape');
        await key(b,'visit-1').waitFor();
        await tap(b,'journal');
        await tell(b,'I can see your boat!');
        await read(a,'I can see your boat!');
        await Promise.all([snap(a,'reply'),snap(b,'resumed')]);
        const [[x,y],[u,v]]=await Promise.all([finishJournal(a,2),finishJournal(b,0)]);
        assert.deepEqual([x,y],[v,u]);
        assert.equal(await b.locator('.tm-proposed').count(),0);
        const proposed=await phrase(a,'suggest');
        await tap(a,'say-suggest');
        await read(b,proposed);
        const explanation=await phrase(a,'argue');
        await tap(a,'say-argue');
        await read(b,explanation);
        assert.deepEqual(await b.locator('.tm-proposed').evaluateAll(rows=>rows.map(r=>r.dataset.tide)),['mine-'+u,'theirs-'+v]);
        assert.equal(await b.locator('.tp-command .tm-proposal').count(),1);
        assert.equal(await a.locator('.tm-proposed').count(),0);
        await tap(a,'lock-'+(x*3+y));
        await tap(b,'lock-'+(u*3+v));
        await both('plan');
        assert.equal(await b.locator('.tm-proposed,.tm-proposal').count(),0);
        await Promise.all([checkPlan(a),checkPlan(b),snap(a,'plan-private')]);
        const [detailA,detailB]=await Promise.all([a,b].map(p=>key(p,'say-noticed').locator('.tp-zh').innerText()));
        assert.notEqual(detailA,detailB);
        const noticedA=await phrase(a,'noticed'),noticedB=await phrase(b,'noticed');
        await tap(a,'say-noticed');
        await read(b,noticedA);
        await Promise.all([checkPlan(a),checkPlan(b,detailA),snap(b,'plan-one')]);
        await tap(b,'say-noticed');
        await read(a,noticedB);
        await Promise.all([checkPlan(a,detailB),checkPlan(b,detailA),snap(a,'plan-both')]);
        t.diagnostic('Both journals led to the same pair. The plan displayed no placeholder text before, during or after the exchange.');
        const together=id=>Promise.all([tap(a,id),tap(b,id)]);
        await together('choose-0');
        await together('work-0');
        await both('post');
        await Promise.all([tap(a,'favorite-0'),tap(b,'favorite-2')]);
        await Promise.all([tap(a,'note-0'),tap(b,'note-1')]);
        const wish=await key(a,'wish-0').locator('.tp-zh').innerText();
        await tap(a,'wish-0');
        assert.equal(await key(a,'wish--1').getAttribute('aria-pressed'),'true');
        for(const id of ['wish-0','wish-1'])assert.equal(await key(b,id).getAttribute('aria-pressed'),'false');
        await together('seal-0');
        await both('peek');
        await tap(a,'open-2');
        await a.locator('.tp-card').waitFor();
        assert.equal(await b.locator('.tp-card').count(),0);
        await tap(b,'open-0');
        await both('book');
        assert.equal(await a.locator('.tm-inquiry').count(),0);
        assert.equal(await b.locator('.tm-inquiry .tp-zh').innerText(),wish);
        await Promise.all([snap(a,'book-host'),snap(b,'book-visitor')]);
        // The newest chat bubble may replace the invitation, but not the
        // destination. A polite "yes" is a message, never a travel action.
        await inReach(a,'routes');
        await tap(a,'routes');
        assert.equal(await a.locator('.tp-routes:focus').count(),1);
        await a.keyboard.press('Enter');
        await ready(a);
        assert.equal(await key(a,'cancel-0').count(),0);
        await tap(a,'invite-5');
        await key(b,'go-5').waitFor();
        await inReach(b,'go-5');
        const later=await phrase(a,'tomorrow');
        await tap(a,'say-tomorrow');
        await read(b,later);
        assert.match(await key(b,'go-5').innerText(),/星雨塔/);
        await tap(b,'say-yes');
        await both('book');
        await tap(b,'invite-3');
        await key(a,'go-3').waitFor();
        await inReach(b,'cancel-0');
        await tap(a,'cancel-0');
        await key(b,'go-5').waitFor({state:'detached'});
        assert.equal(await key(b,'invite-3').getAttribute('aria-pressed'),'true');
        await tap(b,'cancel-0');
        await key(a,'go-3').waitFor({state:'detached'});
        await tap(b,'invite-0');
        await key(a,'go-0').waitFor();
        await tap(a,'go-0');
        await both('hunt');
        await tap(a,'album');
        await tap(a,'older');
        await a.keyboard.press('Escape');
        await a.locator('.tp-sheet').waitFor({state:'hidden'});
        await stage(a,'hunt');
        // Shores swap, but each quotation belongs to the other person.
        await checkReunion(a,'晚霞岸',detailB);
        await checkReunion(b,'朝阳岸',detailA,wish);
        await Promise.all([snap(a,'reunion-host'),snap(b,'reunion-visitor')]);
        t.diagnostic('After swapping shores, both phones quoted the other guest’s observation. Only the recipient saw the invitation.');
        await typeWhileSending(b,a);
        t.diagnostic('The first acknowledgement kept the next candidate until the guest confirmed it.');
        await tap(b,'rest');
        await tap(b,'leave');
        await key(b,'end').waitFor();
        await both('hunt');
        await b.keyboard.press('Escape');
        await key(b,'pause').waitFor();
        await tap(b,'stay');
        await b.locator('.tp-sheet').waitFor({state:'hidden'});
        await tap(b,'rest');
        await tap(b,'leave');
        await tap(b,'end');
        await both('home');
        await Promise.all([snap(a,'departure-host'),snap(b,'departure-visitor')]);
        for(const p of [a,b]){
            await p.locator('.tp-status').getByText(/房间已关闭/).waitFor();
            assert.ok(await key(p,'create').isVisible());
            assert.equal(await p.locator('.tp-bubble,.tp-mine,.tp-log,.tp-find,.tm-inquiry,.tm-pages,.tm-mark,.tp-past').count(),0,
                'The room must remove old messages and finds, even from hidden controls.');
            const screen=await p.locator('.tp-screen').textContent();
            for(const line of [askA,askB,sunrise.explanation,sunset.explanation,typed,'I can see your boat!','我在码头。','等你',noticedA,noticedB]){
                assert.ok(!screen.includes(line));
            }
            assert.equal(await p.getByLabel('同伴的六位房码').inputValue(),'');
        }
        assert.deepEqual(errors,[]);
        t.diagnostic('Reload retained the seat, locations, selected row, shared finds and chat. Leave cleared both phones.');
    });
