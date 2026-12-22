import test from 'node:test';
import assert from 'node:assert/strict';
import {duetBadge} from '../js/camp_duet_core.js';
import {createCampDuet} from '../js/social/camp_duet.js';

const ask={v:1,key:'0000aaaa1111bbbb',to:'p1',phase:'ask'};
const play={...ask,phase:'play',game:1,turn:1,sent:true,pick:'ice',ready:true};

test('camp badge whitelists decisions and strips text, inventory and claimed outcomes',()=>{
    assert.deepEqual(duetBadge({...ask,deck:['x'],text:'x',game:8}),ask);
    for (const to of ['haqi_verified','haqi_qa_1_2','haqi:user-1.2']) assert.equal(duetBadge({...ask,to}).to,to);
    assert.deepEqual(duetBadge({...play,wins:100,hearts:4,loot:['x'],choices:[]}),play);
    assert.deepEqual(duetBadge({...play,phase:'leave'}),{...ask,phase:'leave'});
    for (const change of [{v:2},{key:'short'},{to:'bad id'},{to:'a'.repeat(97)},{phase:'won'},
        {game:0},{game:'2'},{turn:4},{turn:1.5},{sent:1},{sent:false},{pick:'earth'},
        {pick:2},{pick:'0'},{pick:null},{ready:1},{turn:2,cheer:'yes'},{turn:2,pick:null,ready:false,cheer:true}]) {
        assert.equal(duetBadge({...play,...change}),null);
    }
    assert.equal(duetBadge({...play,game:2,turn:4,pick:0}).pick,0);
});

// Two independent controllers. Each sees the *last delivered* appearance,
// never its peer's live state. A fast burst overwrites earlier unsent frames.
function island() {
    let now=0;
    const live=[null,null],wire=[null,null],rooms=[0,1].map(i=>({
        id:'p'+i,position:{x:50+i*20,y:30},profile:{name:'小火苗',school:'fire',appearance:'boy'},
        online:true,instanceId:1,inputExpired:false,
    }));
    const contexts=rooms.map((self,i)=>({
        stage:'world',save:{...self.profile,position:self.position,zone:'camp'},
        gameServerSession:{
            duetRoom(id) {
                assert.equal(id,'haqi:camp');
                if (!self.online) return null;
                const peer=rooms[1-i];
                const peers=peer.online?[{id:peer.id,position:peer.position,profile:{...peer.profile,duet:wire[1-i]}}]:[];
                return {selfId:self.id,instanceId:self.instanceId,inputExpired:self.inputExpired,peers};
            },
            wearDuet(id,player,badge) {
                assert.equal(id,'haqi:camp');
                assert.equal(player,self.id);
                live[i]=duetBadge(badge);
                return !badge || !!live[i];
            },
        },
    }));
    const clients=contexts.map(ctx=>createCampDuet(()=>ctx));
    const [a,b]=clients;
    function flush(which=[0,1],ms=1100) {
        now+=ms;
        for (const i of which) wire[i]=live[i];
        for (const client of clients) client.tick(now);
    }
    function join() {
        assert.equal(a.act('invite','p1'),true);
        flush();
        assert.equal(b.model.phase,'invited');
        assert.equal(b.act('accept'),true);
        flush();
        flush();
        assert.ok(a.active && b.active);
        assert.equal(a.model.key,b.model.key);
    }
    function cast({attack=true,guard=true}={}) {
        for (const client of clients) assert.ok(client.act('signal'));
        flush();
        const {attacker,element,target}=a.model;
        assert.ok(clients[attacker].act('pick',attack?element:element==='fire'?'ice':'fire'));
        assert.ok(clients[1-attacker].act('pick',String(guard?target:1-target)));
        flush();
        assert.deepEqual(a.model.last,{attackOK:attack,guardOK:guard});
        assert.equal(a.model.phase,b.model.phase);
        assert.deepEqual(a.model.choices,b.model.choices);
        assert.equal(a.model.hearts,b.model.hearts);
        assert.equal(a.model.hits,b.model.hits);
    }
    function next() {
        for (const client of clients) assert.ok(client.act('next'));
        flush();
        assert.equal(a.model.phase,'play');
        assert.equal(a.model.game,b.model.game);
        assert.equal(a.model.turn,b.model.turn);
    }
    flush();
    return {a,b,clients,contexts,rooms,live,wire,flush,join,cast,next};
}

test('no AI, no auto-accept, either player can decline, cancel or leave',()=>{
    const {a,b,live,wire,flush,join}=island();
    assert.equal(a.act('invite','p0'),false);
    assert.ok(a.act('invite','p1'));
    flush();
    const previous=wire[0];
    assert.equal(a.active,false);
    assert.equal(b.active,false);
    assert.equal(a.act('accept'),false);
    assert.equal(b.act('signal'),false);
    assert.ok(b.act('leave'));
    assert.equal(live[1].phase,'leave');
    flush();
    assert.equal(a.model.phase,'nearby');
    wire[0]=previous;
    flush([]);
    assert.notEqual(b.model?.phase,'invited');
    flush();
    assert.ok(a.act('invite','p1'));
    flush();
    assert.ok(a.act('leave'));
    flush();
    assert.equal(b.model.phase,'nearby');
    join();
    assert.equal(a.model.me,0);
    assert.equal(b.model.me,1);
    assert.notEqual(a.model.players[0].name,a.model.players[1].name);
    assert.deepEqual(a.model.players,b.model.players);
    assert.ok(a.act('signal'));
    flush([0,1],60000);
    assert.equal(a.model.heard,false);
    assert.equal(a.model.phase,'play');
    assert.ok(b.act('leave'));
    flush();
    assert.equal(a.active,false);
    assert.equal(b.active,false);
});

test('a menu hides an incoming invitation without accepting it or extending the deadline',()=>{
    for (const delay of [3000,36000]) {
        const {a,b,flush}=island();
        a.act('invite','p1');
        flush();
        const key=b.model.key;
        b.tick(2400,true);
        assert.equal(b.model,null);
        assert.equal(b.act('accept'),false);
        flush([],delay);
        if (delay<35000) {
            assert.equal(b.model.key,key);
            assert.equal(b.model.phase,'invited');
            assert.ok(b.act('accept'));
            flush();
            assert.ok(a.active && b.active);
        } else assert.notEqual(b.model?.phase,'invited');
    }
});

test('crossed invitations converge on one explicit offer and expire without acceptance',()=>{
    const {a,b,flush,live}=island();
    assert.ok(a.act('invite','p1'));
    assert.ok(b.act('invite','p0'));
    flush();
    assert.equal(a.model.phase,'inviting');
    assert.equal(b.model.phase,'invited');
    assert.equal(a.model.key,b.model.key);
    assert.equal(live[1],null);
    flush([0,1],36000);
    assert.equal(a.active || b.active,false);
    assert.equal(live[0].phase,'leave');
});

test('both clues are required, each seat must lock its own spell, settlement is idempotent',()=>{
    const {a,b,wire,join,flush}=island();
    join();
    const {element,target}=a.model;
    assert.equal(a.act('pick',element),false);
    assert.ok(a.act('signal'));
    assert.equal(a.act('signal'),false);
    flush();
    assert.equal(b.act('pick',target),false);
    assert.ok(b.act('signal'));
    assert.equal(b.act('pick',element),false);
    assert.ok(b.act('pick',target));
    assert.equal(b.act('pick',1-target),false);
    assert.equal(a.act('pick',element),false);
    flush();
    assert.equal(a.model.heard,true);
    assert.equal(a.model.peerPicked,true);
    assert.deepEqual(a.model.choices,[null,null]);
    assert.equal(a.act('pick',0),false);
    assert.ok(a.act('pick',element));
    assert.equal(a.model.hits,1);
    assert.equal(b.model.hits,0);
    assert.ok(a.act('next'));
    assert.equal(a.act('next'),false);
    assert.equal(a.model.phase,'round');
    flush();
    assert.equal(b.model.peerReady,true);
    assert.deepEqual(b.model.choices,[element,target]);
    wire[1]={...wire[1],pick:1-target};
    flush([]);
    assert.equal(a.model.hits,1);
    assert.equal(a.model.hearts,2);
    assert.deepEqual(a.model.choices,[element,target]);
    assert.ok(b.act('next'));
    assert.ok(b.act('signal'));
    flush();
    assert.equal(a.model.turn,2);
    assert.equal(a.model.attacker,1);
    assert.equal(a.model.heard,true);
    assert.equal(a.model.pick,null);
    assert.notEqual(a.model.element,element);
    assert.notEqual(a.model.target,target);
    assert.equal(a.model.last,null);
});

test('win, mutual rematch with a new monster and opener, then lose and retry as a pair',()=>{
    const {a,b,join,cast,next,flush,wire,contexts}=island();
    const before=JSON.stringify(contexts);
    join();
    const enemy=a.model.enemy;
    cast();
    next();
    cast();
    assert.equal(a.model.phase,'won');
    assert.equal(a.model.wins,1);
    assert.ok(b.act('next'));
    flush();
    assert.equal(a.model.peerReady,true);
    assert.equal(a.model.game,1);
    assert.equal(b.model.phase,'won');
    const old=wire[1];
    assert.ok(a.act('next'));
    assert.ok(a.act('signal'));
    flush();
    assert.equal(b.model.heard,true);
    assert.equal(b.model.game,2);
    assert.equal(b.model.attacker,1);
    assert.equal(b.model.goal,3);
    assert.equal(b.model.hearts,2);
    assert.equal(b.model.hits,0);
    assert.notEqual(b.model.enemy,enemy);
    wire[1]=old;
    flush([]);
    assert.equal(a.model.heard,false);
    assert.equal(a.model.peerReady,false);
    assert.ok(b.act('signal'));
    flush();
    assert.ok(b.act('pick',b.model.element));
    assert.ok(a.act('pick',a.model.target));
    flush();
    next();
    cast();
    assert.equal(a.model.phase,'round');
    next();
    cast();
    assert.equal(a.model.phase,'won');
    assert.equal(b.model.wins,2);
    next();
    cast({attack:false,guard:false});
    assert.equal(b.model.hearts,1);
    next();
    cast({guard:false});
    assert.equal(a.model.phase,'lost');
    assert.equal(a.model.hearts,0);
    assert.equal(a.model.wins,0);
    next();
    assert.equal(a.model.game,4);
    assert.equal(a.model.hearts,2);
    assert.equal(JSON.stringify(contexts),before);
});

test('delayed, invalid or future inputs cannot provide progress or consent',()=>{
    const {a,b,join,cast,wire,flush}=island();
    join();
    const peer=wire[1];
    wire[1]={...peer,sent:true,pick:0};
    flush([]);
    assert.equal(a.model.peerPicked,false);
    assert.equal(a.model.heard,false);
    wire[1]={...peer,sent:true,pick:'storm'};
    flush([]);
    assert.equal(a.model.heard,false);
    flush();
    cast();
    wire[1]={...peer,turn:2,sent:true};
    flush([]);
    assert.equal(a.model.phase,'round');
    assert.equal(a.model.turn,1);
    assert.ok(a.act('next'));
    wire[1]={...peer,game:2};
    flush([]);
    assert.equal(a.model.game,1);
    assert.equal(a.model.turn,1);
    assert.equal(b.model.ready,false);
    assert.equal(a.model.hits,1);
});

test('one optional high five per player after a win or a loss, independently of rematch votes',()=>{
    const {a,b,live,flush,join,cast,next,wire}=island();
    join();
    assert.equal(a.act('cheer'),false);
    cast();
    assert.equal(a.act('cheer'),false);
    next();
    cast();
    assert.equal(b.model.phase,'won');
    assert.ok(a.act('cheer'));
    assert.equal(a.act('cheer'),false);
    assert.equal(live[0].cheer,true);
    assert.ok(a.act('next'));
    flush();
    assert.equal(b.model.peerCheer,true);
    assert.equal(b.model.peerReady,true);
    assert.equal(b.model.cheer,false);
    assert.ok(b.act('cheer'));
    flush();
    assert.equal(a.model.peerCheer,true);
    assert.equal(a.model.game,1);
    const stale=wire[0];
    assert.ok(b.act('next'));
    flush();
    assert.equal(a.model.game,2);
    wire[0]=stale;
    flush([]);
    for (const client of [a,b]) {
        assert.equal(client.model.cheer,false);
        assert.equal(client.model.peerCheer,false);
    }
    flush();
    cast({attack:false});
    next();
    cast();
    wire[0]={...wire[0],cheer:true};
    flush([]);
    assert.equal(b.model.phase,'round');
    assert.equal(b.model.peerCheer,false);
    next();
    cast({guard:false});
    assert.equal(b.model.phase,'lost');
    assert.ok(b.act('cheer'));
    assert.equal(b.act('cheer'),false);
    flush();
    assert.equal(a.model.peerCheer,true);
    next();
    assert.equal(a.model.game,3);
    assert.equal(a.model.peerCheer,false);
    assert.equal(b.model.cheer,false);
});

test('an immediate rematch does not coalesce the last high five into the new round',()=>{
    const {a,b,contexts,flush,join,cast,next}=island();
    join();
    cast();
    next();
    cast();
    assert.ok(a.act('next'));
    flush();
    contexts[1].gameServerSession.tick=()=>flush([1]);
    assert.ok(b.act('cheer'));
    assert.ok(b.act('next'));
    assert.equal(a.model.peerCheer,true);
    flush();
    assert.equal(a.model.game,2);
});

test('expiry, blocking, movement, session changes and disconnection retire the key',()=>{
    for (const cause of ['expire','blocked','move','room','drop','zone','ring','trail']) {
        const {a,b,rooms,contexts,live,join,flush,wire}=island();
        join();
        assert.ok(a.act('signal'));
        flush();
        const key=a.model.key;
        if (cause==='expire') rooms[0].inputExpired=true;
        if (cause==='blocked') a.tick(5000,true);
        if (cause==='move') rooms[1].position.x=2000;
        if (cause==='room') rooms[0].instanceId++;
        if (cause==='drop') rooms[1].online=false;
        if (cause==='zone') contexts[0].save.zone='forest';
        if (cause==='ring' || cause==='trail') rooms[1].profile[cause]={};
        assert.equal(a.act('pick','fire'),false,cause);
        assert.equal(a.active,false,cause);
        assert.equal(live[0],null,cause);
        rooms[0].inputExpired=false;
        wire[1]={...ask,key,to:'p0'};
        flush([]);
        assert.notEqual(a.model?.phase,'invited',cause);
        flush();
        assert.equal(b.active,false,cause);
    }
});
