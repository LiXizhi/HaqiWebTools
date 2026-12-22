import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const styles=['island-visits','island-squad','squad-sky','squad-letter','squad-mail','voyage-sky','squad-voyage',
    'squad-ship','harbor-sky','squad-harbor'];
const frame=`<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0}</style>
    ${styles.map(file=>'<link rel="stylesheet" href="/css/'+file+'.css">').join('')}
    <dialog open class="island-visits in-squad"><div class="visit-body"></div></dialog>`;

async function exercise(lang) {
    const {createSquadView}=await import('/js/views/adventure/view_island_squad.js');
    const {setTranslator}=await import('/js/locale_runtime.js');
    const txt=lang==='zh'?'':await (await fetch('/data/adventure/locale/'+lang+'.txt')).text();
    const strings=new Map(txt.split(/\r?\n/).map(x=>x.split('||')));
    setTranslator(s=>strings.get(s)||s,lang);
    const members=['星雨','凤凰','Phoenix','南风'].map((name,i)=>({
        id:String(i+1).repeat(32),name,joined:true,wish:i===0?-1:i,answered:'',
    }));
    const me=members[0].id,other=members[1].id;
    const s={id:'6'.repeat(32),name:0,week:20805,today:20811,me:0,days:0,xp:12,awards:[0,1,0],members};
    const before={day:s.today-2,owner:other,wish:9,writer:me,tone:1,thanks:1};
    const incoming={day:s.today-1,owner:me,wish:16,writer:other,tone:2,thanks:-1};
    const pending={day:s.today-1,owner:members[3].id,wish:21,writer:'',tone:-1,thanks:-1};
    const body=document.querySelector('.visit-body'),calls=[];
    const draw=()=>{
        body.replaceChildren();
        view.show({squad:s},body);
        if (body.scrollWidth>body.clientWidth+1) throw Error('horizontal overflow in '+lang);
    };
    const view=createSquadView(op=>calls.push(op),()=>{},draw,'ja');
    const q=k=>body.querySelector('[data-squad="'+k+'"]');
    const check=(v,k)=>{if (!v) throw Error(k);};
    s.letters=[before,incoming,pending];
    draw();
    check(q('thank')?.disabled,'first letter requires choosing a phrase');
    q('tone').click();
    draw();
    check(!q('thank').disabled,'keep draft through poll');
    q('nextLetter').click();
    check(q('save') && body.querySelector('.sq-title').textContent.includes('凤凰'),'keep recipient in title');
    check(body.querySelector('.sl-bubble+.sl-bubble').textContent.includes('凤凰'),'name in return message');
    q('newLetter').click();
    check(q('thank')?.disabled,'do not transfer phrase between letters');
    q('nextLetter').click();
    q('nextLetter').click();
    q('ready').click();
    const sign=i=>body.querySelector('[data-squad=sign][data-sign="'+i+'"]').click();
    sign(4);
    sign(3);
    check(body.querySelector('.sq-miss'),'wrong second symbol');
    sign(1);
    q('tone').click();
    check(!q('send').disabled,'compose after retry');

    // Another teammate answered while I was choosing my phrase.
    s.letters=[before,incoming];
    draw();
    check(!q('send') && q('thank').disabled,'discard stale draft');
    q('tone').click();
    q('thank').click();
    s.letters=[before];
    draw();
    q('save').click();
    q('today').click();
    check(q('wish'),'daily action still available');
    return calls.map(op=>[op.kind,op.target,op.day]);
}

async function voyage(lang) {
    const {createSquadView,squadNotice}=await import('/js/views/adventure/view_island_squad.js');
    const {setTranslator}=await import('/js/locale_runtime.js');
    const txt=lang==='zh'?'':await (await fetch('/data/adventure/locale/'+lang+'.txt')).text();
    const strings=new Map(txt.split(/\r?\n/).map(x=>x.split('||')));
    setTranslator(s=>strings.get(s)||s,lang);
    const members=['星雨','小满','Phoenix','南风'].map((name,i)=>({
        id:String(i+1).repeat(32),name,joined:true,wish:-1,answered:'',
    }));
    const crew=members.map(m=>m.id);
    const week=Date.UTC(2026,11,21)/86400000;
    const v={now:Date.UTC(2026,11,25),slot:-1,host:'',yes:[],ready:[],phase:'port',run:'',crew:[],done:[],
        clue:-1,signal:-1,sent:false,wind:-1,until:0,wins:0,won:false,boost:0};
    const s={id:'6'.repeat(32),name:0,week,today:week+4,me:0,days:3,xp:8,awards:[0,1,0],members,voyage:v};
    const body=document.querySelector('.visit-body'),calls=[];
    const check=(v,k)=>{if (!v) throw Error(k+' / '+lang);};
    const draw=()=>{
        body.replaceChildren();
        view.show({squad:s},body);
        check(body.scrollWidth<=body.clientWidth+1,'overflow in '+v.phase);
    };
    const view=createSquadView(op=>calls.push(op),()=>{},draw,'en');
    const q=k=>body.querySelector('[data-squad="'+k+'"]');
    draw();
    q('voyage').click();
    check(!q('board') && q('plan').disabled,'locked');
    q('slot').click();
    q('plan').click();
    Object.assign(v,{slot:1,host:crew[1],yes:[crew[1]]});
    check(squadNotice(s)==='远征邀约','invitation');
    draw();
    q('rsvp').click();
    s.xp=16;
    s.today=week+5;
    Object.assign(v,{yes:crew,now:Date.UTC(2026,11,26,11,47),ready:[]});
    check(squadNotice(s)==='远征赴约','reminder');
    draw();
    q('board').click();
    v.ready=crew.slice(0,2);
    draw();
    check(!q('start'),'two cannot start');
    v.ready=crew;
    draw();
    q('start').click();
    Object.assign(v,{phase:'signal',run:'a'.repeat(32),ready:[],crew,clue:2});
    draw();
    check(!q('sign'),'must wait for a beacon');
    v.signal=3;
    draw();
    check(!q('sign') && body.querySelector('.vg-arrival'),'pass your own beacon first');
    q('beacon').click();
    Object.assign(v,{signal:3,sent:true});
    draw();
    q('sign').click();
    check(body.querySelector('.sq-miss'),'wrong lamp');
    body.querySelector('[data-sign="3"]').click();
    Object.assign(v,{phase:'storm',wind:2});
    draw();
    body.querySelector('[data-dir="2"]').click();
    check(body.querySelector('.sq-miss'),'wrong way');
    body.querySelector('[data-dir="0"]').click();
    Object.assign(v,{phase:'charge',done:crew.slice(1),until:v.now+3000});
    draw();
    check(!q('replay'),'three cannot win');
    Object.assign(v,{done:[],until:0});
    draw();
    q('ignite').click();
    Object.assign(v,{phase:'won',done:crew,won:true,wins:1});
    draw();
    check(q('replay') && body.querySelector('.vg-medal.earned'),'won');
    // Three people cleared early. The fourth still has a Sunday appointment.
    Object.assign(v,{crew:crew.slice(1),done:crew.slice(1),slot:3,now:Date.UTC(2026,11,27,11,55)});
    s.today++;
    draw();
    check(q('calendar') && squadNotice(s)==='远征赴约','future invitation after victory');
    return calls.map(op=>op.kind);
}

async function shipWorkshop(lang) {
    const {createSquadView,squadNotice}=await import('/js/views/adventure/view_island_squad.js');
    const {setTranslator}=await import('/js/locale_runtime.js');
    const txt=lang==='zh'?'':await (await fetch('/data/adventure/locale/'+lang+'.txt')).text();
    const strings=new Map(txt.split(/\r?\n/).map(x=>x.split('||')));
    setTranslator(s=>strings.get(s)||s,lang);
    const members=['星雨','小满','Phoenix','南风'].map((name,i)=>({
        id:String(i+1).repeat(32),name,joined:true,wish:7,answered:String((i+1)%4+1).repeat(32),
    }));
    const crew=members.map(m=>m.id),week=Date.UTC(2026,11,21)/86400000;
    const ship={route:0,clears:[1,0,0],counts:[2,2,2,2,0,0,0,0,0,0,0,0],gear:[-1,-1,-1,-1],
        edits:[0,0,0,0],makers:['','','',''],history:[{day:week+5,route:0,bonus:true,crew,items:[0,1,2,3]}],
        bonusTaken:true,nextPlan:null};
    const v={now:Date.UTC(2026,11,26),slot:-1,host:'',yes:[],ready:[],phase:'won',run:'a'.repeat(32),crew,
        done:crew,clue:-1,signal:-1,sent:false,wind:-1,until:0,wins:1,won:true,boost:0,ship};
    const s={id:'6'.repeat(32),name:0,photo:'f'.repeat(32),week,today:week+5,days:3,xp:16,awards:[0,0,0],me:0,members,voyage:v};
    const body=document.querySelector('.visit-body'),calls=[];
    const check=(value,k)=>{if (!value) throw Error(k+' / '+lang);};
    const draw=()=>{
        body.replaceChildren();
        view.show({squad:s},body);
        check(body.scrollWidth<=body.clientWidth+1,'overflow in '+body.querySelector('.sq-panel').dataset.ship);
    };
    const view=createSquadView(op=>calls.push(op),()=>{},draw,'en');
    const q=k=>body.querySelector('[data-squad="'+k+'"]');
    const page=k=>body.querySelector('[data-page="'+k+'"]').click();
    draw();
    q('voyage').click();
    check(body.querySelectorAll('.sh-gift').length===4,'individual hauls');
    q('outfit').click();
    check(!calls.length && ship.gear[0]===-1,'preview stays local');
    q('fit').click();
    check(calls.at(-1).revision===0 && calls.at(-1).value===0,'first fit');
    ship.gear[0]=0;
    ship.edits[0]=1;
    ship.makers[0]=crew[0];
    draw();
    check(body.querySelector('[data-piece="0"][data-shine="1"]'),'first glow');
    ship.clears[1]=1;
    ship.counts.fill(1,4,8);
    ship.gear[0]=4;
    ship.edits[0]=2;
    ship.makers[0]=crew[1];
    draw();
    check(body.querySelector('[data-piece="4"]') && !q('fit'),'show teammate replacement');
    page('museum');
    q('history').click();
    check(body.querySelector('.sh-loot').textContent.includes('Phoenix'),'log credit');
    page('routes');
    body.querySelector('[data-squad=route][data-route="1"]').click();
    q('setRoute').click();
    Object.assign(v,{phase:'port',run:'',done:[],crew:[]});
    ship.route=1;
    draw();
    q('setSail').click();
    q('board').click();
    check(calls.at(-1).route===1,'board selected route');
    v.ready=[crew[1]];
    draw();
    q('ship').click();
    page('dock');
    check(!q('fit') && !q('removeFit'),'lock when ready');
    v.ready=[];
    ship.nextPlan={slot:1,host:crew[1],yes:[crew[1]]};
    draw();
    check(squadNotice(s)==='下周邀约','next notice');
    q('daily').click();
    q('toVoyage').click();
    q('rsvp').click();
    return calls.map(op=>op.kind);
}

async function harbor(lang) {
    const {createSquadView,squadNotice}=await import('/js/views/adventure/view_island_squad.js');
    const {setTranslator}=await import('/js/locale_runtime.js');
    const txt=lang==='zh'?'':await (await fetch('/data/adventure/locale/'+lang+'.txt')).text();
    const strings=new Map(txt.split(/\r?\n/).map(x=>x.split('||')));
    setTranslator(s=>strings.get(s)||s,lang);
    const members=['星雨','小满','Phoenix','南风'].map((name,i)=>({
        id:String(i+1).repeat(32),name,joined:true,wish:-1,answered:'',
    }));
    const ship={gear:[0,5,6,11],counts:Array(12).fill(2),route:0,clears:[1,1,1]};
    const peer={id:'3'.repeat(32),name:1,guests:0,visitors:0,gear:[4,5,6,7],shine:[1,1,1,1],received:-1,sent:-1};
    const h={open:false,visiting:'',ships:[peer],gifts:[0,0,0],guests:0,book:[],wins:0,raid:null};
    const v={ship,ready:[],phase:'port',slot:-1,week:20801,now:0,yes:[],crew:[]};
    const s={id:'6'.repeat(32),name:0,week:20801,today:20806,me:0,days:3,xp:16,awards:[0,1,0],members,voyage:v,harbor:h};
    const body=document.querySelector('.visit-body'),calls=[];
    const check=(v,k)=>{if (!v) throw Error(k+' / '+lang);};
    const draw=()=>{
        body.replaceChildren();
        view.show({squad:s},body);
        check(body.scrollWidth<=body.clientWidth+1,'overflow in '+(h.raid?.phase||'port'));
    };
    const view=createSquadView(op=>calls.push(op),()=>{},draw,'en');
    const q=k=>body.querySelector('[data-squad="'+k+'"]');
    const sign=i=>body.querySelector('[data-sign="'+i+'"]').click();
    draw();
    q('harbor').click();
    check(!q('harborVisit'),'opt in first');
    q('harborShow').click();
    h.open=true;draw();q('harborVisit').click();
    h.visiting=peer.id;draw();
    check(q('harborSend').disabled,'no unintentional gift');
    q('harborGift').click();q('harborSend').click();
    peer.sent=0;peer.received=2;peer.friends=true;
    h.book=[{id:peer.id,name:1,wins:0}];draw();
    check(!q('harborSend'),'no duplicates');
    q('harborBook').click();q('harborBack').click();q('harborInvite').click();
    const one=()=>({name:'<船员显示名>'.repeat(3),step:0});
    const r=h.raid={run:'a'.repeat(32),target:peer.id,me:-1,phase:'lobby',host:false,mine:[one(),one()],other:[one(),one(),one(),one()]};
    draw();
    check(squadNotice(s)==='联航邀请' && !q('fleetStart'),'must join');
    q('fleetJoin').click();r.mine.unshift(one());r.me=0;draw();q('fleetStart').click();
    r.phase='signal';draw();
    check(body.querySelector('.hb-seats .hb-seat:last-child').textContent==='—','no boarding once underway');
    sign(0);
    r.phase='match';r.from=0;r.incoming=1;
    for (const m of [...r.mine,...r.other]) m.step=1;
    draw();q('fleetRecall').click();sign(4);check(body.querySelector('.sq-miss'),'retry mismatched symbol');
    sign(1);r.from=3;draw();check(q('fleetRecall'),'new partner even for same signal');
    q('fleetRecall').click();sign(1);
    check(calls.at(-1).from===3,'explicit sender on second response');
    r.phase='light';draw();q('fleetStep').click();q('fleetLight').click();
    check(body.querySelector('.sq-miss'),'cannot light outside gold band');
    q('fleetStep').click();q('fleetStep').click();q('fleetLight').click();
    r.me=-1;draw();check(!q('fleetLight') && !q('fleetCancel'),'spectators cannot light or cancel');
    check(squadNotice(s)==='星港观战' && !q('fleetJoin'),'no boarding while at sea');
    q('watchCheer').click();check(calls.at(-1).phase==='light','cheer tied to phase');
    r.cheers={sent:true,thanks:false};draw();
    check(!q('watchWave') && !q('watchCheer'),'no duplicate cheers or self-replies');
    r.me=0;r.cheers.sent=false;draw();q('watchWave').click();
    r.me=-1;r.cheers={sent:true,thanks:true};draw();q('watchNext').click();
    h.next={run:r.run,target:r.target,yes:true,mine:'<报名昵称>'.repeat(4),other:'',seconds:0};
    draw();check(body.querySelector('.hw-pending') && !q('watchNext'),'pending is separate from crew');
    check(squadNotice(s)==='已报名下一局','camp keeps signup visible');
    q('watchCancel').click();
    delete r.cheers;
    delete h.next;
    r.phase='won';h.book[0].wins=h.wins=1;draw();q('fleetBook').click();q('harborBack').click();
    q('fleetAgain').click();
    h.next={run:r.run,target:r.target,yes:true,mine:'<报名昵称>'.repeat(4),other:'',seconds:0};
    draw();check(!q('fleetAgain') && q('watchAgain'),'single rematch action');
    q('fleetDock').click();h.raid=null;draw();
    check(squadNotice(s)==='下一局集合' && q('watchAgain'),'signed up even after docking');
    q('watchAgain').click();check(calls.at(-1).run===r.run,'new lobby uses current run');
    r.phase='lobby';r.run='b'.repeat(32);h.raid=r;
    h.next.run=r.run;h.next.seconds=45;draw();
    check(squadNotice(s)==='轮到你上船' && q('watchCancel') && q('fleetJoin') && !q('fleetCancel'),'voluntary boarding');
    r.other.length=3;
    h.next.other='阿澈';h.next.otherAway=true;h.next.seconds=15;draw();
    check(!q('watchWait') && body.querySelector('.hw-away'),'only boarded players can extend');
    r.me=1;h.next.mine='';h.next.yes=false;draw();check(!q('fleetStart'),'wait for signups');
    q('watchWait').click();check(calls.at(-1).kind==='waitHarbor' && calls.at(-1).run===r.run,'extend current run');
    h.next.extended=true;draw();check(!q('watchWait'),'one shared extension');
    delete h.next.otherAway;draw();check(!body.querySelector('.hw-away') && !q('fleetStart'),'still needs to board');
    delete h.next;draw();check(q('fleetStart'),'released when ready');
    return calls.map(op=>op.kind);
}

async function localPage(t) {
    const {chromium}=createRequire(path.resolve(process.env.HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser=await chromium.launch(process.env.HAQI_BROWSER_PATH?
        {executablePath:process.env.HAQI_BROWSER_PATH}:{channel:'msedge'});
    t.after(()=>browser.close());
    const page=await browser.newPage();
    await page.route('http://localhost/**',route=>{
        const name=new URL(route.request().url()).pathname.slice(1);
        if (!name) return route.fulfill({contentType:'text/html',body:frame});
        if (!/^(js|css|data)\/[a-zA-Z0-9_/.-]+$/.test(name) || name.includes('..')) return route.abort();
        return route.fulfill({path:path.join(root,name)});
    });
    await page.goto('http://localhost/');
    return page;
}

const screens=[['en',320,660],['ja',740,360],['ko',360,740],['zh',432,820]];
test('星港展示、登船回礼、跨队双航标与灯塔手动模式',{skip:!process.env.HAQI_PLAYWRIGHT},async t=>{
    const page=await localPage(t);
    for (const [lang,width,height] of screens) {
        await page.setViewportSize({width,height});
        assert.deepEqual(await page.evaluate(harbor,lang),['showHarbor','visitHarbor','giftHarbor','inviteHarbor',
            'joinHarbor','startHarbor','sendHarbor','matchHarbor','matchHarbor','lightHarbor',
            'cheerHarbor','waveHarbor','nextHarbor','nextHarbor','inviteHarbor','cancelHarbor','againHarbor','waitHarbor']);
    }
});
test('小队多封信翻页、重试、轮询换信和双语界面布局',{skip:!process.env.HAQI_PLAYWRIGHT},async t=>{
    const page=await localPage(t);
    for (const [lang,width,height] of screens) {
        await page.setViewportSize({width,height});
        const calls=await page.evaluate(exercise,lang);
        assert.deepEqual(calls,[['thankSquad','2'.repeat(32),20810],['readSquad','2'.repeat(32),20809]]);
    }
});

test('周末远征四语布局、赴约提醒、各关误操作不发请求',{skip:!process.env.HAQI_PLAYWRIGHT},async t=>{
    const page=await localPage(t);
    for (const [lang,width,height] of screens) {
        await page.setViewportSize({width,height});
        const calls=await page.evaluate(voyage,lang);
        assert.deepEqual(calls,['planSquad','rsvpSquad','readySquad','startSquad',
            'beaconSquad','matchSquad','steerSquad','igniteSquad']);
    }
});

test('星舟换装只在确认后共享，换装署名、航线与下周邀约在四个视口可用',{skip:!process.env.HAQI_PLAYWRIGHT},async t=>{
    const page=await localPage(t);
    for (const [lang,width,height] of screens) {
        await page.setViewportSize({width,height});
        assert.deepEqual(await page.evaluate(shipWorkshop,lang),['fitSquad','routeSquad','readySquad','rsvpNextSquad']);
    }
});

async function alliance(lang) {
    const {createSquadView}=await import('/js/views/adventure/view_island_squad.js');
    const {setTranslator}=await import('/js/locale_runtime.js');
    const txt=lang==='zh'?'':await (await fetch('/data/adventure/locale/'+lang+'.txt')).text();
    const strings=new Map(txt.split(/\r?\n/).map(x=>x.split('||')));
    setTranslator(s=>strings.get(s)||s,lang);
    const members=['星雨','小满','小禾','南风'].map((name,i)=>({
        id:String(i+1).repeat(32),name,joined:true,wish:-1,answered:'',
    }));
    const ship={gear:[0,5,6,11],counts:Array(12).fill(2),route:0,clears:[1,1,1]};
    const peer={id:'a'.repeat(28)+'ffff',name:1,wins:0};
    const h={open:false,visiting:'',ships:[],gifts:[0,1,0],guests:0,book:[peer],wins:0,raid:null};
    const v={ship,ready:[],phase:'port',slot:-1,now:0,yes:[],crew:[]};
    const s={id:'b'.repeat(28)+'ffff',name:1,week:20801,today:20803,me:0,xp:16,days:1,awards:[0,1,0],members,voyage:v,harbor:h};
    const body=document.querySelector('.visit-body'),calls=[];
    const check=(v,k)=>{if (!v) throw Error(k+' / '+lang);};
    const draw=()=>{
        body.replaceChildren();
        view.show({squad:s},body);
        check(body.scrollWidth<=body.clientWidth+1,'overflow in '+body.querySelector('.sq-panel').dataset.harbor);
    };
    const view=createSquadView(op=>calls.push(op),()=>{},draw,'en');
    const q=k=>body.querySelector('[data-squad="'+k+'"]');
    draw();q('harbor').click();q('harborBook').click();
    check(body.innerText.includes('AFFFF'),'extend duplicate suffix');
    q('harborPlan').click();
    check(q('fleetSendPlan').disabled,'no default schedule');
    q('fleetSlot').click();draw();q('fleetSendPlan').click();
    check(calls[0].target===peer.id && calls[0].run==='','send to peer only');
    h.meeting={...peer,run:'c'.repeat(32),week:s.week,slot:0,host:true,yes:true,mine:1,other:0,arrived:0,across:0};
    draw();q('fleetEdit').click();
    body.querySelector('[data-slot="1"]').click();q('fleetSendPlan').click();
    check(calls.at(-1).run===h.meeting.run,'retain revision');
    h.meeting={...h.meeting,run:'d'.repeat(32),yes:false,host:false,mine:0,other:2,slot:3};
    draw();check(!q('fleetSendPlan'),'new offer discards stale draft');
    q('fleetDecline').click();q('linkKeep').click();q('fleetDecline').click();
    h.meeting.mine=1;draw();
    check(!q('linkConfirm') && !q('fleetDecline'),'teammate already accepted while declining');
    q('fleetRsvp').click();
    q('linkSwitch').click();q('allySend').click();
    h.alliance={...peer,run:'e'.repeat(32),host:true,yes:true,mine:2,other:1};
    draw();check(!q('buildBeacon'),'two votes on each side');
    h.alliance.other=2;
    const i=h.alliance.island={week:s.week,part:1,mine:[],other:[{name:'<同名>'.repeat(5),note:0}],done:false,sailed:false};
    draw();check(q('buildBeacon').disabled,'choose a note first');
    q('buildNote').click();draw();q('buildBeacon').click();
    i.mine=[{name:'星雨',note:0},{name:'小满',note:2}];i.done=true;
    draw();check(!q('buildBeacon') && body.querySelector('[data-beacon="lit"]'),'no duplicate builds');
    q('nextBuilder').click();check(body.innerText.includes('小满'),'second lantern signature');
    q('allyQuit').click();q('linkKeep').click();q('linkSwitch').click();
    Object.assign(h.meeting,{yes:true,mine:1});
    draw();q('fleetEdit').click();
    h.meeting.due=true;
    draw();check(!q('fleetSendPlan'),'cannot reschedule once check-in starts');
    q('fleetDelay').click();
    q('fleetArrive').click();
    h.meeting.here=true;h.meeting.arrived=1;draw();
    check(q('harborShow') && !q('fleetRally'),'voluntary display');
    h.meeting.wait=4;
    h.meeting.trail={turn:2,code:44,mine:1,other:1};
    draw();q('trailPlay').click();q('trailReady').click();
    const pick=i=>body.querySelector('[data-sign="'+i+'"]').click();
    pick(1);pick(2);
    check(body.querySelector('.sq-miss') && body.querySelectorAll('[data-mark]').length===1,'preserve first answer');
    q('trailPeek').click();q('trailReady').click();pick(3);pick(4);
    check(calls.at(-1).turn===2 && calls.at(-1).value===44,'match last buoy');
    h.meeting.trail={turn:3,code:-1,mine:2,other:1};
    draw();q('trailAgain').click();q('trailBack').click();
    q('fleetOffer').click();
    check(q('fleetSendPlan').disabled,'choose a new date explicitly');
    q('fleetSlot').click();q('fleetSendPlan').click();
    check(calls.at(-1).week===s.week+7,'next available weekend');
    h.meeting.offer={key:'1'.repeat(32),week:s.week+7,slot:0,ours:true,own:true};
    draw();q('offerView').click();check(!q('offerAccept'),'cannot accept for the other team');
    h.meeting.offer={key:'2'.repeat(32),week:s.week+7,slot:1,ours:false,own:false};
    draw();q('offerView').click();q('offerAccept').click();
    h.meeting.offer.key='3'.repeat(32);
    draw();check(!q('offerConfirm'),'never submit a stale confirmation');
    q('offerView').click();q('offerAccept').click();q('offerConfirm').click();
    check(calls.at(-1).key===h.meeting.offer.key,'reply to the correct offer');
    return calls.map(op=>op.kind);
}

test('伙伴册错峰邀约、重名小队、换约、灯塔留言和到港在四语小屏可用',{skip:!process.env.HAQI_PLAYWRIGHT},async t=>{
    const page=await localPage(t);
    for (const [lang,width,height] of [...screens,['zh',390,740],['en',1120,850]]) {
        await page.setViewportSize({width,height});
        assert.deepEqual(await page.evaluate(alliance,lang),
            ['planHarbor','planHarbor','replyHarbor','allyHarbor','buildHarbor','delayHarbor','arriveHarbor',
                'trailHarbor','trailHarbor','offerHarbor','resolveHarbor']);
    }
});
