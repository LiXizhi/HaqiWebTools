import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattleRoster,updateBattleRoster,battleStatusLabels} from '../js/views/adventure/view_adventure_battle_status.js';
import {CardRenderer} from '../js/card_renderer.js';

function el(tag,cls,...children){
    const node={tag,cls,children:children.flat(),style:{setProperty(){}},attrs:{},setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},append(child){this.children.push(child);}};
    if(tag==='canvas')node.getContext=()=>new Proxy({}, {get:()=>()=>{}});
    Object.defineProperties(node,{firstChild:{get(){return this.children[0];}},lastChild:{get(){return this.children.at(-1);}}});
    node.classList={toggle(k,on){node[k]=on;}};return node;
}
const unit=(id,side)=>({id,side,name:id,school:'ice',level:5,hp:100,maxHp:200,pips:{normal:2,power:1},standingWards:[],charms:[],wards:[],dots:[],hots:[]});
test('four combatants per side retain separate status, targeting, mana and self treatment',()=>{
    const battle={sides:{near:Array.from({length:4},(_,i)=>unit(`hero${i}`,'near')),far:Array.from({length:4},(_,i)=>unit(`mob${i}`,'far'))},resolved:{global:{stormChargingWardIds:[]},charms:{},wards:{}}};
    battle.sides.near[0].supportPetTraits={attack:3};
    battle.sides.near[1].passiveTraits={frugal:1};
    battle.sides.far[0].passiveTraits={vitality:2,frugal:1};
    const calls=[],options={heroId:'hero0',canTarget:u=>u.side==='far',target:id=>calls.push(id),el,button:(children,fn,cls)=>Object.assign(el('button',cls,children),{click:fn}),schoolNames:{ice:'寒冰'},colors:{ice:'#6ecbdc'}};
    const near=createBattleRoster(battle,'near',options),far=createBattleRoster(battle,'far',options);
    assert.equal(near.entries.length,4);assert.equal(far.entries.length,4);
    assert.ok(near.roster.cls.includes('roster-crowded'));assert.ok(far.roster.cls.includes('roster-crowded'));
    for(const row of [...near.entries,...far.entries]){
        assert.ok(!row.node.children.some(child=>child.cls?.includes('pet-trait-badges')));
        const heading=row.node.firstChild;
        assert.equal(heading.firstChild.cls,'combatant-school');
        assert.equal(heading.firstChild.attrs['aria-label'],'寒冰');
        assert.equal(heading.children[1].children[0],row.unit.name);
    }
    assert.equal(near.entries.filter(r=>r.node.cls.includes('is-self')).length,1);
    assert.ok(near.entries.every(r=>r.node.disabled));assert.ok(far.entries.every(r=>!r.node.disabled));
    far.entries[2].node.click();assert.deepEqual(calls,['mob2']);
    assert.equal(near.entries[0].node.children[2].attrs['aria-label'],'普通魔力 2，超级魔力 1');
    assert.equal(near.entries[0].node.children[2].children.length,3);
    const row=near.entries[0];updateBattleRoster([row],{hp:{hero0:180}});
    assert.equal(row.value.textContent,'180 / 200');assert.equal(row.fill.style.width,'90%');
    updateBattleRoster([row],{hp:{hero0:0}});assert.equal(row.node['is-defeated'],true);
    updateBattleRoster([row],null);assert.equal(row.value.textContent,'100 / 200');assert.equal(row.node['is-defeated'],false);
});
test('compact roster eligibility follows both teams, including asymmetric battles',()=>{
    const options={heroId:'hero',canTarget:()=>false,target:()=>{},el,button:(kids,fn,cls)=>el('button',cls,kids),schoolNames:{ice:'寒冰'}};
    for(const [nearCount,farCount,crowded] of [[1,1,false],[2,2,false],[1,3,true],[4,1,true],[4,4,true]]){
        const battle={sides:{near:Array.from({length:nearCount},(_,i)=>unit(`hero${i}`,'near')),far:Array.from({length:farCount},(_,i)=>unit(`mob${i}`,'far'))},resolved:{}};
        for(const side of ['near','far'])assert.equal(createBattleRoster(battle,side,options).roster.cls.includes('roster-crowded'),crowded);
    }
});
test('corner status preserves charm, ward, periodic and stun information',()=>{
    const u={...unit('hero','near'),charms:[1],wards:[{id:2}],dots:[{ticks:[{dmg:10},{dmg:10}]}],hots:[{ticks:[20]}],stunned:true};
    assert.deepEqual(battleStatusLabels(u,{resolved:{
        charms:{1:{boost_damage:45,school:'fire',positive:true,desc:'提升攻击'}},
        wards:{2:{boost_damage:-80,school:'ice',positive:true,desc:'抵御伤害'}},
    }}),['下次烈火攻击加 45%','受到的寒冰攻击减 80%','持续伤害 · 剩余2回合','持续治疗 · 剩余1回合','眩晕']);
});
test('corner status exposes reflection capacity and remaining stealth rounds',()=>{
    const current={...unit('hero','near'),reflectAmount:250,stealth:true,stealthRounds:2};
    assert.deepEqual(battleStatusLabels(current,{resolved:{}}),['反射盾 250','隐身 · 2回合']);
    current.reflectAmount=0;current.stealthRounds=null;
    assert.deepEqual(battleStatusLabels(current,{resolved:{}}),['隐身']);
});
test('variant qualities use a thick bottom strip without a whole-card outline',()=>{
    for(const color of [null,'#93ee87','#80c9ff','#d09aff','#ffdb70']){
        const rects=[],strokes=[];
        const c=new Proxy({fillRect(...args){rects.push({color:this.fillStyle,args});},strokeRect(...args){strokes.push(args);},createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>k in o?o[k]:()=>{}});
        const renderer=new CardRenderer({images:new Map([['frame:ice',{}]]),effects:{cards:{test:{base:'test',variant:{rank:'quality'},name:'测试'}},variantAuras:{quality:{color}}},drawSubject(){}});
        renderer.draw(c,{key:'test',type:'Pass',spellSchool:'ice',params:{}},{details:false});
        assert.equal(strokes.length,0);
        assert.equal(rects.some(r=>r.color===color&&r.args.join(',')==='7,441,288,15'),!!color);
    }
});


test('capture chance remains visible and accessible after roster updates',()=>{
 const battle={sides:{near:[unit('hero','near')],far:[unit('mob','far')]},resolved:{}};
 const rows=createBattleRoster(battle,'far',{heroId:'hero',canTarget:()=>true,target:()=>{},targetHint:()=> '捕捉成功率 23.5%',el,button:(kids,fn,cls)=>el('button',cls,kids),schoolNames:{ice:'寒冰'}});
 updateBattleRoster(rows.entries);const row=rows.entries[0];
 assert.equal(row.node.lastChild.hidden,false);assert.equal(row.node.lastChild.children[0],'捕捉成功率 23.5%');
 assert.match(row.node.attrs['aria-label'],/捕捉成功率 23.5%/);assert.match(row.node.title,/捕捉成功率 23.5%/);
 updateBattleRoster(rows.entries,{hp:{mob:80}});assert.match(row.node.attrs['aria-label'],/捕捉成功率 23.5%/);
});


test('duplicate names keep stable side-local labels in intents and clickable roster after defeat',async()=>{
 const {dungeonEnemyIntentInfo}=await import('../js/dungeon_tactics_core.js');
 const {battleUnitDisplayName}=await import('../js/battle_unit_labels.js');
 const {setTranslator}=await import('../js/locale_runtime.js');
 const a=unit('mob0','far'),b=unit('mob1','far'),hero=unit('hero','near');
 a.name=b.name=hero.name='火毛怪';
 const cards={Ice_GlobalShield:{key:'Ice_GlobalShield',type:'Shield'},Fire_FireDamageBlade:{key:'Fire_FireDamageBlade',type:'Blade'}};
 a.template={school:'fire',pool:[{key:'Ice_GlobalShield'}],dungeonTactic:{version:1,role:'charger'}};
 b.template={school:'fire',pool:[{key:'Ice_GlobalShield'}],dungeonTactic:{version:1,role:'warden'}};
 const battle={turn:1,sides:{near:[hero],far:[a,b]},resolved:{cards}};
 setTranslator(s=>s==='火毛怪'?'Fire Furball':s,'en');
 try{
  const calls=[],options={heroId:'hero',canTarget:()=>true,target:id=>calls.push(id),el,button:(kids,click,cls)=>Object.assign(el('button',cls,kids),{click}),schoolNames:{ice:'Ice'}};
  const roster=createBattleRoster(battle,'far',options);
  assert.match(dungeonEnemyIntentInfo(battle).detail,/火毛怪 · 1：强化.*火毛怪 · 2：护盾/,'core labels are independent of the active UI language');
  assert.match(dungeonEnemyIntentInfo(battle,battleUnitDisplayName).detail,/Fire Furball · 1：强化.*Fire Furball · 2：护盾/);
  updateBattleRoster(roster.entries);
  for(const [i,row] of roster.entries.entries()){
   assert.equal(row.node.firstChild.children[1].children[0],'Fire Furball · '+(i+1));
   assert.ok(row.node.title.startsWith('Fire Furball · '+(i+1)));
   assert.ok(row.node.attrs['aria-label'].startsWith('Fire Furball · '+(i+1)));
  }
  a.hp=0;updateBattleRoster(roster.entries);
  assert.match(dungeonEnemyIntentInfo(battle,battleUnitDisplayName).detail,/^Fire Furball · 2：护盾/);
  roster.entries[1].node.click();assert.deepEqual(calls,['mob1']);
  assert.equal(createBattleRoster(battle,'near',options).entries[0].displayName,'Fire Furball');
  assert.equal(a.name,'火毛怪');assert.equal(b.name,'火毛怪');
 }finally{setTranslator(null);}
});

for(const locale of ['en','ja','ko'])test(`roster announces team, school and pip counts in ${locale}`,async()=>{
 const fs=await import('node:fs');
 const {setTranslator}=await import('../js/locale_runtime.js');
 const {lookup,parseLocaleFile}=await import('../js/locale_core.js');
 const dictionary=parseLocaleFile(fs.readFileSync(new URL(`../data/adventure/locale/${locale}.txt`,import.meta.url),'utf8'));
 setTranslator(s=>lookup(s,locale,{[locale]:dictionary}),locale);
 try{
  const hero=unit('hero','near'),mob=unit('mob','far'),battle={sides:{near:[hero],far:[mob]},resolved:{}};
  const calls=[],options={heroId:'hero',canTarget:u=>u.side==='far',target:id=>calls.push(id),el,button:(kids,click,cls)=>Object.assign(el('button',cls,kids),{click}),schoolNames:{ice:'寒冰'}};
  for(const side of ['near','far']){
   const {roster,entries}=createBattleRoster(battle,side,options),row=entries[0];
   assert.equal(roster.attrs['aria-label'],lookup(side==='far'?'敌方队伍状态':'我方队伍状态',locale,{[locale]:dictionary}));
   assert.equal(row.node.firstChild.firstChild.attrs['aria-label'],lookup('寒冰',locale,{[locale]:dictionary}));
   assert.doesNotMatch(row.manaLabel,/chance|確率|확률/);
   assert.match(row.manaLabel,/2/);assert.match(row.manaLabel,/1/);
   updateBattleRoster(entries);
   assert.ok(row.node.attrs['aria-label'].includes('100 / 200'));
   assert.ok(row.node.attrs['aria-label'].includes(row.manaLabel));
   assert.equal(row.node.disabled,side==='near');
   if(side==='far')row.node.click();
  }
  assert.deepEqual(calls,['mob']);
 }finally{setTranslator(null);}
});