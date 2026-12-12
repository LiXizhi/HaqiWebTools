import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {markRepeatedTacticalCasts, presentationEffectDuration, presentationEventDurationMs, presentationEventProgress, samplePresentationClock} from '../js/battle_presentation_core.js';

test('brisk beginner playback shortens waiting but preserves hits, heals and failed casts',()=>{
 for(const type of ['pass','status','speak'])assert.ok(presentationEventDurationMs({type},{briskTraining:true})<presentationEventDurationMs({type}));
 for(const type of ['damage','dot','heal','hot','fizzle','movearrow','combat_end']){
  for(const hp of [0,40])assert.equal(presentationEventDurationMs({type},{hp,briskTraining:true}),presentationEventDurationMs({type},{hp}));
 }
});

test('shorter waits retain event order and the full final feedback frame',()=>{
 const events=['pass','speak','status','damage','heal'];
 const frames=events.map(type=>({type,duration:presentationEventDurationMs({type},{hp:50,briskTraining:true})}));
 let elapsed=0;
 for(let i=0;i<frames.length;i++){
  assert.equal(samplePresentationClock(frames,(elapsed+frames[i].duration/2)/1000).index,i);
  elapsed+=frames[i].duration;
 }
 assert.deepEqual(samplePresentationClock(frames,elapsed/1000),{index:frames.length-1,progress:1});
});

test('a returning spell shortens the name hold only after its own caster successfully showed it', () => {
    const effects = JSON.parse(readFileSync(new URL('../data/adventure/spell-effects.json', import.meta.url)));
    const key = Object.keys(effects.cards)[0];
    const card = {key, pipcost: 2, spellSchool: 'fire', type: 'SingleAttack'};
    const options = {effects, card};
    const seen = new Map();
    const cast = {type: 'cast', caster: 'hero', card: key};
    const unrelated = [{...cast, type: 'fizzle'}, {...cast, sourceType: 'reflection'}];
    assert.deepEqual(markRepeatedTacticalCasts(unrelated, seen), unrelated);
    assert.equal(markRepeatedTacticalCasts([cast], seen)[0], cast);
    const [repeated, partner] = markRepeatedTacticalCasts([cast, {...cast, caster: 'partner'}], seen);
    assert.equal(repeated.repeatTacticalCast, true);
    assert.equal(partner.repeatTacticalCast, undefined);
    assert.equal(cast.repeatTacticalCast, undefined);
    const full = presentationEventDurationMs(cast, options);
    const brisk = presentationEventDurationMs(repeated, options);
    assert.equal(full - brisk, 1250);
    for (const [event, hold, duration] of [[cast, 1900, full], [repeated, 650, brisk]]) {
        assert.ok(Math.abs(presentationEventProgress(event, hold / duration, options) - .12) < 1e-8);
        assert.equal(presentationEventProgress(event, 1, options), 1);
    }
    const quick = {...card, pipcost: 0};
    assert.equal(presentationEffectDuration(effects, quick, false, true), 900);
    assert.equal(presentationEffectDuration(effects, quick, true, true), 500);
    assert.equal(presentationEffectDuration(effects, card, false, true), presentationEffectDuration(effects, card));
});

import { trainingPlayback, trainingSpeechVisible } from '../js/opening_training_core.js';
test('only training filler and already announced lines lose their wait', () => {
 const notice = '我先开护盾！';
 const enemy = {id:'e', template:{openingTrainingVersion:4, sequences:[[{round:'1-', speak:notice}]]}};
 const talk = text => ({type:'speak', caster:'e', text});
 const events = [talk(notice),talk('轮到你了！'),talk('接招！'),talk('下回合重击'),{type:'speak', caster:'p', text:'接招！'},{type:'cast'},{type:'damage'}];
 assert.equal(trainingSpeechVisible(enemy.template, notice),true);
 assert.equal(trainingSpeechVisible(enemy.template, '接招！'),false);
 assert.deepEqual(trainingPlayback(events, 1, [enemy]), events.slice(3));
 assert.deepEqual(trainingPlayback(events, 2, [enemy]), [events[0], ...events.slice(3)]);
 assert.deepEqual(trainingPlayback(events, 1, [{id:'e',template:{}}]),events);
 assert.equal(events.length,7);
});

test('beginner rounds skip only stationary pointers and keep the impact of repeated one-pip spells', () => {
    const stationary = {type:'movearrow', from:'hero', caster:'hero'};
    const options = {briskTraining:true};
    assert.equal(presentationEventDurationMs(stationary, options), 0);
    assert.equal(presentationEventDurationMs({...stationary, caster:'pet'}, options), presentationEventDurationMs(stationary));
    const effects = JSON.parse(readFileSync(new URL('../data/adventure/spell-effects.json', import.meta.url)));
    const card = {key:Object.keys(effects.cards)[0], pipcost:1};
    const cast = {type:'cast', card:card.key, caster:'hero'};
    const [,again] = markRepeatedTacticalCasts([cast,cast], new Map());
    const opts = {effects,card};
    const full = presentationEffectDuration(effects,card);
    const effect = presentationEffectDuration(effects,card,false,true);
    assert.ok(effect >= 1200 && effect < full);
    assert.equal(presentationEventDurationMs(cast, opts), 1900 + full * .88);
    const duration = presentationEventDurationMs(again, opts);
    assert.equal(duration, 650 + effect * .88);
    assert.ok(Math.abs(presentationEventProgress(again, (650 + .48 * effect) / duration, opts) - .60) < 1e-8);
    assert.equal(presentationEventProgress(again, 1, opts), 1);
});
