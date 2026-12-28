import test from 'node:test';
import assert from 'node:assert/strict';
import {newRoam,wonders} from '../js/roam_core.js';
import {roamPlaces} from '../js/roam_places_core.js';
import {echoOf} from '../js/roam_echo_core.js';

const kinds=Object.keys(wonders);
const targets={kite:'kite',boat:'boat',star:'star',duck:'duck',firefly:'fireflies',sprout:'sprout'};
const words=['detail','question','invite','after'];

test('both partners have their own clue, question, offer and consequence for each memory',()=>{
    for(const kind of kinds){
        const a=echoOf(kind,0),b=echoOf(kind,1);
        assert.match(a.noun,/^\p{Script=Han}{1,4}$/u);
        assert.equal(a.noun,b.noun);
        for(const field of ['clue','next','why',...words])assert.notDeepEqual(a[field],b[field],kind+' '+field);
        for(const story of [a,b]){
            assert.ok(kinds.includes(story.next)&&story.next!==kind);
            assert.match(story.clue,/\p{Script=Han}/u);
            assert.match(story.why,/\p{Script=Han}/u);
            assert.ok(story.invite[0].includes(targets[story.next]),story.invite[0]);
            assert.match(story.question[0],/\?$/);
            assert.match(story.question[1],/？$/);
            assert.match(story.after[0],/yesterday.*tomorrow/i);
            assert.match(story.after[1],/昨天.*明天/);
            for(const field of words){
                const line=story[field];
                assert.equal(line.length,2);
                const [en,zh]=line;
                assert.match(en,/^[A-Z].*[.?!]$/);
                assert.match(zh,/\p{Script=Han}/u);
                assert.ok(en.length<=96&&en.split(' ').length<=14,en);
            }
        }
    }
});

test('either friend can lead for six visits without repeating a wonder or needing another island',()=>{
    const {sites}=newRoam(192);
    for(const start of sites)for(const side of [0,1]){
        const zone=roamPlaces[start.id].zone;
        const visited=new Set();
        let kind=start.kind;
        for(let visit=0;visit<kinds.length;visit++){
            assert.ok(!visited.has(kind),kind);
            visited.add(kind);
            const {next}=echoOf(kind,side);
            assert.ok(sites.some(s=>roamPlaces[s.id].zone===zone&&s.kind===next),zone+' '+next);
            // Switching who leads must not take the pair straight back either.
            assert.notEqual(echoOf(next,1-side).next,kind);
            kind=next;
        }
        assert.equal(kind,start.kind);
    }
});

test('unknown memories have no story and editing one copy cannot change the next visit',()=>{
    for(const kind of ['unknown','constructor','__proto__',null,['duck']])assert.equal(echoOf(kind,0),null);
    for(const side of [undefined,null,'1',-1,2,false])assert.equal(echoOf('duck',side),null);
    const story=echoOf('sprout',0),before=structuredClone(story);
    story.clue='';
    for(const field of words)story[field][0]='';
    assert.deepEqual(echoOf('sprout',0),before);
});
