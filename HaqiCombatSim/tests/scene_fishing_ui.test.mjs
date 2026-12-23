import test from 'node:test';
import assert from 'node:assert/strict';
import {createSceneFishing} from '../js/views/adventure/view_adventure_scene_fishing.js';
import {claimCheckin,tickCheckin} from '../js/adventure_checkin_core.js';
import {localDayKey} from '../js/adventure_stamina_core.js';

function setup(t,{reduced=false,fail=false,sure=false,empty=false,filmClock=false,saveOverrides={},withPotion=false,gourds=false,onCatch,onMiss,catches,escaped=false}={}){
    let now=0;
    t.mock.method(performance,'now',()=>filmClock?now+100000:now);
    const oldDocument=globalThis.document,oldMedia=globalThis.matchMedia;
    const nodes=[],context=new Proxy({}, {get:(target,key)=>target[key]||(()=>{}),set:(target,key,value)=>(target[key]=value,true)});
    function el(tag,cls='',...children){
        const n={tagName:tag.toUpperCase(),className:cls,children:[],dataset:{},style:{setProperty(){}},listeners:{},attributes:{},hidden:false,
            classList:{toggle(){},remove(){},add(){}},getContext:()=>context,setAttribute(k,v){this.attributes[k]=v;},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},
            addEventListener(k,fn){this.listeners[k]=fn;},getBoundingClientRect(){return {top:0};},get lastElementChild(){return this.children.at(-1);}};
        n.append(...children);nodes.push(n);return n;
    }
    globalThis.document={createElement:el,createElementNS:(ns,tag)=>el(tag)};
    globalThis.matchMedia=()=>({matches:reduced});
    t.after(()=>{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;if(oldMedia===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=oldMedia;});
    const sounds=[],cameraStates=[],vibrations=[],calls=[],root=el('main');root.clientWidth=800;root.clientHeight=800;
    const save={position:{x:400,y:400},inventory:{1:empty||sure?0:3,2:empty?0:2},stamina:100,...saveOverrides};
    const model={save,assets:{draw:()=>false,content:{items:{1:{name:'普通网'},2:{name:'必中网'},3:{name:'小鱼'},17108:{name:'小毛头泥鳅'}},fishing:{staminaMax:100,potions:[],nets:[{id:1,staminaRequired:10},{id:2,staminaRequired:10,absolutelyHit:true}]}}}};
    if(withPotion){save.inventory[17344]=1;model.assets.content.items[17344]={name:'中型精力药剂'};model.assets.content.fishing.potions=[{id:17344,restore:100}];}
    if(gourds){
        model.assets.content.checkinConfig={vipCoinsByLevel:[0],gourds:[3,1,3,2,3].map(id=>({rewards:[{id,count:2}]}))};
        tickCheckin(save,Date.now(),900000);
    }
    const scene=createSceneFishing(root,{onCatch,onMiss,clock:filmClock?()=>now:undefined,sound:name=>sounds.push(name),activeChanged:value=>cameraStates.push(value),vibrate:p=>vibrations.push(p),isWater:p=>p.x>=0,action:value=>{calls.push(value);if(fail)return false;
        if(value.type==='checkin'){claimCheckin(save,model.assets.content,Date.now(),value.index);return true;}
        if(escaped)return {caught:false,spent:true,message:'鱼儿跑掉了。'};
        if(value.hit){save.inventory[value.netId]--;save.stamina-=5;return {caught:true,catches,items:[{id:3,count:1,name:'小鱼'}],message:'捕到了小鱼'};}return {caught:false,message:'鱼影躲开了'};}},{el,button:(text,fn,cls)=>{const n=el('button',cls,text);n.onclick=fn;return n;}});
    const find=cls=>nodes.find(n=>n.className===cls);
    function tick(time){now=time;scene.update(model,now,p=>p);}
    scene.start({x:270,y:400},model);tick(0);
    const key=(extra={})=>{
        const layer=find('scene-fishing'),direction=layer.dataset.direction||'up';
        const code=['idle','show'].includes(layer.dataset.phase)?'Space':`Arrow${direction[0].toUpperCase()}${direction.slice(1)}`;
        return scene.key({key:code,code,target:{tagName:'CANVAS'},...extra});
    };
    function land(start=2000){
        let time=start,presses=0;
        for(;time<start+12000&&!calls.length;time+=25){tick(time);if(find('scene-fishing').dataset.phase==='bite'){key();presses++;}}
        return {time:time-25,presses};
    }
    return {scene,calls,save,model,key,tick,find,land,vibrations,cameraStates,nodes,sounds};
}

test('daily refill updates an open fishing view and allows casting without a potion',t=>{
    let day=new Date(2026,10,29,23,59).getTime();t.mock.method(Date,'now',()=>day);
    const ui=setup(t,{saveOverrides:{stamina:0,staminaRefillDay:localDayKey(day)},withPotion:true});
    assert.equal(ui.find('scene-fishing').dataset.phase,'idle');
    assert.match(ui.find('fishing-status').textContent,/精力不足/);
    day=new Date(2026,10,30,0,1).getTime();ui.tick(100);
    const potion=ui.nodes.filter(n=>n.tagName==='BUTTON'&&n.children.some(c=>typeof c==='string'&&c.includes('中型精力药剂'))).at(-1);
    assert.equal(potion.disabled,true);assert.equal(potion.title,'精力已满');
    assert.equal(ui.save.stamina,0,'display preview does not mutate the save');
    assert.equal(ui.save.inventory[17344],1);
    ui.key();assert.equal(ui.find('scene-fishing').dataset.phase,'cast');
});

test('first water tap casts; bite prompt reels once and reveals actual catch',t=>{
    const ui=setup(t);assert.equal(ui.find('scene-fishing').dataset.phase,'cast');
    ui.key({repeat:true});ui.tick(600);assert.equal(ui.find('scene-fishing').dataset.phase,'wait');
    const landed=ui.land();assert.ok(landed.presses>=3&&landed.presses<=5);
    assert.equal(ui.calls.length,1);assert.equal(ui.calls[0].hit,true);assert.equal(ui.calls[0].fishingPerformance.hits,landed.presses);assert.equal(ui.save.inventory[1],2);
    ui.tick(landed.time+1200);assert.equal(ui.find('scene-fishing').dataset.phase,'show');assert.equal(ui.find('fishing-catch-label').hidden,false);
    assert.match(ui.find('fishing-catch-label').textContent,/小鱼/);assert.equal(ui.calls.length,1);assert.deepEqual(ui.sounds,['splash','catch']);
});
for(const hit of [true,false])test('手动收线时原方向键拦住迟到的触摸，展示结果后释放 '+hit,t=>{
    const ui=setup(t);
    const buttons=ui.nodes.filter(n=>n.className==='fishing-direction');
    let time=0;
    while(time<18000&&!ui.calls.length){
        ui.tick(time+=50);
        if(ui.find('scene-fishing').dataset.phase==='bite'){
            const key=buttons.find(n=>(n.dataset.active==='true')===hit);
            assert.ok(!key.hidden&&!key.disabled&&key.attributes['aria-hidden']!=='true');
            key.onclick();
        }
    }
    assert.equal(ui.calls.length,1);
    assert.equal(ui.calls[0].hit,hit);
    ui.tick(time+100);
    assert.equal(ui.find('scene-fishing').dataset.phase,'reel');
    for(const key of buttons){
        assert.equal(key.hidden,false);
        assert.equal(key.disabled,true);
        assert.equal(key.attributes['aria-hidden'],'true');
        key.onclick();
    }
    assert.equal(ui.scene.active,true);
    assert.equal(ui.calls.length,1);
    ui.tick(time+1200);
    assert.ok(buttons.every(key=>key.hidden));
    ui.key();ui.tick(time+2100);
    assert.ok(buttons.every(key=>!key.hidden&&!key.disabled&&key.attributes['aria-hidden']!=='true'));
});

test('early input is harmless and zero correct directions grants no reward',t=>{
    const ui=setup(t);ui.tick(800);ui.key();assert.equal(ui.calls.length,0);
    for(let time=2000;time<16000&&!ui.calls.length;time+=100)ui.tick(time);
    assert.equal(ui.calls[0].hit,false);assert.equal(ui.save.inventory[1],3);assert.equal(ui.save.stamina,100);
});
test('exit cancels pending fishing and does not settle later',t=>{
    const ui=setup(t);ui.tick(2100);ui.key({key:'Escape',code:'Escape'});ui.tick(9000);
    assert.equal(ui.calls.length,0);assert.equal(ui.scene.active,false);assert.equal(ui.scene.pose(9000),null);
});
test('sure-hit tools reel automatically at the bite once',t=>{
    const ui=setup(t,{sure:true});ui.tick(700);ui.key();assert.equal(ui.calls.length,0);
    ui.tick(2200);assert.equal(ui.calls.length,1);assert.equal(ui.calls[0].netId,2);assert.equal(ui.calls[0].hit,true);ui.tick(6000);assert.equal(ui.calls.length,1);
});
test('reduced motion leaves the bite available without a deadline',t=>{
    const ui=setup(t,{reduced:true});ui.tick(10000);assert.equal(ui.calls.length,0);const landed=ui.land(10000);assert.equal(ui.calls[0].hit,true);assert.ok(landed.presses>=3);assert.deepEqual(ui.vibrations,[]);
    assert.equal(ui.scene.pose(10000).lean,0);
});
test('insufficient stamina and no tools cannot start another cast',t=>{
    const ui=setup(t,{empty:true});ui.tick(10000);ui.key();assert.equal(ui.calls.length,0);assert.match(ui.find('fishing-status').textContent,/没有捕鱼道具/);
    ui.save.inventory[1]=2;ui.save.stamina=0;ui.tick(11000);ui.key();assert.match(ui.find('fishing-status').textContent,/精力不足/);assert.equal(ui.calls.length,0);
});
test('failed persistence shows no catch and allows a fresh attempt',t=>{
    const ui=setup(t,{fail:true});const landed=ui.land();assert.deepEqual(ui.sounds,['splash']);assert.match(ui.find('fishing-status').textContent,/保存失败/);
    assert.equal(ui.find('fishing-catch-label').hidden,true);assert.equal(ui.find('scene-fishing').dataset.phase,'idle');
    ui.calls.length=0;ui.key();ui.land(landed.time+2500);assert.equal(ui.calls.length,1);assert.equal(ui.save.inventory[1],3);
});

test('spamming during rest lowers weight quality but cannot lose an already hooked fish',t=>{
    const ui=setup(t);ui.tick(2000);ui.key();ui.key();assert.equal(ui.calls.length,0);
    ui.tick(2300);ui.key();ui.key();assert.equal(ui.calls.length,0);
    for(let time=2400;time<16000&&!ui.calls.length;time+=100)ui.tick(time);
    assert.equal(ui.calls[0].hit,true);assert.equal(ui.calls[0].fishingPerformance.hits,1);
    assert.equal(ui.calls[0].fishingPerformance.mistakes,1);assert.equal(ui.save.inventory[1],2);
});
test('one successful pull guarantees settlement after later timeouts, only once',t=>{
    const ui=setup(t);ui.tick(2000);ui.key();
    for(let time=2100;time<16000&&!ui.calls.length;time+=100)ui.tick(time);
    assert.equal(ui.calls.length,1);assert.equal(ui.calls[0].hit,true);assert.equal(ui.save.stamina,95);
    ui.scene.stop();assert.equal(ui.vibrations.at(-1),0);ui.tick(20000);assert.equal(ui.calls.length,1);
});

test('four buttons require the highlighted direction, never the same direction twice in succession',t=>{
    const ui=setup(t);const buttons=ui.nodes.filter(n=>n.className==='fishing-direction');assert.equal(buttons.length,4);
    const seen=[];let time=2000;
    for(;time<12000&&!ui.calls.length;time+=25){ui.tick(time);if(ui.find('scene-fishing').dataset.phase==='bite'){
        const id=ui.find('scene-fishing').dataset.direction;seen.push(id);
        buttons.find(n=>n.dataset.direction===id).onclick();
    }}
    assert.equal(ui.calls[0].hit,true);assert.ok(seen.length>=3);
    seen.forEach((id,i)=>{if(i)assert.notEqual(id,seen[i-1]);});
});
test('wrong direction allows recovery; water and Space cannot bypass the four-way challenge',t=>{
    const ui=setup(t);ui.tick(2000);
    ui.scene.aim({x:270,y:400});ui.key({code:'Space',key:' '});assert.equal(ui.calls.length,0);
    const correct=ui.find('scene-fishing').dataset.direction;
    ui.nodes.find(n=>n.className==='fishing-direction'&&n.dataset.direction!==correct).onclick();
    assert.equal(ui.calls.length,0);ui.land(2700);assert.equal(ui.calls[0].hit,true);assert.ok(ui.calls[0].fishingPerformance.hits<ui.calls[0].fishingPerformance.rounds);
});
test('direction key repeats do not pull, and camera activation restores exactly once on exit',t=>{
    const ui=setup(t);assert.deepEqual(ui.cameraStates,[true]);ui.tick(2000);ui.key({repeat:true});assert.equal(ui.calls.length,0);
    assert.equal(ui.find('scene-fishing').dataset.phase,'bite');
    ui.scene.stop(false);ui.scene.stop();assert.deepEqual(ui.cameraStates,[true,false]);
});
for(const [direction,x,y] of [['left',-1,0],['right',1,0],['up',0,-1],['down',0,1]])test(`${direction} tap animates even when wrong, then resets on exit`,t=>{
    const ui=setup(t);ui.tick(2000);
    ui.nodes.find(n=>n.className==='fishing-direction'&&n.dataset.direction===direction).onclick();
    const pose=ui.scene.pose(2076);assert.equal(Math.sign(pose.pullX),x);assert.equal(Math.sign(pose.pullY),y);
    const end=ui.scene.pose(2400);assert.equal(end.pullX,0);assert.equal(end.pullY,0);
    ui.scene.stop();assert.equal(ui.scene.pose(2410),null);
});

test('film clock advances casting and input independently of wall time',t=>{
 const ui=setup(t,{filmClock:true});
 ui.tick(600);assert.equal(ui.find('scene-fishing').dataset.phase,'wait');
 const landed=ui.land();assert.equal(ui.calls.length,1);assert.equal(ui.calls[0].hit,true);
 ui.tick(landed.time+1200);assert.equal(ui.find('scene-fishing').dataset.phase,'show');
});

test('岸边没有渔具时，按奖励表显示下一份含网的普通葫芦，手动领取后另点抛竿',t=>{
    const now=Date.UTC(2026,11,20,4);
    t.mock.method(Date,'now',()=>now);
    const ui=setup(t,{empty:true,gourds:true});
    const claim=ui.find('primary fishing-net-claim');
    assert.equal(ui.find('fishing-select').hidden,true);
    assert.equal(claim.disabled,true);
    claim.onclick();
    assert.deepEqual(ui.calls,[]);
    tickCheckin(ui.save,now,1);
    ui.tick(1100);
    assert.equal(claim.disabled,false);
    assert.match(ui.find('fishing-net-name').textContent,/普通网.*2/);
    claim.onclick();
    claim.onclick();
    assert.deepEqual(ui.calls,[{type:'checkin',index:1}]);
    assert.equal(ui.save.inventory[1],2);
    ui.tick(1200);
    assert.equal(ui.find('fishing-select').hidden,false);
    assert.equal(ui.find('scene-fishing').dataset.phase,'idle');
    ui.key();
    assert.equal(ui.find('scene-fishing').dataset.phase,'cast');
});

test('岸边领取失败不虚报，已领完渔网不重复显示领取按钮',t=>{
    const now=Date.UTC(2026,11,20,4);
    t.mock.method(Date,'now',()=>now);
    const ui=setup(t,{empty:true,gourds:true,fail:true});
    tickCheckin(ui.save,now,1);
    ui.tick(1100);
    const claim=ui.find('primary fishing-net-claim');
    claim.onclick();
    assert.equal(ui.save.inventory[1],0);
    assert.equal(claim.disabled,false);
    assert.match(ui.find('fishing-status').textContent,/没有捕鱼道具/);
    ui.save.checkin.claimed=[1,3];
    ui.tick(2200);
    assert.equal(claim.hidden,true);
    assert.match(ui.find('fishing-net-name').textContent,/已领完/);
});

test('钓鱼界面打开时按当前语言刷新渔具和提竿方向',async t=>{
    const {setTranslator}=await import('../js/locale_runtime.js');
    t.after(()=>setTranslator(null));
    setTranslator(s=>({'渔具':'Fishing gear','上':'Up','普通网':'Net'}[s]||s),'en');
    const ui=setup(t);
    assert.equal(ui.find('fishing-gear').textContent,'Fishing gear');
    assert.equal(ui.find('fishing-direction-glyph').textContent,'↑ Up');
    assert.equal(ui.find('fishing-select').children[0].textContent,'Net ×3');
});

test('双份渔获只邀一次，等动画结束也能答应，再点不会扣第二张网',t=>{
    const reactions=[],replies=[];
    const line={text:'One more?',hint:'再来一竿？'};
    const onCatch=(size,ready)=>{
        reactions.push([size,ready]);
        return {lang:'en',name:'小叶',line,again:line,rest:line,reply:id=>replies.push(id)};
    };
    const ui=setup(t,{onCatch,catches:[{itemId:17108,grams:3000},{itemId:17108,grams:12500}]});
    const landed=ui.land();
    assert.deepEqual(reactions,[]);
    ui.tick(landed.time+1200);
    const again=ui.find('primary fishing-again');
    ui.tick(landed.time+7600);
    assert.equal(ui.find('fishing-companion').hidden,false);
    assert.deepEqual(reactions,[['huge',true]]);
    assert.equal(ui.find('scene-fishing').dataset.phase,'idle');
    again.onclick();again.onclick();
    assert.deepEqual(replies,['again']);
    assert.equal(ui.find('scene-fishing').dataset.phase,'cast');
    assert.equal(ui.calls.length,1);
    ui.scene.stop();ui.tick(20000);
    assert.equal(ui.save.inventory[1],2);
    assert.equal(ui.calls.length,1);
});

for(const [reason,saveOverrides] of [['用完渔网',{inventory:{1:1}}],['精力不足',{stamina:10,staminaRefillDay:localDayKey(Date.now())}]]){
test(reason+'时只庆祝，留出原来的渔具入口',t=>{
    const reactions=[],line={text:'Nice catch!',hint:'钓得好！'};
    const ui=setup(t,{saveOverrides,onCatch:(size,ready)=>{
        reactions.push([size,ready]);
        return {lang:'en',name:'小叶',line};
    }});
    ui.tick(ui.land().time+1300);
    assert.deepEqual(reactions,[['normal',false]]);
    assert.ok(!ui.find('primary fishing-again'));
    assert.equal(ui.find('fishing-trigger').hidden,true);
    assert.equal(ui.find('fishing-gear').disabled,false);
});
}

test('选择歇会儿只回复一次，结束钓鱼后没有新的结算',t=>{
    const replies=[],line={text:'One more?',hint:'再来一竿？'};
    const ui=setup(t,{onCatch:()=>({lang:'en',name:'小叶',line,again:line,rest:line,reply:id=>replies.push(id)})});
    ui.tick(ui.land().time+1300);
    const rest=ui.find('secondary fishing-rest');
    rest.onclick();rest.onclick();
    assert.equal(ui.scene.active,false);
    ui.tick(30000);
    assert.equal(ui.calls.length,1);
    assert.deepEqual(replies,['rest']);
});

for(const mode of ['fail','miss','stop'])test(mode+' 不出现收鱼邀请',t=>{
    let n=0;
    const ui=setup(t,{onCatch:()=>{n++;},fail:mode==='fail'});
    if(mode==='stop')ui.scene.stop();
    if(mode==='fail')ui.land();
    for(let time=10000;time<33000;time+=2000)ui.tick(time);
    assert.equal(n,0);
});

test('英文收鱼结果和个人榜按词条翻译鱼名、千克和排名',async t=>{
    const {setTranslator}=await import('../js/locale_runtime.js');
    const {parseLocaleFile}=await import('../js/locale_core.js');
    const {readFileSync}=await import('node:fs');
    const dict=parseLocaleFile(readFileSync(new URL('../data/adventure/locale/en.txt',import.meta.url),'utf8'));
    setTranslator(s=>dict[s]||s,'en');
    t.after(()=>setTranslator(null));
    const ui=setup(t,{catches:[{itemId:17108,grams:7110,rank:2}],saveOverrides:{fishingRecords:{byFish:{17108:[{grams:7110}]}}}});
    ui.tick(ui.land().time+1200);
    assert.equal(ui.find('fishing-catch-label').textContent,'A big catch!\nLittle Loach 7.110 kg\nTop 10 · Rank 2');
    assert.ok(ui.nodes.some(n=>n.className==='fishing-record-row'&&n.children[1].children[0]==='7.110 kg'));
});

test('568 横屏中英文长渔具栏在邀约下方，收起纪录后仍能回答',t=>{
    const line={text:'한 번 더!',hint:'One more!'};
    const ui=setup(t,{onCatch:()=>({lang:'ko',name:'小叶',line,again:line,rest:line,reply:()=>true})});
    const controls=ui.find('fishing-controls'),offer=ui.find('fishing-companion');
    const root=ui.nodes.find(n=>n.tagName==='MAIN');
    Object.assign(root,{clientWidth:568,clientHeight:320});
    Object.assign(offer,{offsetWidth:250,offsetHeight:108});
    controls.offsetWidth=362;
    ui.save.position={x:284,y:119};
    const now=ui.land().time+1300;
    ui.tick(now);
    const separated=()=>assert.ok(parseFloat(controls.style.top)-24>parseFloat(offer.style.top)+offer.offsetHeight);
    separated();
    const records=ui.nodes.filter(n=>n.className==='fishing-gear').at(-1);
    records.onclick();ui.tick(now+30);
    assert.equal(offer.hidden,true);
    assert.ok(parseFloat(ui.find('fishing-records').style.maxHeight)+24<parseFloat(controls.style.top)-24);
    records.onclick();ui.tick(now+60);
    assert.equal(offer.hidden,false);
    separated();
});

test('钓鱼按钮保留原生回车及空格，避免触发同屏二号玩家',t=>{
    const ui=setup(t);
    const keys=ui.find('scene-fishing').listeners;
    for(const key of ['Enter',' ']){
        for(const type of ['keydown','keyup']){
            let stopped=0,prevented=0;
            const event={target:{tagName:'BUTTON'},key,stopPropagation(){stopped++;},preventDefault(){prevented++;}};
            keys[type](event);
            assert.deepEqual([stopped,prevented],[1,0]);
            keys[type]({...event,target:{tagName:'CANVAS'}});
            assert.deepEqual([stopped,prevented],[1,0]);
        }
    }
});

test('末网收鱼先展示渔获，再自动显示下一份补给，领取后由玩家决定是否抛竿',t=>{
    const now=Date.UTC(2026,11,20,4);
    t.mock.method(Date,'now',()=>now);
    const ui=setup(t,{gourds:true,saveOverrides:{inventory:{1:1}}});
    const landed=ui.land().time;
    ui.tick(landed+1200);
    assert.equal(ui.find('fishing-catch-label').hidden,false);
    assert.equal(ui.find('fishing-trigger').hidden,true);
    assert.equal(ui.find('fishing-tools').hidden,true);
    ui.tick(landed+5400);
    assert.equal(ui.find('fishing-tools').hidden,false);
    assert.equal(ui.find('fishing-gear').attributes['aria-expanded'],'true');
    assert.match(ui.find('fishing-status').textContent,/没有捕鱼道具/);
    const claim=ui.find('primary fishing-net-claim');
    assert.match(claim.textContent,/还需/);
    assert.equal(claim.disabled,true);
    ui.key();
    assert.equal(ui.calls.length,1);
    tickCheckin(ui.save,now,1);
    ui.tick(landed+6600);
    claim.onclick();
    ui.tick(landed+6700);
    assert.equal(ui.save.inventory[1],2);
    assert.equal(ui.find('fishing-trigger').hidden,false);
    assert.equal(ui.find('scene-fishing').dataset.phase,'idle');
    ui.key();
    assert.equal(ui.find('scene-fishing').dataset.phase,'cast');
    assert.deepEqual(ui.calls.map(a=>a.type),['fish','checkin']);
});

test('用完最后一张网时先翻纪录，关榜看到补给，结束钓鱼不扣网也不代领',t=>{
    const ui=setup(t,{gourds:true,saveOverrides:{inventory:{1:1}}});
    const landed=ui.land().time;
    ui.tick(landed+1200);
    const records=ui.nodes.filter(n=>n.className==='fishing-gear').at(-1);
    records.onclick();
    ui.tick(landed+5500);
    assert.equal(ui.find('fishing-records').hidden,false);
    assert.equal(ui.find('fishing-tools').hidden,true);
    records.onclick();
    ui.tick(landed+5600);
    assert.equal(ui.find('fishing-tools').hidden,false);
    ui.find('secondary fishing-net-stop').onclick();
    assert.equal(ui.scene.active,false);
    assert.deepEqual(ui.calls.map(a=>a.type),['fish']);
    assert.equal(ui.save.inventory[1],0);
});

test('全程漏按只提示一次，保留渔网信息，等提示结束后仍能再试',t=>{
    let tips=0;
    const replies=[],line={text:'Press the gold arrow!',hint:'按金色箭头！'};
    const ui=setup(t,{onMiss:()=>{
        tips++;
        return {lang:'en',name:'小叶',line,again:line,rest:line,reply:id=>replies.push(id)};
    }});
    let time=0;
    while(!ui.calls.length&&time<18000)ui.tick(time+=100);
    assert.equal(ui.calls[0].hit,false);
    assert.equal(tips,0);
    ui.tick(time+1200);
    assert.equal(tips,1);
    assert.equal(ui.find('fishing-status').hidden,false);
    assert.equal(ui.find('fishing-status').textContent,'鱼影躲开了');
    assert.equal(ui.find('fishing-trigger').hidden,true);
    assert.equal(ui.find('fishing-catch-label').hidden,true);
    const again=ui.find('primary fishing-again');
    ui.tick(time+6000);
    assert.equal(ui.find('fishing-companion').hidden,false);
    assert.equal(ui.find('fishing-status').hidden,true);
    again.onclick();again.onclick();
    assert.equal(ui.find('scene-fishing').dataset.phase,'cast');
    assert.equal(ui.find('fishing-companion').hidden,true);
    assert.deepEqual(replies,['again']);
    assert.equal(ui.calls.length,1);
    assert.equal(ui.save.inventory[1],3);
    assert.equal(ui.save.stamina,100);
    assert.equal(tips,1);
});

for(const [reason,options] of [
    ['自动渔具跑鱼',{sure:true,escaped:true}],['保存失败',{fail:true}],['手动成功',{}],
    ['消耗后跑鱼',{escaped:true}],['结算时离开',{}],
])test(reason+'不提示按金色箭头',t=>{
    let tips=0;
    const ui=setup(t,{...options,onMiss:()=>{tips++;}});
    if(reason==='手动成功')ui.land();
    else for(let time=0;time<18000&&!ui.calls.length;time+=100)ui.tick(time);
    assert.equal(ui.calls.length,1);
    if(reason==='结算时离开')ui.scene.stop();
    ui.tick(20000);
    assert.equal(tips,0);
});

test('横屏空竿信息在答复卡右边、渔具栏上方，避开顶部按钮',t=>{
    const line={text:'Press the gold arrow!',hint:'按金色箭头！'};
    const ui=setup(t,{onMiss:()=>({lang:'en',name:'小叶',line,again:line,rest:line,reply:()=>true})});
    const controls=ui.find('fishing-controls'),offer=ui.find('fishing-companion'),status=ui.find('fishing-status');
    const root=ui.nodes.find(n=>n.tagName==='MAIN');
    let time=0;
    while(!ui.calls.length&&time<18000)ui.tick(time+=100);
    for(const [w,h,heroY,cardW,barW] of [[844,390,170,284,250],[568,320,119,250,310]]){
        Object.assign(root,{clientWidth:w,clientHeight:h});
        Object.assign(offer,{offsetWidth:cardW,offsetHeight:108});
        controls.offsetWidth=barW;
        ui.save.position={x:w/2,y:heroY};
        ui.tick(time+1200);
        assert.equal(status.hidden,false);
        assert.ok(parseFloat(status.style.left)-110>8+cardW);
        assert.ok(parseFloat(status.style.top)>80);
        assert.ok(parseFloat(status.style.top)+20<parseFloat(controls.style.top)-24);
    }
});

test('小横屏避开顶部 HUD，设置和上键有留白，提示在方向键左侧',t=>{
    const ui=setup(t),root=ui.nodes.find(n=>n.tagName==='MAIN');
    Object.assign(root,{clientWidth:568,clientHeight:320});
    ui.save.position={x:284,y:119};
    const status=ui.find('fishing-status');
    ui.tick(2010);
    const [up,,,left]=ui.nodes.filter(n=>n.className==='fishing-direction');
    assert.ok(parseFloat(up.style.top)>=36);
    assert.ok(parseFloat(left.style.top)-30*1.42>64,'按键弹到最大时也要避开血条');
    assert.ok(parseFloat(status.style.top)>=154);
    assert.ok(parseFloat(status.style.left)+parseFloat(status.style.maxWidth)/2<parseFloat(left.style.left)-30-14,'左键弹起或左右摇动时不能压住提示');
    ui.tick(ui.land(2050).time+5900);
    const [gear,records]=ui.nodes.filter(n=>n.className==='fishing-gear');
    gear.onclick();ui.tick(19000);
    assert.ok(parseFloat(status.style.top)>=154);
    assert.ok(parseFloat(ui.find('fishing-tools').style.top)>=68);
    records.onclick();ui.tick(19100);
    assert.ok(parseFloat(ui.find('fishing-records').style.top)>=68);
});

test('连续全错后跟着伙伴逐次提竿，收鱼后重置，普通失误不升级',t=>{
    const misses=[],calls=[],line={text:'Follow me!',hint:'我来指方向！'};
    const ui=setup(t,{onMiss:(canCast,repeated)=>{
        misses.push(repeated);
        return {lang:'en',name:'小叶',line,again:line,rest:line,reply:()=>true,
            direction:repeated?id=>{calls.push(id);return {text:id+'!',hint:'提示'};}:undefined};
    }});
    let time=0;
    const phase=ui.find('scene-fishing').dataset;
    function play(win){
        const steps=[],limit=time+16000;
        while(phase.phase!=='show'&&time<limit){
            ui.tick(time+=50);
            if(phase.phase!=='bite')continue;
            steps.push(phase.direction);
            const button=ui.nodes.find(n=>n.className==='fishing-direction'&&(n.dataset.active==='true')===win);
            button.onclick();
        }
        assert.equal(phase.phase,'show');
        return steps;
    }
    const again=()=>ui.nodes.filter(n=>n.className==='primary fishing-again').at(-1).onclick();
    play(false);again();play(false);
    assert.deepEqual(misses,[false,true]);
    assert.deepEqual(calls,[]);
    again();
    const steps=play(true);
    assert.deepEqual(calls,steps);
    assert.equal(ui.save.inventory[1],2);
    ui.key();play(false);
    assert.deepEqual(misses,[false,true,false]);
    assert.deepEqual(calls,steps);
});

test('指方向时直接关闭，下一次到岸重新抛竿不沿用上次的方向和失误',t=>{
    const repeats=[],line={text:'Up!',hint:'向上！'};
    let calls=0;
    const ui=setup(t,{onMiss:(canCast,repeated)=>{
        repeats.push(repeated);
        return {lang:'en',name:'夏叶',line,again:line,rest:line,reply:()=>true,
            direction:repeated?()=>{calls++;return line;}:undefined};
    }});
    let time=0;
    const waitFor=phase=>{
        const end=time+19000;
        while(ui.find('scene-fishing').dataset.phase!==phase&&time<end)ui.tick(time+=100);
        assert.equal(ui.find('scene-fishing').dataset.phase,phase);
    };
    for(let i=0;i<2;i++){
        waitFor('show');
        ui.nodes.filter(n=>n.className==='primary fishing-again').at(-1).onclick();
    }
    waitFor('bite');
    assert.equal(calls,1);
    ui.scene.stop();
    assert.equal(ui.calls.length,2);
    ui.scene.start({x:270,y:400},ui.model);
    waitFor('show');
    assert.deepEqual(repeats,[false,true,false]);
    assert.equal(calls,1);
    assert.equal(ui.save.inventory[1],3);
});

test('竖屏两行咬钩提示和上键留有空隙，中等高度改放渔具栏下方',t=>{
    const ui=setup(t),root=ui.nodes.find(n=>n.tagName==='MAIN');
    const y=cls=>parseFloat(ui.find(cls).style.top);
    for(const [height,heroY] of [[844,382],[710,310],[568,243]]){
        Object.assign(root,{clientWidth:390,clientHeight:height});
        ui.save.position={x:195,y:heroY};
        ui.tick(2100);
        const status=y('fishing-status');
        assert.ok(status+30<=y('fishing-direction')-38||status-30>=y('fishing-controls')+32);
    }
});

test('英文松线提示短到能在小横屏容纳进度和操作',async t=>{
    const {setTranslator}=await import('../js/locale_runtime.js');
    const {parseLocaleFile}=await import('../js/locale_core.js');
    const {readFileSync}=await import('node:fs');
    const dict=parseLocaleFile(readFileSync(new URL('../data/adventure/locale/en.txt',import.meta.url),'utf8'));
    setTranslator(s=>dict[s]||s,'en');
    t.after(()=>setTranslator(null));
    const ui=setup(t);
    const root=ui.nodes.find(n=>n.tagName==='MAIN');
    Object.assign(root,{clientWidth:568,clientHeight:320});
    ui.save.position={x:284,y:119};
    const status=()=>ui.find('fishing-status').textContent;
    ui.tick(900);ui.key();
    ui.tick(980);
    assert.ok(parseFloat(ui.find('fishing-press-flash').style.left)>ui.save.position.x+70);
    assert.match(status(),/gold/i);
    assert.ok(status().length<=44,status());
    ui.tick(2010);
    ui.nodes.find(n=>n.className==='fishing-direction'&&n.dataset.active==='false').onclick();
    assert.match(status(),/1\/[345]/);
    assert.ok(status().length<=44,status());
    ui.tick(2340);ui.key();
    assert.match(status(),/smaller/);
    assert.ok(status().length<=44,status());
});

for(const outcome of ['caught','miss','changed'])test('逐词回看只复现刚才伙伴的方向，不代答或重新结算 '+outcome,t=>{
    const line={text:'One more?',hint:'再来？'},replies=[],spoken=[];
    let current=true;
    const offer=()=>({lang:'en',name:'夏叶',line,again:line,rest:line,reply:key=>{replies.push(key);return true;}});
    const ui=setup(t,{onCatch:offer,onMiss:(_can,repeated)=>({
        ...offer(),canReview:()=>current,
        direction:repeated?id=>{spoken.push(id);return {text:id+'!',hint:'提示'};}:undefined,
    })});
    const last=cls=>ui.nodes.filter(n=>n.className===cls).at(-1);
    const again=()=>last('primary fishing-again').onclick();
    const phase=ui.find('scene-fishing').dataset;
    let time=0;
    function play(win){
        const order=[],until=time+18000;
        while(phase.phase!=='show'&&time<until){
            ui.tick(time+=50);
            if(phase.phase!=='bite')continue;
            order.push(phase.direction);
            ui.nodes.find(n=>n.className==='fishing-direction'&&(n.dataset.active==='true')===win).onclick();
        }
        assert.equal(phase.phase,'show');
        return order;
    }
    const review='secondary fishing-review';
    play(false);again();play(false);
    assert.equal(last(review),undefined);
    again();const steps=play(outcome!=='miss');
    const replay=last(review);
    assert.equal(replay?.textContent,'回看方向');
    assert.deepEqual(steps,spoken);
    const original=structuredClone(ui.save);
    ui.tick(time+=4500);
    assert.equal(phase.phase,'idle');
    const gear=ui.find('fishing-gear');
    gear.onclick();ui.tick(++time);replay.onclick();
    assert.equal(last('fishing-review-word'),undefined);
    gear.onclick();ui.tick(++time);
    if(outcome==='changed'){
        current=false;replay.onclick();
        assert.equal(last('fishing-review-word'),undefined);
        assert.equal(ui.find('fishing-companion').hidden,true);
    }else{
        for(const [i,id] of steps.entries()){
            replay.onclick();
            assert.equal(last('fishing-review-word').textContent,id+'!');
            assert.equal(last('fishing-review-step').textContent,(i+1)+'/'+steps.length);
        }
        replay.onclick();
        assert.equal(last('fishing-review-line').hidden,true);
        replay.onclick();
        assert.equal(last('fishing-review-word').textContent,steps[0]+'!');
    }
    assert.deepEqual(spoken,steps);
    assert.deepEqual(ui.save,original);
    assert.deepEqual(replies,['again','again']);
    assert.equal(ui.calls.length,3);
    if(outcome==='caught'){
        again();assert.equal(phase.phase,'cast');
        play(false);
        assert.equal(ui.nodes.filter(n=>n.className===review).length,1);
    }else if(outcome==='miss'){
        last('secondary fishing-rest').onclick();
        assert.equal(ui.scene.active,false);
    }
    const old=last('fishing-review-word');
    replay.onclick();
    assert.equal(last('fishing-review-word'),old);
});

test('竖屏上键反馈避开血条、松线文字和上键本身',t=>{
    const ui=setup(t,{reduced:true}),root=ui.nodes.find(n=>n.tagName==='MAIN');
    const flash=ui.find('fishing-press-flash');
    ui.tick(800);ui.key({code:'ArrowUp'});
    for(const [w,h,y] of [[320,568,243],[390,844,382]]){
        Object.assign(root,{clientWidth:w,clientHeight:h});
        ui.save.position={x:w/2,y};
        ui.tick(910);
        assert.equal(flash.hidden,false);
        assert.ok(parseFloat(flash.style.left)>w/2+75);
        assert.ok(parseFloat(flash.style.top)>=100);
        assert.ok(Math.abs(parseFloat(flash.style.top)-parseFloat(ui.find('fishing-status').style.top))>=50);
    }
});

function guidedCatch(t,{lastNet=false}={}){
    let time=0,current=true;
    const replies=[],steps=[],line={text:'One more?',hint:'再来？'};
    const offer=()=>({lang:'en',name:'山竹',line,again:line,rest:line,reply:key=>{replies.push(key);return true;}});
    const ui=setup(t,{
        gourds:true,saveOverrides:{inventory:{1:lastNet?1:3}},
        onMiss:(_can,repeated)=>({...offer(),canReview:()=>current,
            direction:repeated?id=>{steps.push(id);return {text:id+'!',hint:'提示'};}:undefined}),
        onCatch:(_size,ready)=>ready?offer():{lang:'en',name:'山竹',line},
    });
    const last=cls=>ui.nodes.findLast(n=>n.className===cls);
    const phase=ui.find('scene-fishing').dataset;
    const tick=ms=>ui.tick(time+=ms);
    for(let cast=1;cast<=3;cast++){
        if(cast>1)last('primary fishing-again').onclick();
        while(phase.phase!=='show'&&time<54000){
            tick(50);
            if(phase.phase==='bite')ui.nodes.find(n=>n.className==='fishing-direction'&&(n.dataset.active==='true')===(cast===3)).onclick();
        }
        assert.equal(phase.phase,'show');
    }
    assert.ok(steps.length>=3);
    const next=last('secondary fishing-review');
    next.onclick();
    const guess=id=>last('fishing-guess-arrows').children.find(n=>n.dataset.direction===id).onclick();
    return {ui,last,phase,tick,replies,steps,next,guess,expire:()=>{current=false;}};
}

test('最后一网回看期间不自动开补给，收起纪录保留原词，翻完再补给',t=>{
    const {ui,tick,last,steps,next,replies}=guidedCatch(t,{lastNet:true});
    tick(5000);
    assert.equal(ui.find('fishing-tools').hidden,true);
    assert.equal(ui.find('fishing-companion').hidden,false);
    const records=last('fishing-gear');
    records.onclick();tick(20);records.onclick();tick(20);
    assert.equal(ui.find('fishing-tools').hidden,true);
    assert.equal(last('fishing-review-word').textContent,steps[0]+'!');
    for(const _ of steps)next.onclick();
    tick(20);
    assert.equal(ui.find('fishing-tools').hidden,false);
    assert.equal(ui.find('primary fishing-net-claim').hidden,false);
    assert.deepEqual(replies,['again','again']);
    assert.equal(ui.calls.length,3);
});

test('选第二个词换人猜，错了可以重试，猜对后不代答也不扣网',t=>{
    const {ui,tick,last,steps,next,guess,phase,replies}=guidedCatch(t);
    const saved=structuredClone(ui.save);
    next.onclick();
    last('primary fishing-pass').onclick();
    const hint=()=>last('fishing-review-hint').textContent;
    assert.equal(hint(),'轮到你，选箭头！');
    assert.equal(last('fishing-answers').hidden,true);
    assert.equal(last('fishing-guess-arrows').children.length,4);
    guess(steps[0]);
    assert.equal(hint(),'再试一次');
    tick(60000);ui.scene.aim({x:4});ui.key();tick(50);
    assert.equal(phase.phase,'idle');
    assert.equal(last('fishing-review-word').textContent,steps[1]+'!');
    const code={left:'KeyA',up:'KeyW',down:'KeyS',right:'KeyD'}[steps[1]];
    ui.key({code,repeat:true});assert.equal(hint(),'再试一次');
    ui.key({code});assert.match(hint(),/答对了.*提示/);
    guess(steps[0]);assert.match(hint(),/答对了/);
    next.onclick();
    assert.equal(last('fishing-guess-arrows').hidden,true);
    assert.equal(last('fishing-answers').hidden,false);
    assert.equal(last('fishing-review-word').textContent,steps[1]+'!');
    assert.deepEqual(ui.save,saved);assert.equal(ui.calls.length,3);
    assert.deepEqual(replies,['again','again']);
    last('primary fishing-again').onclick();
    assert.equal(phase.phase,'cast');
    guess(steps[1]);
    assert.equal(ui.calls.length,3);
});

test('换手看提示可随时返回原词，渔具打开时不接按键，伙伴变更使旧箭头失效',t=>{
    const {ui,tick,last,steps,next,guess,expire,replies}=guidedCatch(t,{lastNet:true});
    const pass=last('primary fishing-pass');
    pass.onclick();next.onclick();
    assert.match(last('fishing-review-hint').textContent,/提示/);
    pass.onclick();tick(4800);
    assert.equal(ui.find('fishing-tools').hidden,true);
    const gear=ui.find('fishing-gear');
    gear.onclick();tick(20);
    guess(steps[0]);ui.key({code:'ArrowUp'});
    assert.equal(last('fishing-review-hint').textContent,'轮到你，选箭头！');
    gear.onclick();tick(20);
    expire();guess(steps[0]);tick(20);
    assert.equal(ui.find('fishing-companion').hidden,true);
    assert.equal(ui.find('fishing-tools').hidden,false);
    assert.equal(ui.calls.length,3);
    assert.deepEqual(replies,['again','again']);
});

test('换手时 Tab 顺序与画面一致，答复隐藏期间不会误发休息或再来',t=>{
    const {ui,last,steps,next,guess,phase,replies}=guidedCatch(t);
    last('primary fishing-pass').onclick();
    const buttons=last('fishing-guess-arrows').children;
    assert.deepEqual(buttons.map(b=>b.dataset.direction),['left','up','down','right']);
    assert.deepEqual(buttons.map(b=>b.attributes['aria-label']),['左','上','下','右']);
    last('secondary fishing-rest').onclick();
    last('primary fishing-again').onclick();
    assert.deepEqual(replies,['again','again']);
    assert.equal(ui.scene.active,true);
    assert.equal(phase.phase,'show');
    guess(steps[0]);
    assert.ok(buttons.every(b=>b.attributes['aria-disabled']==='true'));
    next.onclick();
    last('primary fishing-pass').onclick();
    assert.ok(buttons.every(b=>b.attributes['aria-disabled']==='false'&&!b.dataset.feedback));
    ui.key({key:'Escape',code:'Escape'});
    guess(steps[0]);
    assert.equal(ui.scene.active,false);
    assert.deepEqual(replies,['again','again']);
    assert.equal(ui.calls.length,3);
});

test('键盘猜错后焦点跟随实际按键，回车不会误选别的方向',t=>{
    const {last,ui,steps}=guidedCatch(t);
    const arrows=last('fishing-guess-arrows').children;
    let focused;
    for(const arrow of arrows)arrow.focus=()=>{focused=arrow;};
    last('primary fishing-pass').onclick();
    const wrong=arrows.find(n=>n.dataset.direction!==steps[0]&&n!==focused);
    ui.key({code:wrong.attributes['aria-keyshortcuts']});
    assert.equal(focused.dataset.direction,wrong.dataset.direction);
    focused.onclick();
    assert.equal(last('fishing-review-hint').textContent,'再试一次');
});

function catchWithQuiz(t,options={}){
    const line={text:'Nice catch!',hint:'钓得好！'},replies=[],steps=[];
    let current=true;
    const quiz={lang:'en',canReview:()=>current,direction:id=>({text:id+'!',hint:'提示'})};
    const ui=setup(t,{...options,onCatch:(_size,canCast)=>({
        name:'夏叶',lang:'en',line,quiz,
        ...canCast&&{again:line,rest:line,reply:key=>{replies.push(key);return true;}},
    })});
    const phase=ui.find('scene-fishing').dataset;
    let time=0;
    const tick=ms=>ui.tick(time+=ms);
    while(phase.phase!=='show'&&time<18000){
        tick(50);
        if(phase.phase!=='bite')continue;
        steps.push(phase.direction);
        ui.nodes.find(n=>n.className==='fishing-direction'&&(n.dataset.active==='true')===(steps.length>1)).onclick();
    }
    assert.equal(phase.phase,'show');
    assert.equal(ui.find('fishing-call'),undefined);
    return {ui,phase,tick,replies,steps,expire:()=>{current=false;},start:ui.find('secondary fishing-review')};
}

// Inspect the active card only. The pass button is hidden while the answer is secret.
function visibleProgress(ui){
    function scan(n){
        if(!n||n.hidden||n.tagName==='BUTTON')return [];
        if(n.className==='fishing-review-step')return [n.textContent];
        return (n.children||[]).flatMap(scan);
    }
    return scan(ui.nodes.findLast(n=>n.className==='fishing-review-head'));
}

test('首竿猜方向时可看题号，猜错或猜对都不跳号，收起后重开归一',t=>{
    const {ui,steps,start}=catchWithQuiz(t);
    const arrows=ui.find('fishing-guess-arrows').children;
    const more=ui.find('primary fishing-more');
    assert.deepEqual(visibleProgress(ui),[]);
    start.onclick();
    for(const [i,id] of steps.entries()){
        const expected=[(i+1)+'/'+steps.length];
        assert.deepEqual(visibleProgress(ui),expected);
        assert.equal(ui.nodes.findLast(n=>n.className==='fishing-review-word').textContent,id+'!');
        assert.equal(ui.find('fishing-review-hint').textContent,'轮到你，选箭头！');
        arrows.find(b=>b.dataset.direction!==id).onclick();
        assert.deepEqual(visibleProgress(ui),expected);
        arrows.find(b=>b.dataset.direction===id).onclick();
        assert.deepEqual(visibleProgress(ui),expected);
        more.onclick();
    }
    assert.deepEqual(visibleProgress(ui),[]);
    start.onclick();
    assert.deepEqual(visibleProgress(ui),['1/'+steps.length]);
});

test('从指路的第二个词换人猜，重试和看提示仍是同一题',t=>{
    const {ui,last,steps,next,guess}=guidedCatch(t);
    next.onclick();
    const second=['2/'+steps.length];
    last('primary fishing-pass').onclick();
    assert.deepEqual(visibleProgress(ui),second);
    guess(steps[0]);
    next.onclick();
    assert.deepEqual(visibleProgress(ui),second);
    last('primary fishing-pass').onclick();
    assert.deepEqual(visibleProgress(ui),second);
    guess(steps[1]);
    last('primary fishing-more').onclick();
    assert.deepEqual(visibleProgress(ui),['3/'+steps.length]);
});

test('首竿手动收鱼能直接猜第一题，包含按错的方向，翻完可以重新出题',t=>{
    const {ui,steps,replies,start}=catchWithQuiz(t);
    assert.equal(start?.textContent,'猜方向');
    assert.equal(ui.find('fishing-review-word'),undefined);
    assert.equal(ui.find('fishing-answers').hidden,false);
    const saved=structuredClone(ui.save);
    const hint=ui.find('fishing-review-hint'),arrows=ui.find('fishing-guess-arrows');
    const word=()=>ui.nodes.findLast(n=>n.className==='fishing-review-word').textContent;
    start.onclick();
    assert.equal(word(),steps[0]+'!');
    assert.equal(hint.textContent,'轮到你，选箭头！');
    assert.equal(ui.find('fishing-answers').hidden,true);
    assert.equal(arrows.hidden,false);
    arrows.children.find(n=>n.dataset.direction===steps[0]).onclick();
    assert.match(hint.textContent,/答对了/);
    start.onclick();
    for(const id of steps){
        assert.equal(word(),id+'!');
        assert.match(hint.textContent,/提示/);
        start.onclick();
    }
    assert.equal(start.textContent,'猜方向');
    start.onclick();
    assert.equal(word(),steps[0]+'!');
    assert.equal(arrows.hidden,false);
    assert.equal(hint.textContent,'轮到你，选箭头！');
    assert.ok(arrows.children.every(n=>!n.dataset.feedback));
    assert.deepEqual(ui.save,saved);
    assert.equal(ui.calls.length,1);
    assert.deepEqual(replies,[]);
});

for(const choice of ['again','rest'])test('不猜方向仍可一键答复，旧题随本竿失效 '+choice,t=>{
    const {ui,replies,phase,start,tick}=catchWithQuiz(t);
    assert.ok(start);
    const button=ui.find(choice==='again'?'primary fishing-again':'secondary fishing-rest');
    button.onclick();button.onclick();
    start.onclick();
    assert.deepEqual(replies,[choice]);
    assert.equal(ui.find('fishing-review-word'),undefined);
    if(choice==='again'){
        assert.equal(phase.phase,'cast');
        tick(2500);
        assert.equal(phase.phase,'bite');
        assert.equal(ui.find('fishing-call'),undefined);
    }else assert.equal(ui.scene.active,false);
});

test('无网时猜题不被补给打断，伙伴失效后收起题目恢复补给',t=>{
    const {ui,tick,start,expire}=catchWithQuiz(t,{gourds:true,saveOverrides:{inventory:{1:1}}});
    assert.ok(start);
    start.onclick();tick(5000);
    assert.equal(ui.find('fishing-tools').hidden,true);
    assert.equal(ui.find('fishing-answers'),undefined);
    expire();ui.key({code:'ArrowUp'});tick(50);
    assert.equal(ui.find('fishing-companion').hidden,true);
    assert.equal(ui.find('fishing-tools').hidden,false);
    assert.equal(ui.calls.length,1);
});

test('自动渔具没有手动提竿，不凭空出题',t=>{
    const {ui,steps,start}=catchWithQuiz(t,{sure:true});
    assert.deepEqual(steps,[]);
    assert.equal(start,undefined);
    assert.equal(ui.find('fishing-companion').hidden,false);
});

test('猜方向时打开渔具，原提示热区不会变成抛竿，也不会暗示再抛',t=>{
    const {ui,tick,start,phase,replies}=catchWithQuiz(t);
    tick(5000);
    const gear=ui.find('fishing-gear'),cast=ui.find('fishing-trigger');
    gear.onclick();tick(16);
    assert.equal(cast.hidden,false,'没开始猜词时可正常换网抛竿');
    gear.onclick();tick(16);
    start.onclick();
    gear.onclick();tick(16);
    assert.equal(cast.hidden,true);
    assert.equal(ui.find('fishing-status').hidden,true);
    cast.onclick();tick(16);
    assert.equal(phase.phase,'idle');
    assert.equal(ui.find('fishing-tools').hidden,false);
    gear.onclick();tick(16);
    assert.equal(ui.find('fishing-guess-arrows').hidden,false);
    start.onclick();
    ui.find('primary fishing-again').onclick();
    assert.equal(phase.phase,'cast');
    assert.deepEqual(replies,['again']);
    assert.equal(ui.calls.length,1);
});

test('末网猜题中途领到新网，收起渔具后不多出抛竿按钮，翻完可再抛',t=>{
    const {ui,tick,start,steps,phase}=catchWithQuiz(t,{gourds:true,saveOverrides:{inventory:{1:1}}});
    start.onclick();tick(5000);
    const gear=ui.find('fishing-gear'),cast=ui.find('fishing-trigger');
    gear.onclick();tick(16);
    tickCheckin(ui.save,Date.now(),1);tick(1200);
    const claim=ui.find('primary fishing-net-claim');
    assert.equal(claim.disabled,false);
    claim.onclick();tick(16);
    assert.equal(cast.hidden,true);
    gear.onclick();tick(16);
    assert.equal(cast.hidden,true);
    assert.equal(ui.find('fishing-guess-arrows').hidden,false);
    start.onclick();
    for(const _ of steps)start.onclick();
    tick(16);
    assert.equal(cast.hidden,false);
    cast.onclick();
    assert.equal(phase.phase,'cast');
    assert.deepEqual(ui.calls.map(a=>a.type),['fish','checkin']);
});

test('同屏连续猜不经过答案页，末题答对后可一键返回对话',t=>{
    const {ui,steps,replies,start}=catchWithQuiz(t);
    const more=ui.find('primary fishing-more');
    assert.ok(more);
    const saved=structuredClone(ui.save);
    const arrows=ui.find('fishing-guess-arrows');
    const word=()=>ui.nodes.findLast(n=>n.className==='fishing-review-word').textContent;
    let focus;
    for(const b of [...arrows.children,more,start])b.focus=()=>{focus=b;};
    start.onclick();
    for(const [i,id] of steps.entries()){
        assert.equal(focus,arrows.children[0]);
        assert.equal(more.hidden,true);
        more.onclick();
        assert.equal(word(),id+'!');
        assert.equal(ui.find('fishing-review-hint').textContent,'轮到你，选箭头！');
        assert.equal(ui.find('fishing-answers').hidden,true);
        assert.equal(arrows.hidden,false);
        assert.ok(arrows.children.every(n=>!n.dataset.feedback&&n.attributes['aria-disabled']==='false'));
        arrows.children.find(n=>n.dataset.direction!==id).onclick();
        assert.equal(more.hidden,true);
        arrows.children.find(n=>n.dataset.direction===id).onclick();
        assert.equal(more.hidden,false);
        assert.equal(more.textContent,i===steps.length-1?'回到对话':'再猜一个');
        assert.equal(focus,more);
        more.onclick();
    }
    assert.equal(focus,start);
    assert.equal(more.hidden,true);
    assert.equal(ui.find('fishing-answers').hidden,false);
    assert.equal(start.textContent,'猜方向');
    assert.deepEqual(ui.save,saved);
    assert.equal(ui.calls.length,1);
    assert.deepEqual(replies,[]);
});

test('从伙伴指路换手再猜，查看提示后不能跳题，失效时不能续猜',t=>{
    const {ui,last,steps,next,guess,expire,replies}=guidedCatch(t);
    const more=last('primary fishing-more');
    assert.ok(more);
    last('primary fishing-pass').onclick();
    guess(steps[0]);
    more.onclick();
    assert.equal(last('fishing-review-word').textContent,steps[1]+'!');
    assert.equal(last('fishing-review-hint').textContent,'轮到你，选箭头！');
    next.onclick();
    more.onclick();
    assert.match(last('fishing-review-hint').textContent,/^[←↑↓→] 提示$/);
    last('primary fishing-pass').onclick();
    guess(steps[1]);
    next.onclick();
    assert.equal(more.hidden,true);
    more.onclick();
    assert.equal(last('fishing-review-word').textContent,steps[1]+'!');
    last('primary fishing-pass').onclick();
    guess(steps[1]);
    expire();more.onclick();
    assert.equal(last('fishing-companion').hidden,true);
    assert.equal(last('fishing-review-word').textContent,steps[1]+'!');
    assert.deepEqual(replies,['again','again']);
    assert.equal(ui.calls.length,3);
});

test('末题答对仍可回看换手，答对再返回不代答，重开从首题重新猜',t=>{
    const {ui,steps,start,tick,phase,replies}=catchWithQuiz(t);
    const more=ui.find('primary fishing-more'),pass=ui.find('primary fishing-pass');
    const arrows=ui.find('fishing-guess-arrows'),answers=ui.find('fishing-answers');
    const guess=id=>arrows.children.find(n=>n.dataset.direction===id).onclick();
    const saved=structuredClone(ui.save);
    start.onclick();
    for(const id of steps.slice(0,-1)){
        guess(id);
        assert.equal(more.textContent,'再猜一个');
        more.onclick();
    }
    guess(steps.at(-2));
    assert.equal(more.hidden,true);
    more.onclick();
    assert.equal(answers.hidden,true);
    guess(steps.at(-1));
    assert.equal(more.textContent,'回到对话');
    assert.equal(start.textContent,'继续回看');
    start.onclick();
    assert.equal(more.hidden,true);
    more.onclick();
    assert.equal(pass.hidden,false);
    pass.onclick();
    assert.equal(more.hidden,true);
    guess(steps.at(-1));
    assert.equal(answers.hidden,true);
    more.onclick();more.onclick();tick(5000);
    assert.equal(phase.phase,'idle');
    assert.equal(start.textContent,'猜方向');
    assert.equal(answers.hidden,false);
    assert.equal(arrows.hidden,true);
    assert.equal(ui.find('fishing-review-original').hidden,false);
    start.onclick();
    assert.equal(ui.nodes.findLast(n=>n.className==='fishing-review-word').textContent,steps[0]+'!');
    assert.ok(arrows.children.every(n=>!n.dataset.feedback));
    assert.equal(answers.hidden,true);
    guess(steps[0]);
    assert.equal(more.textContent,'再猜一个');
    assert.deepEqual(ui.save,saved);
    assert.deepEqual(replies,[]);
    assert.equal(ui.calls.length,1);
});

test('指路末题返回前检查伙伴有效性，失效不会恢复旧答复',t=>{
    const {ui,last,steps,next,guess,expire,replies}=guidedCatch(t);
    for(const _ of steps.slice(1))next.onclick();
    last('primary fishing-pass').onclick();
    guess(steps.at(-1));
    expire();
    last('primary fishing-more').onclick();
    assert.equal(last('fishing-companion').hidden,true);
    assert.deepEqual(replies,['again','again']);
    assert.equal(ui.calls.length,3);
});

test('用完末网后猜对可直接完成，关闭纪录前不能提前打开补给',t=>{
    const {ui,last,steps,next,guess,tick,replies}=guidedCatch(t,{lastNet:true});
    for(const _ of steps.slice(1))next.onclick();
    last('primary fishing-pass').onclick();
    guess(steps.at(-1));
    const more=last('primary fishing-more'),records=last('fishing-gear');
    tick(5000);
    assert.equal(more.textContent,'完成本轮');
    records.onclick();tick(16);
    more.onclick();
    records.onclick();tick(16);
    assert.equal(ui.find('fishing-tools').hidden,true);
    assert.equal(more.hidden,false);
    more.onclick();tick(16);
    assert.equal(ui.find('fishing-tools').hidden,false);
    assert.equal(ui.find('primary fishing-net-claim').hidden,false);
    assert.deepEqual(replies,['again','again']);
    assert.equal(ui.calls.length,3);
});

test('竖屏末题打开纪录，榜单避开星愿寻宝和渔具栏，收起后还可直接返回',t=>{
    const {ui,steps,start,tick}=catchWithQuiz(t);
    const root=ui.nodes.find(n=>n.tagName==='MAIN');
    const toggle=ui.nodes.findLast(n=>n.className==='fishing-gear');
    const records=ui.find('fishing-records'),controls=ui.find('fishing-controls');
    const more=ui.find('primary fishing-more');
    start.onclick();
    for(const [i,id] of steps.entries()){
        ui.find('fishing-guess-arrows').children.find(n=>n.dataset.direction===id).onclick();
        if(i<steps.length-1)more.onclick();
    }
    tick(5000);
    toggle.onclick();
    for(const [w,h,y] of [[390,710,314],[320,568,243],[390,810,364],[390,844,381]]){
        Object.assign(root,{clientWidth:w,clientHeight:h});
        ui.save.position={x:w/2,y};
        tick(16);
        const top=parseFloat(records.style.top),bottom=top+(parseFloat(records.style.maxHeight)||250);
        const bar=parseFloat(controls.style.top);
        assert.ok(top>122&&bottom<h-44,'顶部星愿和底部界面开关不能被遮住');
        assert.ok(bottom<bar-24||top>bar+24,'纪录和渔具栏留有间距');
    }
    toggle.onclick();tick(16);
    assert.equal(more.hidden,false);
    more.onclick();
    assert.equal(ui.find('fishing-answers').hidden,false);
});
