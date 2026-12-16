import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createTrailPair} from '../js/social/star_trail_pair.js';
import {startTrail, trailRound, chooseWish, collectWish} from '../js/star_trail_core.js';
import {trailBadge, nextTrailMove, trailTurn, TRAIL_GREETINGS} from '../js/star_trail_pair_core.js';

const data=JSON.parse(readFileSync(new URL('../data/adventure/star-trail.json',import.meta.url)));
function island() {
    const badges=new Map();
    let key=0;
    function client(id,route=0) {
        const state={id,room:'haqi:camp',instance:1,history:'',time:0,updates:[]};
        const server={
            wearTrail(roomId,self,badge) {
                assert.equal(self,id);
                if (roomId!==state.room) return false;
                if (badge) badges.set(id,trailBadge(badge));
                else badges.delete(id);
                return true;
            },
            trailRoom(roomId) {
                if (roomId!==state.room) return null;
                return {selfId:id,instanceId:state.instance,peers:[...badges].filter(([p])=>p!==id)
                    .map(([p,trail])=>({id:p,profile:{name:p,trail}}))};
            },
        };
        state.pair=createTrailPair({
            server,roomId:state.room,language:id==='a'?'zh':'en',route,
            makeKey:()=>(++key).toString(16).padStart(12,'0'),now:()=>state.time,
            onLobby:m=>{state.lobby=m;},
            onLeave:m=>{state.left=m;},
            onPair:m=>{state.team=m;},
            onUpdate:(badge,history)=>{state.updates.push({badge,history});},
        });
        state.invite=peer=>{state.pair.tick();state.pair.invite(peer.id,badges.get(peer.id).key);};
        return state;
    }
    return {a:client('a',3),b:client('b'),badges,client};
}

test('emblems are a bounded allowlist with no chat text, speech transcript or learning history',()=>{
    const badge={v:1,phase:'open',key:'123456789abc',route:1,seq:0,say:0,language:'en'};
    assert.deepEqual(trailBadge({...badge,text:'draft',name:'name',words:['hi'],to:'123',moves:'1'}),badge);
    const pair={...badge,phase:'duo',other:'123456789abc',to:'haqi_partner',moves:'5+2+3++++'};
    assert.deepEqual(trailBadge(pair),pair);
    for(const language of ['ko','ja','zh','en']) {
        assert.ok(TRAIL_GREETINGS.every(g=>g[language]?.length));
        assert.deepEqual(trailBadge({...pair,language,letters:33}),{...pair,language,letters:33});
    }
    for(const letters of [64,-1,'1',1.5]) assert.equal(trailBadge({...pair,letters}),null);
    for (const bad of [{v:0},{phase:'other'},{seq:-1},{route:'3'},{route:4},{key:null},{to:' '},{moves:'1'.repeat(10)},
        {moves:'abc'},{phase:'ask',moves:'3'},{other:[]},{say:8},{language:'unsupported'}]) {
        assert.equal(trailBadge({...pair,...bad}),null);
    }
    assert.equal(createTrailPair({}),null);
});

test('invitations need two different choices, share one seed across languages, and ignore third parties',()=>{
    const {a,b,client,badges}=island(),c=client('c');
    a.invite(b);b.pair.tick();c.pair.tick();
    assert.equal(b.team,undefined);
    assert.equal(c.lobby.rows.some(p=>p.id==='a'),false);
    b.invite(a);a.pair.tick();
    assert.equal(a.team.seat,0);assert.equal(b.team.seat,1);
    assert.equal(a.team.route,b.team.route);assert.equal(b.team.route,3);
    assert.equal(a.team.seed,b.team.seed);
    assert.equal(b.pair.say(5),true);
    assert.equal(b.pair.say(4),false);
    assert.equal(b.pair.say(1.5),false);
    b.pair.append('2');
    b.pair.append('+',0);
    assert.equal(badges.get('b').letters,1);
    a.pair.tick();assert.equal(a.updates.at(-1).badge.say,5);
    b.pair.dispose();a.pair.tick();assert.ok(a.left);assert.equal(badges.has('a'),false);
});

test('a visitor can invite the host to their advertised route and still needs acceptance',()=>{
    const {a,b,badges}=island();
    b.pair.tick();
    b.pair.invite(a.id,badges.get(a.id).key,{usePeerRoute:true});
    a.pair.tick();
    assert.equal(a.team,undefined);
    assert.equal(b.team,undefined);
    assert.equal(badges.get('b').route,3);
    a.invite(b);b.pair.tick();
    assert.equal(a.team.route,3);
    assert.equal(b.team.route,3);
    assert.equal(a.team.seed,b.team.seed);
});

test('a spoken destination offers an invitation and rechecks that the suggestion is still current',()=>{
    for (const [card,route] of [[73,0],[74,2],[79,1]]) {
        const {a,b,badges}=island();
        assert.ok(b.pair.say(card));
        a.pair.tick();
        assert.equal(a.team,undefined);
        a.pair.invite('b',badges.get('b').key,{destination:3});
        assert.equal(badges.get('a').phase,'open');
        a.pair.invite('b',badges.get('b').key,{destination:route});
        assert.equal(badges.get('a').phase,'ask');
        assert.equal(badges.get('a').route,route);
        assert.equal(b.team,undefined);
        b.invite(a);a.pair.tick();
        assert.equal(a.team.route,route);
        assert.equal(b.team.route,route);
    }
});

function winningPair() {
    const pair=island(),{a,b}=pair;
    a.invite(b);b.invite(a);a.pair.tick();b.pair.tick();
    assert.equal(a.pair.ready(),false);
    for (const token of '1+4+3++++') {
        a.pair.append(token,1);
        b.pair.append(token,1);
    }
    a.pair.tick();b.pair.tick();
    return pair;
}

test('both players must agree before swapping seats, including when the ready snapshot is missed',()=>{
    const {a,b,badges}=winningPair();
    const seed=a.team.seed;
    assert.deepEqual(b.pair.rematch(),{route:0,ready:false,partnerReady:false});
    assert.ok(a.pair.ready());
    assert.equal(a.pair.ready(),false);
    b.pair.tick();a.pair.tick();
    assert.deepEqual(b.pair.rematch(),{route:0,ready:false,partnerReady:true});
    assert.equal(a.team.seed,seed);
    assert.equal(b.team.seed,seed);
    assert.ok(b.pair.ready());
    b.pair.tick();b.pair.tick();
    assert.equal(b.team.seat,0);
    assert.equal(badges.get('b').letters,undefined);
    assert.equal(badges.get('b').round,1);
    assert.equal(badges.get('b').moves,'');
    b.pair.append('3');
    a.pair.tick();a.pair.tick();
    assert.equal(a.team.route,0);
    assert.equal(a.team.seat,1);
    assert.equal(a.team.seed,b.team.seed);
    assert.notEqual(a.team.seed,seed);
    assert.equal(a.left,undefined);
    assert.equal(b.left,undefined);
    assert.deepEqual([a.updates.at(-1).history,a.updates.at(-1).badge.moves],['','3']);
    assert.equal(a.pair.rematch(),null);
    assert.equal(a.pair.ready(),false);
});

test('a rematch does not start after a decline, unsupported client or unagreed round change',()=>{
    for (const kind of ['exit','old','skip','mismatch']) {
        const {a,b,badges}=winningPair();
        const seed=a.team.seed;
        const peer=badges.get('b');
        if (kind==='exit') {a.pair.ready();b.pair.dispose();}
        if (kind==='old') delete peer.round;
        if (kind==='skip') {peer.round=1;peer.route=0;}
        if (kind==='mismatch') peer.moves='1+5+2++++';
        a.pair.tick();
        assert.equal(a.team.seed,seed);
        assert.equal(a.pair.ready(),false);
        assert.equal(a.pair.rematch(),null);
        if (kind==='exit' || kind==='skip') assert.ok(a.left);
    }
});

test('the ready signal belongs to a complete six-star game',()=>{
    const {badges}=winningPair();
    const peer={...badges.get('b'),ready:true};
    assert.deepEqual(trailBadge(peer),peer);
    for (const bad of [{round:-1},{round:'1'},{round:undefined},{ready:1},{moves:'1+4+3+++'},{moves:'+++++++++'}]) {
        assert.equal(trailBadge({...peer,...bad}),null);
    }
});

test('the next family round can start with the child without affecting online turns',()=>{
    for (const [mode,first] of [['family',1],['online',0]]) {
        let run=startTrail(data.trails[0],55,mode,[],[],true);
        assert.equal(trailRound(run).speaker,first);
        run=chooseWish(run,'apple');
        assert.equal(trailRound(run).speaker,first);
        assert.equal(trailRound(collectWish(run,'apple')).speaker,1-first);
    }
});

test('cancel rotates the lobby key, preventing stale acceptance and instance transfer',()=>{
    const {a,b,badges}=island();
    a.invite(b);b.pair.tick();
    const old=badges.get('a').key;
    a.pair.cancel();b.pair.tick();b.pair.invite('a',old);
    assert.equal(b.team,undefined);
    assert.equal(badges.get('b').phase,'open');
    b.instance=2;b.pair.tick();
    assert.ok(b.left);assert.equal(badges.has('b'),false);
});

test('simultaneous invitations converge instead of both players waiting to give a clue',()=>{
    const {a,b,badges}=island();
    a.pair.tick(); b.pair.tick();
    a.pair.invite('b',badges.get('b').key);
    b.pair.invite('a',badges.get('a').key);
    b.pair.tick();a.pair.tick();
    assert.equal(a.team.seed,b.team.seed);
    assert.notEqual(a.team.seat,b.team.seat);
});

test('only the active partner can extend the agreed sequence, one action at a time',()=>{
    let run=startTrail(data.trails[0],88,'online'), history='';
    const all='1+3+2++++';
    for(const token of all) {
        const seat=trailTurn(run);
        assert.equal(nextTrailMove(run,history,all,1-seat),null);
        assert.equal(nextTrailMove(run,history,history,seat),null);
        assert.equal(nextTrailMove(run,history,history+(token==='+'?'2':'+'),seat),null);
        const act=nextTrailMove(run,history,all,seat);
        assert.equal(act.token,token);
        run=act.kind==='wish'?chooseWish(run,act.id):collectWish(run,act.id);
        history+=token;
    }
    assert.equal(trailRound(run).phase,'won');
    assert.equal(run.step,6);
});

test('a walk retains invitations and hands just one live session back to the game',()=>{
    const {a,b,badges}=island();
    const key=badges.get('a').key;
    const events=[];
    const bind=()=>a.pair.bind({
        onLobby:m=>events.push(['lobby',m]),onPair:m=>events.push(['pair',m]),
        onUpdate:m=>events.push(['update',m]),onLeave:m=>events.push(['leave',m]),
    });
    assert.ok(bind());
    assert.equal(badges.get('a').key,key);
    assert.ok(a.pair.say(29));
    b.pair.tick();
    assert.equal(b.lobby.rows[0].profile.trail.card,29);
    assert.ok(b.pair.say(53,{key,seq:1,typed:'unsent'}));
    assert.deepEqual(badges.get('b').reply,{key,seq:1});
    a.invite(b);
    b.invite(a);
    a.pair.tick();
    assert.equal(events.at(-1)[0],'pair');
    assert.equal(events.at(-1)[1].seed,b.team.seed);
    assert.equal(badges.get('b').card,undefined);
    assert.equal(badges.get('a').seq,0);
    assert.ok(bind());
    b.pair.append('3');
    a.pair.tick();
    assert.equal(events.at(-1)[1].moves,'3');
    a.time=2000;
    assert.equal(a.pair.say(12),false);
    assert.equal(a.pair.say(5),true);
    a.pair.dispose();
    assert.equal(bind(),false);
    assert.equal(events.filter(([kind])=>kind==='pair').length,1);
});
