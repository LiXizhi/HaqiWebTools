import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseLocaleFile} from '../js/locale_core.js';
import {canPlace} from '../js/home_core.js';
import {isHomePassable} from '../js/home_walk_core.js';
import {homeObjects} from '../js/home_actions_core.js';
import {starterRoomLayout,STARTER_ROOM_SPAWN as hero} from '../js/home_starter_room_core.js';
import {homeLinkLayout,createHomeLink,homeLinkFrame} from '../js/home_link_core.js';

const catalog=JSON.parse(readFileSync(new URL('../data/adventure/home/catalog.json',import.meta.url))).items;
const {home,parts}=starterRoomLayout(catalog,'pet');
const objects=homeObjects(parts);
const seed=home.seed;
const tiles=homeLinkLayout(hero,objects,catalog,seed);

test('在小屋中和不同伙伴轮流带队，踩错可重试，三次会合后才记住玩家的战术',()=>{
    const before=structuredClone({hero,objects,tiles});
    assert.equal(tiles.length,3);
    for(const school of ['ice','life','storm']) for(let game=0;game<18;game++){
        const link=createHomeLink({partner:{id:'friend',school},hero,objects,catalog,seed,tiles,game});
        const s=link.state;
        const wrong=s.pads.find(p=>p.id!==s.request).id;
        link.choose(wrong);
        assert.equal(s.mistakes,1);
        assert.match(link.cue()[1],/点「/);
        const first=s.request, plan=s.pads[game%3].id;
        for(let i=0;i<3;i++){
            assert.equal(s.phase,'choose');
            assert.equal(s.plan,null);
            assert.equal(s.round,i);
            if(i===1)assert.notEqual(s.request,first);
            link.choose(i===2?plan:s.request);
            link.choose(wrong);
            assert.notEqual(s.choice,s.response);
            for(let j=0;j<130&&s.phase==='moving';j++)link.step(.05);
            assert.equal(s.phase,'spark');
            for(const [actor,id] of [[s.hero,s.choice],[s.guest,s.response]]){
                const target=s.pads.find(p=>p.id===id);
                assert.ok(Math.hypot(actor.x-target.x,actor.y-target.y)<.12);
            }
            for(let j=0;j<32&&s.phase==='spark';j++)link.step(.05);
        }
        assert.equal(s.phase,'done');
        assert.equal(s.plan,plan);
    }
    assert.deepEqual({hero,objects,tiles},before);
});

test('找不到通路时不把玩家传送到家具另一边',()=>{
    const blocked=objects.find(o=>o.itemId==='chair')||objects.find(o=>o.itemId==='starter-chair');
    assert.ok(blocked);
    assert.equal(homeLinkLayout({x:blocked.x+.5,y:blocked.y+.5},objects,catalog,seed),null);
});

function chairLane(school='ice',game=5){
    const hero={x:38.5,y:-20.5}, objects=[];
    for(let y=-34;y<=-9;y++){
        const chair={id:'chair'+y,itemId:'chair',x:40,y,rotation:0};
        assert.ok(canPlace(chair,objects,catalog).ok);
        objects.push(chair);
    }
    return {partner:{id:'friend',school},game,hero,objects,catalog,seed:1,tiles:homeLinkLayout(hero,objects,catalog,1)};
}

function playToLastRune(link){
    for(const id of ['focus','shield']){
        assert.equal(link.state.request,id);
        link.choose(id);
        for(let i=0;i<100 && link.state.phase!=='choose';i++)link.step(.05);
        assert.equal(link.state.phase,'choose');
    }
    assert.equal(link.state.round,2);
}

test('第三阵绕过整排椅子，途中离目标更远、走过六秒仍会等到两人就位',()=>{
    const lane=chairLane(),link=createHomeLink(lane),s=link.state;
    playToLastRune(link);
    link.choose('heal');
    const target=s.pads.find(p=>p.id==='heal');
    const gap=()=>Math.hypot(s.hero.x-target.x,s.hero.y-target.y);
    const start=gap();
    for(let i=0;i<121;i++){
        link.step(.05);
        assert.equal(s.phase,'moving');
        assert.ok(isHomePassable(s.hero.x,s.hero.y,lane.objects,catalog,1));
        if(i===45)assert.ok(gap()>start);
    }
    assert.equal(s.round,2);
    assert.equal(s.plan,null);
    assert.ok(s.hero.moving);
    for(let i=0;i<25&&s.phase==='moving';i++)link.step(.05);
    assert.equal(s.phase,'spark');
    assert.ok(gap()<.12);
    for(let i=0;i<32;i++)link.step(.05);
    assert.equal(s.plan,'heal');
});

function courtyard(y=14.49){
    const hero={x:4.5,y};
    const fence=Array.from({length:14},(_,i)=>({id:'wall'+i,itemId:'build-wood-wall',x:6,y:i+8}));
    const rows=[...objects,...fence];
    return {partner:{id:'friend',school:'life'},hero,objects:rows,catalog,seed:1,game:1,
        tiles:homeLinkLayout(hero,rows,catalog,1)};
}

test('在墙角提前转向时从实际站位绕开墙脚，不丢失已完成的阵',()=>{
    const yard=courtyard(),link=createHomeLink(yard),s=link.state;
    for(const id of ['shield','focus','shield']){
        link.choose(id);
        for(let j=0;j<440&&s.phase==='moving';j++){
            link.step(1/60);
            assert.ok(isHomePassable(s.hero.x,s.hero.y,yard.objects,catalog,1));
        }
        assert.equal(s.phase,'spark');
        for(let j=0;j<100&&s.phase==='spark';j++)link.step(1/60);
    }
    assert.equal(s.plan,'shield');
});

test('纵向绕路时横屏对白与操作栏之间能看见角色和头顶名字',()=>{
    const yard=courtyard(14.5),s=createHomeLink(yard).state;
    for(const [width,height,top,bottom] of [[780,360,74,298],[390,844,152,736],[1260,840,152,760]]){
        for(const y of [7.5,14.5,25.5]){
            const {scale,camera}=homeLinkFrame(yard.hero,{...s,hero:{x:6,y}},{width,height});
            for(const p of [s.guest,{x:6,y},...s.pads]){
                const foot=height/2+(p.y-camera.y)*scale;
                assert.ok(foot-2.3*scale-14>=top);
                assert.ok(foot+10<=bottom);
            }
        }
    }
});

test('伙伴先绕路，等玩家读完提示再选牌，等待和移动分别计时',()=>{
    const lane=chairLane('life'),link=createHomeLink(lane),s=link.state;
    for(let i=0;i<210;i++)link.step(.05);
    assert.equal(s.phase,'choose');
    assert.equal(s.response,'heal');
    const target=s.pads.find(p=>p.id==='heal');
    assert.ok(Math.hypot(target.x-s.guest.x,target.y-s.guest.y)<.12);
    link.choose('focus');
    for(let i=0;i<30&&s.phase==='moving';i++)link.step(.05);
    assert.equal(s.phase,'spark');
    assert.equal(link.checkpoint(),null);
});

test('第三阵中途换地只保留局次、已亮符文和失误数，重新指挥后才记战术',()=>{
    const link=createHomeLink(chairLane());
    link.choose('heal');
    playToLastRune(link);
    link.choose('heal');
    assert.equal(link.checkpoint(),null);
    for(let i=0;i<48;i++)link.step(.05);
    assert.equal(link.state.detour,'hero');
    const resume=link.checkpoint();
    assert.deepEqual(resume,{game:5,round:2,mistakes:1});
    const next=createHomeLink({partner:{id:'friend',school:'ice'},hero,objects,catalog,seed,tiles,resume});
    assert.equal(next.state.round,2);
    assert.equal(next.state.phase,'choose');
    assert.equal(next.state.choice,'');
    assert.equal(next.state.plan,null);
    assert.equal(next.state.hero.x,hero.x);
    next.choose('shield');
    const plans=[];
    for(let i=0;i<90;i++){
        const plan=next.step(.05);
        if(plan)plans.push(plan);
    }
    assert.deepEqual(plans,['shield']);
    assert.equal(next.state.plan,'shield');
    assert.equal(next.checkpoint(),null);
});

test('路线被封时停在障碍物前，不能靠同伴到位或换地直接完成第三阵',()=>{
    const lane=chairLane(),link=createHomeLink(lane);
    playToLastRune(link);
    link.choose('heal');
    // Insert an obstruction after planning to exercise the no-progress path.
    lane.objects.push({id:'closed',itemId:'chair',x:40.75,y:-21.5,rotation:0});
    for(let i=0;i<240;i++)link.step(.05);
    assert.equal(link.state.phase,'blocked');
    assert.equal(link.state.round,2);
    assert.equal(link.state.plan,null);
    assert.match(link.cue()[0],/走不通/);
    assert.equal(link.checkpoint().round,2);
    assert.ok(isHomePassable(link.state.hero.x,link.state.hero.y,lane.objects,catalog,1));
});

test('第三枚符文亮起的当帧只交付一次开场战术，关闭无需等待特效结束',()=>{
    for(const plan of ['focus','shield','heal']){
        const link=createHomeLink({partner:{id:'friend',school:'ice'},hero,objects,catalog,seed,tiles});
        const s=link.state;
        for(let i=0;i<3;i++){
            link.choose(s.request||plan);
            assert.equal(s.plan,null);
            for(let frame=0;frame<180 && s.phase==='moving';frame++){
                const delivered=link.step(1/60);
                if(i===2 && s.phase==='spark'){
                    assert.equal(delivered,plan);
                    assert.equal(s.plan,plan);
                    assert.match(link.cue()[0],/记住了/);
                    assert.match(link.cue()[1],{focus:/集火/,shield:/护盾/,heal:/治疗/}[plan]);
                }else{
                    assert.equal(delivered,undefined);
                    assert.equal(s.plan,null);
                }
            }
            assert.equal(s.phase,'spark');
            const hint=link.cue()[1];
            for(let frame=0;frame<100;frame++)assert.equal(link.step(1/60),undefined);
            if(i===2){
                assert.equal(s.phase,'done');
                assert.equal(s.plan,plan);
                assert.equal(link.cue()[1],hint);
            }
        }
    }
});

test('合练的口令用目标语，招式组合和开场约定可逐条查本机词典',()=>{
    const dictionaries=['en','ja','ko'].map(lang=>parseLocaleFile(
        readFileSync(new URL('../data/adventure/locale/'+lang+'.txt',import.meta.url),'utf8')
    ));
    const check=parts=>{
        for(const text of parts)if(/[一-龥]/.test(text)){
            for(const dict of dictionaries)assert.ok(dict[text],text);
        }
    };
    for(const plan of ['focus','shield','heal']){
        const link=createHomeLink({partner:{id:'friend',school:'ice'},hero,objects,catalog,seed,tiles,lang:'en'});
        const s=link.state;
        for(let i=0;i<3;i++){
            if(i<2){
                const [request,...hint]=link.cue();
                assert.match(request,/^[A-Za-z ]+!$/);
                check(hint);
                link.choose(s.pads.find(p=>p.id!==s.request).id);
                check(link.cue());
            }else check(link.cue());
            link.choose(s.request||plan);
            check(link.cue());
            for(let j=0;j<100 && s.phase==='moving';j++)link.step(.05);
            assert.equal(s.phase,'spark');
            check(link.cue());
            for(let j=0;j<40 && s.phase==='spark';j++)link.step(.05);
        }
        check(link.cue());
    }
});

test('合练前两阵用目标语求助，第三阵可以在同一组符文上选回刚才的口令',()=>{
    for(const [lang,phrases] of Object.entries({
        'ja-JP':{heal:'回復して！',shield:'守って！',focus:'一緒に攻撃！'},
        ko:{heal:'치료해 줘!',shield:'지켜 줘!',focus:'같이 공격!'},
        'zh-CN':{heal:'给我加血！',shield:'开启护盾！',focus:'一起进攻！'},
        unknown:{heal:'Heal me!',shield:'Shield up!',focus:'Hit together!'},
    })){
        const link=createHomeLink({partner:{id:'friend',school:'ice'},hero,objects,catalog,seed,tiles,lang});
        const s=link.state;
        const first=s.request;
        for(let i=0;i<2;i++){
            assert.equal(link.cue()[0],phrases[s.request]);
            link.choose(s.request);
            for(let n=0;n<120 && s.phase!=='choose';n++)link.step(.05);
        }
        assert.equal(s.round,2);
        for(const pad of s.pads)assert.equal(pad.command,phrases[pad.id]);
        link.choose(first);
        for(let n=0;n<120 && !s.plan;n++)link.step(.05);
        assert.equal(s.plan,first);
    }
});
