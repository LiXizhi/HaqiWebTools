import test from 'node:test';
import assert from 'node:assert/strict';
import {crabStrike} from '../js/crab_finish_core.js';
import {pickOpenRingAllyAction} from '../js/open_ring_ai_core.js';
import {cardsInHand} from '../js/combat_unit_deck_core.js';

const attack=(key,pipcost,min,max=min)=>({key,pipcost,spellName:key,spellSchool:'fire',
    type:'SingleAttack',params:{damage_min:min,damage_max:max}});
const cards={
    burn:{...attack('burn',2,44),type:'SingleAttackWithDOT',params:{damage_min:44,damage_max:44,dots:'44,44,44'}},
    burst:{...attack('burst',1,84,92),type:'SingleAttackWithDOT'},
    stone:attack('stone',2,120), light:attack('light',0,55),
    help:{key:'help',pipcost:0,type:'SingleHeal',spellName:'help',spellSchool:'life',params:{heal_min:110,heal_max:110}},
};
const heal={type:'heal',turn:3,caster:'pet',target:'hero',amount:110,effective:110};
function board(){
    const unit=(id,hp,side='near')=>({id,hp,side,maxHp:side==='near'?712:324,school:'fire',
        pips:{normal:2,power:0},cooldowns:{},wards:[],deckSeq:Object.keys(cards),deckMap:Object.keys(cards).map(()=>1)});
    const hero=unit('hero',383),buddy=unit('buddy',712),foe=unit('boss',86,'far');
    const battle={mode:'pve',turn:3,islandScene:'swarm',events:[{...heal}],resolved:{cards,version:'kids',wards:{1:{positive:true}}},
        sides:{near:[hero,unit('pet',712),buddy],far:[foe,unit('crab',0,'far')]}};
    const choose=(order='heal',options)=>pickOpenRingAllyAction(battle,buddy,order,options);
    const strike=()=>crabStrike(battle,cardsInHand(hero));
    return {battle,hero,buddy,foe,choose,strike};
}

test('the next ally can attack only after an effective rescue, even with the original 55% triage rule',()=>{
    const {battle,hero,choose}=board();
    const before=structuredClone(battle);
    assert.deepEqual(choose({intent:'heal'}),{key:'stone',seq:2,targetId:'boss',reason:'finisher'});
    assert.deepEqual(battle,before);
    hero.hp=356;
    assert.equal(choose().key,'stone');
    hero.hp=355;
    assert.equal(choose().key,'help');
    hero.hp=383;
    for(const extra of [{turn:2},{caster:'boss'},{caster:'buddy'},{target:'pet'},{effective:0},{type:'hot'},{type:'fizzle'}]){
        battle.events=[{...heal,...extra}];
        assert.equal(choose().key,'help',JSON.stringify(extra));
    }
});

test('no commandeering a preview, named order, other ring, protected target or critical rescue',()=>{
    for(const change of [
        ({battle})=>battle.sides.far[1].hp=1,
        ({battle})=>battle.sides.near[1].hp=100,
        ({battle})=>battle.islandScene='chief',
        ({battle})=>battle.localHumanIds=['hero'],
        ({battle})=>battle.mode='pvp',
        ({foe})=>foe.hp=121,
        ({foe})=>foe.wards.push({id:1}),
        ({foe})=>foe.reflectAmount=1,
        ({buddy})=>buddy.pips.normal=1,
        ({buddy})=>buddy.cooldowns.stone=1,
    ]){
        const r=board();
        change(r);
        assert.equal(r.choose().key,'help',String(change));
    }
    const {choose}=board();
    assert.equal(choose({intent:'heal',allyId:'buddy'}).key,'help');
    assert.equal(choose('heal',{supportOnly:true}).key,'help');
    assert.equal(choose('heal',{commandOnly:true}).key,'help');
});

test('offer an affordable immediate attack, leave delayed ticks out and save pips when possible',()=>{
    const {hero,battle,foe,strike}=board();
    assert.equal(strike().hand.key,'stone');
    foe.hp=125;
    hero.cooldowns.stone=2;
    assert.equal(strike().hand.key,'burst');
    assert.deepEqual([strike().min,strike().max,strike().cost],[84,92,1]);
    foe.hp=7;
    assert.equal(strike().hand.key,'light');
    hero.deckMap[3]=0;
    assert.equal(strike().hand.key,'burst');
    hero.wordCards={1:{title:'practice'}};
    assert.equal(strike().hand.key,'burn');
    hero.pips.normal=0;
    assert.equal(strike(),null);
    hero.pips.normal=2;
    hero.stunned=true;
    assert.equal(strike(),null);
    hero.stunned=false;
    battle.sides.far[1].hp=40;
    assert.equal(strike(),null);
    battle.sides.far[1].hp=0;
    foe.wards.push({id:1});
    assert.equal(strike(),null);
    foe.wards=[];
    battle.finished=true;
    assert.equal(strike(),null);
});

test('the 85 HP medic is within the 84–92 player option, but the low roll cannot replace a heal',()=>{
    const {hero,buddy,battle,foe,choose,strike}=board();
    battle.islandScene='claw';
    hero.pips.normal=buddy.pips.normal=1;
    foe.hp=foe.maxHp=85;
    assert.equal(strike().hand.key,'burst');
    assert.equal(choose().key,'help');
    foe.hp=foe.maxHp=93;
    assert.equal(strike(),null);
});
