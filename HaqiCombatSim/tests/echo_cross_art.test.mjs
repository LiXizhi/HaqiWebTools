import assert from 'node:assert/strict';
import test from 'node:test';
import {drawEchoSpring} from '../js/adventure/renderer/echo_spring_art.js';
import {crossKeys} from '../js/echo_cross_core.js';

const sites=['spring','fireflies','bells'].map((id,i)=>({id,x:400+i*600,y:700}));
const pairs=crossKeys.map(key=>({
    key,roots:key.replace(/[A-Z]/,char=>' '+char.toLowerCase()).split(' '),mark:0,arrives:0
}));

// Use the map entry point, including the real little visitors, both echo
// medals and the transforms inherited from camp. Record every visible path.
function picture(cross,stage,extra={},age=3500,reduced=false) {
    const history=[],stack=[];
    const initial={globalAlpha:1};
    let state={...initial};
    const c=new Proxy({},{
        set(_,key,value) {
            state[key]=value;
            history.push([key,typeof value==='object'?'gradient':value]);
            return true;
        },
        get(_,key) {
            if(Object.hasOwn(state,key))return state[key];
            return (...args)=>{
                if(key==='save')stack.push({...state});
                if(key==='restore') {
                    assert.ok(stack.length);
                    state=stack.pop();
                }
                if(key==='ellipse')assert.ok(args[2]>0&&args[3]>0);
                if(key==='scale')assert.ok(args[0]*args[1]);
                for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n));
                history.push([key,...args]);
                if(key.endsWith('Gradient'))return {addColorStop:(...stop)=>history.push(['color',...stop])};
            };
        }
    });
    drawEchoSpring(c,sites,Object.freeze({phase:'answerCross',beat:'answerCross',since:55,
        stage,cross:Object.freeze(cross),...extra}),55+age,reduced);
    assert.equal(stack.length,0);
    assert.deepEqual(state,initial);
    return JSON.stringify(history);
}

test('one partner can uncover a familiar object without identifying the hidden one',()=>{
    const sealed=new Set(),known=new Map();
    for(const cross of pairs) {
        sealed.add(picture(cross,'peek',{seen:[false,false]}));
        for(const i of [0,1]) {
            const seen=[!i,!!i],name=i+cross.roots[i];
            const one=picture(cross,'peek',{seen});
            if(known.has(name))assert.ok(known.get(name)===one);
            else known.set(name,one);
            assert.ok(!sealed.has(one));
        }
    }
    assert.equal(sealed.size,1);
    assert.equal(new Set(known.values()).size,8);
});

test('legacy clues no longer expose a color code and hearts still follow individual guesses',()=>{
    for(const cross of pairs) {
        const count=hints=>{
            const frames=new Set();
            for(const mark of [0,1])for(const arrives of [0,1])
                frames.add(picture({...cross,mark,arrives},'guess',{hints}));
            return frames.size;
        };
        assert.equal(count([false,false]),1);
        assert.equal(count([true,false]),1);
        assert.equal(count([false,true]),1);
        assert.equal(count([true,true]),1);
        const guess=(mark,arrives,hints)=>picture({...cross,mark,arrives},'guess',{hints});
        assert.ok(guess(0,0,[true,false])===guess(0,1,[true,false]));
        assert.ok(guess(1,1,[false,true])===guess(0,0,[false,true]));
        for(const [stage,field] of [['guess','guesses'],['help','votes']]) {
            const frames=[[0,1],[1,0],[1,1],[0,0],[null,null]].map(choice=>picture(cross,stage,{[field]:choice}));
            assert.equal(new Set(frames).size,5);
        }
    }
});

test('all twelve meetings animate both possible arrivals and both priorities',()=>{
    const starts=new Set(),firsts=new Set(),completed=new Set();
    for(const cross of pairs) {
        for(const n of [0,1]) {
            const story={...cross,arrives:n};
            starts.add(picture(story,'open'));
            const won=picture(story,'won',{first:n});
            firsts.add(won);
            assert.ok(won===picture(story,'return',{first:n}));
            for(const stage of ['open','won','both']) {
                const props={first:n};
                const end=picture(story,stage,props);
                const limit=stage==='open'?2100:1650;
                assert.ok(end===picture(story,stage,props,limit));
                assert.ok(end===picture(story,stage,props,0,true));
                const frames=[0,200,600,980,1310].map(ms=>picture(story,stage,props,ms));
                assert.ok(new Set(frames).size>=4);
            }
            const both=picture(story,'both',{first:n});
            assert.ok(both!==won);
            completed.add(both);
        }
    }
    assert.equal(starts.size,24);
    assert.equal(firsts.size,24);
    assert.equal(completed.size,12);
});

test('the last pass and both keepsakes survive reduced motion in all twelve landscapes',()=>{
    const rest={distance:3,delay:2,boost:0};
    const pause={distance:3,delay:1,boost:0};
    const why=[{pick:1,kind:'chance'},{pick:0,kind:'B'}];
    for(const pair of pairs)for(const starter of [0,1]) {
        const story={...pair,starter,pace:[rest,rest],arrives:1-starter};
        const one=picture(story,'guess',{hints:[true,false]});
        const other={...story,arrives:starter,pace:[rest,pause]};
        assert.ok(one===picture(other,'guess',{hints:[true,false]}));
        const end=picture(story,'open',{},3360);
        assert.ok(end===picture(story,'open',{},0,true));
        assert.ok(end!==picture(other,'open',{},0,true));
        const numbers=JSON.parse(end).filter(([k])=>k==='fillText').map(([,value])=>value);
        assert.deepEqual(numbers,['10']);
        const saved={...pair,why},props={first:starter};
        const thanks=picture(saved,'both',props,1650);
        assert.ok(thanks!==picture(pair,'both',props,0,true));
        assert.ok(thanks===picture(saved,'both',props,0,true));
    }
});

test('only the reveal replays the shared memory, handoff and unknown pairs stay covered',()=>{
    const moments=[{type:'rescue',key:'one'},{type:'rescue',key:'two'},
        ...['tap','blow','splash'].map(detail=>({type:'friend',key:'fox',detail})),
        {type:'toy',key:'boat'},{type:'bloom',key:'lily',detail:3}];
    const original=pairs[0];
    const plain=picture(original,'peek',{seen:[true,false]});
    const frames=new Set([picture(original,'open')]);
    for(const moment of moments) {
        const cross={...original,thread:{moment}};
        assert.ok(plain===picture(cross,'peek',{seen:[true,false]}));
        frames.add(picture(cross,'open'));
    }
    assert.equal(frames.size,moments.length+1);
    const hidden=picture({...original,key:'constructor'},'guess');
    assert.ok(hidden===picture({...original,roots:['path','boat']},'guess'));
    assert.ok(hidden===picture({...original,roots:['constructor','boat']},'guess'));
    assert.ok(picture(pairs[0],'guess',{hand:true})===picture(pairs[5],'guess',{hand:true}));
});

test('the shared map shows no secret during pocket selection, conversation, guesses or the ordinary relay',()=>{
    const pace=[{distance:2,delay:0,boost:1},{distance:1,delay:1,boost:0}];
    const opts={hints:[true,true],shared:[true,true]};
    for(const p of pairs) {
        const game={...p,pace,starter:0};
        const left={...game,arrives:0,leaf:{scout:0,story:1,bag:0}};
        const right={...game,arrives:1,leaf:{scout:1,story:11,bag:1}};
        for(const stage of ['leaf','exchange','guess']) {
            const plain=picture(game,stage,opts);
            assert.ok(picture(left,stage,opts)===plain);
            assert.ok(picture(right,stage,opts)===plain);
        }
        const starts=cross=>picture(cross,'open',opts,1150);
        assert.ok(starts(left)===starts(right));
        const end=cross=>picture(cross,'open',opts,2860);
        assert.ok(end(left)!==end(right));
        for(const cross of [left,right]) {
            const last=end(cross);
            assert.ok(last===picture(cross,'open',opts,0,true));
            assert.ok(last===picture(cross,'open',opts,9200));
            const calls=JSON.parse(last);
            assert.deepEqual(calls.filter(([k])=>k==='fillText').map(([,n])=>n),['3']);
            assert.ok(calls.some(([k,x,y])=>k==='translate'&&y===-52&&x===(cross.arrives?65:-65)));
            assert.equal(new Set([1350,1750,2050,2370,2680,2860].map(ms=>
                picture(cross,'open',opts,ms))).size,6);
        }
    }
});

test('on a fixed route and fixed basket the twelve mouse stories each leave their own final detail',()=>{
    const route={distance:1,delay:0,boost:0};
    const game={...pairs[3],pace:[route,route],starter:1};
    const endings=new Set();
    for(let story=0;story<12;story++) {
        const cross={...game,arrives:Number(story>=6),leaf:{story,bag:0,scout:0}};
        const end=picture(cross,'open',{},2560);
        assert.ok(end===picture(cross,'open',{},0,true));
        endings.add(end);
    }
    assert.equal(endings.size,12);
});

test('the two heart seals show readiness and the writer’s reveal, never a guess or its correctness',()=>{
    const cross=pairs[3];
    const sealed=(picks,seen=[false,false],cards=[['a','b'],['a','b']])=>
        picture(cross,'return',{first:0,heart:{cards,picks},seen});
    const empty=sealed([null,null]),one=sealed([0,null]),two=sealed([1,0]);
    const left=sealed([0,1],[true,false]),right=sealed([0,1],[false,true]);
    const opened=sealed([0,1],[true,true]);
    assert.equal(new Set([empty,one,two,left,right,opened]).size,6);
    assert.ok(one===sealed([1,null]));
    assert.ok(two===sealed([0,1],[false,false],[['b','a'],['c','d']]));
    assert.ok(opened===sealed([1,0],[true,true]));
    assert.ok(empty!==sealed([null,null],[false,false],[['a','b'],[]]));
});

test('only the public scout role moves the paw and ear before the pair follows the tracks',()=>{
    const game=pairs[4];
    for(const stage of ['trail','listen']) {
        const roles=new Set();
        for(const scout of [0,1]) {
            const plain=picture({...game,leaf:{scout}},stage);
            roles.add(plain);
            for(const spot of [0,1,2])for(const sound of [0,1,2]) {
                const care={spot,sound,friend:(spot+sound)%3,want:spot,plan:0};
                const leaf={scout,story:3*spot,bag:sound};
                const trail={signs:[spot,sound],ideas:[sound,spot],told:[false,false]};
                assert.ok(picture({...game,care,leaf,arrives:sound%2},stage,{trail})===plain);
            }
        }
        assert.equal(roles.size,2);
    }
});

test('the reveal puts together both signs, the recipient and the actual request',()=>{
    const game=pairs[0],seen=new Set();
    for(const spot of [0,1,2])for(const sound of [0,1,2])for(const friend of [0,1,2]) {
        const care={spot,sound,friend,want:0,plan:null};
        const cross={...game,care};
        const still=picture(cross,'care');
        assert.ok(still===picture(cross,'care',{},0,true));
        assert.ok(still!==picture(cross,'care',{},530));
        seen.add(still);
    }
    assert.equal(seen.size,27);
    const needs=[0,1,2,3].map(want=>picture({...game,care:{friend:1,want}},'care'));
    assert.equal(new Set(needs).size,4);
});

test('each visitor receives both forms of help but only the joint reunion unwraps the eight surprises',()=>{
    const hop={distance:1,boost:0,delay:0};
    const game={...pairs[1],starter:1,pace:[hop,hop],why:[{pick:1,kind:'chance'},{pick:0,kind:'B'}]};
    const props={first:1,heart:{cards:[['a','b'],['a','b']],picks:[0,null]},seen:[false,false]};
    const opening=new Set(),returns=new Set(),unwrapped=new Set();
    for(const friend of [0,1,2])for(const want of [0,1,2,3])for(const plan of [0,1]) {
        const care={friend,want,plan,spot:want%3,sound:plan,story:0};
        const cross={...game,care};
        const active={...cross,leaf:{want,story:0,bag:0,scout:1},arrives:Number(want>=2)};
        const receive=picture(active,'open');
        assert.ok(receive===picture(active,'open',{},0,true));
        const calls=JSON.parse(receive);
        assert.deepEqual(calls.filter(([k])=>k==='fillText').map(([,value])=>value),['2']);
        assert.ok(calls.some(([k,x,y])=>k==='translate'&&y===-52&&x===(active.arrives?65:-65)));
        opening.add(receive);
        returns.add(picture(cross,'return',props));
        const opened=picture(cross,'both',props);
        assert.ok(opened===picture(cross,'both',props,0,true));
        assert.ok(opened!==picture(cross,'both',props,940));
        unwrapped.add(opened);
    }
    assert.equal(opening.size,24);
    assert.equal(returns.size,3);
    assert.equal(unwrapped.size,24);
    const original=picture(game,'both',props);
    for(const care of [{},{friend:3,plan:0,want:0},{friend:0,want:0,plan:null},{friend:2,want:4,plan:1}]) {
        assert.ok(original===picture({...game,care},'both',props));
    }
});
