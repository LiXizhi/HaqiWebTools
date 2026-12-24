import test from 'node:test';
import assert from 'node:assert/strict';
import { drawEchoSpring } from '../js/adventure/renderer/echo_spring_art.js';
import { ECHO_TIMES } from '../js/echo_spring_core.js';
import { wishScenes, wishStep } from '../js/echo_wish_core.js';

const sites=['spring','bells','fireflies'].map((id,i)=>({id,x:200+i*200,y:650}));
const secret={place:'bells',key:'frog'}, puzzle={tool:'tape',object:'boat'};
const project={power:'glow',target:'egg'};
const start=weather=>({project,weather,finder:0,puzzle,secret});
const plans=['wind','glow'].flatMap(power=>['bud','egg'].map(target=>({power,target})));

// Keep the two visible windows separate from the visitor and the returning
// child's gift. A repeated player vote should change the markers only.
function render(beat,props,age=20000,reduced=false) {
    const ops=[], frames=[], windows=[];
    let style={globalAlpha:1,x:0,scaleX:1};
    const c=new Proxy({},{
        set(_,k,v) {
            style[k]=v;
            ops.push([k,v]);
            return true;
        },
        get(_,k) {
            if (Object.hasOwn(style,k)) return style[k];
            return (...args)=>{
                for (const n of args) if (typeof n==='number') assert.ok(Number.isFinite(n),k);
                if (k==='save') frames.push({...style});
                if (k==='restore') style=frames.pop();
                if (k==='translate') style.x+=args[0]*style.scaleX;
                if (k==='scale') style.scaleX*=args[0];
                if (k==='clip') {
                    const detail=[];
                    windows.push({side:Number(style.x>sites[1].x),size:style.scaleX,detail});
                    style.detail=detail;
                }
                if (k==='ellipse') assert.ok(args[2]>0 && args[3]>0);
                if (k==='createRadialGradient') assert.ok(args[5]>0);
                style.detail?.push(k);
                ops.push([k,...args]);
                if (k.endsWith('Gradient')) return {addColorStop:(...s)=>ops.push(s)};
            };
        }
    });
    const state=Object.assign(Object.create(props),{beat,since:123});
    drawEchoSpring(c,sites,Object.freeze(state),123+age,reduced);
    assert.deepEqual(style,{globalAlpha:1,x:0,scaleX:1});
    assert.equal(frames.length,0);
    return {ops:JSON.stringify(ops),windows};
}

test('the two choices wait for discussion, reflect individual votes and clear on revision',()=>{
    const poses=new Set();
    for (const weather of wishScenes) {
        const build=start(weather);
        assert.equal(render('answerBuild',build).windows.length,0);
        const pair=wishStep(build,0,'discussWish');
        for (const a of [null,0,1]) for (const b of [null,0,1]) {
            const left=a===null?pair:wishStep(pair,0,'prefer-'+a);
            const state=b===null?left:wishStep(left,1,'prefer-'+b);
            const {ops,windows}=render('answerBuild',state);
            poses.add(ops);
            assert.deepEqual(windows.map(w=>w.side),[0,1]);
            assert.ok(render('answerBuild',state,0,true).ops===ops);
            assert.equal(render('answerBuild',wishStep(state,1,'reviseHelp')).windows.length,0);
        }
    }
    assert.equal(poses.size,9*wishScenes.length);
});

test('the newborn acts on the chosen side and the returning child completes the other picture',()=>{
    const endings=new Set(), returns=new Set(), pictures=new Set();
    for (const scene of wishScenes) for (const first of [0,1]) for (const plan of plans) {
        const project={...plan,scene,first}, previous={...secret,...puzzle,...project,leader:0};
        const props={secret,puzzle,project,previous,finder:0};
        const birth=render('answerHelped',props), gift=render('answerThanks',props);
        const reunion=render('answerReunion',props);
        assert.equal(birth.windows.length,2);
        assert.ok(birth.windows[first].size>birth.windows[1-first].size);
        for (const v of [reunion,gift]) assert.deepEqual(v.windows.map(w=>w.side),[1-first]);
        assert.notDeepEqual(reunion.windows[0].detail,gift.windows[0].detail);
        const reverse=render('answerHelped',{...props,project:{...project,first:1-first}});
        assert.deepEqual(gift.windows[0].detail,reverse.windows[1-first].detail);
        pictures.add(gift.windows[0].detail.join('/'));
        endings.add(birth.ops);
        returns.add(gift.ops);
    }
    const count=wishScenes.length*2;
    assert.equal(endings.size,count*plans.length);
    assert.equal(returns.size,count*plans.length);
    assert.equal(pictures.size,count);
});

test('the last action is visible in reduced motion and freezes at the end of the scene',()=>{
    for (const scene of wishScenes) for (const first of [0,1]) {
        const row={...project,scene,first};
        const props={secret,puzzle,project:row,previous:{...secret,...puzzle,...row,leader:0}};
        for (const [beat,limit] of [['answerHelped',ECHO_TIMES.answerHelped],['answerThanks',ECHO_TIMES.answerThanks]]) {
            const end=render(beat,props,limit);
            assert.ok(render(beat,props,0,true).ops===end.ops);
            assert.ok(render(beat,props,limit+10000).ops===end.ops);
            const fresh=render(beat,props,limit-2400);
            const selected=beat==='answerThanks'?0:first;
            assert.notDeepEqual(fresh.windows[selected].detail,end.windows[selected].detail);
            const motion=[2100,1700,1100,850,660].map(t=>render(beat,props,limit-t).ops);
            assert.equal(new Set(motion).size,motion.length);
        }
    }
});

test('legacy memories still meet their child without inventing a deferred wish',()=>{
    for (const fields of [{},{scene:'constructor',first:0},{scene:'fog'},{scene:'heat',first:7}]) {
        const previous={...project,...secret,...puzzle,leader:1,...fields};
        for (const beat of ['answerReunion','answerThanks']) {
            const props={previous,secret,get project(){throw Error('accessed the current plan');}};
            assert.equal(render(beat,props).windows.length,0);
        }
    }
});
