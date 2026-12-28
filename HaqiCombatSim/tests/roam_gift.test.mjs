import test from 'node:test';
import assert from 'node:assert/strict';
import {giftName,inWords,gifts,ways,startGiftTrail,giftView,privateSign,guests,giftMovement,askFriend} from '../js/roam_gift_core.js';

function sample(seed=143){
    return {seed,day:920,kind:'duck',opened:[true,true],found:[false,false],ways:['light','sail'],
        seals:[{id:1,kind:'star',text:'What about this feather?',gift:'feather'},
            {id:0,kind:'boat',text:'A shell from our walk.',gift:'shell'}],
        answers:['Call it “Moon Bay”','Save me a seat!']};
}
const trail=(r,gift=r.seals[1].gift,way=r.ways[0])=>startGiftTrail(r,{n:23,from:0,id:2,gift,way});

test('words suggest visible editable chips and only a short quoted name is reused',()=>{
    assert.equal(inWords('a seashell from yesterday'),'shell');
    assert.equal(inWords('We need some stardust.'),'');
    assert.equal(inWords('I love the light',false),'');
    assert.equal(inWords('窗外的星星'),'star');
    assert.equal(inWords('I hear an echo.',true),'listen');
    assert.equal(inWords('Let’s sail home.',true),'sail');
    assert.equal(inWords('a LIGHT in the dark',true),'light');
    assert.equal(giftName('Call it “月亮湾”'),'月亮湾');
    assert.equal(giftName('“'+'y'.repeat(19)+'”'),'');
    assert.equal(giftName('I love you, too.'),'');
    assert.equal(trail(sample()).nickname,'Moon Bay');
    assert.match(askFriend(trail(sample()),1)[0],/Moon Bay/);
    assert.match(askFriend(trail(sample()),0)[0],/shell/);
    assert.deepEqual(Object.keys(ways).map(giftMovement),['center','b','a']);
});

test('the public reminder from a previous visit cannot rule out either option',()=>{
    for(const kind of Object.keys(guests)){
        const all=new Set();
        for(let seed=0;seed<360;seed++){
            const r={...sample(seed),kept:{kind,way:'light'}};
            const t=trail(r);
            all.add(t.kind);
            for(const seat of [0,1]){
                const {options}=privateSign(t,seat);
                assert.equal(options.length,2);
                assert.ok(!options.includes(kind)&&options.includes(t.kind));
            }
        }
        assert.equal(all.size,5);
    }
});
test('holding place, date and seed fixed, changing any one matched gift or answer changes the discovery',()=>{
    for(const kept of [null,{kind:'firefly',way:'sail'}]){
        const r={...sample(),kept},k=trail(r).kind;
        const alternatives=Object.keys(gifts);
        const actions=Object.keys(ways);
        assert.equal(new Set(alternatives.map(g=>trail(r,g).kind)).size,4);
        assert.equal(new Set(actions.map(w=>trail(r,'shell',w).kind)).size,3);
        assert.equal(new Set(alternatives.map(g=>trail({...r,seals:[{...r.seals[0],gift:g},r.seals[1]]}).kind)).size,4);
        assert.equal(new Set(actions.map(w=>trail({...r,ways:['light',w]}).kind)).size,3);
        assert.equal(k,trail({...r,answers:['different','words']}).kind);
        if(kept)assert.notEqual(k,kept.kind);
    }
});
test('identical correspondence can meet all six visitors. Each side alone sees two plausible answers',()=>{
    const all=new Set(),ambiguous=new Map();
    for(let i=1;i<=1800;i++){
        const r=sample(i),route=r.route=trail(r);
        assert.deepEqual(trail(r),route);
        all.add(route.kind);
        const signs=[0,1].map(seat=>privateSign(route,seat));
        for(const sign of signs){
            assert.equal(sign.options.length,2);
            if(!ambiguous.has(sign.en))ambiguous.set(sign.en,new Set());
            ambiguous.get(sign.en).add(route.kind);
        }
        assert.deepEqual(signs[0].options.filter(k=>signs[1].options.includes(k)),[route.kind]);
    }
    assert.equal(all.size,Object.keys(guests).length);
    assert.equal(ambiguous.size,12);
    for(const options of ambiguous.values())assert.equal(options.size,2);
});
test('unrevealed side sees its own prediction only, including while the other side is already there',()=>{
    const r=sample();
    r.route=trail(r);
    r.found[1]=true;
    r.guesses=[privateSign(r.route,0).options[0],privateSign(r.route,1).options[0]];
    const a=giftView(r,0),b=giftView(r,1);
    assert.equal(a.visitor,undefined);
    assert.equal(a.route.kind,undefined);
    assert.equal(a.route.signs,undefined);
    assert.deepEqual(a.guesses,[r.guesses[0],null]);
    assert.deepEqual(b.guesses,r.guesses);
    assert.equal(b.visitor,r.route.kind);
});

