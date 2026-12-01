import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoleTitleController} from '../js/adventure/role_title_controller.js';
import {createEarthController} from '../js/adventure/earth_controller.js';

test('failed solo title save retains the earth map and cancellation ticket', async () => {
    const world={id:'active-map'},calls=[];
    const state={stage:'world',storageWarning:false,save:{zone:'earth'},assets:{content:{earthWorld:world}}};
    const earth=createEarthController({getContext:()=>state,showEarthSceneLoadingFn(){}});
    const ticket=earth.currentTicket();
    const controller=createRoleTitleController({
        getContext:()=>state,roles:{},localPlay:()=>({active:false}),earth,
        wordLearning:{clearRecordings(){},stopWordAudio(){}},
        spellSound:{stop(){calls.push('stop');}},
        persist(){state.storageWarning=true;calls.push('persist');},
        toast(){calls.push('warning');},close(){calls.push('close');},
    });
    await controller.showTitle();
    assert.equal(state.stage,'world');
    assert.equal(state.assets.content.earthWorld,world);
    assert.equal(earth.currentTicket(),ticket);
    assert.deepEqual(calls,['persist','warning']);
});

test('failed duo save keeps the active session intact before returning to title', async () => {
    const calls = [];
    const state = {storageWarning:false, stage:'world'};
    const second = {zone:'field',position:{x:23,y:45},controls:true};
    const lp = {active:true, leave(){calls.push('leave');second.zone='camp';second.controls=false;}};
    const controller = createRoleTitleController({
        getContext:()=>state,
        roles:{},
        wordLearning:{clearRecordings(){},stopWordAudio(){}},
        localPlay:()=>lp,
        persist(){calls.push('persist');state.storageWarning=true;},
        earth:{resetSession(){calls.push('earth-reset');}},
        spellSound:{stop(){calls.push('sound-stop');}},
        toast:message=>calls.push(['toast',message]),
    });
    await controller.showTitle();
    assert.equal(state.stage,'world');
    assert.equal(lp.active,true);
    assert.deepEqual(second,{zone:'field',position:{x:23,y:45},controls:true});
    assert.deepEqual(calls.map(c=>Array.isArray(c)?c[0]:c),['persist','toast']);
    assert.match(calls.at(-1)[1],/尚未保存/);
});

test('retry clears a previous save warning and proceeds through duo exit to the title locale boundary', async () => {
    const calls=[];
    let blocked=true, finishLocale;
    const save={zone:'camp'};
    const state={storageWarning:true,stage:'world',roleStore:{catalog:{activeId:'a',roles:[{id:'a',save}]}},
        setStage(value){this.stage=value;},clearMovementInput(){},setAnimation(){},setBattle(){},setSave(){}};
    const lp={active:true,leave(){calls.push('leave');this.active=false;}};
    const controller=createRoleTitleController({
        getContext:()=>state,roles:{},localPlay:()=>lp,
        wordLearning:{clearRecordings(){},stopWordAudio(){}},
        persist(){calls.push('persist');state.storageWarning=blocked;},
        earth:{resetSession(){calls.push('earth-reset');}},spellSound:{stop(){}},
        toast(){calls.push('warning');},close(){calls.push('close');},
        rewardFeedback:{reset(){}},globalReward:{reset(){}},updateMusic(){},
        nodes:{hud:{},battle:{replaceChildren(){}}},
        applyLocale:()=>new Promise(resolve=>{finishLocale=resolve;}),
    });
    await controller.showTitle();
    assert.deepEqual(calls,['persist','warning']);
    blocked=false;calls.length=0;
    const pending=controller.showTitle();
    assert.deepEqual(calls,['persist','leave','persist','earth-reset','close']);
    assert.equal(state.storageWarning,false);
    assert.equal(state.stage,'title');
    assert.equal(lp.active,false);
    // A later navigation may supersede the awaited locale load; it must remain authoritative.
    state.stage='world';finishLocale();await pending;
    assert.equal(state.stage,'world');
});
