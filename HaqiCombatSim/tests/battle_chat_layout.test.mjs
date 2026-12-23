import test from 'node:test';
import assert from 'node:assert/strict';
import {battleSpeechController,updateBattleSpeech} from '../js/views/adventure/view_battle_pet_hint.js';
import {createActorSpeech} from '../js/views/adventure/view_actor_speech.js';

function bubble(id,width=120){return {dataset:{caster:id},style:{setProperty(){}},offsetWidth:width,offsetHeight:40,remove(){},hidden:false};}
function fixture(width=390){
    const hero=bubble('hero'),pet=bubble('pet');
    const root={clientWidth:width,clientHeight:500,querySelectorAll:()=>[hero,pet]};
    const battle={completedDecisions:1,sides:{near:[{id:'hero'}],far:[]}};
    const canvas={clientHeight:270,offsetLeft:10,offsetTop:30,battlePositions:{hero:{x:130,y:300}},battleSpeechAnchors:{hero:{x:145,y:140}}};
    return {root,battle,canvas,hero,pet};
}
test('speech uses the mounted rendered head rather than a fixed foot offset',()=>{
    const {root,battle,canvas,hero}=fixture();
    battleSpeechController(battle).say('hero','Heal me!');
    updateBattleSpeech(root,battle,canvas,0);
    assert.equal(hero.style.left,'95px');
    assert.equal(hero.style.top,'120px');
    canvas.battleSpeechAnchors.hero.y=100;
    updateBattleSpeech(root,battle,canvas,1);assert.equal(hero.style.top,'80px');
});
test('player speech stays above overlapping pet advice at desktop and mobile widths',()=>{
    for(const width of [390,1280]){
        const {root,battle,canvas,hero,pet}=fixture(width);
        pet.style.left='120px';pet.style.top='160px';root.battlePetHint=pet;
        canvas.battleSpeechAnchors.hero.y=220;
        battleSpeechController(battle).say('hero','Heal me!');
        // The passive hint is not an actor-speech DOM node.
        root.querySelectorAll=()=>[hero];
        updateBattleSpeech(root,battle,canvas,0);
        assert.equal(hero.hidden,false);assert.equal(pet.hidden,false);
        assert.ok(parseFloat(hero.style.top)+hero.offsetHeight<parseFloat(pet.style.top));
    }
});
test('hero stays above simultaneous pet speech regardless of queue insertion order',()=>{
    for(const order of [['hero','pet'],['pet','hero']]){
        const {root,hero,pet}=fixture(),speech=createActorSpeech();
        for(const id of order)speech.say(id,id);
        speech.render(root,{hero:{x:150,y:240,aboveOthers:true},pet:{x:150,y:240}},0);
        assert.equal(hero.hidden,false);assert.equal(pet.hidden,false);
        assert.ok(parseFloat(hero.style.top)+40<parseFloat(pet.style.top));
    }
});
test('insufficient vertical room suppresses pet advice instead of hiding player speech',()=>{
    const {root,battle,canvas,hero,pet}=fixture();
    pet.style.left='120px';pet.style.top='8px';root.battlePetHint=pet;
    root.querySelectorAll=()=>[hero];
    battleSpeechController(battle).say('hero','Help!');updateBattleSpeech(root,battle,canvas,0);
    assert.equal(hero.hidden,false);assert.equal(pet.hidden,true);
});

for(const field of ['battleImpactRects','battleCommandRects'])test('squad replies avoid '+field+' until they expire',()=>{
    for(const width of [390,1280]){
        const {root,battle,canvas}=fixture(width);
        const node={...bubble('hero'),parentNode:root,firstChild:{},lastChild:{},classList:{remove(){},add(){}}};
        root.squadReply=node;
        root.getBoundingClientRect=()=>({left:0,top:0,width,height:500});
        root.querySelectorAll=()=>[];
        battle.unitsById={hero:{id:'hero',name:'Eve'}};
        const line={text:'Missed!',hint:'再试一次',unitId:'hero',until:3000};
        updateBattleSpeech(root,battle,canvas,0,null,line);
        const normal=node.rect;
        assert.ok(normal);
        canvas[field]=[{x:normal.x-canvas.offsetLeft,y:normal.y-canvas.offsetTop,width:120,height:32}];
        updateBattleSpeech(root,battle,canvas,10,null,line);
        const r=node.rect;
        assert.ok(r&&!node.hidden);
        assert.ok(r.x+r.width<=normal.x||r.x>=normal.x+120||r.y+r.height<=normal.y||r.y>=normal.y+32);
        canvas[field]=null;
        updateBattleSpeech(root,battle,canvas,1500,null,line);
        assert.deepEqual(node.rect,normal);
    }
});

test('a quick rescue command clears the warning and selected card after a HUD resize',async()=>{
    const {ringBubbleHeader}=await import('../js/views/adventure/view_battle_camera.js');
    const header={querySelector:()=>null,querySelectorAll:()=>[]};
    const node=(x,y,w,h)=>({getBoundingClientRect:()=>({left:10+2*x,top:8+2*y,width:w*2,height:h*2})});
    const root={classList:{contains:key=>['spark-battle','has-selected-card'].includes(key)},
        querySelector:()=>header,battleSpeechObstacles:[node(6,78,216,41),node(235,110,98,149)]};
    const canvas={...node(0,0,568,320),clientWidth:1136,clientHeight:640,closest:()=>root};
    const pick=()=>ringBubbleHeader(canvas,2).place({x:228,y:77,w:137,h:39});
    const {left,top}=pick();
    assert.ok(left+137<=235||left>=333||top+39<=110||top>=259);
    assert.ok(left+137<=6||left>=222||top+39<=78||top>=119);
    root.battleSpeechObstacles=[];
    canvas.ringHeader=null;
    assert.equal(pick().top,77);
});

test('a rescue call clears the forecast and rescue orders before choosing a card',async()=>{
    const {ringBubbleHeader}=await import('../js/views/adventure/view_battle_camera.js');
    const rect=(left,top,width,height)=>({getBoundingClientRect:()=>({left,top,width,height})});
    const header={querySelector:()=>null,querySelectorAll:()=>[]};
    const root={classList:{contains:key=>key==='rescue-battle'},querySelector:()=>header,
        battleSpeechObstacles:[rect(5,54,270,56),rect(286,54,277,70)]};
    const canvas={...rect(0,0,568,320),clientWidth:568,clientHeight:320,closest:()=>root};
    const position=ringBubbleHeader(canvas,1).place({x:140,y:59,w:136,h:42});
    assert.ok(position.top+42<=54||position.top>=110);
});
