import test from 'node:test';
import assert from 'node:assert/strict';
import {ISLANDS} from '../js/adventure_world_map_core.js';
import {meetingCode,parseMeeting,meetingLink,findMeeting} from '../js/star_meeting_core.js';
import {goToMeeting} from '../js/social/trail_meeting.js';

const host='abcdf1234567',visitor='111122223333';
const code=meetingCode(12,'camp',host);
const ticket=parseMeeting(code);

test('codes work on each island, including pasted links and fullwidth input',()=>{
    for (const island of ISLANDS) {
        const raw=meetingCode(3,island.id,host);
        assert.deepEqual(parseMeeting(raw.toLowerCase()),{instanceId:3,zone:island.id,name:island.name,code:raw});
        assert.equal(parseMeeting(' ３ - '+raw.slice(2)+' ').code,raw);
        assert.equal(parseMeeting('#haqi-meet='+raw).code,raw);
    }
    for (const [server,zone,key] of [[0,'camp',host],[1.5,'town',host],[3,'earth',host],[3,'camp','no']]) {
        assert.equal(meetingCode(server,zone,key),'');
    }
});
test('single character changes, missing checks and extra link fragments fail visibly',()=>{
    for (let i=0;i<code.length;i++) {
        const swap=i===0?'3':code[i]==='T'?'V':'T';
        assert.equal(parseMeeting(code.slice(0,i)+swap+code.slice(i+1)),null);
    }
    for (const value of [null,{},3,'',code.slice(0,-1),code+'X',code+'&a=1','q'.repeat(1024)+'#haqi-meet='+code]) {
        assert.equal(parseMeeting(value),null);
    }
});
test('sharing includes the game path and a disposable marker only',()=>{
    const link=meetingLink('https://user:secret@example.org/world/Haqi.html?login=temporary&assets=local#old',code);
    assert.equal(link,'https://example.org/world/Haqi.html#haqi-meet='+code);
    assert.deepEqual(parseMeeting(link),ticket);
    for (const address of ['file:///Haqi.html','other','https://example.org/HaqiCombatSim.html']) assert.equal(meetingLink(address,code),'');
    assert.equal(meetingLink(link,'bad'),'');
});
test('lookup asks before travel, filters open markers and rejects absent, own or ambiguous players',()=>{
    const row=key=>({profile:{trail:{key}}});
    const peer=row(host),other=row('aaaaaaaabbbb');
    const lobby={instanceId:12,badge:{key:visitor},rows:[peer,other]};
    const pick=(meeting=ticket,ctx=lobby,zone='camp')=>findMeeting(ctx,zone,meeting);
    assert.deepEqual(pick(null).rows,lobby.rows);
    assert.deepEqual(pick().rows,[peer]);
    assert.equal(pick().peer,peer);
    assert.equal(pick(ticket,lobby,'town').travel,true);
    assert.equal(pick(ticket,{...lobby,instanceId:1}).travel,true);
    assert.match(pick(parseMeeting(pick().mine)).message,/自己/);
    assert.match(pick(ticket,{...lobby,rows:[other]}).message,/还没/);
    assert.match(pick(ticket,{...lobby,rows:[peer,peer]}).message,/重名/);
});

function fixture() {
    const calls=[];
    const server={
        state:{instanceId:3,connected:true},
        switchInstance(id) {calls.push(id);this.state={instanceId:id,connected:false};},
        async waitUntilConnected() {this.state.connected=true;},
        tick(){calls.push('tick');},
    };
    const ctx={roleEpoch:1,roleStorage:{},panel:'star-trail',stage:'world',assets:{content:{}},save:{zone:'town',level:1},gameServerSession:server};
    const options={meeting:ticket,preferences:{language:'en',native:'zh',selected:1},current:()=>ctx.panel==='star-trail',getContext:()=>ctx,
        async travel(zone) {calls.push(zone);ctx.save.zone=zone;ctx.panel=null;return true;},
        arrive(value) {calls.push(value);}};
    return {server,ctx,options,calls};
}
test('travel reuses the current island or returns to the normal panel after an island change',async()=>{
    const {server,options,calls}=fixture();
    assert.equal(await goToMeeting(options),false);
    assert.deepEqual(calls,[12,'camp','tick',{...options.preferences,meeting:ticket}]);
    assert.equal(server.state.connected,true);
    const same=fixture();
    same.ctx.save.zone='camp';
    assert.equal(await goToMeeting(same.options),true);
    assert.deepEqual(same.calls,[12]);
    const nearby=fixture();
    nearby.server.state.instanceId=12;
    await goToMeeting(nearby.options);
    assert.equal(nearby.calls[0],'camp');
});
test('blocked battle stays put and cancelled travel rejoins the original server',async()=>{
    const {options,calls,ctx}=fixture();
    ctx.save.pendingEncounter={};
    await assert.rejects(goToMeeting(options),/战斗/);
    assert.deepEqual(calls,[]);
    ctx.save.pendingEncounter=null;
    options.travel=async()=>false;
    await assert.rejects(goToMeeting(options),/没有前往/);
    assert.deepEqual(calls,[12,3]);
});
test('an unavailable destination restores the original server and a changed character never travels',async()=>{
    const {server,options,calls,ctx}=fixture();
    server.waitUntilConnected=async()=>{if (server.state.instanceId===12) throw Error();server.state.connected=true;};
    await assert.rejects(goToMeeting(options),/暂时不可用/);
    assert.deepEqual(calls,[12,3]);
    assert.equal(server.state.connected,true);
    server.waitUntilConnected=async()=>{ctx.roleEpoch++;};
    assert.equal(await goToMeeting(options),false);
    assert.deepEqual(calls,[12,3,12]);
    ctx.gameServerSession=null;
    await assert.rejects(goToMeeting(options),/游戏服未连接/);
});
test('closing the lobby or receiving a new dialog does not force it open again',async()=>{
    const {options,ctx,server,calls}=fixture();
    server.waitUntilConnected=async()=>{ctx.panel='settings';};
    assert.equal(await goToMeeting(options),false);
    assert.deepEqual(calls,[12]);
    const next=fixture();
    next.ctx.dialog={};
    await goToMeeting(next.options);
    assert.deepEqual(next.calls,[12,'camp']);
});
