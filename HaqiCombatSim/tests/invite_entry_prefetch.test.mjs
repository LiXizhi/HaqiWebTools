import test from 'node:test';
import assert from 'node:assert/strict';
import {startInvitePacks, takeInvitePacks} from '../js/invite_entry_prefetch.js';
import {createJsonReader} from '../js/runtime_data.js';

test('invite starts both packs immediately, transfers progress and shares the result with the world', async () => {
    const requests = [], finish = new Map();
    const request = url => {
        requests.push(url);
        return new Promise(resolve => finish.set(url, resolve));
    };
    const begin = options => {
        assert.ok(options.packed && options.retryTransient);
        return createJsonReader({...options, request});
    };
    const reply = (url, files) => finish.get(url)(Response.json({schemaVersion: 1, files}));
    startInvitePacks(begin);
    startInvitePacks(() => assert.fail('started twice'));
    assert.deepEqual(requests, ['data/adventure.json','data/kids.json']);
    reply(requests[1], {'data/kids/card_names.json': {one:'name'}});
    await new Promise(resolve => setImmediate(resolve));
    const progress = [];
    const consumed = takeInvitePacks(event => progress.push(event));
    assert.equal(progress.at(-1)?.url, requests[1]);
    assert.equal(progress.at(-1).done, true);
    assert.equal(takeInvitePacks(), undefined);
    reply(requests[0], {'data/adventure/checkin.json': {}, 'data/adventure/chapter.json': {start:1}});
    await consumed;
    assert.equal(progress.at(-1).url, requests[0]);
    assert.equal(progress.at(-1).done, true);
    const read = createJsonReader({packed: true, request});
    const chapter = await read('data/adventure/chapter.json');
    chapter.start = 77;
    assert.equal((await read('data/adventure/chapter.json')).start, 1);
    assert.equal((await read('data/kids/card_names.json')).one, 'name');
    assert.equal(requests.length, 2);
});

test('failed speculative pack is reported once and does not block a later retry', async () => {
    let fails = true;
    const seen = [];
    const request = async url => {
        seen.push(url);
        if (fails && url === 'data/kids.json') return new Response(null, {status:404});
        const key = url === 'data/kids.json' ? 'data/kids/card_names.json' : 'data/adventure/checkin.json';
        return Response.json({schemaVersion:1, files:{[key]:{}}});
    };
    const make = options => createJsonReader({...options, request});
    startInvitePacks(make);
    await new Promise(resolve => setImmediate(resolve));
    await assert.rejects(takeInvitePacks(), /404/);
    fails = false;
    startInvitePacks(make);
    await takeInvitePacks();
    assert.deepEqual(seen, ['data/adventure.json','data/kids.json','data/kids.json']);
});

test('only a valid, cache-backed invitation preloads the default static art once', async t => {
    const {hintInviteArt} = await import('../js/invite_welcome_art.js');
    const saved = ['document','location'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
    t.after(()=>{for(const [key,desc] of saved) {
        if(desc)Object.defineProperty(globalThis,key,desc);
        else delete globalThis[key];
    }});
    const hints=[], calls=[], marker = {};
    globalThis.location={hash:'#roam=123456',search:''};
    globalThis.document={createElement:tag=>({tag}),head:{querySelector:()=>marker,append:node=>hints.push(node)}};
    const atlas={cdn:'https://cdn.keepwork.com/haqi/a.webp'};
    const read=async name=>{
        calls.push(name);
        if(name.endsWith('/ui-art.json'))throw Error('optional skin missing');
        if(name.endsWith('/hero-art.json'))return {
            bodies:{'male-walk':{walk:atlas,defaultHead:'boy'}},
            heads:{boy:{cdn:'https://cdn.keepwork.com/haqi/b.webp'},other:{cdn:'https://cdn.keepwork.com/haqi/c.webp'}},
        };
        if(name.endsWith('/media.json'))return {entries:{sprites:atlas}};
        return {cdn:'https://invalid.example/other.webp'};
    };
    await hintInviteArt(read);
    marker.content='verified-v1';
    globalThis.location.hash='#roam=123456&owner=1';
    await hintInviteArt(read);
    assert.equal(calls.length,0);
    globalThis.location.hash='#roam=123456';
    await hintInviteArt(read);
    assert.deepEqual(hints.map(a=>a.href),['/__invite/images/haqi/a.webp','/__invite/images/haqi/b.webp']);
    for(const a of hints)assert.deepEqual([a.tag,a.rel,a.as,a.crossOrigin],['link','preload','image','anonymous']);
    globalThis.location.search='?assets=local';
    await hintInviteArt(read);
    assert.equal(hints.length,2);
});

test('a delayed invitation card frame is fetched exactly once on the first card request', async t => {
    const {readFileSync}=await import('node:fs');
    const {loadSkillArt}=await import('../js/skill_art.js');
    const read=async url=>JSON.parse(readFileSync(new URL('../'+url,import.meta.url),'utf8'));
    const old=Object.getOwnPropertyDescriptor(globalThis,'Image');
    t.after(()=>{if(old)Object.defineProperty(globalThis,'Image',old);else delete globalThis.Image;});
    const urls=[];
    globalThis.Image=class {
        set src(url){urls.push(url);queueMicrotask(()=>this.onload());}
    };
    const effects=await read('data/adventure/spell-effects.json');
    const library=await loadSkillArt(effects,'local',read,{preloadFrames:false});
    const frames=Object.values((await read('data/adventure/card-frames.json')).entries);
    assert.ok(frames.length>0);
    for(const r of frames)assert.ok(!urls.includes(r.local));
    const key=Object.keys(library.manifest.bases)[0];
    await Promise.all([library.ensure(key),library.ensure(key)]);
    for(const r of frames)assert.equal(urls.filter(url=>url===r.local).length,1);
});

test('an optional explorer illustration cannot block a linked welcome', async t => {
    const {loadUiArt}=await import('../js/adventure_ui_art.js');
    const saved=['document','Image'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
    t.after(()=>{for(const [key,desc] of saved){
        if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key];
    }});
    const classes=[];
    globalThis.document={head:{append(){}},createElement:()=>({}),getElementById:()=>null,
        baseURI:'https://game.example/Haqi.html',documentElement:{classList:{add:s=>classes.push(s)}}};
    globalThis.Image=class{
        naturalWidth=1;
        naturalHeight=1;
        set src(value){queueMicrotask(()=>this.onload());}
    };
    let release;
    const map=new Promise(resolve=>{release=resolve;});
    const read=async path=>{
        if(path.endsWith('/map-ui.json'))return map;
        if(path.endsWith('/forest-ui.json'))return {assets:{}};
        return {frames:{},local:'base.webp',width:1,height:1};
    };
    await loadUiArt('local',read,{backgroundSkins:true});
    assert.ok(classes.includes('storybook-ui'));
    assert.ok(!classes.includes('map-art-ready'));
    const art={local:'map.webp',width:1,height:1};
    release({assets:{banner:art,haqi:art,earth:art}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.ok(classes.includes('map-art-ready'));
});
