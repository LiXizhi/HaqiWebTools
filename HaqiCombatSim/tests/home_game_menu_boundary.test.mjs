import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function fixture(mode){
    let destroyed=0,recorded=0,changed=0;
    const state={active:true,homeId:'home',target:'en',build:false,objects:[],pets:[],catalog:[],hero:{x:1,y:1,moving:false}};
    const session={homeId:'home',key:'player',epoch:1,language:'en',mode,ready:true,answered:true,acted:false,saved:false,
        game:{walking:{id:'chair'},action:{kind:'find',objectId:'chair'}},walkTrace:{distance:1},jumpTrace:{landed:false},
        arc:{id:'story'},returnArc:'story',requestReady:true,counted:new Set(['chair']),
        bodyView:{destroy(){destroyed++;}},view:{phase(){},message(){},list(){},button(title,click){return {title,click};}}};
    const context=vm.createContext({initialSession:session,createLearningVoice(){},recordWordPractice(){recorded++;},
        loadAuthoredHomeGames:async()=>null,loadWordLexicon:async()=>({}),wordLanguage:()=> 'en',wordTreeKey:()=> 'tree',
        languageTreeContext:()=>({key:'player',epoch:1}),languageTreeStore:{read:async()=>({persisted:false})},
        HOME_LANGUAGE_MODES:{find:'找一找',run:'跑一跑'}});
    const source=fs.readFileSync(new URL('../js/home/home_language_game.js',import.meta.url),'utf8')
        .replace(/^import .*;\r?\n/gm,'').replace('export function','function').replaceAll('import.meta.url',"'file:///home_language_game.js'")
        .replace('let session=null,api,bodyDiagram;','let session=globalThis.initialSession,api,bodyDiagram; globalThis.goToMenu=()=>menu(session);');
    vm.runInContext(source+'\nthis.factory=createHomeLanguageGame;',context);
    const api=context.factory({getState:()=>state,onChange:()=>{changed++;}});
    return {api,session,menu:context.goToMenu,counts:()=>({destroyed,recorded,changed})};
}

for(const mode of ['run','walk','stand','jump','find','door','write'])test(`switching away from ${mode} releases the active practice`,async()=>{
    const f=fixture(mode);
    if(mode==='run')assert.equal(f.api.isRunning(),true);
    if(mode==='jump')assert.equal(f.api.isJumping(),true);
    await f.menu();
    assert.equal(f.api.isRunning(),false);assert.equal(f.api.isJumping(),false);
    assert.equal(f.api.jumpStep(.05),0);
    assert.doesNotThrow(()=>f.api.walkStep({x:1,y:1},{x:1.1,y:1},.05));
    assert.doesNotThrow(()=>f.api.event({kind:'find',objectId:'chair'}));
    assert.equal(f.api.choiceIds().length,0);assert.equal(f.api.positionAnchors().length,0);
    assert.equal(f.api.doorTicket('chair'),null);assert.equal(f.api.labelTicket('chair'),null);
    assert.equal(f.session.requestReady,false);assert.equal(f.session.counted.size,0);
    assert.equal(f.session.arc,null);assert.equal(f.session.returnArc,null);
    assert.deepEqual(f.counts(),{destroyed:1,recorded:0,changed:1});
    await f.menu();assert.equal(f.counts().destroyed,1);
});
