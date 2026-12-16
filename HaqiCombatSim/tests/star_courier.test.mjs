import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clearSegment, distance} from '../js/adventure_world_core.js';
import {buildWordIndex, canonicalWord, parseWordLexicon} from '../js/word_lexicon_core.js';
import {courierLine, courierRound, courierSites, finishCourier, projectCourierSites, startCourier, visitCourierSite} from '../js/star_courier_core.js';
import {createCourierEffect} from '../js/adventure/renderer/star_courier_pass.js';
import {isClearOfRings} from '../js/open_ring_world_life_core.js';
import {TRAIL_LANGUAGES} from '../js/star_trail_core.js';

const file = name=>readFileSync(new URL('../data/adventure/'+name,import.meta.url),'utf8');
const data = JSON.parse(file('star-trail.json'));
const trail = data.trails[0];
const pets = JSON.parse(file('pets.json')).pets;

test('each delivery reuses a family discovery, then asks for an illustrated animal in the target language',()=>{
    const wishes = [trail.items[0],trail.items[2],trail.items[5]];
    let run = startCourier(data,trail,19,wishes);
    assert.deepEqual(run,startCourier(data,trail,19,wishes));
    assert.deepEqual(new Set(run.orders),new Set(wishes));
    const state={starTrails:{picnic:{trips:2,stickers:['banana'],review:['pear']}}};
    const seen = new Set();
    assert.equal(finishCourier(state,run,'trip1'),false);
    for (let step=0;step<6;step++) {
        const r = courierRound(run);
        assert.equal(r.phase,step%2?'give':'pick');
        assert.equal(new Set(r.choices).size,3);
        assert.ok(r.choices.includes(r.target));
        assert.equal(visitCourierSite(run,'unknown'),run);
        for(const language of Object.keys(TRAIL_LANGUAGES)) {
            const line = courierLine(data,r,language);
            assert.ok(line.request.toLowerCase().includes(line.word));
            assert.ok(line.request.toLowerCase().includes(data.items[r.item][language][0]));
            assert.ok(!line.request.includes('{'));
        }
        if(step===0) {
            const wrong=r.choices.find(id=>id!==r.target);
            run=visitCourierSite(run,wrong);
            assert.equal(run.step,0);
        }
        if(step%2) seen.add(r.target);
        run=visitCourierSite(run,r.target);
    }
    assert.equal(seen.size,3);
    assert.equal(courierRound(run).phase,'won');
    assert.equal(finishCourier(state,run,'trip1'),true);
    assert.equal(finishCourier(state,run,'trip1'),false);
    assert.equal(state.starCourier.picnic.trips,1);
    assert.equal(state.starTrails.picnic.trips,2);
    assert.deepEqual(state.starTrails.picnic.review,['pear',run.orders[0]]);
    assert.equal(state.starTrails.picnic.stickers.length,4);
    assert.equal(state.words,undefined);
});

test('all delivery friends have game art and a canonical entry for comprehension',()=>{
    for(const language of Object.keys(TRAIL_LANGUAGES)) {
        const index=buildWordIndex(parseWordLexicon(file('locale/word_'+language+'.txt'),language));
        for(const f of Object.values(data.courier.friends)) {
            assert.ok(pets[f.art]?.art?.cdn);
            assert.ok(pets[f.art]?.art?.local);
            assert.ok(canonicalWord(index,f[language][0]));
            assert.ok(f[language][1].length);
        }
    }
});

test('Korean delivery requests select the object particle for each noun',()=>{
    const line=item=>courierLine(data,{item,phase:'give',friend:'cat'},'ko').request;
    assert.equal(line('apple'),'사과를 고양이에게 가져다주세요.');
    assert.equal(line('pencil'),'연필을 고양이에게 가져다주세요.');
});

test('delivery beacons stay separated, on screen, and reachable by walking in different viewports',()=>{
    const origin={x:900,y:800};
    const world={trees:[{x:915,y:940}],buildings:[{x:740,y:668,w:60,h:80}],npcs:[{x:1100,y:875}]};
    for(const [width,height,scale] of [[1280,800,1],[390,844,.82],[844,390,1],[360,640,.82]]) {
        const center={x:width/2,y:height/2-25}, view={width,height,scale,center};
        const sites=courierSites(world,origin,view,21);
        assert.equal(sites.length,3);
        assert.deepEqual(courierSites(world,origin,view,21),sites);
        for(const spot of sites) {
            assert.ok(clearSegment(world,origin,spot));
            const x = center.x+(spot.x-origin.x)*scale;
            const y = center.y+(spot.y-origin.y)*scale;
            assert.ok(x>=40 && x<=width-40 && y>=125 && y<=height-40);
            assert.ok(sites.every(s=>s===spot || distance(s,spot)*scale>=78));
        }
    }
    for(const blocked of [{isEarth:true},{isDungeon:true},{trees:[origin]}]) {
        assert.deepEqual(courierSites(blocked,origin,{width:1280,height:720,scale:1,center:{x:640,y:360}},1),[]);
    }
});

test('a live plaza ring diverts the pickups, including after resizing on a phone',()=>{
    const origin={x:900,y:800},world={trees:[],buildings:[]};
    const ring={x:900,y:1010,rx:204,ry:110,battle:{finished:false}};
    for (const [width,height,scale] of [[1280,800,1],[390,844,.82],[844,390,1],[320,568,.82]]) {
        const view={width,height,scale,center:{x:width/2,y:height/2}};
        for (let seed=0;seed<512;seed++) {
            const sites=courierSites(world,origin,view,seed,[ring]);
            assert.equal(sites.length,3);
            assert.ok(sites.every(site=>isClearOfRings(site,[ring])));
        }
    }
});

test('wrong turns never stack the choices or place them behind the spoken clue',()=>{
    for (const [w,h,size] of [[1280,800,102],[390,844,80],[844,390,64],[320,360,64]]) {
        for (const corner of [{x:-180,y:-200},{x:w+320,y:h+500},{x:w/2,y:16}]) {
            const points=projectCourierSites([corner,corner,corner],w,h);
            for(const p of points) {
                assert.ok(p.edge);
                assert.ok(p.y-size*.78>(h<520?80:115));
                assert.ok(p.x>=size/2 && p.x<=w-size/2);
                assert.ok(points.every(q=>q===p || distance(p,q)>=size-2));
            }
        }
    }
});

test('cosmetic steps stop at teleport, map change, reduced motion or removal',()=>{
    const effect=createCourierEffect(), points=[];
    const ctx={save(){},restore(){},beginPath(){},closePath(){},moveTo(x,y){points.push([x,y]);},lineTo(){},fill(){}};
    const world={};
    function draw(x,t,id='picnic',reduced=false,scene=world){
        points.length=0;
        effect.draw(ctx,scene,{x,y:0},t,id,reduced);
        return points.length;
    }
    const still=draw(0,0);
    assert.ok(draw(24,100)>still);
    assert.equal(draw(55,200,'picnic',true),still);
    assert.equal(draw(650,250),still);
    assert.equal(draw(680,400,'picnic',false,{}),still);
    assert.equal(draw(700,430,null),0);
});
