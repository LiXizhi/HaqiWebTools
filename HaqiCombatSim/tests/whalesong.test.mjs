import test from 'node:test';
import assert from 'node:assert/strict';
import {roamPlaces} from '../js/roam_places_core.js';
import {settleWhale,whaleTrail,whaleWays} from '../js/skywhale_core.js';
import {changeSong,songFrame,songAt,songForNextDay} from '../js/whalesong_core.js';
import {wildVisit} from '../js/wildlife_core.js';
import {validateWildlife} from '../js/wildlife_save_core.js';

function move(s,id){
    const {x,y,zone}=roamPlaces[id];
    s.position={x,y};
    s.zone=zone;
}
function settle(seed=1,id=1,type='gust'){
    const record={day:99,type,rare:true,kind:'hare',variant:1,seed:12,stage:3,depth:2};
    const s={seed,revision:8,wildlife:{buddy:'',album:{},sites:{},weather:{miles:410,records:{[id]:record}}}};
    move(s,id);
    const home=whaleTrail(s,100).start;
    assert(settleWhale(s,home,100));
    return s;
}
function shutter(save,cmd,both){
    return changeSong(save,save.wildlife.wake.last,100,cmd,both);
}
function reload(s){
    const copy=JSON.parse(JSON.stringify(s));
    validateWildlife(copy.wildlife);
    return copy;
}
test('the same whale hears today’s actual two visitors and local landmark, across both islands',()=>{
    for(let id=0;id<18;id++)for(const sky of ['glow','gust','flood']){
        const s=settle(77,id,sky),{song}=s.wildlife.wake;
        const a=wildVisit(s,id,100),b=wildVisit(s,song.to,100);
        assert.deepEqual([song.kind,song.variant,song.guest,song.color],[a.kind,a.variant,b.kind,b.variant]);
        assert.notEqual(song.to,id);
        assert.equal(roamPlaces[song.to].zone,s.zone);
        assert.equal(song.sky,sky);
        assert(song.native);
        assert.deepEqual(settle(77,id,sky).wildlife.wake.song,song);
        assert.equal(songForNextDay(s.wildlife.wake),null);
    }
});
test('an unbuilt destination borrows the weather without repairing distant landmarks or filling the book',()=>{
    const s=settle(),original=structuredClone(s.wildlife.weather);
    const {last}=s.wildlife.wake;
    s.wildlife.wake={last}; // legacy migration with no photograph
    reload(s);
    const home={...last,id:3,via:3,bond:2,style:'calm',day:103,streak:2};
    move(s,3);
    assert(settleWhale(s,home,103));
    const {song}=reload(s).wildlife.wake;
    assert.equal(song.native,false);
    assert.equal(song.sky,last.sky);
    assert(![last.id,home.id].includes(song.to));
    assert.deepEqual(s.wildlife.weather,original);
    assert.deepEqual(s.wildlife.album,{});
});
test('no click from an old clue, the wrong bank, another island or the next day can spend a photo',()=>{
    const s=settle(),{song,last}=s.wildlife.wake;
    const rev=s.revision;
    assert(!shutter(s,'snap',true));
    assert(!shutter(s,'risk'));
    assert(!changeSong(s,{...last,seed:last.seed+1},100,'hush'));
    assert(!changeSong(s,last,101,'hush'));
    move(s,song.to);
    assert(!shutter(s,'hush'));
    s.zone='town';
    assert(!shutter(s,'snap',true));
    move(s,song.to);
    s.position.x+=87;
    assert(!shutter(s,'snap',true));
    assert.equal(s.revision,rev);
    assert.equal(song.phase,'ready');
});
test('a local song, a double exposure and a trio bloom in different places and survive a second settlement',()=>{
    for(const outcome of ['safe','duet','chorus','miss']){
        let s=settle();
        const {from,to}=s.wildlife.wake.song;
        if(outcome==='safe')assert(shutter(s,'hush'));
        else{
            move(s,to);
            assert(!shutter(s,'snap',false)); // free rehearsal
            assert(shutter(s,'snap',true));
            s=reload(s);
            assert(!shutter(s,'snap',true));
            assert(!shutter(s,'hush'));
            if(outcome==='duet')assert(shutter(s,'pair'));
            else{
                assert(shutter(s,'risk'));
                s=reload(s);
                assert(!shutter(s,'pair'));
                assert(shutter(s,'snap',outcome==='chorus'));
            }
        }
        s=reload(s);
        const old=s.wildlife.wake,rev=s.revision;
        assert.equal(old.song.phase,outcome);
        for(const cmd of ['risk','pair','hush','snap'])assert(!shutter(s,cmd,true));
        assert.equal(s.revision,rev);
        const near=['safe','chorus'].includes(outcome),far=['duet','chorus'].includes(outcome);
        assert(!songAt(old,from,100)&&!songAt(old,to,100));
        for(const d of [101,120]){
            assert.equal(!!songAt(old,from,d),near);
            assert.equal(!!songAt(old,to,d),far);
            const next=whaleTrail(s,d);
            if(far)for(const way of whaleWays(s,next,next.start))assert.equal(way.fish,to);
        }
        const next=whaleTrail(s,101).start;
        move(s,next.id);
        assert(settleWhale(s,next,101));
        const today=reload(s).wildlife.wake;
        assert.equal(!!songAt(today,from,101),near);
        assert.equal(!!songAt(today,to,101),far);
        assert(!songAt(today,to,102)&&!songAt(today,from,102));
        assert.notEqual(today.song.to,to);
        assert(!changeSong(s,old.last,100,'hush'));
    }
});
test('a held photograph and pending risk resume that day without granting tomorrow’s reward',()=>{
    const s=settle(),{to}=s.wildlife.wake.song;
    move(s,to);
    for(const key of ['snap','risk']){
        assert(shutter(s,key,true));
        const wake=reload(s).wildlife.wake;
        assert.equal(songForNextDay(wake),null);
        assert.equal(songAt(wake,to,101),null);
    }
});
test('wildlife save rejects invalid places, visitor identities, phases and impossible echoes',()=>{
    const s=settle(),{song}=s.wildlife.wake;
    for(const patch of [{from:10},{to:12},{to:song.from},{day:99},{color:3},{guest:'whale'},
        {phase:'wanted'},{variant:-1},{kind:'mouse'},{native:0},{extra:'text'},{sky:'rain'}]){
        const copy=structuredClone(s);
        Object.assign(copy.wildlife.wake.song,patch);
        assert.throws(()=>reload(copy),/云鲸/);
    }
    for(const echo of [song,{...song,phase:'duet'},{...song,day:90,phase:'miss'}]){
        s.wildlife.wake.echo=echo;
        assert.throws(()=>reload(s),/云鲸/);
    }
});
test('the fast third shot narrows the window, a slow current widens it, and reduced motion keeps both playable',()=>{
    for(const kind of ['hare','fox','bird','turtle']){
        function frames(sky,phase){
            const s={sky,phase,kind};
            const samples=Array.from({length:2000},(_,i)=>songFrame(s,i*10));
            assert(samples.some(frame=>!frame.hit));
            assert(samples.some(frame=>frame.hit));
            assert(songFrame(s,999999,true).hit);
            assert.equal(songFrame(s,0,true).risk,phase==='risk');
            return samples.filter(frame=>frame.hit).length;
        }
        assert(frames('gust','risk')<frames('gust','ready'));
        assert(frames('gust','risk')<frames('flood','risk'));
    }
});
