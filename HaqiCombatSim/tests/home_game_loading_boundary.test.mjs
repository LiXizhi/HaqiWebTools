import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
async function fixture(stage='read'){
    const pending=deferred(),reached=deferred();let reads=0,loads=0,selections=0,resets=0,rows=[];
    const messages=[],phases=[];
    const state={active:true,homeId:'home',target:'en',objects:[],pets:[],catalog:[]};
    const session={homeId:'home',key:'player',epoch:1,language:'en',mode:'find',played:[],
        abort:{signal:{}},voice:{judge(){reached.resolve();return pending.promise;}},
        view:{message:m=>messages.push(m),phase:p=>phases.push(p),visible(){},list:r=>{rows=r;},button(title,click){return {title,click};}}};
    const context=vm.createContext({initialSession:session,crypto:{randomUUID:()=> 'round'},
        createLearningVoice(){},recordWordPractice(){},wordLanguage:()=> 'en',wordTreeKey:()=> 'tree',
        loadWordLexicon:async()=>({}),languageTreeContext:()=>({key:'player',epoch:1}),
        languageTreeStore:{read(){reads++;if(reads===1&&stage==='read'){reached.resolve();return pending.promise;}return Promise.resolve({persisted:reads===1,state:{}});},async update(key,mutate){if(stage==='reset-after')mutate({});reached.resolve();await pending.promise;if(stage==='reset-before')mutate({});return {persisted:true};}},
        resetHomeStory(){resets++;},
        loadAuthoredHomeGames(){loads++;if(loads===1&&stage==='authored'){reached.resolve();return pending.promise;}return Promise.resolve(null);},
        homePracticeWords:()=>['lamp'],homeGameActions:()=>['read','empty'].includes(stage)?[]:[{kind:'find',objectId:'lamp'}],
        homeNewWordBudget:()=>0,homeGameMessages:()=>[],selectAuthoredHomeGame(){selections++;return null;},
        HOME_LANGUAGE_MODES:{find:'找一找'}});
    const source=fs.readFileSync(new URL('../js/home/home_language_game.js',import.meta.url),'utf8')
        .replace(/^import .*;\r?\n/gm,'').replace('export function','function').replaceAll('import.meta.url',"'file:///home_language_game.js'")
        .replace('let session=null,api,bodyDiagram;',`let session=globalThis.initialSession,api,bodyDiagram;
            globalThis.controls={menu:()=>menu(session),generate:()=>run(session,()=>generate(session)),
                story:()=>run(session,()=>startStory(session,'story')),missing:()=>{try{missingStory(session,'story','missing');}catch{}},run:fn=>run(session,fn)};`);
    vm.runInContext(source+'\nthis.factory=createHomeLanguageGame;',context);
    context.factory({getState:()=>state});
    return {session,messages,phases,pending,reached:reached.promise,...context.controls,selections:()=>selections,resets:()=>resets,reads:()=>reads,reset:()=>rows.find(r=>r.title==='重新准备这个故事').click()};
}

for(const stage of ['read','authored','judge'])test(`returning to the menu cancels a pending ${stage} result`,async()=>{
    const f=await fixture(stage),old=f.generate();await f.reached;
    await f.menu();const count=f.messages.length,selected=f.selections();
    f.pending.resolve(stage==='read'?{persisted:true,state:{}}:null);await old;
    assert.equal(f.messages.length,count,'old work must not replace the menu with an error or exercise');
    assert.equal(f.selections(),selected,'cancelled work must not select another game');
    assert.equal(f.session.game,null);assert.equal(f.session.ready,false);
});

test('a cancelled request cannot keep the menu busy or unlock a newer request',async()=>{
    const f=await fixture(),old=f.generate();await f.reached;await f.menu();
    const next=deferred();let started=false;
    const current=f.run(async()=>{started=true;await next.promise;});
    assert.equal(started,true,'the menu remains usable while an old request is pending');
    f.pending.reject(Error('late failure'));await old;
    assert.equal(f.session.busy,true,'an old finally block must not unlock newer work');
    assert.equal(f.messages.at(-1),'选一件想和伙伴一起做的事。');
    next.resolve();await current;assert.equal(f.session.busy,false);
});

test('a story load returning after cancellation does not replace the menu',async()=>{
    const f=await fixture(),old=f.story();await f.reached;await f.menu();const count=f.messages.length;
    f.pending.resolve({persisted:true,state:{}});await old;
    assert.equal(f.messages.length,count);assert.equal(f.session.arc,null);
});

for(const stage of ['reset-before','reset-after'])test(`returning to the menu cancels a pending story reset (${stage})`,async()=>{
    const f=await fixture(stage);f.missing();const old=f.reset();await f.reached;
    await f.menu();const count=f.messages.length,resets=f.resets(),reads=f.reads();
    f.pending.resolve();await old;
    assert.equal(f.messages.length,count,'a reset completion cannot reopen its old story');
    assert.equal(f.resets(),resets,'a queued reset cannot mutate after cancellation');
    assert.equal(f.reads(),reads,'a completed reset cannot restart loading after cancellation');
    assert.equal(f.session.game,null);assert.equal(f.session.arc,null);
});

for(const [mode,clue] of Object.entries({walk:'椅子或桌子',stand:'椅子或桌子',run:'椅子或桌子',jump:'椅子或桌子',talk:'书或一把椅子',door:'木屋门墙或石堡门墙',draw:'画纸',write:'标签故事',read:'至少两种不同物品',listen:'至少两种不同物品',place:'参照物',count:'一至十件同类物品'}))test(`missing ${mode} props gives a concrete preparation hint`,async()=>{
    const f=await fixture('empty');f.session.mode=mode;await f.generate();
    assert.ok(f.messages.at(-1).includes(clue));assert.equal(f.session.busy,false);
});
