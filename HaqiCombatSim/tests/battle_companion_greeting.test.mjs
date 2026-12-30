import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createOpenRingController} from '../js/adventure/open_ring_controller.js';
import {buildSquadGreeting, companionQuickReplies, generateCompanionReply} from '../js/open_ring_companion_core.js';
import {buildWordIndex, canonicalWord, matchWordText, parseWordLexicon} from '../js/word_lexicon_core.js';

const partner = {id:'leaf',name:'夏叶',school:'life'};
const questCtx = {questTitle:'开启全新魔法之旅',bossName:'生命侦察兵',bossEn:'Life Scout'};
const pairs = [
    ['en','zh-CN','Hello!','Jump with me!','hello','jump'],
    ['zh-CN','ja','你好！','一起跳吧！','你好','跳'],
    ['ja','zh-CN','こんにちは！','一緒にジャンプ！','こんにちは','ジャンプ'],
    ['ko','zh-CN','안녕!','같이 점프하자!','안녕','점프'],
];

function scene(t, target, native) {
    t.mock.timers.enable({apis:['setTimeout']});
    const save={seed:42,name:'晴空',school:'fire',languageLearning:{target,native}};
    const ctx={save,stage:'world',world:null};
    const actions=[],practice=[];
    const social={team:[partner],actors:[],playPairedAction:(...a)=>actions.push(a),dismissCompanion:()=>{social.team=[];}};
    const ctrl=createOpenRingController({getContext:()=>ctx,islandSocial:()=>social,
        onPracticeWords:(...args)=>practice.push(args)});
    ctrl.toggleCompanionChat(true);
    return {ctrl,ctx,actions,practice,social};
}

for (const [target,native,hello,jump,helloWord,jumpWord] of pairs) {
    test(target+' 随行问候可点选，手动输入整句只记一个目标词',t=>{
        const {ctrl,ctx,actions,practice}=scene(t,target,native);
        const model=ctrl.companionUiModel(),lang=model.lang;
        assert.deepEqual(model.quickReplies.slice(0,2).map(q=>q.label),[hello,jump]);
        assert.ok(model.messages[0].text.includes(hello));
        assert.ok(!model.messages[0].text.includes('heal'));
        assert.equal(model.quickReplies[0].hint,native==='ja'?'こんにちは！':'你好！');
        const tree=buildWordIndex(parseWordLexicon(readFileSync(new URL('../data/adventure/locale/word_'+lang+'.txt',import.meta.url),'utf8'),lang));
        ctx.world={encounters:[],npcs:[]};
        for (const [label,kind] of [[hello,'greet'],[jump,'jump']]) {
            ctrl.sendCompanionChat(label,{input:'read'});
            t.mock.timers.tick(1500); t.mock.timers.tick(300);
            assert.deepEqual(actions.at(-1),[partner.id,kind]);
            assert.equal(ctrl.companionUiModel().messages.at(-1).sender,'ai');
        }
        assert.equal(practice.length,0);
        for (const text of [hello+'?',hello+' extra','!!!',target==='ja'?'안녕!':'こんにちは！',jump]) {
            ctrl.sendCompanionChat(text);
        }
        assert.equal(practice.length,2);
        assert.notEqual(practice[0][3],practice[1][3]);
        for (const [i,word] of [helloWord,jumpWord].entries()) {
            assert.deepEqual(practice[i].slice(0,3),[[word],lang,'text']);
            assert.ok(canonicalWord(tree,word));
            assert.ok(matchWordText(tree,[hello,jump][i]).some(token=>token.id===canonicalWord(tree,word)));
        }
        t.mock.timers.tick(1500); t.mock.timers.tick(300);
        assert.deepEqual(actions.map(a=>a[1]),['greet','jump','jump']);
    });
}

test('日韩语随行快捷活动和战后问候匹配目标语，手打问候能接到邀跳',()=>{
    for (const [lang,script,locale,hi] of [['ja',/[ぁ-ヿ]/,'ja-JP','こんにちは'],['ko',/[가-힣]/,'ko-KR','안녕하세요']]) {
        const options=companionQuickReplies(lang,questCtx);
        assert.equal(options.length,4);
        for (const [i,option] of options.entries()) {
            assert.match(option.label,script);
            const reply=generateCompanionReply({partner,input:option.label,lang,questCtx});
            assert.equal(reply.action,['boss','quest','fish',null][i]);
            assert.match(reply.text,script);
            assert.equal(reply.voiceLocale,locale);
        }
        for (const won of [true,false]) assert.match(buildSquadGreeting({partner,lang,won}).text,script);
        assert.equal(generateCompanionReply({partner,input:hi,lang}).action,'greet');
    }
});

test('邀跳后离队、切换语言或换岛，旧应答和动作不追到新伙伴身上',t=>{
    const {ctrl,ctx,actions,social}=scene(t,'ja','zh-CN');
    ctx.world={encounters:[]};
    ctrl.sendCompanionChat('一緒にジャンプ！',{input:'read'});
    ctx.save.languageLearning.target='ko';
    t.mock.timers.tick(1500);
    assert.equal(ctrl.companionUiModel().messages.at(-1).sender,'hero');
    ctrl.sendCompanionChat('같이 점프하자!',{input:'read'});
    t.mock.timers.tick(1500);
    assert.equal(ctrl.companionUiModel().messages.at(-1).sender,'ai');
    ctx.world={encounters:[]};
    t.mock.timers.tick(300);
    ctrl.sendCompanionChat('같이 점프하자!',{input:'read'});
    t.mock.timers.tick(1500);
    ctrl.runCompanionActivity('leave');
    social.team=[{...partner,id:'different'}];
    t.mock.timers.tick(300);
    assert.deepEqual(actions,[]);
});

test('同跳时侧边站位避开障碍，移动、结束后仍按队长足迹跟随',async()=>{
    const {pairedJumpSpot,stepSocialActors}=await import('../js/adventure_social_motion_core.js');
    const world={zone:'camp',w:2000,h:2000,buildings:[],trees:[],npcs:[],paths:[]};
    const actor={profile:partner,position:{x:500,y:500},path:[],facing:0};
    const actors=[actor],leader={x:500,y:500,facing:0},opts={team:[partner.id],leader,seedTrail:true};
    stepSocialActors(actors,world,.01,opts);
    const slot={...actor.position};
    const first=pairedJumpSpot(world,leader,actor,actors);
    assert.ok(Math.abs(first.to.x-leader.x)>70);
    world.movementExclusions=[{...first.to,radius:25}];
    const second=pairedJumpSpot(world,leader,actor,actors);
    assert.ok((first.to.x-leader.x)*(second.to.x-leader.x)<0);
    world.movementExclusions.push({...second.to,radius:25});
    assert.equal(pairedJumpSpot(world,leader,actor,actors),null);
    world.movementExclusions=[];
    const gesture={at:0,until:3600,sideStep:first};
    stepSocialActors(actors,world,.01,{...opts,gesture,now:800});
    assert.deepEqual(actor.position,first.to);
    stepSocialActors(actors,world,.01,{...opts,gesture,now:3600});
    assert.deepEqual(actor.position,slot);
    stepSocialActors(actors,world,.01,{...opts,gesture,now:1600,leader:{x:500,y:505}});
    assert.equal(actor.position.x,500);
});

test('邀请未接受时更换学习语言，邀请条、头顶招呼与入队首句同步',t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    const save={position:{x:500,y:500},seed:88,school:'fire',languageLearning:{target:'ja',native:'zh-CN'}};
    const world={zone:'camp',w:2000,h:2000,buildings:[],trees:[],npcs:[],paths:[],encounters:[]};
    const actor={profile:{...partner,snapshot:{unit:{}}},position:{x:535,y:500},path:[],facing:0};
    const social={actors:[actor],team:[]};
    const ctrl=createOpenRingController({getContext:()=>({stage:'world',save,world,assets:{content:{}}}),islandSocial:()=>social});
    ctrl.tick(100,.01);
    ctrl.tick(2250,.01);
    assert.match(ctrl.welcomeInviteUiModel().line.text,/こんにちは/);
    save.languageLearning.target='ko';
    ctrl.tick(2350,.01);
    const invite=ctrl.welcomeInviteUiModel();
    assert.match(invite.line.text,/안녕/);
    assert.ok(ctrl.worldBubbles.some(b=>b.partnerId===partner.id && b.text===invite.line.text));
    ctrl.acceptWelcomeInvite();
    const welcome=ctrl.worldBubbles.find(b=>b.partnerId===partner.id);
    const deadline=welcome.until;
    save.languageLearning.target='en';
    ctrl.tick(Math.min(deadline-10,2400),.01);
    assert.equal(welcome.text,"Hello! We're a team now!");
    assert.equal(welcome.hint,'你好！我们是队友啦！');
    assert.equal(welcome.until,deadline);
    ctrl.toggleCompanionChat(true);
    assert.match(ctrl.companionUiModel().messages.at(-1).text,/안녕/);
});

test('倒数时先让两人看清彼此，草稿未发保留窗口，打出邀跳原句也能收起窗口',t=>{
    const {ctrl,ctx}=scene(t,'en','zh-CN');
    ctx.world={encounters:[]};
    ctrl.worldBubbles.push({actorId:'passerby',text:'Hi!',until:6000});
    ctrl.sendCompanionChat('Jump with me!',{input:'read',keepDraft:true});
    assert.ok(ctrl.companionUiModel().chatOpen);
    t.mock.timers.tick(1300);
    assert.deepEqual(ctrl.worldBubbles.map(b=>b.text),['One, two, three, jump!']);
    ctrl.sendCompanionChat('Jump with me!');
    assert.ok(!ctrl.companionUiModel().chatOpen);
    assert.ok(ctrl.worldBubbles.some(b=>b.actorId==='passerby'));
});

test('途中离队只取消结伴前往的钓点，独自点海面的路径保留',async t=>{
    const {createAdventureSessionState}=await import('../js/adventure/session_state.js');
    const {ctrl,ctx,social}=scene(t,'en','zh-CN');
    const session=createAdventureSessionState();
    Object.assign(ctx,{world:{encounters:[]},setFishingApproach:session.setFishingApproach,clearMovementPath:session.clearMovementPath});
    let removed=0;
    for(const shared of [false,true]){
        social.team=[partner];
        session.path=[{x:15,y:20}];
        ctx.fishingApproach={withCompanion:shared?()=>true:undefined,dismissNotice:()=>removed++};
        session.setFishingApproach(ctx.fishingApproach);
        const before=removed;
        ctrl.runCompanionActivity('leave');
        assert.equal(session.path.length,shared?0:1);
        assert.equal(!!session.fishingApproach,!shared);
        assert.equal(removed-before,shared?1:0);
    }
});

test('收鱼时用学习语言邀约，答复按当前队友记入聊天，点选不记练习',t=>{
    const {ctrl,ctx,practice,social}=scene(t,'en','zh-CN');
    ctx.world={encounters:[]};
    const invite=ctrl.fishingReaction('normal',true);
    assert.equal(invite.name,partner.name);
    assert.equal(invite.line.text,'Nice catch! One more?');
    assert.equal(invite.line.hint,'钓得好！再来一竿？');
    assert.equal(invite.reply('again'),true);
    assert.equal(invite.reply('rest'),false);
    assert.deepEqual(ctrl.companionUiModel().messages.slice(-2).map(m=>[m.sender,m.text]),[
        ['ai',invite.line.text],['hero','One more!']
    ]);
    const large=ctrl.fishingReaction('large',true);
    assert.match(large.line.text,/big/i);
    ctx.save.languageLearning.target='ko';
    assert.equal(large.reply('again'),false);
    const ko=ctrl.fishingReaction('huge',true);
    assert.match(ko.line.text,/[가-힣]/);
    assert.equal(ko.reply('rest'),true);
    assert.equal(ctrl.companionUiModel().messages.at(-1).lang,'ko');
    const old=ctrl.fishingReaction('normal',true);
    social.team=[];
    assert.equal(old.reply('again'),false);
    assert.equal(ctrl.fishingReaction('normal',true),null);
    assert.deepEqual(practice,[]);
});

test('渔具或精力不足只庆祝，不承诺下一竿',t=>{
    const {ctrl,ctx}=scene(t,'ja','en');
    ctx.world={encounters:[]};
    const cheer=ctrl.fishingReaction('normal',false);
    assert.equal(cheer.line.hint,'Nice catch!');
    assert.match(cheer.line.text,/[ぁ-ヿ]/);
    assert.equal(cheer.again,undefined);
    assert.equal(cheer.reply,undefined);
});

for (const [target,native,tip,word] of [
    ['en','zh-CN','Press the gold arrow!','press'],
    ['zh-CN','en','按金色箭头！','按'],
    ['ja','zh-CN','金色の矢印を押してね！','押す'],
    ['ko','zh-CN','금색 화살표를 눌러 봐!','누르다'],
]) test(target+' 空竿提示说清按哪个键，只记录一次主动答复',t=>{
    const {ctrl,ctx,social,practice}=scene(t,target,native);
    ctx.world={encounters:[]};
    const before=ctrl.companionUiModel().messages.length;
    assert.equal(ctrl.fishingReaction('miss',false),null);
    const offer=ctrl.fishingReaction('miss',true);
    assert.equal(offer.line.text,tip);
    assert.equal(offer.line.hint,native==='en'?'Press the gold arrow!':'按金色箭头！');
    const index=buildWordIndex(parseWordLexicon(readFileSync(new URL('../data/adventure/locale/word_'+offer.lang+'.txt',import.meta.url),'utf8'),offer.lang));
    assert.ok(matchWordText(index,tip).some(token=>token.id===word));
    assert.equal(offer.reply('again'),true);
    assert.equal(offer.reply('rest'),false);
    assert.deepEqual(ctrl.companionUiModel().messages.slice(before).map(m=>[m.sender,m.text]),[
        ['ai',tip],['hero',offer.again.text],
    ]);
    const next=ctrl.fishingReaction('miss',true);
    social.team=[];
    assert.equal(next.reply('rest'),false);
    assert.equal(ctrl.fishingReaction('miss',true),null);
    assert.deepEqual(practice,[]);
});

for (const [target,native,call,words] of [
    ['en','zh-CN',"I'll show you!",['Up!','Right!','Down!','Left!']],
    ['zh-CN','ja','我来指方向！',['向上！','右边！','向下！','左边！']],
    ['ja','zh-CN','方向を教えるね！',['上！','右！','下！','左！']],
    ['ko','en','방향을 알려 줄게!',['위!','오른쪽!','아래!','왼쪽!']],
]) test(target+' 连续空竿后，答应再试才指方向，不在聊天刷屏，切换语言或伙伴就停止',t=>{
    const {ctrl,ctx,social,practice}=scene(t,target,native);
    ctx.world={encounters:[]};
    assert.equal(ctrl.fishingReaction('miss',true).direction,undefined);
    const offer=ctrl.fishingReaction('miss',true,true);
    assert.equal(offer.line.text,call);
    assert.equal(offer.direction('up'),null);
    assert.equal(offer.canReview(),false);
    assert.equal(offer.reply('again'),true);
    assert.equal(offer.canReview(),true);
    const before=ctrl.companionUiModel().messages.length;
    const index=buildWordIndex(parseWordLexicon(readFileSync(new URL('../data/adventure/locale/word_'+offer.lang+'.txt',import.meta.url),'utf8'),offer.lang));
    for(const [i,id] of ['up','right','down','left'].entries()){
        const line=offer.direction(id);
        assert.equal(line.text,words[i]);
        assert.notEqual(line.hint,line.text);
        assert.equal(matchWordText(index,line.text).length,1,line.text);
    }
    assert.equal(ctrl.companionUiModel().messages.length,before);
    assert.deepEqual(practice,[]);
    ctx.save.languageLearning.target=target==='en'?'ja':'en';
    assert.equal(offer.direction('up'),null);
    assert.equal(offer.canReview(),false);
    ctx.save.languageLearning.target=target;
    const stopped=ctrl.fishingReaction('miss',true,true);
    assert.ok(stopped.reply('rest'));
    assert.equal(stopped.direction('up'),null);
    social.team=[];
    assert.equal(offer.direction('left'),null);
});

test('收鱼后可出方向题，不能借此在下一竿主动指路或替玩家回答',t=>{
    const {ctrl,ctx,practice,social}=scene(t,'en','zh-CN');
    ctx.world={encounters:[]};
    for(const canCast of [true,false]){
        const offer=ctrl.fishingReaction('normal',canCast);
        assert.equal(offer.direction,undefined);
        const before=ctrl.companionUiModel().messages.length;
        assert.equal(offer.quiz.canReview(),true);
        assert.equal(offer.quiz.direction('left').text,'Left!');
        assert.equal(offer.quiz.direction('left').hint,'左边！');
        assert.equal(ctrl.companionUiModel().messages.length,before);
        const world=ctx.world;
        ctx.world={encounters:[]};
        assert.equal(offer.quiz.canReview(),false);
        ctx.world=world;
        ctx.save.languageLearning.target='ko';
        assert.equal(offer.quiz.direction('left'),null);
        ctx.save.languageLearning.target='en';
        if(canCast)assert.equal(offer.reply('again'),true);
        else social.team=[];
        assert.equal(offer.quiz.canReview(),false);
        assert.equal(offer.quiz.direction('left'),null);
    }
    assert.deepEqual(practice,[]);
});

test('离队告别避开任务栏和底部操作区，视野充足仍在头顶',async t=>{
    const {ctrl,ctx,social}=scene(t,'en','zh-CN');
    ctx.world={encounters:[]};
    social.actors=[{profile:partner,position:{x:160,y:204}}];
    ctrl.runCompanionActivity('leave');
    const [bye]=ctrl.worldBubbles;
    assert.equal(bye.text,'See you later!');
    assert.equal(bye.farewell,true);
    const {measureWorldSpeechHud}=await import('../js/views/adventure/view_open_ring.js');
    const {createOpenRingPass}=await import('../js/adventure/renderer/open_ring_pass.js');
    const hud={getBoundingClientRect:()=>({x:0,y:0}),querySelectorAll:()=>[{
        matches:()=>true,getBoundingClientRect:()=>({x:96,y:66,width:212,height:106}),
    }]};
    assert.equal(measureWorldSpeechHud(null,[{pairedJump:true}],[]),null);
    for(const [width,height,y] of [[320,568,204],[568,320,5],[568,320,265],[390,844,400]]){
        const boxes=[];
        const canvas={clientWidth:width,clientHeight:height};
        const draw=new Proxy({canvas,measureText:s=>({width:s.length*6}),createLinearGradient:()=>({addColorStop(){}}),
            roundRect:(x,y,w,h,r)=>{if(r===10)boxes.push({x,y,w,h});}}, {get:(o,k)=>o[k]??(()=>{})});
        const pass=createOpenRingPass({ctx:draw,cam:{x:0,y:0,scale:1},reducedMotion:{matches:false}});
        const worldBubbles=[{...bye,y}];
        const speechHud=measureWorldSpeechHud(hud,worldBubbles,[]);
        pass.drawEffectsAndBubbles([],{time:0,worldBubbles,speechHud});
        assert.equal(boxes.length,1);
        const box=boxes[0];
        assert.ok(box.y>=180&&box.y+box.h<=height-48,JSON.stringify(box));
        if(height===844)assert.ok(box.y+box.h<y);
        if(width===320){
            boxes.length=0;
            const ring={x:160,y:446,battle:{sides:{near:[],far:[]},unitsById:{}},
                bubbles:[{x:160,y:438,text:'dont worry i got heals',hint:'放心我有加血',until:4200}]};
            pass.drawEffectsAndBubbles([ring],{time:0,worldBubbles,speechHud});
            assert.equal(boxes.length,2);
            const [a,b]=boxes;
            assert.ok(b.x+b.w<=a.x||b.x>=a.x+a.w||b.y+b.h<=a.y||b.y>=a.y+a.h,JSON.stringify(boxes));
        }
    }
});

test('路人接话按实际换行尺寸避开任务、主角和前一句，转屏后重算',async()=>{
    const {measureWorldSpeechHud}=await import('../js/views/adventure/view_open_ring.js');
    const {createOpenRingPass}=await import('../js/adventure/renderer/open_ring_pass.js');
    const cam={x:513,y:282,scale:0.82};
    const boxes=[],canvas={};
    const draw=new Proxy({canvas,measureText:s=>({width:s.length*6}),createLinearGradient:()=>({addColorStop(){}}),
        roundRect:(x,y,w,h,r)=>{if(r===10)boxes.push({x:(x-cam.x)*cam.scale,y:(y-cam.y)*cam.scale,width:w*cam.scale,height:h*cam.scale});}}, {get:(o,k)=>o[k]??(()=>{})});
    const pass=createOpenRingPass({ctx:draw,cam});
    const speakers=[
        {actorId:'flower',speakerName:'小葵',text:'i almost caught a huge fish by the shore',hint:'我刚才在海边差点钓到一条大鱼'},
        {actorId:'moon',speakerName:'露娜',text:'no way! show me the spot later',hint:'真的假的？一会儿带我去看看'},
    ].map(b=>({...b,x:cam.x+270/cam.scale,y:cam.y+125/cam.scale,until:4200}));
    for(const [width,height] of [[320,568],[568,320],[390,710],[844,390],[320,568]]){
        Object.assign(canvas,{clientWidth:width,clientHeight:height});
        boxes.length=0;
        const controls=[
            [8,8,196,55],[12,72,92,36],[8.5,101,165,22],[width-224,66,212,88.33],[12,height-40,93,28],[width-241,height-58,231,46],
        ].map(([x,y,width,height])=>({x,y,width,height}));
        const hud={getBoundingClientRect:()=>({x:21,y:5}),querySelectorAll:()=>controls.map(r=>({
            matches:()=>false,getBoundingClientRect:()=>({...r,x:r.x+21,y:r.y+5}),
        }))};
        const hero={x:cam.x+width/2/cam.scale,y:cam.y+(height/2-41)/cam.scale};
        const worldBubbles=speakers;
        const speechHud=measureWorldSpeechHud(hud,worldBubbles,[]);
        pass.drawEffectsAndBubbles([],{time:2000,worldBubbles,hero,speechHud});
        assert.equal(boxes.length,2,width+'px 时接话要可见');
        assert.ok(boxes[0].height>boxes[1].height);
        controls.push({x:width/2-22,y:height/2-110,width:44,height:87});
        for(const b of boxes){
            assert.ok(b.x>=7&&b.y>=7&&b.x+b.width<=width-7&&b.y+b.height<=height-7);
            for(const a of controls)assert.ok(b.x+b.width<=a.x||b.x>=a.x+a.width||b.y+b.height<=a.y||b.y>=a.y+a.height,
                JSON.stringify({width,height,a,b}));
            controls.push(b);
        }
    }
});

test('广场喝彩和法阵答谢在窄竖屏与短横屏同时完整可见',async()=>{
    const {measureWorldSpeechHud}=await import('../js/views/adventure/view_open_ring.js');
    const {createOpenRingPass}=await import('../js/adventure/renderer/open_ring_pass.js');
    for(const [width,height] of [[320,568],[568,320],[390,710]]){
        const boxes=[],canvas={clientWidth:width,clientHeight:height};
        const draw=new Proxy({canvas,measureText:s=>({width:s.length*6}),createLinearGradient:()=>({addColorStop(){}}),
            roundRect:(x,y,w,h,r)=>{if(r===10)boxes.push({x,y,w,h});}}, {get:(o,k)=>o[k]??(()=>{})});
        const pass=createOpenRingPass({ctx:draw,cam:{x:0,y:0,scale:1},reducedMotion:{matches:false}});
        const hero={x:width/2,y:height/2-41};
        const hud={getBoundingClientRect:()=>({x:0,y:0}),querySelectorAll:()=>[{
            matches:()=>true,getBoundingClientRect:()=>({x:width-224,y:66,width:212,height:89}),
        }]};
        const ring={x:width/2,y:height/2+174,battle:{sides:{near:[],far:[]},unitsById:{}},
            bubbles:[{x:35,y:height/2+144,text:'haha thanks! hop in!',hint:'哈哈谢啦，快进来！',until:4450}]};
        const worldBubbles=[{...hero,text:'wait can i jump in?',hint:'等下我能进来一起打吗？',until:3400}];
        const speechHud=measureWorldSpeechHud(hud,worldBubbles,[ring]);
        pass.drawEffectsAndBubbles([ring],{time:1200,worldBubbles,hero,speechHud});
        assert.equal(boxes.length,2);
        const [a,b]=boxes;
        assert.ok(b.x+b.w<=a.x||b.x>=a.x+a.w||b.y+b.h<=a.y||b.y>=a.y+a.h);
        for(const box of boxes){
            assert.ok(box.x>=7&&box.y>=7&&box.x+box.w<=width-7&&box.y+box.h<=height-7,JSON.stringify(box));
            assert.ok(box.x+box.w<=width-224||box.y>=155||box.y+box.h<=66);
        }
    }
});

test('短横屏手牌和施法牌名之间，长拼音释义随喝彩和答谢完整换行',async()=>{
    const {createOpenRingPass}=await import('../js/adventure/renderer/open_ring_pass.js');
    const scale=.82,boxes=[],lines=[];
    const ctx=new Proxy({canvas:{clientWidth:568,clientHeight:320},
        measureText:s=>({width:Array.from(s).reduce((n,ch)=>n+(/[\u3000-\u9fff！]/.test(ch)?12:5),0)}),
        createLinearGradient:()=>({addColorStop(){}}),
        roundRect:(x,y,w,h,r)=>{if(r===10)boxes.push({x:x*scale,y:y*scale,w:w*scale,h:h*scale});},
        fillText:text=>lines.push(text)}, {get:(o,k)=>o[k]??(()=>{})});
    const pass=createOpenRingPass({ctx,cam:{x:0,y:0,scale},reducedMotion:{matches:false}});
    const controls=[{x:8,y:8,width:196,height:55},{x:8,y:80,width:166,height:43},
        {x:344,y:66,width:212,height:89},{x:515,y:7,width:54,height:54},
        {x:12,y:280,width:93,height:28}];
    const question={x:325,y:60,spectatorCheer:true,text:'太强了！加油！',hint:'tài qiáng le, jiāyóu · So strong! Go team!',until:3400};
    const answer={x:150,y:156,cheerReply:true,text:'谢谢！快踩进法阵一起打！',
        hint:'xièxie! kuài cǎi jìn fǎzhèn · Thanks! Step into the ring!',until:4450};
    const ring={x:344,y:236,battle:{sides:{near:[],far:[]},unitsById:{}},bubbles:[answer]};
    // A long banner on the right leaves a column above the hand. A
    // centered banner during the next cast leaves only the side pocket.
    for(const [panel,banner] of [
        [{x:29,y:159,width:510,height:151},{x:333,y:8,width:109,height:36}],
        [{x:114,y:160,width:446,height:150},{x:277,y:8,width:69,height:39}],
    ]){
        boxes.length=lines.length=0;
        const hudRects=[...controls,panel,banner];
        pass.drawEffectsAndBubbles([ring],{time:1200,worldBubbles:[question],speechHud:{hudRects},spectatedRing:ring});
        assert.equal(boxes.length,2);
        assert.equal(lines.join('').replaceAll(' ',''),[question.text,question.hint,answer.text,answer.hint].join('').replaceAll(' ',''));
        const occupied=[...hudRects];
        for(const b of boxes){
            assert.ok(b.x>=7&&b.y>=7&&b.x+b.w<=561&&b.y+b.h<=313);
            for(const r of occupied)assert.ok(b.x+b.w<=r.x||b.x>=r.x+r.width||b.y+b.h<=r.y||b.y>=r.y+r.height);
            occupied.push({x:b.x,y:b.y,width:b.w,height:b.h});
        }
    }
});

test('侧边观战只把当前法阵的喝彩回应移入画面，转屏重算，走远不跟随',async()=>{
    const {createOpenRingPass}=await import('../js/adventure/renderer/open_ring_pass.js');
    const cam={x:510,y:280,scale:0.82};
    const canvas={},boxes=[];
    const draw=new Proxy({canvas,measureText:s=>({width:s.length*6}),createLinearGradient:()=>({addColorStop(){}}),
        roundRect:(x,y,w,h,r)=>{if(r===10)boxes.push({x:(x-cam.x)*cam.scale,y:(y-cam.y)*cam.scale,w:w*cam.scale,h:h*cam.scale});}},
    {get:(o,k)=>o[k]??(()=>{})});
    const pass=createOpenRingPass({ctx:draw,cam,reducedMotion:{matches:false}});
    const reply={unitId:'lead',cheerReply:true,text:'come in! ill heal u',hint:'进来吧，我奶你！',until:4450};
    const lead={id:'lead',slot:0};
    const ring={id:'camp',rx:204,ry:110,battle:{sides:{near:[lead],far:[]},unitsById:{lead}},bubbles:[reply]};
    for(const [width,height,offset] of [[320,568,-124],[568,320,-124],[320,568,-124],[320,568,-80]]){
        Object.assign(canvas,{clientWidth:width,clientHeight:height});
        const hero={x:cam.x+width/2/cam.scale,y:cam.y+(height/2-41)/cam.scale};
        Object.assign(ring,{x:hero.x+offset/cam.scale,y:hero.y+160});
        const worldBubbles=[{...hero,text:'whoa cool spell!',hint:'哇这招好帅！',until:3400}];
        const speechHud={hudRects:[{x:width-224,y:66,width:212,height:89},{x:width-242,y:height-58,width:232,height:46}]};
        boxes.length=0;
        pass.drawEffectsAndBubbles([ring],{time:1200,hero,worldBubbles,speechHud,spectatedRing:ring});
        assert.equal(boxes.length,2);
        const [a,b]=boxes;
        assert.ok(b.x+b.w<=a.x||b.x>=a.x+a.w||b.y+b.h<=a.y||b.y>=a.y+a.h);
        for(const box of boxes){
            assert.ok(box.x>=7&&box.y>=7&&box.x+box.w<=width-7&&box.y+box.h<=height-7,JSON.stringify(box));
            for(const r of speechHud.hudRects)assert.ok(box.x+box.w<=r.x||box.x>=r.x+r.width||box.y+box.h<=r.y||box.y>=r.y+r.height);
        }
    }
    for(const [spectatedRing,cheerReply] of [[null,true],[{id:'other'},true],[ring,false]]){
        boxes.length=0;
        ring.x=cam.x;
        reply.cheerReply=cheerReply;
        pass.drawEffectsAndBubbles([ring],{time:3600,speechHud:{hudRects:[]},spectatedRing});
        assert.ok(boxes.every(b=>b.x+b.w<0),'其他法阵和普通出牌不在屏幕边缘显示');
    }
    // Taking the quest pans up from the ring. Its idle speech used to
    // reappear below the screen even after the direct reply was cleared.
    reply.cheerReply=false;
    for (const [x,y] of [[cam.x+100,cam.y+240],[cam.x+300,cam.y+canvas.clientHeight/cam.scale+158]]) {
        Object.assign(ring,{x,y});
        boxes.length=0;
        pass.drawEffectsAndBubbles([ring],{time:3600,speechHud:{hudRects:[]},spectatedRing:null});
        assert.deepEqual(boxes,[],'离开法阵后不在边缘画出半截闲聊');
    }
});

test('旁观施法时，气泡给升起的牌名留出位置，牌名淡出后还原',async()=>{
    const {createOpenRingPass}=await import('../js/adventure/renderer/open_ring_pass.js');
    const lead={id:'lead',side:'near',school:'fire'};
    const battle={sides:{near:[lead],far:[]},unitsById:{lead},resolved:{cards:{}}};
    const ring={x:288,y:290,battle,bubbles:[{unitId:'lead',text:'ooh fire combo time',hint:'烈火连招来了',until:4400}]};
    const assets={dataset:{cards:{spell:{name:'烈火魔光'}}}};
    const reducedMotion={matches:false};
    const canvas={clientWidth:568,clientHeight:320};
    const stack=[];
    let origin={x:0,y:0},banner,bubble;
    const ctx=new Proxy({canvas,measureText:s=>({width:s.length*6}),createLinearGradient:()=>({addColorStop(){}}),
        save(){stack.push(origin);},restore(){origin=stack.pop();},
        translate(x,y){origin={x:origin.x+x,y:origin.y+y};},
        roundRect(x,y,w,h,r){
            if(r===9)banner={x:x+origin.x,y:y+origin.y,w,h};
            if(r===10)bubble={x,y,w,h};
        }}, {get:(o,k)=>o[k]??(()=>{})});
    const pass=createOpenRingPass({ctx,cam:{x:0,y:0,scale:1},reducedMotion,assets,effects:{draw(){}}});
    function render(progress,spectatedRing=null,hudRects=[],worldFocus=null){
        banner=bubble=null;
        ring.presentation={event:{type:'cast',caster:'lead',card:'spell'},progress};
        pass.drawEffectsAndBubbles([ring],{time:1000,speechHud:{hudRects,worldFocus},spectatedRing});
        assert.ok(bubble,'仍能读到台词');
        return bubble;
    }
    const before=render(0);
    assert.equal(banner,null);
    for(const reduced of [false,true]){
        reducedMotion.matches=reduced;
        let start;
        for(const p of [0.04,0.18,0.5,0.95]){
            const b=render(p);
            assert.ok(banner);
            assert.ok(b.x+b.w<=banner.x||b.x>=banner.x+banner.w||b.y+b.h<=banner.y||b.y>=banner.y+banner.h,
                JSON.stringify({banner,b}));
            start??=b;
            assert.deepEqual(b,start,'牌名升起时不让整句跟着抖动');
        }
    }
    assert.deepEqual(render(1),before);
    assert.equal(banner,null);

    // A roadside letter stays selectable under a nearby AI battle.
    // Reproduce the two overlaps seen on the narrow walk.
    render(.5);
    for(const focus of [banner,bubble]) {
        render(.5,null,[],focus);
        for(const box of [bubble,banner].filter(Boolean)) {
            assert.ok(box.x+box.w<=focus.x||box.x>=focus.x+focus.w||
                box.y+box.h<=focus.y||box.y>=focus.y+focus.h,JSON.stringify({focus,box}));
        }
    }
    assert.deepEqual(render(1),before,'离开来信后恢复原来的布局');

    // A focused hand on a short screen puts the caster under the top HUD.
    ring.y=181;
    const hudRects=[{x:8,y:8,width:196,height:55}];
    render(0.5,null,hudRects);
    assert.ok(banner.x<204&&banner.y<63,'其他战圈的施法不移到场内');
    render(0.5,ring,hudRects);
    assert.ok(banner.x>=204||banner.y>=63,'当前观战牌名避开角色血条');
    const {measureWorldSpeechHud}=await import('../js/views/adventure/view_open_ring.js');
    const hud={getBoundingClientRect:()=>({x:0,y:0}),querySelectorAll:()=>[]};
    ring.bubbles=[];
    assert.equal(measureWorldSpeechHud(null,[],[ring]),null);
    const letter={x:145,y:164,w:58,h:68};
    const focusHud=measureWorldSpeechHud(hud,[],[ring],null,letter);
    assert.equal(focusHud.worldFocus,letter,'没有路人台词时也保留信封与同行提示的位置');
    assert.ok(measureWorldSpeechHud(hud,[],[ring],ring),'台词结束后仍要避让施法牌名');
});

test('小屏围观时只剩对角空位，仍能读完路人接话',async()=>{
    const {createOpenRingPass}=await import('../js/adventure/renderer/open_ring_pass.js');
    const canvas={clientWidth:320,clientHeight:568};
    const boxes=[];
    const ctx=new Proxy({canvas,measureText:s=>({width:s.length*6}),createLinearGradient:()=>({addColorStop(){}}),
        roundRect:(x,y,w,h,r)=>{if(r===10)boxes.push({x,y,w,h});}}, {get:(o,k)=>o[k]??(()=>{})});
    const pass=createOpenRingPass({ctx,cam:{x:0,y:0,scale:1}});
    const hudRects=[{x:0,y:0,width:320,height:160},{x:0,y:215,width:320,height:353},
        {x:0,y:160,width:120,height:55},{x:260,y:160,width:60,height:55}];
    const worldBubbles=[{x:38,y:400,speakerName:'海生',text:'im in if u go',hint:'你去我也去',until:3000}];
    pass.drawEffectsAndBubbles([],{time:1000,worldBubbles,speechHud:{hudRects}});
    assert.equal(boxes.length,1);
    const [b]=boxes;
    assert.ok(b.x>=128&&b.y>=168&&b.x+b.w<=252&&b.y+b.h<=207);
});

test('小屏帮忙镜头拉远时，答谢和普通施法带署名，正文和释义保持界面字号',async()=>{
    const {createOpenRingPass}=await import('../js/adventure/renderer/open_ring_pass.js');
    const lead={id:'lead',name:'晴川',side:'near'};
    const battle={sides:{near:[lead],far:[]},unitsById:{lead}};
    const ring={x:280,y:480,battle,bubbles:[]};
    const scale=.574;
    const lines=[];
    const ctx=new Proxy({canvas:{clientWidth:320,clientHeight:568},
        measureText(text){return {width:text.length*parseFloat(this.font.split(' ')[1])*.8};},
        createLinearGradient:()=>({addColorStop(){}}),
        fillText(text){lines.push({text,px:parseFloat(this.font.split(' ')[1])*scale});},
    },{get:(o,k)=>o[k]??(()=>{})});
    const pass=createOpenRingPass({ctx,cam:{x:0,y:0,scale},reducedMotion:{matches:false}});
    const speechHud={hudRects:[{x:8,y:8,width:195,height:62},{x:140,y:74,width:173,height:78},
        {x:8,y:314,width:304,height:206}]};
    for(const reply of [{cheerReply:true,text:'come in! ill heal u',hint:'进来吧，我奶你！'},
        {helpReply:true,text:'Good call!',hint:'听你的，结界守护！'},
        {ambientCast:true,text:'같이 공격하자!',hint:'一緒に攻撃！'}]){
        lines.length=0;
        ring.bubbles=[{...reply,unitId:'lead',until:4400}];
        pass.drawEffectsAndBubbles([ring],{time:1000,speechHud,spectatedRing:ring});
        assert.equal(lines.map(l=>l.text).join('').replaceAll(' ',''),('晴川: '+reply.text+reply.hint).replaceAll(' ',''));
        assert.ok(lines[0].px>=13.99&&lines.at(-1).px>=11.99,JSON.stringify(lines));
    }
});

test('小屏观战镜头拉远时场边路人仍用可读字号，不拆开日语短句',async()=>{
    const {createOpenRingPass}=await import('../js/adventure/renderer/open_ring_pass.js');
    const scale=.574, lines=[];
    const ctx=new Proxy({canvas:{clientWidth:320,clientHeight:568},
        measureText(text){return {width:text.length*parseFloat(this.font.split(' ')[1])};},
        createLinearGradient:()=>({addColorStop(){}}),
        fillText(text){lines.push({text,px:parseFloat(this.font.split(' ')[1])*scale});},
    },{get:(o,k)=>o[k]??(()=>{})});
    const pass=createOpenRingPass({ctx,cam:{x:0,y:0,scale}});
    const worldBubbles=[{x:200,y:500,speakerName:'赤羽',text:'ファイスカウトと戦ってるよ。一緒にどう？',
        hint:'파이어 스카우트 잡는 중이야. 같이 할래?',until:3100}];
    pass.drawEffectsAndBubbles([],{time:1200,worldBubbles,speechHud:{hudRects:[]},spectatedRing:{bubbles:[]}});
    assert.ok(lines[0].px>=11.99 && lines.at(-1).px>=9.99,JSON.stringify(lines));
    assert.ok(lines.some(line=>line.text.includes('一緒にどう？')));
    assert.equal(lines.map(l=>l.text).join('').replaceAll(' ',''),
        ('赤羽:'+worldBubbles[0].text+worldBubbles[0].hint).replaceAll(' ',''));
});

async function shortLandscapeHand(latinWidth=.52){
    const {createOpenRingPass}=await import('../js/adventure/renderer/open_ring_pass.js');
    const scale=.82,boxes=[],banners=[];
    let origin;
    const ctx=new Proxy({canvas:{clientWidth:568,clientHeight:320},
        measureText(s){
            const em=parseFloat(this.font.split(' ')[1]);
            return {width:[...s].reduce((n,c)=>n+em*(c.charCodeAt(0)>255?1:latinWidth),0)};
        },
        createLinearGradient:()=>({addColorStop(){}}),
        translate(x,y){origin={x,y};},
        roundRect(x,y,w,h,r){
            if(r===9)banners.push({x:(origin.x+x)*scale,y:(origin.y+y)*scale,w:w*scale,h:h*scale});
            if(r===10)boxes.push({x:x*scale,y:y*scale,w:w*scale,h:h*scale,lines:[]});
        },
        fillText(t){if(this.fillStyle==='#3b2917'||this.fillStyle==='#79603f')boxes.at(-1).lines.push(t);},
    },{get:(o,k)=>o[k]??(()=>{})});
    const lead={id:'lead',name:'晴川'},ally={id:'ally'},foe={id:'foe'};
    const battle={resolved:{cards:{}},sides:{near:[lead,ally],far:[foe]},unitsById:{lead,ally,foe}};
    const question={x:325,y:60,spectatorCheer:true,text:'wait can i jump in?',hint:'等下我能进来一起打吗？',until:3400};
    const reply={unitId:'lead',cheerReply:true,text:'yess come help us finish it',hint:'快进来一起收掉它！',until:4450};
    const ring={x:346,y:180,rx:204,ry:110,battle,bubbles:[reply]};
    const assets={dataset:{cards:{spell:{name:'烈火术'}}}};
    const pass=createOpenRingPass({ctx,assets,effects:{draw(){}},cam:{x:0,y:0,scale},reducedMotion:{matches:false}});
    return {pass,ring,question,reply,boxes,banners};
}

test('短横屏六张手牌和施法横幅同时出现，喝彩和答复给对手的脸留位置',async()=>{
    const {pass,ring,question,reply,boxes}=await shortLandscapeHand();
    const hudRects=[{x:8,y:8,width:216,height:53},{x:8,y:71,width:119,height:42},
        {x:8,y:101,width:165,height:22},{x:261,y:5,width:232,height:53},{x:497,y:7,width:54,height:54},
        {x:12,y:280,width:93,height:28},{x:114,y:160,width:446,height:150},{x:451,y:70,width:109,height:36}];
    pass.drawEffectsAndBubbles([ring],{time:1500,worldBubbles:[question],speechHud:{hudRects},spectatedRing:ring});
    assert.equal(boxes.length,2);
    const occupied=[...hudRects,{x:375,y:72,width:24,height:18}];
    for(const [i,b] of boxes.entries()){
        assert.ok(b.x>=7&&b.y>=7&&b.x+b.w<=561&&b.y+b.h<=313);
        for(const r of occupied)assert.ok(b.x+b.w<=r.x||b.x>=r.x+r.width||b.y+b.h<=r.y||b.y>=r.y+r.height,JSON.stringify({b,r}));
        occupied.push({x:b.x,y:b.y,width:b.w,height:b.h});
        const line=i===0?question:reply;
        assert.equal(b.lines.join('').replaceAll(' ',''),((i?'晴川:':'')+line.text+line.hint).replaceAll(' ',''));
        assert.ok(!b.lines.some(t=>/^[，。？！]/.test(t)));
    }
});

test('横幅和喝彩依次消失时，晴川的同一句回复留在原处，后续牌名也不跳动',async()=>{
    const {pass,ring,question,boxes,banners}=await shortLandscapeHand(.5);
    const controls=[{x:8,y:8,width:196,height:46},{x:12,y:80,width:119,height:42},
        {x:8,y:101,width:165,height:22},{x:261,y:5,width:232,height:43},{x:515,y:7,width:54,height:54},
        {x:12,y:280,width:93,height:28},{x:114,y:160,width:446,height:150}];
    function frame(time,...extra){
        boxes.length=0;
        pass.drawEffectsAndBubbles([ring],{time,worldBubbles:[question],speechHud:{hudRects:[...controls,...extra]},spectatedRing:ring});
        const box=boxes.at(-1);
        assert.equal(box?.lines.join('').replaceAll(' ',''),'晴川:yesscomehelpusfinishit快进来一起收掉它！');
        return box;
    }
    const first=frame(1529,{x:481,y:71,width:79,height:36});
    assert.deepEqual(frame(1545),first,'横幅淡出');
    const cast={type:'cast',caster:'lead',card:'spell'};
    ring.animation={events:[cast],index:0};
    ring.presentation={event:{...cast},progress:.5};
    assert.deepEqual(frame(3384),first,'后来的牌名绕开回复');
    assert.deepEqual(frame(3401),first,'喝彩淡出');
    ring.presentation={event:{...cast},progress:.9};
    pass.drawEffectsAndBubbles([ring],{time:4460,speechHud:{hudRects:controls},spectatedRing:ring});
    assert.equal(banners.length,3);
    assert.deepEqual(banners.at(-1),banners[0],'回答淡出后，同一张牌名也不跳回去');
});

test('回复遇到新遮挡重新排位，遮挡撤走时不再跳动',async()=>{
    const {pass,ring,boxes}=await shortLandscapeHand();
    function frame(time,...hudRects){
        boxes.length=0;
        pass.drawEffectsAndBubbles([ring],{time,speechHud:{hudRects},spectatedRing:ring});
        assert.equal(boxes.length,1);
        return boxes[0];
    }
    const first=frame(3401);
    const moved=frame(3500,{x:first.x,y:first.y,width:first.w,height:first.h});
    assert.ok(moved.x+moved.w<=first.x||moved.x>=first.x+first.w||
        moved.y+moved.h<=first.y||moved.y>=first.y+first.h);
    // At a fractional zoom the 8px gap can project to 7.99999999999994px.
    const edge={x:moved.x,y:moved.y+moved.h+8-1e-12,width:moved.w,height:1};
    assert.deepEqual(frame(3550,edge),moved,'镜头换算的浮点尾差不算遮挡');
    assert.deepEqual(frame(3600),moved,'遮挡撤走也不弹回去');
    ring.bubbles=[{...ring.bubbles[0],until:8000}];
    assert.deepEqual(frame(3700),first,'新发的相同台词独立排版');
});
