// Web story encounters use existing kids spells, wards and targeting. Only
// the active quest at a matching wild ring can opt a new checkpoint in.
import {defaultParams} from './combat_params_core.js';
import {isAlive,appendWard} from './combat_unit_core.js';
import {lockPhoenixTarget,phoenixLoan,notePhoenixShield} from './phoenix_trial_core.js';
import {rescueGoal} from './firebird_rescue_core.js';

const missions={
    40010:[62102,'shell','loot:70008'],40019:[62103,'chase','loot:70046'],
    40017:[62105,'spell','loot:70010'],40011:[62106,'claw','kill:40011'],
    40018:[62107,'swarm','kill:40018'],40113:[62108,'ice','loot:70047'],
    40026:[62113,'tide','kill:40026'],40112:[62126,'chief','kill:40112'],
    40021:[62129,'shadow','kill:40021'],
    40003:[62119,'snow','kill:40003'],40114:[62122,'wings','kill:40114'],40047:[62124,'puppet','kill:40047'],
};

// An explicit result button may resume only the objective just fought.
export function islandReturnQuest(scene){
    if(!scene)return null;
    const key=scene==='ambush'?'chase':scene;
    return Object.values(missions).find(row=>row[1]===key)?.[0] ?? null;
}

export function islandEncounter(save,c,id){
    if(save.zone!=='fire'||save.openingJourney?.version!==1||save.coopRun)return;
    const ring=c.encounters.find(e=>e.id===id);
    if(ring?.zone!=='fire'||ring.legacyOnly)return;
    // The trial is a single placed creature, not a wild arena group.
    const trial=id==='island:fire:config/Aries/Mob/MobTemplate_ShadowOfPhoenix.xml';
    if(!trial&&ring.monsterIds?.length!==1)return;
    const source=c.monsters[trial?ring.monsterId:ring.monsterIds[0]]?.source;
    const goal=c.catalogQuests?.paths[source?.toLowerCase()];
    const nest=rescueGoal(save);
    if(nest?.phase==='guard'&&nest.guard===id){
        if(nest.route==='tracks'&&goal===40046)return 'nest';
        if(nest.route==='call'&&goal===40016)return 'tentacle';
    }
    if(!missions[goal]||trial!==(goal===40021))return;
    const [quest,scene,progress]=missions[goal],state=save.quests?.[quest];
    if(!state?.accepted||state.claimed||state.progress?.[progress])return;
    if(scene==='chief'&&state.progress?.chiefFreed===1)return;
    if(scene==='tide'&&save.firebirdRescue?.phase!=='done')return;
    if(scene==='chase'&&state.progress?.sugarTrail===1)return 'ambush';
    return scene;
}

const spark=['控心火种','Fire_SingleAttack_Level0_45'];
const helpers={
    spell:spark,chief:spark,
    claw:['泡沫医师','Life_SingleHeal_Level0'],
    swarm:['小火蟹','Fire_SingleAttack_Level0_45'],
    tentacle:['缠人的触手','Ice_SingleAttack_Level0_45'],
};
export function islandFormation(base,checkpoint){
    const key=checkpoint.islandScene;
    if(!Object.hasOwn(helpers,key)||base.length!==1||checkpoint.localHumans)return base;
    const [leader]=base,[name,card]=helpers[key];
    const params=defaultParams('kids').adventure;
    const hp=key==='swarm'?params.fieldSparkHp:params.fieldHealerHp;
    const helper={
        ...leader,name,hp,maxHp:hp,controlSpark:helpers[key]===spark,attributes:{...leader.attributes,hp,experience_pts:0,joybean_count:0},
        coins:0,xp:0,captureDisabled:true,speciesId:undefined,fieldHelper:true,genes:[],
        sequences:[[{round:'1',card,target_hostile:'threat_highest',target_friendly:'max_max_hp'}]],
        pool:[{key:card,weight:1}],
    };
    return key==='swarm'?[leader,helper,{...helper}]:[leader,helper];
}

// 45 is the native single-hit barrier. 38 is the all-school trap. The
// engine consumes them, including on a hit from a pet or a damage tick.
const barrier=45,weakness=38;
export function isIslandGuard(scene){
    return scene==='ice'||scene==='nest';
}
export function startIslandScene(a,key,guardVersion){
    if(!key||a.localHumans)return;
    a.islandScene=key;
    if(isIslandGuard(key)&&guardVersion===1)a.islandGuardVersion=1;
    if(key==='shadow')lockPhoenixTarget(a);
    const [enemy,helper]=a.sides.far;
    if(['shell','chase','spell','tentacle'].includes(key))appendWard(enemy,barrier);
    if(key==='ambush')appendWard(enemy,weakness);
    if(key==='claw'||key==='chief')appendWard(helper,barrier);
}

const plans={
    shell:'铁壳挡住第一击。用零费或一费攻击敲开，给伙伴露出弱点。',
    chase:'噬灵鼠快跑了！先放陷阱绊住它。也能喊队友集火。',
    ambush:'顺着糖渍抄了近路！它没来得及跑，第一击更重。',
    spell:'火鸟被控制了！打掉后排的控心火种就能救它。',
    claw:'蟹钳护着医师。先打烈火蟹，再收拾后排。',
    swarm:'小火蟹会护住首领。趁它们出手前群攻！',
    ice:'守住冰糕！先给队友加盾，能冻住偷吃的老鼠。',
    nest:'小栗在巢里！先用护盾护住鸟巢，食蚁兽会撞晕。',
    tentacle:'小啾啄了两下。先打触手，守卫会露出弱点！',
    tide:'这回合和小鸟合击，躲开潮水！',
};
// The medic can fall or spend its single-use ward before the crab falls.
export function crabProtectsMedic(battle){
    if(battle?.islandScene!=='claw')return false;
    const [crab,medic]=battle.sides.far;
    return !!(crab&&medic&&isAlive(crab)&&isAlive(medic)&&medic.wards?.some(w=>w.id===barrier));
}
export function chiefSpark(a){
    if(a?.islandScene!=='chief'||a.finished)return null;
    const [chief,spark]=a.sides.far;
    return chief&&spark&&isAlive(chief)&&isAlive(spark)?spark:null;
}
export function sparkShielded(spark){
    return spark.wards.some(w=>w.id===barrier);
}
export function islandCue(a){
    if(!a?.islandScene||a.finished)return '';
    const spark=chiefSpark(a);
    if(spark)return sparkShielded(spark)?'还记得控心火种吗？用小招破它的盾，别伤首领！':'火种的盾破了！再打火种，救下首领！';
    if(a.islandScene==='chief')return '首领倒下了，还要熄灭控心火种。';
    if(a.turn===1)return a.islandScene==='claw'&&!crabProtectsMedic(a)?'':plans[a.islandScene]||'';
    if(a.turn===2&&a.islandResult)return a.islandResult;
    const [leader,helper]=a.sides.far;
    if(a.islandScene==='spell'&&isAlive(leader))return plans.spell;
    if(a.islandScene==='tentacle'&&isAlive(helper))return plans.tentacle;
    if(crabProtectsMedic(a))return plans.claw;
    return '';
}

export const echoStrike={
    id:'rescue:echo',name:'小啾',route:'call',key:'Storm_SingleAttack_Level3',
    action:'回声引雷',cue:'触手松开了！跟着第二声啾引雷反击。威力大，有失手的风险。',
};
export function islandLoan(a){
    if(a?.islandScene==='shadow')return phoenixLoan(a);
    if(a?.islandScene==='tentacle'&&a.turn===a.echoTurn)return echoStrike;
    const npc={swarm:36206,ice:36207,nest:36207}[a?.islandScene];
    if(!npc||a.turn!==1)return null;
    const area=a.islandScene==='swarm';
    return {id:npc,key:area?'Fire_AreaAttackWithDOT_Level4':'Ice_GlobalShield',area,
        action:area?'群攻蟹群':a.islandScene==='nest'?'举盾护巢':'冰封冰糕',cue:plans[a.islandScene]};
}

function uncover(u){
    const w=u.wards.find(w=>w.id===barrier);
    if(w)w.id=0;
}
export function prepareIslandAction(a,decision){
    if(a.turn!==1||a.islandScene!=='chase')return;
    const focus=(decision.squadIntent?.intent||decision.squadIntent)==='focus'||decision.chatRequest==='attack';
    if(focus&&a.sides.near.slice(1).some(u=>isAlive(u)&&!u.stunned&&!(u.freezeRounds>0)&&
        (!decision.squadIntent?.allyId||u.id===decision.squadIntent.allyId))){
        uncover(a.sides.far[0]);
        appendWard(a.sides.far[0],weakness);
        a.islandResult='伙伴堵住了退路，你们的第一击更重！';
    }
}

// The order is only a request. Look at this cast's applied effects, so a
// fizzled spell, an enemy trap, stealth or a shield from a prior turn cannot count.
function appliedShield(a,event){
    if(a.unitsById[event.target]?.side!=='near')return false;
    // The hero may take the mentor's self-shield. A companion must
    // protect someone else, not solve the encounter by defending itself.
    if(event.caster===event.target&&event.caster!==a.sides.near[0].id)return false;
    if(event.type==='absorb')return !event.label&&event.amount>0;
    return event.type==='ward'&&event.ids?.some(id=>{
        const ward=a.resolved.wards[id];
        return ward?.positive===true&&ward.boost_damage<0;
    });
}

export function afterIslandSpell(a,card,target,start,ok){
    if(a.islandScene==='shadow'&&ok)notePhoenixShield(a,card,target);
    if(!a.islandScene||!ok||a.turn!==1)return;
    const [leader]=a.sides.far;
    const events=a.events.slice(start);
    const hit=events.some(e=>e.type==='damage'&&e.target===leader.id);
    const ward=card.type==='Wards'&&a.resolved.wards[card.params?.wards];
    switch(a.islandScene){
    case 'shell':
        if(hit&&Number(card.pipcost)<=1){
            appendWard(leader,weakness);
            a.islandResult='小招敲开了铁壳！裂缝让下一击更强。';
        }else if(hit)a.islandResult='大招被壳挡住了。下次用零费或一费攻击，再让伙伴打裂缝。';
        break;
    case 'chase':
        if(!a.islandResult&&ward&&ward.boost_damage>0&&target===leader){
            uncover(leader);
            a.islandResult='陷阱绊住了噬灵鼠，追上它了！';
        }else if(!a.islandResult&&hit)a.islandResult='它躲开了第一击！下次先喊集火或放陷阱。';
        break;
    case 'ice': case 'nest': {
        // The first shield earns one opening, even if a follow-up attack
        // already consumed the weakness before a second ally casts.
        if(a.islandResult)break;
        const shield=a.islandGuardVersion===1 && events.find(e=>appliedShield(a,e));
        const legacy=a.islandGuardVersion===undefined && ward?.boost_damage<0 && target.side==='near';
        if(!shield&&!legacy)break;
        leader.stunned=true;
        appendWard(leader,weakness);
        const partner=shield&&shield.caster!==a.sides.near[0].id;
        if(a.islandScene==='nest')a.islandResult=partner?'伙伴举盾护巢，食蚁兽撞晕了！':'护盾保住了鸟巢，食蚁兽撞晕了！';
        else a.islandResult=partner?'伙伴护住了冰糕，小偷冻住了！':'护盾保住了冰糕，小偷冻住了！';
        break;
    }
    case 'tide':
        if(a.fieldCast?.ok&&a.fieldCast.turn===a.turn&&a.firebirdSupport){
            a.tideEscaped=true;
            a.islandResult='小鸟带大家跳上了岸，避开第一波潮水！';
        }
        break;
    }
}

// Called at the same boundaries as victory, after each actor and each tick.
// Freeing the warrior is a real alternate win, with no kill credit elsewhere.
export function islandObjective(a){
    const [leader,helper]=a.sides.far;
    if(!helper)return false;
    if((a.islandScene==='spell'||a.islandScene==='chief')&&!isAlive(helper)&&isAlive(leader)){
        const hit=a.events.findLast(e=>(e.type==='damage'||e.type==='dot')&&e.target===helper.id);
        const actor=a.unitsById[hit?.caster];
        const who=actor===a.sides.near[0]?'你':actor?.name;
        const line=who?who+'扑灭了控心火种！':'火种熄灭了！';
        if(a.islandScene==='chief'){
            a.chiefFreed=true;
            a.islandResult=line+'首领清醒了！生命 '+leader.hp+' / '+leader.maxHp+'。';
        }else{
            a.islandResult=line+'火鸟战士清醒过来，把火焰果交给你。';
            a.warriorFreed=true;
        }
        return true;
    }
    if(a.islandScene==='claw'&&!isAlive(leader)&&isAlive(helper)&&!a.islandResult&&helper.wards.some(w=>w.id===barrier)){
        uncover(helper);
        a.islandResult='蟹钳松开了，医师失去了保护。';
    }
    if(a.islandScene==='tentacle'&&!isAlive(helper)&&!a.islandResult){
        uncover(leader);
        appendWard(leader,weakness);
        a.echoTurn=a.turn+1;
        a.islandResult='触手松开了！小啾找到了守卫的弱点。';
    }
    return false;
}
