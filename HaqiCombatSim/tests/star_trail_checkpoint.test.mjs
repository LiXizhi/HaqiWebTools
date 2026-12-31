import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chooseWish,collectWish,startTrail,trailRound,TRAIL_LANGUAGES} from '../js/star_trail_core.js';
import {familyCheckpoint,familySlot,restoreFamily} from '../js/learning/trail_checkpoint.js';
import {createTrailPilot} from '../js/learning/trail_pilot.js';
import {openStarTrail} from '../js/learning/star_trail.js';

const data=JSON.parse(readFileSync(new URL('../data/adventure/star-trail.json',import.meta.url),'utf8'));
const {trails}=data;
const receipt='53fc813a-7bf1-4522-a863-cc95659139c0',pilot='18f23c9b-15ac-472b-a906-28a5931de144';
const fresh=(trail=trails[0],swap=false)=>startTrail(trail,parseInt(receipt.slice(0,8),16),'family',[],[],swap);
const save=(run,more={})=>familyCheckpoint({run,receipt,pilot,language:'en',native:'zh',attempts:0,assisted:false,...more});

test('all four routes and language pairs restore the same turn, choices and previous streaks',()=>{
    let cases=0;
    for (const trail of trails) for(const swap of [false,true]) for(const native of Object.keys(TRAIL_LANGUAGES))
        for(const language of Object.keys(TRAIL_LANGUAGES)) if(language!==native){
            let run=fresh(trail,swap);
            while(trailRound(run).phase!=='won'){
                const round=trailRound(run);
                const mark=save(run,{native,language,attempts:2,assisted:true});
                const restored=restoreFamily(structuredClone(mark),trails);
                assert.deepEqual(restored.run,run);
                assert.deepEqual(restored.round,round);
                assert.deepEqual([restored.native,restored.language,restored.attempts,restored.assisted],[native,language,2,true]);
                cases++;
                if(round.phase==='choose')run=chooseWish(run,round.choices.at(-1));
                else {
                    if (run.step%2===1) run=collectWish(run,round.choices.find(x=>x!==round.target));
                    run=collectWish(run,round.target,run.step===1,run.step===2);
                }
            }
            assert.equal(save(run),null);
        }
    assert.equal(cases,864);
});

test('a paused duet never stores a private preview, free text, another mode or a camp delivery',()=>{
    const run=fresh();
    const mark=save({...run,unknown:'secret'},{pending:'apple',draft:'private',text:'wrong'});
    assert.doesNotMatch(JSON.stringify(mark),/apple|secret|private|wrong/);
    assert.equal(restoreFamily(mark,trails).round.phase,'choose');
    for(const mode of ['online','solo'])assert.equal(save({...run,mode}),null);
    assert.equal(save({...run,visitor:true}),null);
    for (const bad of [{step:6},{step:-1},{step:1},{wishes:['apple','apple']},{wishes:['moon']},{trail:'old'},
        {attempts:Infinity},{language:'zh'},{native:'de'},{receipt:'broken'},{pilot:'not-an-id'},
        {combo:1},{misses:['apple']},{letters:1},{swap:2},{assisted:'yes'},{wishes:null}]){
        assert.equal(restoreFamily({...mark,...bad},trails),null);
    }
});

test('checkpoints follow the exact account and character. Unavailable storage falls back to this page',()=>{
    const role={catalog:{activeId:'a'}};
    const a=familySlot(role),b=familySlot(role,'b'),account=familySlot({...role,owner:'guest'});
    const mark=save(chooseWish(fresh(),'apple'));
    try{
        assert.equal(a.write(mark),false);
        assert.deepEqual(familySlot(role).read(),mark);
        assert.equal(b.read(),null);
        assert.equal(account.read(),null);
        assert.equal(familySlot(null).read(),null);
    }finally{a.write(null);}
    assert.equal(a.read(),null);
});

test('resuming an interrupted game keeps one anonymous start and one finish without inventing a play',()=>{
    let raw=null;
    const storage=()=>({getItem:()=>raw,setItem:(_,v)=>{raw=v;}});
    const a=createTrailPilot({storage});
    const id=a.start('family');
    const b=createTrailPilot({storage});
    b.start('family',id);
    assert.deepEqual(b.export().events,[]);
    b.play();
    const c=createTrailPilot({storage});
    c.start('family',id);
    c.play();c.finish();c.finish();
    const events=c.export().events;
    assert.deepEqual(events.map(e=>e.eventName),['trail_play','trail_finish']);
    assert.ok(events.every(e=>e.runId===id));
    assert.doesNotMatch(JSON.stringify(events),/apple|banana|private|secret/);
});

test('a guest result cannot overwrite the paused duet without confirming, including after a cancelled dialog',async t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    const roleStore={catalog:{activeId:'visitor-test'}},slot=familySlot(roleStore);
    const old=save(chooseWish(collectWish(chooseWish(fresh(),'apple'),'apple'),'banana'));
    for(const mode of ['family','solo']){
        slot.write(old);
        const ctx={stage:'world',panel:'star-trail',roleStore,assets:{},save:{},world:{}};
        let ui,model,decision;
        const app=openStarTrail({getContext:()=>ctx,load:async()=>({data}),sound:{play(){}},
            arrival:{camp:{mode,trail:'school',wish:'book'},delivered:()=>true},
            makeView:(_,options,cb)=>{
                ui=cb;
                return {loading(){},center(){},walk(){},feedback(){},prompt(){},dispose(){},
                    failed(){assert.fail('could not enter guest trail');},paint(m){model=m;},
                    confirmRestart(route,count,fromResult,confirm){decision={route,count,fromResult,confirm};}};
            }});
        try{
            await new Promise(resolve=>setImmediate(resolve));
            for(let i=0;i<3;i++){
                if(mode==='family'){
                    if(!model.pending)ui.wish(model.round.choices[0]);
                    ui.wish();
                }
                await ui.collect(model.round.target);
                t.mock.timers.tick(1600);
            }
            assert.ok(model.delivered);
            ui.start('family');
            assert.equal(decision.route.id,'school');
            assert.equal(decision.count,1);
            assert.equal(decision.fromResult,true);
            assert.deepEqual(slot.read(),old);
            const stale=decision.confirm;
            ui.lobby();
            stale();
            assert.deepEqual(slot.read(),old);
            ui.start('family');
            assert.equal(decision.fromResult,false);
            decision.confirm();
            assert.equal(slot.read().step,0);
            assert.equal(slot.read().trail,'school');
            assert.notEqual(slot.read().receipt,receipt);
        }finally{app.dispose();slot.write(null);}
    }
});

