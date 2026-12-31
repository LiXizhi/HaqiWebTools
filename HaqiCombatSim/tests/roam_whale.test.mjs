import test from 'node:test';
import assert from 'node:assert/strict';
import {whaleCard,whaleWords,stepRoam,roamView,newRoam} from '../js/roam_core.js';
import {createRoamRooms} from '../scripts/roam_rooms.mjs';
import {roamPlaces} from '../js/roam_places_core.js';

const card={id:8,seed:15903,bond:2,sky:'flood',style:'calm',fish:true};
const pose=id=>({...roamPlaces[id],activity:'rest'});
const call={type:'whale',card};
const answer=(n,yes=true)=>({type:'answer',n,yes});
const stop=n=>({type:'stop',n});
const watch=n=>({type:'watch',n});
function fixture(){
    let g=newRoam(1),now=100;
    const poses=[pose(0),pose(1)];
    const step=(seat,action)=>{
        const before=structuredClone(g);
        const next=stepRoam(g,seat,action,poses,now);
        assert.deepEqual(g,before);
        return next;
    };
    return {
        poses,
        act(seat,a){const next=step(seat,a);assert.ok(next);g=next;return roamView(g,seat);},
        reject(seat,a){assert.equal(step(seat,a),null);},
        tick(ms){now+=ms;return this.act(0,null);},
    };
}
test('a whale invitation shares only the viewing location and visible appearance',()=>{
    assert.equal(whaleCard(),null);
    assert.deepEqual(whaleCard({...card,origin:11,day:20555,via:3,trait:'nest',streak:8}),card);
    const w=fixture();
    const old={id:1,bond:1,seed:0,sky:'glow'};
    for(const change of [{id:18},{id:1.1},{seed:-1},{seed:2**32},{sky:'cloud'},{bond:4},
        {fish:1},{style:'sleep'},{style:'rest'},{id:12},{origin:2},{private:'anything'}]){
        w.reject(0,{type:'whale',card:{...card,...change}});
    }
    assert.equal(whaleCard({...old,fish:true}),null);
    assert.deepEqual(w.act(0,{type:'whale',card:old}).calls[0].whale,old);
});
test('a withdrawn, declined, stale or expired invitation never starts a sighting',()=>{
    const w=fixture();
    const n=w.act(0,call).calls[0].n;
    w.reject(1,stop(n));
    w.reject(1,{type:'call'});
    w.reject(0,call);
    w.act(1,answer(n,false));
    w.reject(1,answer(n));
    const other=w.act(1,call).calls[1].n;
    w.reject(1,stop(n));
    w.act(1,stop(other));
    const fresh=w.act(0,call).calls[0].n;
    w.tick(180001);
    w.reject(1,answer(fresh));
    assert.equal(w.tick(1).whale,undefined);
});
test('both visitors have to be at the same site, independently of guide direction',()=>{
    for(const host of [0,1]){
        const w=fixture(),friend=1-host;
        const n=w.act(host,call).calls[host].n;
        w.poses[friend]=pose(12);
        w.reject(friend,answer(n));
        w.poses[friend]=pose(8);
        assert.equal(w.act(friend,answer(n)).whale.near[host],false);
        w.reject(friend,watch(n));
        w.poses[host]=pose(8);
        assert.deepEqual(w.tick(10).whale.near,[true,true]);
        w.reject(host,{type:'call',id:8});
        assert.deepEqual(w.act(friend,watch(n)).messages.at(-1).en,whaleWords(card,false)[0]);
        w.reject(friend,watch(n));
        w.poses[friend]=null;
        w.reject(host,watch(n));
        assert.equal(w.tick(1).whale.near[friend],false);
        w.poses[friend]=pose(8);
        assert.equal(w.act(host,watch(n)).messages.at(-1).en,'I followed a flying fish!');
        assert.equal(w.tick(2).memories.length,0);
        assert.equal(w.act(friend,stop(n)).whale,undefined);
        w.reject(host,watch(n));
        const newCall=w.act(host,{type:'call',id:8}).calls[host];
        w.reject(host,stop(n));
        assert.ok(w.act(friend,answer(newCall.n)).job);
        w.reject(host,call);
    }
});
test('a sighting is room-local and expires without clearing a new walk or granting a discovery',()=>{
    const w=fixture();
    w.poses[0]=w.poses[1]=pose(8);
    const n=w.act(0,call).calls[0].n;
    assert.equal(w.act(1,answer(n)).whale.seed,card.seed);
    assert.equal(w.tick(180001).whale,undefined);
    assert.equal(w.tick(1).sites[8].phase,'found');
    assert.ok(w.act(1,call).calls[1]);
});
test('room sync keeps the whale out of pose reports, invitation retries and save data',()=>{
    const api=createRoamRooms({rules:{stepRoam,newRoam,roamView},now:()=>5000});
    const a=api.dispatch({type:'create',pose:{...pose(8),card}});
    const b=api.dispatch({type:'join',code:a.code,pose:pose(8)});
    const send=(side,type,extra={})=>api.dispatch({type,token:side.token,...extra});
    const first=send(a,'accept',{code:a.code});
    assert(!JSON.stringify(first).includes('15903'));
    const play=(side,seq,action)=>send(side,'act',{action,seq});
    const req=play(a,1,call).game.calls[0];
    assert.deepEqual(send(b,'sync').game.calls[0].whale,card);
    const seen=play(b,1,answer(req.n)).game;
    assert.deepEqual(seen.whale,send(a,'sync').game.whale);
    assert.deepEqual(seen,play(b,1,answer(req.n)).game);
    assert.equal(seen.plan,null);
    assert.equal(send(a,'leave').game,null);
    assert.equal(send(b,'sync').game,null);
});

test('song invitations project the local singer and landmark without exposing tomorrow’s trail',()=>{
    const song={kind:'hare',variant:0,sky:'glow',phase:'chorus'};
    const local={...song,from:card.id,to:4,day:20019,guest:'turtle',color:2,native:true};
    const art=whaleCard(card,local);
    assert.deepEqual(art,{...card,song});
    for(const phase of ['held','risk'])assert.deepEqual(whaleCard(card,{...local,phase}).song,{...song,phase:'ready'});
    for(const x of [null,0,[],local,{...song,kind:'constructor'},{...song,kind:['hare']},{...song,variant:3},
        {...song,sky:'sunny'},{...song,phase:'risk'},{...song,phase:'late'},{...song,extra:{}}]){
        fixture().reject(0,{type:'whale',card:{...card,song:x}});
    }
    const w=fixture(),host=1,friend=0;
    const n=w.act(host,{type:'whale',card:art}).calls[host].n;
    art.song.kind='fox';
    assert.deepEqual(w.act(friend,answer(n)).whale.song,song);
    w.reject(friend,watch(n));
    w.poses[0]=w.poses[1]=pose(card.id);
    assert.deepEqual(whaleCard(w.tick(1).whale),{...card,song});
    assert.match(w.act(friend,watch(n)).messages.at(-1).en,/singing/);
    assert.equal(w.act(host,watch(n)).messages.at(-1).en,'That bunny by the lamp!');
    assert.equal(w.act(friend,stop(n)).whale,undefined);
    assert.deepEqual(w.tick(200000).memories,[]);
});
test('watching phrases describe the local habitat even where the whale came from different weather',()=>{
    for(const [kind,animal] of Object.entries({hare:'bunny',bird:'bird',turtle:'turtle',fox:'fox'}))
        for(const [sky,place] of Object.entries({flood:'waterwheel',glow:'lamp',gust:'windmill'}))
            for(const phase of ['ready','safe','duet','chorus','miss']){
                const local={kind,variant:1,sky,phase};
                const w=whaleCard(card,local);
                assert.deepEqual(w.song,local);
                assert.deepEqual(whaleCard(w),w);
                assert.equal(whaleWords(w,true)[0],'That '+animal+' by the '+place+'!');
            }
});
