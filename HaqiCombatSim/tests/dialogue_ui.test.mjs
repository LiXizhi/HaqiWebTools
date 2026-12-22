import {forgeCommissionAvailable,forgeCommissionPhase} from '../js/forge_commission_core.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {bindDialogue} from '../js/views/adventure/view_adventure_dialogue.js';
import fs from 'node:fs';
import vm from 'node:vm';
import {firstJourneyPresentation} from '../js/first_journey_core.js';
import {forestCommissionAvailable,forestCommissionPhase,FOREST_NPCS} from '../js/forest_commission_core.js';
import {createQuestDialogueController} from '../js/adventure/quest_dialogue_controller.js';

test('Sissy starts hands-on practice without awarding talk or closing the practice panel',async()=>{
    let opened=0,talks=0,result,closed=0,saved=0;
    const state={
        stage:'world',save:{},assets:{content:{}},
        dialog:{npcId:36200,lines:[{}],index:0},
        dialogDone:()=>'practice',
        setDialogDone:next=>{state.dialogDone=next;},
    };
    const controller=createQuestDialogueController({
        nodes:{overlay:{}},
        getContext:()=>state,
        close:()=>closed++,
        persist:()=>saved++,
        queueCloudSave(){},
        paintHud(){},
        missingRewardPets:()=>[],
        loadPet(){},
        safely:fn=>fn(),
        toast(){},
        opening:{openCompanionPractice:()=>opened++},
        petScene:()=>({dialogue(){}}),
        currentQuestFn:()=>({id:63001}),
        commitReward:()=>{talks++;return {result:{}};},
        onStartLines:(_lines,_label,done)=>{result=done();},
    });
    controller.startQuestTalk({npcId:36200,dialog:[{}]});
    assert.equal(opened,1);assert.equal(talks,0);assert.equal(result,'practice');
    await controller.nextDialogue();assert.equal(closed,0);assert.equal(saved,0);
    controller.startQuestTalk({npcId:36201,dialog:[{}]});assert.equal(talks,1);
    controller.startQuestTalk({npcId:36200,dialog:[{}]},true);assert.equal(talks,2);
});

test('tracked NPC dialogue executes only one available quest choice and consumes intent',()=>{
    const source=fs.readFileSync(new URL('../js/views/adventure/view_npc_dialogue.js',import.meta.url),'utf8');
    const renderSource=source.slice(source.indexOf('export function renderDialogue(')).replace('export function','function');
    const quest={id:1,title:'Quest',startNpc:10,endNpc:10};
    const npc={id:10,name:'NPC',zone:'camp',description:'Default greeting'};
    const element=(tag,cls,...children)=>({tag,children,dataset:{},textContent:'text',classList:{toggle(){},add(){}},style:{setProperty(){}},setAttribute(){},append(...items){this.children.push(...items);},replaceChildren(...items){this.children=items;},querySelector(){return element('button');}});
    for(const scenario of [
        {name:'tracked accept',tracked:true,chapter:quest,accepted:false,expected:'startQuest'},
        {name:'tracked claim',tracked:true,chapter:quest,accepted:true,ready:true,expected:'finishQuest'},
        {name:'catalog accept',tracked:true,accept:[quest],expected:'startCatalog'},
        {name:'catalog claim',tracked:true,claim:[quest],expected:'finishCatalog'},
        {name:'compact introduction leaves catalog actions hidden',level:1,tracked:true,accept:[quest]},
        {name:'ordinary NPC click',chapter:quest,accepted:false},
        {name:'multiple choices',tracked:true,chapter:quest,accepted:false,accept:[{...quest,id:2}]},
        {name:'no available choices',tracked:true},
    ]){
        const calls=[],root=element('div'),dialog={npcId:10,questDialogue:!!scenario.tracked};
        const callbacks=Object.fromEntries(['startQuest','finishQuest','startCatalog','finishCatalog'].map(name=>[name,value=>calls.push([name,value.id])]));
        let bound=0;
        const context=vm.createContext({
            firstJourneyPresentation,forgeCommissionAvailable,forgeCommissionPhase,forestCommissionAvailable,forestCommissionPhase,FOREST_NPCS,
            el:element,art:()=>element('canvas'),npcCharacter:()=>null,npcHasActiveQuest:()=>false,fill:()=>({text:'NPC'}),islandName:()=>'',createCloseButton:()=>element('button'),
            currentQuest:()=>scenario.chapter,questState:()=>({accepted:!!scenario.accepted}),questReady:()=>!!scenario.ready,
            catalogStatSnapshot:()=>({}),catalogQuestsForNpc:()=>({accept:scenario.accept||[],claim:scenario.claim||[]}),
            rewardsFor:()=>[],pendingQuestTalk:()=>null,catalogTalksForNpc:()=>[],npcPurpose:()=>null,npcServices:()=>['shop'],setText(){},
            button:(label,action)=>({...element('button'),click:action}),dialogueLearningLines:()=>[],bindDialogue:()=>bound++,
        });
        vm.runInContext(renderSource,context);
        const model={assets:{content:{npcs:{10:npc}}},save:{level:scenario.level??10,languageLearning:{}}};
        context.renderDialogue(root,model,dialog,callbacks);
        assert.deepEqual(calls,scenario.expected?[[scenario.expected,1]]:[],scenario.name);
        assert.equal(bound,scenario.expected?0:1,scenario.name);
        assert.equal(dialog.questDialogue,false,scenario.name);
        if(scenario.expected){
            context.renderDialogue(root,model,dialog,callbacks);
            assert.equal(calls.length,1,'refresh must not auto-execute again');
            assert.equal(bound,1);
        }
    }
    const controller=fs.readFileSync(new URL('../js/adventure/scene_navigation_controller.js',import.meta.url),'utf8');
    assert.match(controller,/questDialogue:\s*target\.questDialogue\s*===\s*true,\s*fromQuestTracking:\s*target\.questDialogue\s*===\s*true/);
});

test('tracking dialogue closes after success and follows only the sole updated tracker entry',async()=>{
    for(const scenario of [
        {name:'accept and follow objective',tracked:true,ids:[1],expected:1},
        {name:'claim does not auto-travel to an unaccepted next chapter',tracked:true,ids:[],chapter:2,advance:'reward'},
        {name:'talk continues to next destination',tracked:true,ids:[1],expected:1,advance:true},
        {name:'multiple tracks only close',tracked:true,ids:[1,2]},
        {name:'finished all tasks only close',tracked:true,ids:[]},
        {name:'ordinary accept keeps menu',ids:[1]},
        {name:'catalog accept continues',tracked:true,ids:[1],expected:1,catalog:'startCatalog'},
        {name:'catalog claim follows successor',tracked:true,ids:[2],expected:2,catalog:'finishCatalog'},
        {name:'returning the real gourd waits for the visible invitation instead of walking to Angus',
            tracked:true,ids:[61076],catalog:'finishCatalog',realGourd:true},
        {name:'chapter reward popup prevents following successor',tracked:true,ids:[],chapter:2,advance:'reward',rewards:true},
        {name:'catalog reward popup prevents following successor',tracked:true,ids:[2],catalog:'finishCatalog',rewards:true},
        {name:'existing reward popup prevents following accepted quest',tracked:true,ids:[1],rewards:true},
    ]){
        const calls=[],quest={id:scenario.realGourd?62109:1,startNpc:10,endNpc:10,title:'Quest'},save={ids:[]};
        if(scenario.realGourd)Object.assign(save,{zone:'fire',openingJourney:{version:1,phase:'done'}});
        let callbacks;
        const update=()=>{save.ids=scenario.ids;return scenario.advance;};
        const state={
            dialog:{npcId:10,fromQuestTracking:!!scenario.tracked,questDialogue:false,lines:[{}],index:0},
            dialogDone:update,stage:'world',
            save,
            assets:{content:{quests:[quest,{id:2}],catalogQuests:{byId:{61076:{id:61076}}}}},
            setDialog:next=>{state.dialog=next;},
            setDialogDone:next=>{state.dialogDone=next;},
        };
        const controller=createQuestDialogueController({
            nodes:{overlay:{}},
            getContext:()=>state,
            model:()=>({}),
            close:()=>{calls.push('close');state.dialog=null;},
            persist(){},queueCloudSave(){},paintHud(){},
            missingRewardPets:()=>[],loadPet(){},
            safely:callback=>callback(),
            openPanel(){},travel(){},toast(){},showRewards(){},
            wordLearning:{refreshWordGoals(){}},
            rewardFeedback:{hasPendingItems:!!scenario.rewards},
            opening:{},
            languageAdventure:{},
            islandSocial:()=>({activity(){}}),
            petScene:()=>({dialogue(){}}),
            dialogueVoice:{},
            renderDialogue:(_root,_model,_dialog,cb)=>{callbacks=cb;calls.push('render');},
            commitReward:()=>{update();return {result:{}};},
            currentQuestFn:()=>scenario.chapter?{id:scenario.chapter}:null,
            trackedQuestIdsFn:s=>s.ids,
            onTrack:(id,options)=>{assert.equal(state.dialog,null);assert.equal(options.pin,false);calls.push(id);},
        });
        if(scenario.catalog){controller.paintDialogue();calls.length=0;callbacks[scenario.catalog](quest);await Promise.resolve();}
        else await controller.nextDialogue();
        assert.deepEqual(calls,scenario.tracked?['close',...(scenario.expected?[scenario.expected]:[])]:['render'],scenario.name);
    }
});

function setup(t,reduced=false,options={}){
    const listeners=new Map(),classes=new Set();let calls=0;
    const node=()=>({textContent:'',style:{},addEventListener(){},remove(){},getClientRects:()=>[{left:10,right:50,top:20,bottom:40}],children:[],attributes:{},setAttribute(key,value){this.attributes[key]=value;},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;}});
    const button={textContent:'继续',classList:{add(){}},click(){calls++;},focus(){document.activeElement=this;}};
    const backdrop={closest:()=>null};
    const box={isConnected:true,classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)},focus(){document.activeElement=this;},querySelectorAll:()=>[button],contains:node=>node!==backdrop};
    const root={addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:k=>listeners.delete(k)};
    const text={dataset:{},textContent:'你好，年轻的魔法师。',replaceChildren(...children){this.children=children;},append(child){this.children.push(child);},prepend(child){this.children=this.children.filter(n=>n!==child);this.children.unshift(child);}};
    const hint=node();
    t.mock.method(globalThis,'setTimeout',()=>1);
    t.mock.method(globalThis,'clearTimeout',()=>{});
    const previousDocument=globalThis.document,previousMedia=globalThis.matchMedia;
    globalThis.document={createElement:node,createElementNS:node,activeElement:null};globalThis.matchMedia=()=>({matches:reduced});
    t.after(()=>{root.disposeDialogue?.();if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;if(previousMedia===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=previousMedia;});
    const frames=[];text.getBoundingClientRect=()=>({left:0,top:0,width:300,height:140});
    text.classList={add(){},remove(){}};
    for(const [key,value] of Object.entries({ResizeObserver:class{observe(){} disconnect(){}},requestAnimationFrame:callback=>{frames.push(callback);return frames.length;},cancelAnimationFrame:()=>{}})){
        const previous=globalThis[key];globalThis[key]=value;t.after(()=>{if(previous===undefined)delete globalThis[key];else globalThis[key]=previous;});
    }
    bindDialogue(root,box,text,hint,button,options);
    const target={closest:()=>null};
    const event=extra=>({target,preventDefault(){},stopPropagation(){},stopImmediatePropagation(){},...extra});
    return {root,text,hint,classes,backdrop,
        get original(){return text.children.find(n=>n.lang===options.lines?.[0]?.locale);},
        get translation(){return text.children.find(n=>n.lang===options.lines?.[1]?.locale);},
        get toggle(){return text.children.find(n=>n.className==='secondary dialogue-learning-toggle');},
        drawLinks:()=>frames.splice(0).forEach(fn=>fn()),get calls(){return calls;},key:extra=>listeners.get('keydown')?.(event({key:' ',code:'Space',...extra})),click:extra=>listeners.get('click')?.(event(extra)),listeners};
}
test('first space reveals, held space never advances, second space advances once',t=>{
    const ui=setup(t);assert.ok(ui.classes.has('is-speaking'));
    ui.key();assert.equal(ui.calls,0);assert.equal(ui.text.children[0].textContent,ui.text.textContent);
    ui.key({repeat:true});assert.equal(ui.calls,0);
    ui.key();assert.equal(ui.calls,1);
});
test('inside click only reveals; backdrop click closes and never accepts; disposal removes handlers',t=>{
    let closed=0;const ui=setup(t,false,{close:()=>closed++});
    ui.click();assert.equal(ui.calls,0);ui.click();assert.equal(ui.calls,0);
    ui.click({target:ui.backdrop});assert.equal(closed,1);assert.equal(ui.calls,0);
    ui.click({target:ui.backdrop});assert.equal(closed,2);assert.equal(ui.calls,0);
    ui.key();assert.equal(ui.calls,1);
    ui.root.disposeDialogue();assert.equal(ui.listeners.size,0);
});
test('close stays immediate and reduced motion shows full text',t=>{
    const ui=setup(t,true);assert.equal(ui.text.children[0].textContent,ui.text.textContent);
    ui.click({target:{closest:selector=>selector==='.close-button'?{}:null}});
    assert.equal(ui.calls,0);ui.key();assert.equal(ui.calls,1);
});

test('NPC chat shortcut stays clickable while the dialogue text is typing',t=>{
    const ui=setup(t);let intercepted=false;
    ui.click({target:{closest:selector=>selector==='.dialogue-chat'?{}:null},preventDefault(){intercepted=true;}});
    assert.equal(intercepted,false);
    assert.ok(ui.classes.has('is-speaking'));
    assert.equal(ui.calls,0);
});

test('learning dialogue displays both languages; reading does not trigger quest action and closing cancels audio',async t=>{
    const calls=[];const ui=setup(t,false,{lines:[{text:'Hello!',locale:'en'},{text:'你好！',locale:'zh-CN'}],readAloud:async(text,locale,signal)=>{calls.push({text,locale,signal});}});
    assert.deepEqual(ui.text.children.slice(0,2).map(n=>n.textContent),['你好！','Hello!']);assert.equal(ui.classes.has('is-speaking'),false);
    ui.click({target:{closest:selector=>selector==='.camp-chat-replay'?ui.original.children[0]:null}});assert.equal(ui.calls,0);
    await ui.original.children[0].onclick();await ui.original.children[0].onclick();
    assert.equal(ui.text.children.filter(n=>n.lang).length,2,'actions do not add another text row');assert.equal(ui.original.children[0].children.length,1,'speaker button is separate from clickable word text');assert.equal(calls[0].signal.aborted,true);assert.equal(calls[1].locale,'en');assert.equal(ui.calls,0);
    ui.root.disposeDialogue();assert.equal(calls[1].signal.aborted,true);
});

test('clicking bilingual prose reveals English without accepting the quest',t=>{
 const ui=setup(t,false,{lines:[{text:'Find your partner.',locale:'en'},{text:'去找你的伙伴。',locale:'zh-CN'}]});
 assert.equal(ui.translation.hidden,false,'the next action is readable immediately');
 assert.equal(ui.original.children[1].textContent,'F');
 ui.click();assert.equal(ui.original.children[1].textContent,'Find your partner.');assert.equal(ui.calls,0);
 ui.click();assert.equal(ui.calls,0,'a second prose click still does not accept');
});

for(const locale of ['en','zh-CN'])test(`auto read opens in the target language ${locale} and replay cancels previous audio`,async t=>{
    const calls=[],lines=locale==='en'?[{text:'Hello!',locale:'en'},{text:'你好！',locale:'zh-CN'}]:[{text:'你好！',locale:'zh-CN'},{text:'Hello!',locale:'en'}];
    const ui=setup(t,false,{lines,targetLocale:locale,autoReadDialogue:true,readAloud:async(text,language,signal)=>calls.push({text,language,signal})});
    assert.equal(calls.length,1);assert.equal(calls[0].language,locale);assert.equal(calls[0].text,lines[0].text);assert.equal(ui.calls,0);
    await ui.original.children[0].onclick();
    assert.equal(calls.length,2);assert.equal(calls[0].signal.aborted,true);
    ui.root.disposeDialogue();assert.equal(calls[1].signal.aborted,true);
});

test('auto read respects opt out and skips ordinary or untranslated dialogue',t=>{
    let spoken=0;const readAloud=()=>{spoken++;};
    setup(t,false,{lines:[{text:'Hello!',locale:'en'}],autoReadDialogue:false,readAloud});
    setup(t,false,{autoReadDialogue:true,readAloud});
    setup(t,false,{lines:[{text:'未翻译',locale:'zh-CN'}],targetLocale:'en',autoReadDialogue:true,readAloud});
    assert.equal(spoken,0);
});

test('automatic reading failure keeps manual retry available and late failures cannot update a closed dialogue',async t=>{
    let reject;let attempts=0;
    const ui=setup(t,false,{lines:[{text:'Hello!',locale:'en'}],autoReadDialogue:true,readAloud:()=>{attempts++;return attempts===1?Promise.reject(Error('请重试')):new Promise((_,fail)=>{reject=fail;});}});
    await new Promise(resolve=>setImmediate(resolve));assert.equal(ui.hint.textContent,'朗读暂不可用，点击喇叭可重试；仍可继续任务。');
    const pending=ui.original.children[0].onclick();assert.equal(attempts,2);
    ui.root.disposeDialogue();const hint=ui.hint.textContent;reject(Error('迟到的错误'));await pending;assert.equal(ui.hint.textContent,hint);
});

test('translation maps once without speaking or advancing and ignores late result after closing',async t=>{
    let resolve,calls=0,signal;const ui=setup(t,false,{lines:[{text:'Go',locale:'en'},{text:'走',locale:'zh-CN'}],readAloud:()=>{throw Error('must not speak');},mapWords:(_,s)=>{calls++;signal=s;return new Promise(r=>{resolve=r;});}});
    ui.toggle.onclick();
    const pending=ui.translation.children[1].onclick();await new Promise(done=>setImmediate(done));await ui.translation.children[1].onclick();assert.equal(calls,1);assert.equal(ui.calls,0);
    ui.root.disposeDialogue();assert.equal(signal.aborted,true);resolve([]);await pending;
    assert.equal(ui.original.children[1].textContent,'Go');
});

test('shared NPC mapping appears only after clicking and draws paired connectors',async t=>{
    let generated=0,peeked=0;const mapWords=async()=>{generated++;return [[{text:'Go',color:'#A23'}],[{text:'走',color:'#A23'}]];};
    mapWords.peek=async()=>{peeked++;};
    const ui=setup(t,false,{lines:[{text:'Go',locale:'en'},{text:'走',locale:'zh-CN'}],mapWords});
    assert.equal(generated,0);assert.equal(peeked,0);
    ui.toggle.onclick();
    await ui.translation.children[1].onclick();
    assert.equal(ui.original.children[1].children[0].style.color,'#A23');
    assert.equal(ui.translation.children[1].title,'已连线');ui.drawLinks();
    const links=ui.text.children.find(n=>n.attributes?.['aria-hidden']==='true');assert.equal(links.attributes['aria-hidden'],'true');
    assert.equal(links.children.length,1);assert.equal(links.children[0].attributes.stroke,'#A23');
    assert.match(links.children[0].attributes.d,/^M /);
    await ui.translation.children[1].onclick();assert.equal(generated,1);assert.equal(ui.calls,0);
});


test('old model caches do not override automatic local vocabulary matching',async t=>{
    let generated=0;const result=[[{text:'Go',color:'#A23'}],[{text:'走',color:'#A23'}]];
    const mapWords=async()=>{generated++;return result;};mapWords.peek=async()=>result;
    const ui=setup(t,false,{lines:[{text:'Go',locale:'en'},{text:'走',locale:'zh-CN'}],mapWords});
    await new Promise(resolve=>setImmediate(resolve));
    assert.notEqual(ui.translation.children[1].title,'已连线');
    ui.key();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(ui.translation.children[1].title,'模型连线');
    assert.equal(generated,0);ui.root.disposeDialogue();
});

test('late cached mappings do not update a closed dialogue',async t=>{
    let resolve;const mapWords=()=>{throw Error('no generation');};mapWords.peek=()=>new Promise(done=>resolve=done);
    const ui=setup(t,false,{lines:[{text:'Go',locale:'en'},{text:'走',locale:'zh-CN'}],mapWords});
    ui.root.disposeDialogue();assert.equal(resolve,undefined,'old model cache is not read automatically');
    await new Promise(resolve=>setImmediate(resolve));
    assert.notEqual(ui.translation.children[1].title,'已连线');
});

test('an intentional button click is not swallowed while prose is typing',t=>{
 const ui=setup(t);let prevented=false,stopped=false;
 ui.click({target:{closest:selector=>selector==='button,input,textarea,select,summary,a'?{}:null},preventDefault(){prevented=true;},stopImmediatePropagation(){stopped=true;}});
 assert.equal(prevented,false);assert.equal(stopped,false);assert.equal(ui.classes.has('is-speaking'),false);assert.equal(ui.calls,0,'the real button handler, not the reveal handler, owns the action');
});
