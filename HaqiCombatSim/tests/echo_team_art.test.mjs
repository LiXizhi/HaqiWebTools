import test from 'node:test';
import assert from 'node:assert/strict';
import {drawEchoSpring} from '../js/adventure/renderer/echo_spring_art.js';
import {echoBeat, ECHO_TIMES} from '../js/echo_spring_core.js';
import {animals, tools, objects} from '../js/echo_clue_core.js';

const sites = ['spring','bells','fireflies'].map((id,i)=>({id,x:200+320*i,y:800}));
const projects = ['egg','bud'].flatMap(target=>['glow','wind'].map(power=>Object.freeze({target,power})));
const secret = Object.freeze({key:'snail',place:'spring'});
const puzzle = Object.freeze({tool:'ribbon',object:'boat'});
const base = {secret,puzzle,finder:0,project:projects[0]};
const memory = project=>Object.freeze({...project,...secret,...puzzle,leader:0});
const hidden = new Proxy({}, {get(_,k){throw Error('private field '+String(k));}});
const beats = ['answerBuild','answerHelped','answerReunion','answerThanks'];

// Record the public map pass, so a missing scene projection, an empty
// reduced-motion end pose or a transform leaked to the map all fail here.
function frame(phase,props={},age=20000,reduced=false) {
    const ops = [], stack = [];
    let style = {globalAlpha:1};
    const c = new Proxy({}, {
        set(_,k,v) { style[k]=v; ops.push([k,v]); return true; },
        get(_,k) {
            if (Object.hasOwn(style,k)) return style[k];
            return (...args)=>{
                if (k==='save') stack.push({...style});
                if (k==='restore') style=stack.pop();
                for (const v of args) if (typeof v==='number') assert.ok(Number.isFinite(v),k);
                if (k==='ellipse') assert.ok(args[2]>0 && args[3]>0);
                if (k==='createRadialGradient') assert.ok(args[5]>0);
                ops.push([k,...args]);
                if (k.endsWith('Gradient')) return {addColorStop:(...s)=>ops.push(['color',...s])};
            };
        }
    });
    const scene={paired:true,...props,phase,since:1234};
    scene.beat=echoBeat(scene);
    drawEchoSpring(c,sites,Object.freeze(scene),age+scene.since,reduced);
    assert.deepEqual(style,{globalAlpha:1});
    assert.equal(stack.length,0);
    return JSON.stringify(ops);
}
const strokes = commands=>JSON.parse(commands).map(op=>op[0]).join('/');

test('all team scenes respect a hand-off, missing site and unknown visitor',()=>{
    const empty=frame('none');
    for (const beat of beats) {
        assert.equal(frame(beat,{hand:true,project:hidden,secret:hidden,previous:hidden}),frame('idle'));
        assert.equal(frame(beat,{...base,secret:{place:'unknown'},previous:hidden}),empty);
        assert.equal(frame(beat,{...base,secret:{...secret,key:'constructor'},previous:{key:'constructor'}}),empty);
        assert.notEqual(frame(beat,{...base,previous:memory(projects[0])}),empty);
    }
});

test('choices can be made in either order and even a fully prepared nest stays closed',()=>{
    const views=new Set();
    for (const power of [null,'glow','wind']) for (const target of [null,'egg','bud']) {
        const props={...base,project:{power,target},previous:hidden};
        const view=frame('answerBuild',props);
        views.add(view);
        assert.equal(view,frame('answerBuild',props,0,true));
        assert.equal(strokes(view),strokes(frame('answerBuild',props,0)));
        assert.equal(frame('answerBuild',props,0),frame('answerHelped',props,0));
        if (!power || !target) assert.equal(frame('answerHelped',props),view);
    }
    assert.equal(views.size,9);
    for (const finder of [0,1]) {
        const render = readyPair=>frame('answerBuild',{...base,readyPair,finder});
        assert.equal(new Set([render([false,false]),render([true,false]),render([false,true])]).size,3);
    }
    assert.notEqual(frame('answerBuild',base),frame('answerBuild',{...base,finder:1}));
});

test('the two halves make four silhouettes, then four different gifts, with a stable final pose',()=>{
    assert.equal(ECHO_TIMES.answerHelped,6600);
    assert.equal(ECHO_TIMES.answerThanks,5600);
    for (const [phase,limit] of [['answerHelped',6600],['answerReunion',1500],['answerThanks',5600]]) {
        const shapes = new Set();
        for (const project of projects) {
            const props = phase==='answerHelped'?{...base,project}:{...base,project:hidden,puzzle:hidden,
                previous:memory(project),home:hidden};
            const draw=(t,r=false)=>frame(phase,props,t,r);
            const frames=[0,240,530,900,1190,limit-80,limit].map(t=>draw(t));
            assert.equal(new Set(frames).size,frames.length);
            const still=frames.at(-1);
            assert.equal(still,draw(180000));
            assert.equal(still,draw(0,true));
            assert.equal(still,draw(533,true));
            assert.notEqual(strokes(still),strokes(draw(0)));
            shapes.add(strokes(still));
        }
        assert.equal(shapes.size,4,phase);
    }
});

test('memories stay sealed until the reunion and a returning helper only appears when invited',()=>{
    const found = frame('answerFind',{...base,project:hidden,previous:hidden});
    assert.notEqual(found,frame('answerFind',base));
    for (const project of projects) assert.equal(found,frame('answerFind',{...base,previous:memory(project)}));
    for (const phase of ['answerBuild','answerHelped']) {
        const alone=frame(phase,{...base,previous:hidden});
        const views=new Set([alone]);
        for (const project of projects) {
            const props={...base,previous:memory(project)};
            assert.equal(frame(phase,props),alone);
            const helped={...props,brought:true};
            assert.equal(frame(phase,helped),frame(phase,helped,10,true));
            views.add(frame(phase,helped));
        }
        assert.equal(views.size,5);
    }
});

test('reunions replay the right keepsake, and either player can call first at all three landmarks',()=>{
    for (const {id:place} of sites) {
        const props={...base,secret:{...secret,place},previous:{...memory(projects[0]),place}};
        const call=calls=>frame('answerReunion',{...props,calls},0,true);
        assert.equal(new Set([call([false,false]),call([true,false]),call([false,true])]).size,3);
    }
    const poses=new Set();
    for (const key of animals) for (const tool of tools) for (const object of objects) {
        const previous={...memory(projects[1]),key,tool,object};
        const props={...base,secret:{...secret,key},previous,puzzle:hidden,project:hidden};
        const still=frame('answerReunion',props);
        assert.equal(still,frame('answerReunion',props,0,true));
        poses.add(still);
    }
    assert.equal(poses.size,animals.length*tools.length*objects.length);
});
