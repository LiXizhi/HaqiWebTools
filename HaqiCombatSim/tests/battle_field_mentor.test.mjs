import test from 'node:test';
import assert from 'node:assert/strict';
import {presentationEventDurationMs,presentationEventProgress} from '../js/battle_presentation_core.js';
import {fieldMentorPrompt} from '../js/views/adventure/view_field_mentor.js';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import * as A from '../js/adventure_core.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const {content:c,dataset}=installExpansion(read('adventure/chapter'),read('adventure/combat'),read('adventure/pets'),read('adventure/shop-candidates'),read('kids/cards'),read('kids/charms'));

import {playPveRound,restorePveBattle} from '../js/combat_pve_core.js';
import {fieldMentorOffer,fieldMentorResult,checkedFieldSpell,fieldReportReady} from '../js/field_mentor_core.js';
c.worldMaps={camp:read("adventure/maps/camp")};
function scene(id,seed=21){
 const s=A.createAdventure(c,{seed,school:'fire',starter:'dragon_green'});
 s.openingJourney={version:1,phase:'rescue',route:'talk',fieldMentors:1};const [x,y]=c.worldMaps.camp.npcPositions[36201];s.position={x,y};
 A.applyAction(s,c,{type:'opening-journey',step:'rescue',join:true});
 if(id==='death-scout'){s.quests[63012]={claimed:true};s.quests[63013]={accepted:true,progress:{}};}
 const {checkpoint:p}=A.beginEncounter(s,c,id,{openRingAnchor:{x:720,y:1760,encounterId:id}});
 const b=restorePveBattle(dataset,c,p);
 const play=d=>{playPveRound(b,{...d,aiVersion:1}); A.recordDecision(s,b.lastDecision,b)};
 return {b,s,p,play}
}


const borrow=f=>({mentorId:f.id,key:f.key,targetId:f.target.id});

test('Repainting after an ally joins preserves a preview without spending the turn',()=>{
    class Element {
        constructor(){this.dataset={};this.style={};this.childNodes=[];}
        append(...nodes){this.childNodes.push(...nodes);}
        replaceChildren(...nodes){this.childNodes=nodes;}
        getContext(){return {};}
        focus(){}
    }
    const oldNode=globalThis.Node, oldDoc=globalThis.document;
    try{
        globalThis.Node=Element;
        globalThis.document={createElement:()=>new Element(),createTextNode:s=>Object.assign(new Element(),{data:s})};
        const {b}=scene('death-scout');
        playPveRound(b,{pass:true,aiVersion:1});
        const model={assets:{content:c,dataset,draw(){}},battle:b};
        const inputs=[];
        const controls=()=>fieldMentorPrompt(model,{borrow:(...args)=>inputs.push(args)})?.childNodes.at(-1).childNodes;
        controls()[0].onclick();
        assert.equal(controls().length,2);
        controls()[1].onclick();
        assert.equal(controls().length,1);
        controls()[0].onclick();
        model.selected={seq:1};
        assert.equal(controls(),undefined);
        model.selected=null;
        assert.equal(controls().length,1);
        controls()[0].onclick();
        assert.deepEqual(inputs,[]);
        controls()[0].onclick();
        assert.deepEqual(inputs,[[36210,b.turn,'mob0']]);
    }finally{
        if(oldNode)globalThis.Node=oldNode;else delete globalThis.Node;
        if(oldDoc)globalThis.document=oldDoc;else delete globalThis.document;
    }
});
const examples=[
    ['fire-scout',36206,1,'mob0','群攻'],
    ['ice-scout',36207,2,'legacy_gululu','护盾'],
    ['storm-scout',36208,1,'mob1','治疗者'],
    ['life-scout',36209,2,'legacy_gululu','恢复'],
    ['death-scout',36210,2,'mob0','吸血'],
];

for(const [scout,id,turn,target,note] of examples){
    test('Field lesson in '+scout+' uses a real turn and survives resume',()=>{
        const {b,s,p,play}=scene(scout);
        const deck=structuredClone(s.cards);
        if(turn===2){
            assert.equal(fieldMentorOffer(b),null);
            play({pass:true});
        }
        const f=fieldMentorOffer(b);
        assert.equal(f?.id,id);
        assert.equal(b.turn,turn);
        assert.ok(f.target.id.endsWith(target));
        assert.equal(f.card.pipcost,0);
        const d=borrow(f);
        for(const invalid of [{mentorId:900},{key:'other'},{targetId:'other'},{pass:true},{capture:true},{runeId:1},{seq:2},{enchantSeq:1}]){
            assert.throws(()=>checkedFieldSpell(b,{...d,...invalid}),/借招/);
        }
        play(d);
        assert.equal(b.fieldCast?.ok,true);
        assert.equal(fieldMentorOffer(b),null);
        assert.ok(fieldMentorResult(b)?.includes(note));
        assert.deepEqual(s.cards,deck);
        const replay=restorePveBattle(dataset,c,JSON.parse(JSON.stringify(p)));
        assert.deepEqual(replay.events,b.events);
        assert.deepEqual(replay.fieldCast,b.fieldCast);
        assert.throws(()=>checkedFieldSpell(b,d),/借招/);
    });
}

test('Only newly marked solo saves receive the assist and extra enemies have no loot',()=>{
    const {s,p,b}=scene('fire-scout');
    assert.equal(A.parseSave(JSON.stringify(s),c).pendingEncounter.fieldMentorVersion,1);
    assert.equal(b.sides.far.length,3);
    for(const helper of b.monsterTemplates.slice(1)){
        assert.equal(helper.coins,0);
        assert.equal(helper.xp,0);
        assert.ok(helper.captureDisabled);
    }
    const old=structuredClone(p);
    delete old.fieldMentorVersion;
    const before=restorePveBattle(dataset,c,old);
    assert.equal(before.sides.far.length,1);
    assert.equal(fieldMentorOffer(before),null);
    assert.throws(()=>checkedFieldSpell(before,borrow(fieldMentorOffer(b))),/借招/);
    b.localHumans=true;
    assert.equal(fieldMentorOffer(b),null);
    delete s.openingJourney.fieldMentors;
    assert.throws(()=>A.parseSave(JSON.stringify(s),c),/导师同行/);
});

test('Rescue and scout wins are sufficient even when playing only your own cards',()=>{
    const s=A.createAdventure(c,{seed:12,school:'fire',starter:'dragon_green'});
    s.openingJourney={version:1,phase:'done',route:'talk',fieldMentors:1};
    const q=c.quests.find(x=>x.id===63010);
    for(const quest of c.quests){
        if(quest.id===q.id)break;
        s.quests[quest.id]={accepted:true,claimed:true,progress:{}};
    }
    const [x,y]=c.worldMaps.camp.npcPositions[q.endNpc];
    s.position={x,y};
    const action={type:'claim',questId:q.id,npcId:q.endNpc,openingCredit:true};
    s.quests[63005].claimed=false;
    assert.equal(fieldReportReady(s),false);
    assert.throws(()=>A.applyAction(s,c,action));
    s.quests[63005].claimed=true;
    assert.ok(A.canClaimOpeningVictory(s,q));
    assert.equal(A.canClaimOpeningVictory({...s,quests:{...s.quests,[q.id]:{accepted:true}}},q),false);
    A.applyAction(s,c,action);
    assert.deepEqual(s.quests[q.id].progress,{});
    assert.equal(s.quests[q.id].fieldReport,1);
    assert.equal(A.currentQuest(s,c).id,63011);
    const once=JSON.stringify([s.xp,s.inventory,s.level]);
    A.applyAction(s,c,action);
    assert.equal(once,JSON.stringify([s.xp,s.inventory,s.level]));
});

test('At normal speed field spells follow authored durations with no separate title pause',()=>{
    const event={type:'cast',caster:'hero'};
    const opts={card:{key:'x',pipcost:4},effects:{cards:{x:{base:'spark',variant:{rank:0}}},bases:{spark:{duration:890}},variantAuras:[],palettes:{},summons:{}}};
    const field={...opts,field:true};
    assert.equal(presentationEventDurationMs(event,field),890);
    assert.ok(presentationEventDurationMs(event,opts)>890);
    assert.equal(presentationEventDurationMs(event,{...field,reducedMotion:true}),500);
    assert.equal(presentationEventProgress(event,.4,field),.4);
    assert.equal(presentationEventDurationMs({type:'movearrow',from:'hero',caster:'hero'},field),0);
    assert.ok(presentationEventDurationMs({type:'damage'},field)>presentationEventDurationMs({type:'damage'},{...field,hp:1}));
});
