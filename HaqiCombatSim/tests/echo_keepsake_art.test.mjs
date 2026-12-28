import assert from 'node:assert/strict';
import test from 'node:test';
import {drawEchoSpring} from '../js/adventure/renderer/echo_spring_art.js';
import {ECHO_TIMES} from '../js/echo_spring_core.js';

const stories=['path','kitten','bunny','boat','plant','bird'];
const weather=['fog','rain','heat'];
const scenes=stories.map((echo,i)=>({echo,scene:weather[Math.floor(i/2)]}));
const places=['spring','fireflies','bells'];
const sites=places.map((id,i)=>({id,x:200+300*i,y:800}));
const frameFor=(story,first,place='spring')=>{
    const puzzle={tool:'ribbon',object:'kite'},secret={key:'frog',place};
    const project=Object.freeze({power:'glow',target:'egg',...story,first});
    return {secret,puzzle,project,previous:Object.freeze({...project,...secret,...puzzle,leader:0}),finder:0};
};

// Track each picture inside its own clip. Comparing only these paths avoids
// counting a moving light, growing rim or different child as a new ending.
function render(props,beat,age=20000,reduced=false) {
    const stack=[],windows=[],all=[];
    let state={globalAlpha:1,x:0,y:0,sx:1,sy:1},medal,clue;
    const trace=op=>{
        all.push(op);
        state.ops?.push(op);
    };
    const c=new Proxy({},{
        set(_,key,value) {
            state[key]=value;
            trace([key,typeof value==='object'?'gradient':value]);
            return true;
        },
        get(_,key) {
            if (Object.hasOwn(state,key)) return state[key];
            return (...args)=>{
                for (const n of args) if (typeof n==='number') assert.ok(Number.isFinite(n),key);
                if (key==='save') {
                    // Inside each window the last independent layer is the
                    // wish itself. Omit the drifting rain and clouds behind it.
                    if (state.clipDepth===stack.length) state.ops.length=0;
                    stack.push({...state});
                }
                if (key==='restore') state=stack.pop();
                if (key==='translate') {
                    state.x+=args[0]*state.sx;
                    state.y+=args[1]*state.sy;
                }
                if (key==='scale') {
                    state.sx*=args[0];
                    state.sy*=args[1];
                }
                if (key==='ellipse') {
                    const [x,y,rx,ry]=args;
                    assert.ok(rx>0 && ry>0);
                    // The circular rims are drawn before rotating their contents.
                    if (!x && !y && rx===ry && (rx===26 || rx===39)) {
                        const rim={x:state.x,y:state.y,r:(rx+state.lineWidth/2)*state.sx,ops:[]};
                        if (rx===26) {
                            medal=rim;
                            state.ops=medal.ops;
                        } else windows.push(rim);
                    }
                }
                if (key==='clip') {
                    state.clipDepth=stack.length;
                    if (!windows.length) clue={x:state.x,ops:[]};
                    state.ops=(windows.at(-1)||clue).ops;
                }
                trace([key,...args]);
                if (key.endsWith('Gradient')) return {addColorStop:(...args)=>trace(['color',...args])};
            };
        }
    });
    drawEchoSpring(c,sites,Object.freeze({...props,beat,since:42}),age+42,reduced);
    assert.equal(stack.length,0);
    assert.deepEqual(state,{globalAlpha:1,x:0,y:0,sx:1,sy:1});
    for (const rim of windows) if (medal) {
        const gap=Math.hypot(medal.x-rim.x,medal.y-rim.y)-medal.r-rim.r;
        assert.ok(gap>0,'the old memory must not cover either decision');
    }
    return {windows,medal,clue,all:JSON.stringify(all)};
}

test('the first look discloses only its own picture, on the actual player side',()=>{
    const sealed=[new Set(),new Set()],clues=new Set();
    for (const {scene,echo} of scenes) for (const finder of [0,1]) {
        const base={...frameFor({},null),project:{power:null,target:null},finder,weather:scene,echo};
        const look=flags=>render({...base,...flags},'answerBuild');
        sealed[finder].add(look({}).all);
        const past=look({seenThen:true}),now=look({seenNow:true});
        assert.equal(past.clue,undefined);
        assert.equal(now.medal,undefined);
        assert.equal(past.medal.x>sites[0].x,!!finder);
        assert.equal(now.clue.x>sites[0].x,!finder);
        const both=look({seenThen:true,seenNow:true});
        assert.deepEqual(past.medal,both.medal);
        assert.deepEqual(now.clue,both.clue);
        assert.equal(both.windows.length,0);
        clues.add(JSON.stringify(now.clue.ops));
    }
    assert.deepEqual(sealed.map(side=>side.size),[1,1]);
    assert.equal(clues.size,6);
});

test('the child invited from an earlier page joins instead of the most recent one',()=>{
    const original=frameFor(scenes[0],1);
    const helper=Object.freeze({...original.previous,power:'wind',target:'bud'});
    const renderWith=fields=>render({...original,...fields},'answerBuild').all;
    assert.equal(renderWith({helper}),renderWith({}));
    const invited=renderWith({brought:true,helper});
    assert.notEqual(invited,renderWith({brought:true}));
    assert.equal(invited,renderWith({brought:true,previous:helper}));
});

test('each earlier decision has its own keepsake and two distinguishable requests even before voting',()=>{
    const old=new Set(), newPictures=new Set();
    for (const story of scenes) {
        const props=frameFor(story,null);
        const view=render({...props,votes:[null,null]},'answerBuild');
        assert.equal(view.windows.length,2);
        old.add(JSON.stringify(view.medal.ops));
        for (const w of view.windows) newPictures.add(JSON.stringify(w.ops));
        const split=render({...props,votes:[1,0]},'answerBuild');
        assert.notEqual(view.all,split.all);
        assert.deepEqual(view.medal,split.medal);
        assert.deepEqual(view.windows,split.windows);
    }
    assert.equal(old.size,6);
    assert.equal(newPictures.size,12);
});

test('all twelve new endings animate, remain in reduced motion and can be deferred to a reunion',()=>{
    const pictures=new Set();
    for (const story of scenes) for (const first of [0,1]) {
        const now=frameFor(story,first),later=frameFor(story,1-first);
        const choice=render(now,'answerHelped');
        const gift=render(later,'answerThanks');
        assert.equal(gift.windows.length,1);
        assert.equal(gift.windows[0].x>sites[0].x,!!first);
        const final=choice.windows[first].ops;
        pictures.add(JSON.stringify(final));
        assert.deepEqual(final,gift.windows[0].ops);
        assert.notDeepEqual(final,render(later,'answerReunion').windows[0].ops);
        for (const [props,beat,idx] of [[now,'answerHelped',first],[later,'answerThanks',0]]) {
            const limit=ECHO_TIMES[beat];
            const end=render(props,beat,limit);
            assert.equal(render(props,beat,0,true).all,end.all);
            assert.equal(render(props,beat,limit+10000).all,end.all);
            const poses=[2400,1180,845,550,0].map(dt=>JSON.stringify(render(props,beat,limit-dt).windows[idx].ops));
            assert.ok(new Set(poses).size>=3,story.echo+' '+idx);
        }
    }
    assert.equal(pictures.size,12);
});

test('the pendant stays clear as either window expands at all three landmarks',()=>{
    for (const place of places) for (const first of [0,1]) {
        const props=frameFor(scenes[0],first,place);
        for (const [beat,start] of [['answerHelped',4180],['answerThanks',3130]]) {
            for (let t=0;t<=900;t+=50) assert.ok(render(props,beat,start+t).medal);
        }
    }
});

test('old saves and unexpected or mismatched echoes do not disclose a different story',()=>{
    for (const scene of weather) {
        const plain=frameFor({scene},0);
        for (const beat of ['answerBuild','answerHelped','answerReunion','answerThanks']) {
            const original=render(plain,beat);
            assert.equal(original.medal,undefined);
            for (const echo of ['__proto__','constructor',[],null,scenes.find(s=>s.scene!==scene).echo]) {
                assert.equal(render(frameFor({scene,echo},0),beat).all,original.all);
            }
        }
    }
    const props=frameFor(scenes[0],0);
    assert.equal(render({...props,hand:true},'answerBuild').medal,undefined);
    assert.equal(render({...props,project:{echo:'path',power:'glow'}},'answerBuild').medal,undefined);
});
