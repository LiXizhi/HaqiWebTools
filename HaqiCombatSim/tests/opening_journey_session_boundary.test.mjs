import test from 'node:test';
import assert from 'node:assert/strict';
import {createOpeningController} from '../js/adventure/opening_controller.js';

function harness(){
 const state={stage:'world',panel:'opening-journey',roleEpoch:1,roleStorage:{},roleStore:{owner:'guest',catalog:{activeId:'first'}},save:{zone:'camp',languageLearning:{target:'en'},openingJourney:{version:1,phase:'explain'}}};
 const calls=[],requests=[];let callbacks;
 const controller=createOpeningController({nodes:{overlay:{}},getContext:()=>state,model:()=>({save:state.save}),
  close:()=>calls.push('close'),track:()=>calls.push('track'),openPanel:()=>calls.push('panel'),performAction:()=>{calls.push('action');return true;},onTrackOpeningJourney:()=>calls.push('route'),
  dialogueVoice:()=>({speak:()=>new Promise(resolve=>requests.push(resolve))}),renderOpeningJourneyView:(_root,_model,cb)=>{callbacks=cb;},playOpeningPetWelcomeFn:()=>false});
 controller.paintOpeningJourney();return {state,calls,requests,controller,get callbacks(){return callbacks;}};
}
const changes={save:h=>{h.state.save=structuredClone(h.state.save);},storage:h=>{h.state.roleStorage={};},epoch:h=>{h.state.roleEpoch++;},owner:h=>{h.state.roleStore.owner='account';},role:h=>{h.state.roleStore.catalog.activeId='second';},panel:h=>{h.state.panel='pet';},stage:h=>{h.state.stage='title';},zone:h=>{h.state.save.zone='forest';},language:h=>{h.state.save.languageLearning.target='ja';},repaint:h=>h.controller.paintOpeningJourney(),close:h=>h.controller.closeAll()};
for(const [name,change]of Object.entries(changes))test(`${name}: old opening buttons and examples are inert`,async()=>{
 for(const key of ['close','go','pets','continue','wordplay','explore','action','listen']){
  const h=harness(),old=h.callbacks;change(h);h.calls.length=0;const before=JSON.stringify(h.state.save);
  const result=old[key]({step:'accept'});h.requests.forEach(resolve=>resolve());await result;
  assert.deepEqual(h.calls,[],key);assert.equal(h.requests.length,0,key);assert.equal(JSON.stringify(h.state.save),before,key);
 }
});
for(const [name,change]of Object.entries(changes))test(`${name}: delayed opening speech cannot announce playback`,async()=>{
 const h=harness(),events=[];let playing;
 // Capture the playback callback separately from the asynchronous completion.
 const state=h.state;let callbacks,resolve;
 const controller=createOpeningController({nodes:{overlay:{}},getContext:()=>state,model:()=>({save:state.save}),close:()=>{},renderOpeningJourneyView:(_root,_model,cb)=>{callbacks=cb;},playOpeningPetWelcomeFn:()=>false,dialogueVoice:()=>({speak:(_text,_locale,_signal,_character,options)=>{playing=options.onPlaying;return new Promise(done=>{resolve=done;});}})});
 controller.paintOpeningJourney();const pending=callbacks.listen({onPlaying:()=>events.push('playing')});change({...h,controller});playing();resolve();
 assert.equal(await pending,false);assert.deepEqual(events,[]);
});
