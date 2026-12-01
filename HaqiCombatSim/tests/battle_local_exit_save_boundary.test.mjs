import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {storeLocalDuoSaves} from '../js/social/local_play_world.js';
import {createRoleTitleController} from '../js/adventure/role_title_controller.js';

// Exercise the actual lifecycle body with the real duo save adapter; DOM and storage are controlled boundaries.
const source=readFileSync(new URL('../js/social/local_play_controller.js',import.meta.url),'utf8');
const leaveSource=source.match(/    function leave\(\) \{[\s\S]*?(?=\n    function interact\()/)?.[0];
assert.ok(leaveSource,'locate the actual leave lifecycle');
const appSource=readFileSync(new URL('../js/adventure_app.js',import.meta.url),'utf8');
const storageErrorSource=appSource.match(/onStorageError:(error=>\{[^\n]+\}),/)?.[1];
assert.ok(storageErrorSource,'locate the app storage warning callback');
function fixture(){
    const calls=[];
    const state={storageWarning:false};
    const failure=Error('disk full');
    let blocked=false;
    const first={zone:'camp',position:{x:1,y:2}};
    const second={zone:'camp',position:{x:3,y:4},positionCoordinateVersion:2};
    const session={second,returnTo:{zone:'forest',position:{x:8,y:9},coordinateVersion:1,dungeonReturn:{zone:'earth'}}};
    const store={catalog:{roles:[]},commitRoles(updates){
        calls.push('commit');
        if(blocked)throw failure;
        this.catalog.roles=Object.entries(structuredClone(updates)).map(([id,save])=>({id,save}));
    }};
    const context={session,state,toast(message){calls.push(['warning',message]);},companion:{stop(){calls.push('stop');}},battle:{resetAIBattle(){calls.push('reset');}},
        aiCtrl:{clearPlanner(){calls.push('planner');}},closeAll(){calls.push('close');},peerControl:{node:{hidden:false}},
        pressed:[new Set(['left']),new Set(['right'])],following:[true,true],
        gathering:{resetSessionGathering(){calls.push('gather');}},banner:{hidden:false},gatherCanvas:{hidden:false},
        document:{body:{classList:{remove(value){calls.push(value);}}}},
        storeSaves(){storeLocalDuoSaves({store,saves:()=>[first,context.session.second],ids:()=>['one','two'],
            session:context.session,api:{replaceSave(save){calls.push('replace');context.first=save;}}});}};
    vm.createContext(context);vm.runInContext(`this.api={onStorageError:${storageErrorSource}};\n${leaveSource}\nthis.leave=leave;`,context);
    return {context,calls,store,session,second,state,failure,setBlocked(value){blocked=value;}};
}
test('duo exit write failure preserves every control and live return position, then retry exits',()=>{
    const f=fixture();
    f.context.storeSaves(); // The caller's earlier persist succeeded; the exit write can still fail.
    const live=f.session.second;
    f.calls.length=0;f.setBlocked(true);
    assert.throws(()=>f.context.leave(),error=>error===f.failure);
    assert.deepEqual(f.calls,['commit',['warning','disk full']]);
    assert.equal(f.state.storageWarning,true);
    assert.equal(f.context.session,f.session);assert.equal(f.session.second,live);
    assert.equal(live.zone,'camp');assert.deepEqual(live.position,{x:3,y:4});
    assert.deepEqual(f.context.pressed.map(s=>[...s]),[['left'],['right']]);
    assert.deepEqual(f.context.following,[true,true]);
    for(const node of [f.context.peerControl.node,f.context.banner,f.context.gatherCanvas])assert.equal(node.hidden,false);
    f.setBlocked(false);f.calls.length=0;f.context.leave();
    assert.deepEqual(f.calls,['commit','replace','stop','reset','planner','close','gather','local-duo']);
    assert.equal(f.context.session,null);
    assert.equal(f.session.second.zone,'forest');assert.deepEqual(f.session.second.position,{x:8,y:9});
    assert.equal(f.session.second.positionCoordinateVersion,1);
    assert.deepEqual(f.session.second.dungeonReturn,{zone:'earth'});
    assert.equal(f.store.catalog.roles[0].save.zone,'camp');assert.equal(f.store.catalog.roles[1].save.zone,'forest');
    assert.deepEqual(f.context.pressed.map(s=>[...s]),[[],[]]);assert.deepEqual(f.context.following,[false,false]);
    for(const node of [f.context.peerControl.node,f.context.banner,f.context.gatherCanvas])assert.equal(node.hidden,true);
});
test('leaving without a duo session does not request a save',()=>{
    const f=fixture();f.context.session=null;f.context.leave();
    assert.equal(f.calls.includes('commit'),false);assert.equal(f.context.session,null);
});
test('cleanup errors remain distinct from storage errors',()=>{
    const f=fixture(),failure=Error('cleanup failed');
    f.context.companion.stop=()=>{throw failure;};
    assert.throws(()=>f.context.leave(),error=>error===failure);
    assert.deepEqual(f.calls,['commit','replace']);
    assert.equal(f.state.storageWarning,false);
});
test('the title exit surfaces a second-write failure through the real app warning callback',async()=>{
    const f=fixture();f.state.stage='world';
    const controller=createRoleTitleController({getContext:()=>f.state,roles:{},
        wordLearning:{clearRecordings(){},stopWordAudio(){}},
        localPlay:()=>({active:true,leave:f.context.leave}),
        persist(){f.context.storeSaves();f.state.storageWarning=false;f.setBlocked(true);},
        earth:{resetSession(){assert.fail('reset earth after failed exit');}},
        close(){assert.fail('closed settings after failed exit');},
        toast(){assert.fail('first write did not fail');}});
    await assert.rejects(controller.showTitle(),error=>error===f.failure);
    assert.deepEqual(f.calls,['commit','replace','commit',['warning','disk full']]);
    assert.equal(f.state.storageWarning,true);assert.equal(f.state.stage,'world');
    assert.equal(f.context.session,f.session);assert.equal(f.session.second.zone,'camp');
});
