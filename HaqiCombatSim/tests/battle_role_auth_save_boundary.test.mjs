import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRoleCloudController} from '../js/adventure/role_cloud_controller.js';

const app=fs.readFileSync(new URL('../js/adventure_app.js',import.meta.url),'utf8');
const persistSource=app.slice(app.indexOf('function persist(){'),app.indexOf('\nfunction close(',app.indexOf('function persist(){')));

test('actual auth callback reports paused sync only when the local save failed',()=>{
    const callback=app.match(/onAccountChange:(\(\)=>\{[^\n]+\}),/)[1];
    for(const failed of [true,false]) {
        const env={state:{storageWarning:false},cloud:{},resetRoleAccount(){env.state.storageWarning=failed;}};
        vm.createContext(env);vm.runInContext(`(${callback})()`,env);
        assert.equal(env.cloud.message,failed?'本地存档失败，云端同步已暂停':'登录状态已变化，请重新连接。');
    }
});

function fixture(options={}) {
    const calls=[],oldSave={zone:'earth',coins:125},guest={zone:'camp',coins:0};
    let fail=true;
    const durable={a:{zone:'earth',coins:100}};
    const roleStore={owner:'account-a',dirty:true,catalog:{activeId:'a',roles:[{id:'a',save:durable.a}]},
        commitRoles(changes){calls.push('write');if(fail)throw Error('quota');durable.a=structuredClone(changes.a);this.catalog.roles[0].save=durable.a;},
        open(owner){calls.push('open');this.owner=owner;this.catalog={activeId:'g',roles:[{id:'g',save:guest}]};},scoped(){return {};}};
    const lp={active:false};
    const state={stage:'world',save:oldSave,storageWarning:false,roleStorage:{},roleStore,roleEpoch:1,assets:{content:{}},
        cloudClient:{owner:null,connect(){calls.push('connect');throw Error('stop at connect');},saveRoles(){calls.push('cloud-write');}},
        gameServerSession:{stop(){calls.push('stop');}},bumpRoleEpoch(){this.roleEpoch++;},
        setRoleStorage(x){this.roleStorage=x;},setStage(x){this.stage=x;},setSave(x){this.save=x;},
        clearMovementInput(){},setAnimation(){},setBattle(){}};
    const env={state,localPlay:lp,toast:x=>calls.push(x),performance,document:{querySelector:()=>null}};
    vm.createContext(env);vm.runInContext(persistSource+'\nthis.persist=persist;',env);
    const controller=createRoleCloudController({getContext:()=>state,persist:env.persist,localPlay:()=>lp,
        autoSave:{reset(){calls.push('auto-reset');}},toast:env.toast,
        wordLearning:{clearRecordings(){},stopWordAudio(){}},earth:{resetSession(){calls.push('earth-reset');}},
        spellSound:{stop(){}},close(){calls.push('close');},rewardFeedback:{reset(){}},globalReward:{reset(){}},updateMusic(){},
        nodes:{hud:{},battle:{replaceChildren(){}}},membership:()=>({refresh:options.refresh||(()=>Promise.resolve())}),applyLocale:()=>new Promise(()=>{})});
    controller.cloud.owner='account-a';controller.cloud.preview={};controller.cloud.paths=['old'];
    return {controller,state,lp,calls,oldSave,durable,persist:env.persist,setFail:x=>{fail=x;}};
}

test('auth invalidation pauses cloud writes before a failed local save and retains the old scene',async()=>{
    const f=fixture(),{controller,state,calls,oldSave}=f;
    assert.equal(controller.canAutoSave(),true);
    controller.resetRoleAccount();
    assert.deepEqual(calls.slice(0,3),['stop','auto-reset','write']);
    assert.equal(state.roleEpoch,2);
    assert.equal(state.stage,'world');assert.equal(state.save,oldSave);assert.equal(state.roleStore.owner,'account-a');
    assert.equal(state.storageWarning,true);assert.equal(f.durable.a.coins,100);
    assert.equal(controller.roles.localOnly,true);assert.equal(controller.cloud.owner,null);
    assert.equal(controller.cloud.preview,null);assert.deepEqual(controller.cloud.paths,[]);
    assert.equal(controller.canAutoSave(),false);
    await controller.syncRoles(true);
    assert.ok(!calls.includes('cloud-write'));assert.ok(!calls.includes('open'));assert.ok(!calls.includes('earth-reset'));
    assert.ok(calls.some(x=>x.includes('进度未能保存')));
});

test('auth invalidation during connection cannot reopen the old account after the pending read',async()=>{
    let release,started;
    const waiting=new Promise(resolve=>{release=resolve;}),entered=new Promise(resolve=>{started=resolve;});
    const f=fixture({refresh:()=>{started();return waiting;}});
    f.setFail(false);
    f.state.cloudClient.owner='account-a';
    f.state.cloudClient.connect=async()=> 'account-a';
    f.state.cloudClient.roles=async()=>null;
    f.state.gameServerSession.start=()=>f.calls.push('start');
    f.state.roleStore.prepareOpen=async()=>{};
    const pending=f.controller.connectRoles(false);
    await entered;
    f.setFail(true);f.state.cloudClient.owner=null;f.controller.resetRoleAccount();
    release();await pending;
    assert.ok(!f.calls.includes('open'));
    assert.equal(f.state.save,f.oldSave);assert.equal(f.state.stage,'world');
    assert.equal(f.controller.cloud.owner,null);assert.equal(f.controller.roles.localOnly,true);
});

test('successful reset retry saves under the old account before opening the guest catalog',()=>{
    const f=fixture();f.controller.resetRoleAccount();f.setFail(false);f.calls.length=0;
    f.controller.resetRoleAccount();
    assert.equal(f.durable.a.coins,125);assert.equal(f.state.storageWarning,false);
    assert.ok(f.calls.indexOf('write')<f.calls.indexOf('open'));
    assert.equal(f.state.roleStore.owner,null);assert.equal(f.state.stage,'title');
    assert.equal(f.state.save.coins,0);assert.equal(f.controller.roles.localOnly,false);
});

test('auth callback during SDK connect cannot bypass its failed local save',async()=>{
    let release,started;
    const waiting=new Promise(resolve=>{release=resolve;}),entered=new Promise(resolve=>{started=resolve;});
    const f=fixture();f.setFail(false);
    f.state.cloudClient.connect=()=>{started();return waiting;};
    f.state.gameServerSession.start=()=>f.calls.push('start');
    const pending=f.controller.connectRoles(false);await entered;
    f.setFail(true);f.controller.resetRoleAccount();
    f.state.cloudClient.owner='account-b';release('account-b');await pending;
    assert.ok(!f.calls.includes('start'));assert.ok(!f.calls.includes('open'));
    assert.equal(f.state.save,f.oldSave);assert.equal(f.controller.roles.localOnly,true);
    assert.match(f.controller.roles.error,/尚未保存/);
});

test('reconnection cannot bypass unsaved state; a successful local retry reaches connect without cloud sync',async()=>{
    const f=fixture();f.controller.resetRoleAccount();
    await f.controller.connectRoles(false);
    assert.ok(!f.calls.includes('connect'));assert.equal(f.state.save,f.oldSave);
    assert.match(f.controller.roles.error,/尚未保存/);
    f.setFail(false);await f.controller.connectRoles(false);
    assert.equal(f.durable.a.coins,125);assert.equal(f.state.storageWarning,false);
    assert.ok(f.calls.includes('connect'));assert.ok(!f.calls.includes('cloud-write'));
    assert.equal(f.controller.roles.localOnly,true);
});

test('duo leave storage failure retains the old account with cloud synchronization paused',()=>{
    const f=fixture(),failure=Error('second write failed');
    f.lp.active=true;f.lp.storeSaves=()=>f.calls.push('duo-save');
    f.lp.leave=()=>{f.calls.push('leave');throw failure;};
    assert.throws(()=>f.controller.resetRoleAccount(),error=>error===failure);
    assert.equal(f.state.stage,'world');assert.equal(f.state.save,f.oldSave);
    assert.equal(f.state.roleStore.owner,'account-a');assert.equal(f.controller.roles.localOnly,true);
    assert.equal(f.lp.active,true);assert.ok(!f.calls.includes('open'));
});
