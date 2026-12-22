import test from 'node:test';
import assert from 'node:assert/strict';
import {visitName,visitCandidates,visitNotice,visitDuelTarget,visitorActions} from '../js/island_visits_core.js';

function card(n,options={}) {
    return {id:n.toString(16).padStart(32,'0'),name:'同名伙伴',playerId:'connection-'+n,
        near:true,invited:false,friend:'none',buddy:'none',...options};
}

const offline={near:false,playerId:''};
const friend={friend:'yes'};
const buddy={friend:'yes',buddy:'yes'};
const host={mine:true,other:true,open:true,lights:0,guests:[]};
const data=(people=[],fields={})=>({people,inbox:[],host,away:null,...fields});
const nearby=(...people)=>({phase:'nearby',candidates:people.map(p=>({id:p.playerId,name:p.name}))});

test('同名请帖、名片出现时用不重复的公开编号尾段区分，同一个人只算一次',()=>{
    const a=card(1),b=card(65537);
    assert.equal(visitName(data([a],{inbox:[a]}),a),a.name);
    const list=data([a],{inbox:[b]});
    assert.equal(visitName(list,a),a.name+' #00001');
    assert.equal(visitName(list,b),b.name+' #10001');
});

test('共同家园只排除已确认的户主和正在做客的人，不会误伤同名邻居和离线岛友',()=>{
    const owner=card(1,friend),guest=card(2,friend),neighbor=card(3),contact=card(4,{...offline,...friend});
    const stranger=card(5,offline),waiting=card(6,{...offline,friend:'sent'}),invited=card(7,{invited:true});
    const state=data([owner,guest,neighbor,contact,stranger,waiting,invited],{
        host:{...host,guests:[{id:guest.id,name:guest.name,cheer:0}]},
    });
    const model={...nearby(owner,guest,neighbor),partner:{name:owner.name,found:owner.playerId}};
    const before=structuredClone(state);
    assert.deepEqual(visitCandidates(state,model),[neighbor,contact,invited]);
    assert.deepEqual(state,before);
    assert.deepEqual(visitCandidates(data([contact]),{partner:{found:''}}),[contact]);
});

test('未开放、正在做客或无家园时都不能发请帖',()=>{
    const people=[card(1),card(2,friend)];
    for (const state of [null,data(people,{host:null}),data(people,{host:{...host,open:false,mine:false}}),
        data(people,{host:{...host,open:false,other:false}}),data(people,{away:card(3)})]) {
        assert.deepEqual(visitCandidates(state,nearby(...people)),[]);
    }
});

test('共同户主离线或更换连接后按公开名片排除，仍能邀请同名岛友',()=>{
    const owner=card(1,{...friend,...offline}),other=card(2,{...friend,...offline});
    const current={...host,coowner:owner.id};
    assert.deepEqual(visitCandidates(data([owner,other],{host:current}),null),[other]);
    const back=card(1,{...friend,playerId:'reconnected'});
    const stranger=card(3);
    const model={...nearby(back,stranger),partner:{name:owner.name,found:null}};
    assert.deepEqual(visitCandidates(data([back,stranger,other],{host:current}),model),[stranger,other]);
});

test('回礼小院即使选第 0 种花，也只邀请已互相确认的岛友',()=>{
    const known=card(1,friend),far=card(2,{...offline,...buddy});
    const people=[card(3),known,card(4,{friend:'sent'}),far,card(5,{friend:'received'})];
    for (const yard of [0,1,2]) {
        assert.deepEqual(visitCandidates(data(people,{host:{...host,other:false,yard}}),nearby(known)),[known,far]);
    }
});

test('待接受请帖和入场来宾共用 8 个名额，满座保留已邀请提示，不再推荐新人',()=>{
    const guests=Array.from({length:7},(_,i)=>card(i+1));
    const waiting=card(8,{invited:true}),next=card(9,friend);
    const state=data([...guests,waiting,next],{host:{...host,guests}});
    assert.deepEqual(visitCandidates(state,null),[waiting]);
    assert.deepEqual(visitCandidates({...state,people:[...guests,next]},null),[next]);
    assert.deepEqual(visitCandidates(data([next],{host:{...host,guests:[...guests,card(10)]}}),null),[]);
});

test('破阵邀请同时核对当前名片、连接号、两次互认和当前能邀请的玩家名单',()=>{
    const target=card(1,buddy),sameName=card(2,buddy);
    const state=data([sameName,target]);
    const model=nearby(sameName,target);
    assert.equal(visitDuelTarget(state,target.id,model),target.playerId);
    assert.equal(visitDuelTarget(state,sameName.id,model),sameName.playerId);
    assert.equal(visitDuelTarget(state,target.name,model),null);
    assert.equal(visitDuelTarget(state,target.playerId,model),null);
    assert.equal(visitDuelTarget(state,target.id,nearby(sameName)),null);
    assert.equal(visitDuelTarget(state,target.id,{phase:'nearby'}),null);
    for (const phase of ['inviting','invited','play','round','won','lost']) {
        assert.equal(visitDuelTarget(state,target.id,{...model,phase}),null);
    }
    for (const changed of [{near:false},{near:'false'},{playerId:''},{playerId:'new-connection'},
        {friend:'sent'},{friend:'none'},{buddy:'sent'},{buddy:'received'},{buddy:'none'}]) {
        assert.equal(visitDuelTarget(data([{...target,...changed}]),target.id,model),null);
    }
    assert.equal(visitDuelTarget(null,target.id,model),null);
    assert.equal(visitDuelTarget(state,target.id,null),null);
});

test('先加岛友再另约冒险搭档，收件人可以拒绝，发件人只能撤回，已确认后不重复申请',()=>{
    const choices=[
        ['none','none',[['friend','加岛友']]],
        ['sent','none',[['remove','撤回申请']]],
        ['received','none',[['friend','同意加岛友'],['remove','婉拒']]],
        ['yes','none',[['buddy','约为冒险搭档']]],
        ['yes','sent',[['unbuddy','撤回邀请']]],
        ['yes','received',[['buddy','成为冒险搭档'],['unbuddy','婉拒']]],
        ['yes','yes',[]],
        ['unknown','none',[]],
        ['yes','unknown',[]],
    ];
    for (const [friend,buddy,expected] of choices) {
        assert.deepEqual(visitorActions(card(1,{friend,buddy})),expected);
    }
});

test('串门通知按做客、请帖、申请、待客同意与来宾的顺序显示',()=>{
    const pending=card(1,{friend:'received'}),arrived={...host,guests:[card(2)]};
    const withRequest=data([pending],{host:arrived});
    const withInvite={...withRequest,inbox:[card(3)]};
    assert.equal(visitNotice({...withInvite,away:card(4)}),'正在做客');
    assert.equal(visitNotice(withInvite),'收到请帖');
    assert.equal(visitNotice(withRequest),'新申请');
    assert.equal(visitNotice(data([card(1,{friend:'yes',buddy:'received'})])),'新申请');
    assert.equal(visitNotice(data([],{host:{...host,mine:false,open:false}})),'搭档想待客');
    assert.equal(visitNotice(data([],{host:arrived})),'有客来访');
    assert.equal(visitNotice(data([card(1,{friend:'sent'})])),'');
    assert.equal(visitNotice(null),'');
});
