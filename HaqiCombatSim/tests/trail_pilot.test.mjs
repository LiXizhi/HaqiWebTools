import test from 'node:test';
import assert from 'node:assert/strict';
import {createTrailPilot} from '../js/learning/trail_pilot.js';

function local() {
    let stored = null;
    return () => ({getItem:()=>stored, setItem:(_,value)=>{ stored=value; }});
}
const tick = () => new Promise(resolve => setImmediate(resolve));
const location = new URL('https://keepwork.com/Haqi.html?trailPilot=1');

test('viewing a map, starting then backing out, or a peer acting alone is not a played trail', () => {
    const p=createTrailPilot({storage:local()});
    p.start('solo');
    p.start('online');
    p.finish();
    p.preview();
    p.choose(true);
    assert.deepEqual(p.export().events,[]);
    p.play();
    p.play();
    p.finish();
    p.finish();
    p.offer();
    p.offer();
    p.preview();
    p.preview();
    assert.equal(p.status().wanted,false);
    assert.equal(p.choose(true).wanted,true);
    p.choose(true);
    p.start('family');
    p.play();
    p.choose(false);
    const {events}=p.export();
    assert.deepEqual(events.map(row=>row.eventName),['trail_play','trail_finish','trail_offer','trail_preview','trail_want','trail_play','trail_withdraw']);
    assert.equal(events.at(-1).runId, events[0].runId);
    assert.notEqual(events[5].runId, events[0].runId);
});

test('only explicitly opted-in pilot events are shared, with no pre-consent backfill or user text', async () => {
    const sent=[], storage=local();
    const p=createTrailPilot({storage, location, send:event=>sent.push(event)});
    p.start('family');
    p.play();
    p.share(true);
    p.finish();
    p.offer();
    p.share(false);
    p.preview();
    p.choose(true);
    await tick();
    assert.deepEqual(sent.map(e=>e.eventName),['trail_finish','trail_offer']);
    assert.deepEqual(Object.keys(sent[0]).sort(),['eventId','eventName','gameId','mode','planId','priceFen','runId','timestamp','visitorId']);
    const fresh=createTrailPilot({storage, location});
    assert.equal(fresh.status().sharing,false);
    assert.equal(fresh.status().wanted,true);
    const original=JSON.parse(storage().getItem());
    original.events[0].name='private';
    original.events.push({...original.events[0],mode:'private'});
    storage().setItem('', JSON.stringify(original));
    assert.doesNotMatch(JSON.stringify(createTrailPilot({storage}).export()),/private/);
});

test('a regular, offline, or untrusted site never reports even if the pilot was enabled', async () => {
    const storage=local(), sent=[];
    createTrailPilot({location,storage}).share(true);
    for (const origin of ['https://keepwork.com/Haqi.html','http://keepwork.com/?trailPilot=1',
        'https://fakekeepwork.com/?trailPilot=1','http://localhost/?trailPilot=1']) {
        const p=createTrailPilot({location:new URL(origin),storage,send:e=>sent.push(e)});
        p.share(true);
        p.start('solo');
        p.play();
        assert.equal(p.status().canShare,false);
    }
    await tick();
    assert.deepEqual(sent,[]);
});

test('a second tab respects withdrawals, merged histories and changes in sharing', async () => {
    const storage=local(), sent=[];
    const open=()=>createTrailPilot({location,storage,send:e=>sent.push(e.eventName)});
    const a=open(), b=open();
    a.share(true);
    a.start('family');
    a.play();
    b.start('solo');
    b.play();
    a.finish();
    a.preview();
    a.choose(true);
    await tick();
    assert.equal(b.status().wanted,true);
    const count=sent.length;
    a.share(false);
    a.choose(false);
    b.finish();
    b.preview();
    await tick();
    assert.equal(sent.length,count);
    assert.equal(b.status().wanted,false);
    assert.equal(a.status().finished,2);
    assert.equal(new Set(a.export().events.map(e=>e.visitorId)).size,1);
});

test('denied storage, malformed JSON and network errors leave the preview and withdrawal usable', async () => {
    for (const storage of [()=>{throw Error('private');},()=>({getItem:()=>'{',setItem:()=>{throw Error('full');}}),
        ()=>({getItem:()=>null,setItem:()=>{throw Error('full');}})]) {
        const p=createTrailPilot({storage, location, send:()=>{throw Error('offline');}});
        p.share(true);
        p.start('solo');
        p.play();
        p.finish();
        p.preview();
        assert.equal(p.choose(true).persistent,false);
        assert.equal(p.choose(false).wanted,false);
        await tick();
        assert.equal(p.status().failed,true);
    }
});
