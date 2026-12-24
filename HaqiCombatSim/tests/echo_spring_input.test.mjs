import test from 'node:test';
import assert from 'node:assert/strict';
import {createInputBindings} from '../js/adventure/input_bindings.js';

test('pass-and-play owns pad events and closes the private clue even when background frames stop',t=>{
    const originals={window:globalThis.window,document:globalThis.document};
    globalThis.window=new EventTarget();
    globalThis.document=Object.assign(new EventTarget(),{hidden:false});
    t.after(()=>Object.assign(globalThis,originals));
    const history=[],noop=()=>{},service={stop:noop,suspend:noop,resume:noop};
    const ctx={stage:'world',keys:new Set(),characterChat:service,resetMovementInput:noop,clearMovementPath:noop,setFishingApproach:noop};
    const story={playing:true,control:(...args)=>history.push(args),pause(){this.playing=false;}};
    const input=createInputBindings({
        nodes:{world:new EventTarget()},getContext:()=>ctx,echoSpring:story,localPlay:()=>({active:false}),
        languageAdventure:service,sceneFishing:service,dungeon:{dungeonStory:service},battleIntro:service,spellSound:service,
        framePacer:{wake:noop},adaptiveGraphics:service,persist:noop,interactNearest:()=>history.push('toy'),
    });
    input.bindEvents();
    input.controllerAction('right',true);
    input.controllerAction('right',false);
    input.controllerAction('confirm',true);
    assert.deepEqual(history,[[0,'right',false],[0,'confirm',false]]);
    assert.equal(ctx.keys.size,0);
    document.hidden=true;
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(story.playing,false);
    document.hidden=false;
    input.controllerAction('confirm',true);
    assert.equal(history.at(-1),'toy');
});
