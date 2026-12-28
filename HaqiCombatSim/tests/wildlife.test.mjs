import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldSkills,habitats,photoKey,sighting,focusPose,chooseWildBuddy,wildVisit,wildDay,recordWildlife} from '../js/wildlife_core.js';
import {postcardNotes} from '../js/wildlife_notes_core.js';
import {validateWildlife} from '../js/wildlife_save_core.js';

const start=(seed=146)=>({zone:'camp',seed,revision:1});
const keep=(s,id,d=1,score=2,choice='nest')=>recordWildlife(s,wildVisit(s,id,d),score,choice,d);

test('visits switch at midnight in China with stable signs, without a server',()=>{
    const midnight=Date.parse('2026-12-28T16:00:00Z');
    const d=wildDay(midnight);
    assert.equal(wildDay(midnight-1),d-1);
    const s=start(),v=wildVisit(s,0,d-1);
    assert.deepEqual(v,wildVisit(structuredClone(s),0,d-1));
    assert.equal(recordWildlife(s,v,1,'food',d),false);
    assert.equal(s.wildlife,undefined);
    assert.equal(keep(s,12),false);
    assert.equal(keep(s,18),false);
    assert.equal(keep(s,0,d,3),false);
    assert.equal(keep(s,0,d,1,'coins'),false);
    assert.equal(keep(s,0,d).fresh,true);
    assert.equal(keep(s,0,d-1),false);
});
test('opposite care choices change species, portrait partner and story even after skipped days',()=>{
    for(let seed=0;seed<120;seed++){
        const s=start(seed);
        for(let id=0;id<4;id++){
            assert.ok(keep(s,id));
            const other=structuredClone(s);
            assert.ok(keep(other,id,1,2,'food').changed);
            const first=wildVisit(s,id,1),nest=wildVisit(s,id,2),food=wildVisit(other,id,5);
            assert.equal(nest.kind,first.kind);
            assert.notEqual(nest.variant,first.variant);
            assert.notEqual(food.kind,first.kind);
            assert.equal(food.variant,1);
            assert.notEqual(food.detail,nest.detail);
            for(const v of [nest,food]){
                assert.equal(photoKey(v.company),photoKey(first));
                assert.equal(v.spots.filter(p=>p.right).length,1);
                assert.equal(postcardNotes(v).length,4);
            }
            assert.ok(keep(other,id,5));
            const back=wildVisit(other,id,5);
            assert.equal(photoKey(back.company),photoKey(first));
            assert.equal(other.wildlife.album[photoKey(back)].other,photoKey(first));
            validateWildlife(other.wildlife);
        }
    }
});
test('all twelve portraits are reachable even when all open habitats have been visited',()=>{
    for(let seed=1;seed<=30;seed++){
        const s=start(seed);
        for(let day=0;day<3;day++)for(let id=0;id<4;id++)keep(s,id,day);
        assert.equal(fieldSkills(s).colors,12);
        assert.equal(fieldSkills(s).total,4);
        validateWildlife(s.wildlife);
    }
});
test('repeated prints, changed care and profile switching do not grant duplicate unlocks',()=>{
    const s=start(),k=photoKey(wildVisit(s,0,1));
    keep(s,0,1,1);
    assert.equal(chooseWildBuddy(s,k),false);
    assert.equal(keep(s,0,1,2).improved,true);
    const before=s.revision;
    assert.equal(keep(s,0,1,0).changed,false);
    assert.equal(s.revision,before);
    assert.equal(keep(s,0,1,0,'food').changed,true);
    assert.equal(s.wildlife.album[k].pose,2);
    assert.equal(s.wildlife.sites[0].pose,2);
    keep(s,1);
    assert.equal(fieldSkills(s).wide,true);
    assert.equal(chooseWildBuddy(s,k),true);
    assert.equal(chooseWildBuddy(s,'no'),false);
    assert.equal(chooseWildBuddy(s,''),true);
    keep(s,2);keep(s,3);
    assert.equal(fieldSkills(s).guide,true);
    assert.ok(keep(s,18));assert.ok(keep(s,19));assert.equal(keep(s,20),false);
    keep(s,4);assert.ok(keep(s,20));assert.ok(keep(s,21));
    const hare=Object.keys(s.wildlife.album).find(k=>k.startsWith('hare'));
    chooseWildBuddy(s,hare);
    for(const {id} of habitats)assert.equal(wildVisit(s,id,2).lane,1);
    validateWildlife(s.wildlife);
});
test('each animal has a catchable peak, reduced motion is playable and a turtle lengthens the peak',()=>{
    for(const kind of ['hare','fox','bird','turtle'])for(const lane of [0,1,2]){
        const visit={lane,kind,flip:0};
        const peak=slow=>{
            let ms=0;
            for(let i=0;i<5400;i+=20){
                const shot=sighting({...visit,slow},i);
                if(focusPose(shot,lane,false)===2)ms+=20;
            }
            return ms;
        };
        assert.equal(focusPose(sighting(visit,0,true),lane,true),2);
        assert.equal(focusPose(sighting(visit,0,true),(lane+1)%3,true),0);
        assert.ok(peak(false)>900);
        assert.ok(peak(true)>peak(false));
    }
    assert.equal(focusPose({x:210,pose:1},1,false),0);
    assert.equal(focusPose({x:210,pose:1},1,true),1);
});
test('every place has a postcard and two distinct locations for following a clue',()=>{
    assert.equal(habitats.length,22);
    const places=new Set();
    for(const {id} of habitats){
        const v=wildVisit(start(),id,1);
        const words=postcardNotes(v);
        assert.equal(words.length,3);
        assert.notEqual(v.spots[0].name,v.spots[1].name);
        for(const [zh,en] of words)assert.ok(zh&&en&&en.length<=50);
        places.add(words[0][1]);
    }
    assert.equal(places.size,22);
});
