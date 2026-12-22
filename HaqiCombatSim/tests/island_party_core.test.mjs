import test from 'node:test';
import assert from 'node:assert/strict';
import {partyReady,partyRoute} from '../js/island_party_core.js';
import {visitName,visitNotice} from '../js/island_visits_core.js';
import {visitData,visitFields} from '../js/social/island_visits.js';
import {validPartyOp} from '../server/island_party.mjs';

const party='a'.repeat(32),channel='A'.repeat(43);
const members=Array.from({length:10},(_,i)=>({
    id:(i+1).toString(16).padStart(32,'0'),name:'小星星',owner:i===0 || i===2,sent:false,step:0,lit:false,
}));
const base={id:party,phase:'lobby',round:0,theme:0,me:0,members:members.slice(0,3),out:[],incoming:[]};
const empty={people:[],inbox:[],away:null,host:null};
const play={...base,phase:'play',round:1,out:[0]};
const second={...play,round:2,out:[1,2]};
const wake=(state,index)=>({...state,members:state.members.map((m,i)=>i===index?{...m,sent:true}:m)});
const project=state=>visitData({...empty,party:state},[]).party;

test('从三人到十人，每一席的收发路线互逆，第二轮与第一轮换向',()=>{
    for (let n=3;n<=10;n++) {
        const seats=members.slice(0,n);
        for (let me=0;me<n;me++) {
            const state={...play,members:seats,me};
            const first=partyRoute(state),reverse=partyRoute({...state,round:2});
            assert.equal(first.to,seats[(me+1)%n]);
            assert.equal(first.from,seats[(me+n-1)%n]);
            assert.equal(reverse.to,first.from);
            assert.equal(reverse.from,first.to);
            assert.equal(partyRoute({...state,me:(me+1)%n}).from,seats[me]);
        }
    }
    for (const state of [null,base,{...play,me:-1},{...play,me:3},{...second,phase:'light'},{...second,phase:'won'}]) {
        assert.deepEqual(partyRoute(state),{to:null,from:null});
    }
});

test('必须两位主人和至少一位访客报名，不能只看人数或座次',()=>{
    assert.ok(partyReady(base));
    assert.ok(partyReady({...base,members}));
    assert.equal(partyReady(null),false);
    assert.equal(partyReady({members:[members[0],members[2]]}),false);
    assert.equal(partyReady({members:[members[0],members[1],members[3]]}),false);
    assert.equal(partyReady({members:members.slice(3)}),false);
    assert.equal(partyReady({members:members.map(m=>({...m,owner:true}))}),false);
});

test('庆典优先于普通做客和来宾提示，不盖住新请帖，旁观与结算不误报',()=>{
    const guest={...empty,away:members[0]};
    const home={...empty,host:{guests:[members[1]]}};
    for (const state of [base,{...base,me:-1},play,{...second,phase:'light'}]) {
        assert.equal(visitNotice({...guest,party:state}),'星空庆典');
        assert.equal(visitNotice({...home,party:state}),'星空庆典');
        assert.equal(visitNotice({...guest,party:state,inbox:[members[3]]}),'收到请帖');
    }
    assert.equal(visitNotice({...guest,party:{...play,me:-1}}),'正在做客');
    assert.equal(visitNotice({...home,party:{...second,phase:'won'}}),'有客来访');
    assert.notEqual(visitName({...empty,party:base},members[0]),visitName({...empty,party:base},members[1]));
});

test('庆典操作只发允许字段，使用与网关一致的场次、轮数和步骤',()=>{
    const fields=(op,owner=true)=>visitFields({name:'访客',nearby:[],...(owner?{channel}:{}),op}).op;
    for (const op of [{kind:'party'},...['joinParty','exitParty','endParty','startParty','lightStar'].map(kind=>({kind,party})),
        {kind:'sendStar',party,round:1},{kind:'sendStar',party,round:2},
        {kind:'pickStar',party,round:1,step:0,value:0},{kind:'pickStar',party,round:2,step:1,value:2}]) {
        const mine=fields({...op,seat:3,member:'other',code:[1,2],extra:'drop'});
        assert.deepEqual(mine,op);
        assert.ok(validPartyOp(mine));
        if (['party','startParty','endParty'].includes(op.kind)) {
            assert.throws(()=>fields(op,false),e=>e.status===400);
        } else assert.deepEqual(fields(op,false),op);
    }
    for (const op of [{kind:'joinParty'},{kind:'sendStar',party},{kind:'lightStar',party:'old'},
        {kind:'endParty',party:party.toUpperCase()},{kind:'sendStar',party,round:3},
        {kind:'pickStar',party,round:1,step:1,value:2},{kind:'pickStar',party,round:2,step:-1,value:0},
        {kind:'pickStar',party,round:2,step:1,value:'0'},{kind:'pickStar',party,round:2,step:0,value:3}]) {
        assert.throws(()=>fields(op),e=>e.status===400);
    }
});

test('只收自己的图案与上家已发的口令，第二轮反向，旁观者没有动作或口令',()=>{
    assert.deepEqual(project(play),play);
    const first={...wake(play,2),incoming:[1]};
    const reverse={...wake(second,1),incoming:[2,0]};
    assert.deepEqual(project(first),first);
    assert.deepEqual(project(reverse),reverse);
    assert.deepEqual(project({...reverse,me:-1,out:[],incoming:[]}).out,[]);
    assert.deepEqual(project({...second,phase:'light',out:[]}).incoming,[]);
    const secret={...reverse,channel:'drop',members:reverse.members.map(m=>({...m,account:'drop',code:[2,1]}))};
    assert.deepEqual(project(secret),reverse);
    for (const state of [{...play,me:-1},{...play,me:3},{...second,out:[0,0]},{...second,out:[0,3]},
        {...first,incoming:[]},{...second,incoming:[0,1]},{...wake(second,2),incoming:[1,2]},
        {...reverse,incoming:[2,2]},{...reverse,incoming:[1]},{...second,phase:'light'},
        {...base,round:1},{...base,phase:'join'},{...base,theme:4},{...base,id:'bad'},
        {...base,members:[]},{...base,members:[members[0],members[0]]},
        {...base,members:[...members,members[0]]},{...base,members:[{...members[0],step:3}]},
        {...base,members:[{...members[0],lit:'yes'}]},{...base,members:[{...members[0],owner:1}]}]) {
        assert.throws(()=>project(state),e=>e.status===502);
    }
});

test('无历史庆典的旧响应兼容，仅保留合法的胜场与最高人数',()=>{
    assert.deepEqual(visitData(empty,[]),empty);
    const record={wins:7,best:10};
    assert.deepEqual(visitData({...empty,record:{...record,other:'drop'}},[]),{...empty,record});
    for (const bad of [null,{wins:0,best:3},{wins:1.5,best:3},{wins:1,best:2},{wins:2,best:11}]) {
        assert.throws(()=>visitData({...empty,record:bad},[]),e=>e.status===502);
    }
});
