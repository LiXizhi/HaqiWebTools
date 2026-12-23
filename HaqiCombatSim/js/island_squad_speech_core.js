// Party speech in the player's Firebird field ring. Never feed a line back
// into a decision. Acknowledging a request is different from landing a spell.
import {battleUnitDisplayName} from './battle_unit_labels_core.js';

export function islandSquad(battle) {
    return !!battle?.openWorldRing?.encounterId?.startsWith('island:fire:') &&
        !battle.localHumans && !battle.localHumanIds?.length;
}

const phrases = {
    boss: ['一起打首领！',"Let's hit the boss!",'一緒にボスを狙おう！','같이 보스를 노리자!'],
    again: ['接着进攻！','Keep attacking!','攻め続けよう！','계속 공격하자!'],
    focus: ['好，我们一起打！',"Let's attack together!",'一緒に攻めよう！','같이 공격하자!'],
    heal: ['收到，先顾血量！','Got it. Health first!','了解、回復優先！','알겠어, 회복 먼저!'],
    shield: ['收到，先防守！','Defense first!','まずは守ろう！','일단 방어부터!'],
    combo: ['好，准备配合！','Ready for a combo!','連携しよう！','연계하자!'],
    switchHeal: ['好，改成先回血！','Okay, healing first!','回復に変更だね！','회복 우선으로 변경!'],
    switchFocus: ['好，改成一起打！','Okay, let’s attack!','攻撃に変更だね！','공격으로 변경!'],
    swarm: ['两只小蟹也来了！','Two little crabs, too!','子ガニも二匹いるよ！','작은 게도 두 마리야!'],
    lastCrab: ['只剩首领了！','Just the boss left!','あとはボスだけ！','이제 보스만 남았어!'],
    followBird: ['跟着小鸟！','Follow the bird!','小鳥についていこう！','아기 새를 따라가자!'],
    ashore: ['谢谢！我们上岸了！','Thanks! We made it!','ありがとう！助かったよ！','고마워! 무사히 도착했어!'],
    spark: ['先找控心火种！','Find the spark first!','火種を探そう！','불씨부터 찾자!'],
    shadow: ['影子盯上我了！',"It's aiming at me!",'私が狙われた！','날 노리고 있어!'],
    marked: ['影子盯上了 @！',"It's aiming at @!",'@が狙われた！','@ 조심해!'],
    strikeBack: ['一起反击！',"Let's hit back!",'一緒に反撃しよう！','같이 반격하자!'],
    counter: ['挡住了！一起引雷！',"Blocked it! Let's strike!",'防げた！反撃だ！','막았어! 반격하자!'],
    danger: ['你的血量不多了！','Your health is low!','HPが少ないよ！','체력이 얼마 안 남았어!'],
    watch: ['它要打你，小心！',"Watch out! It's after you!",'狙われてるよ！','널 노리고 있어!'],
    charge: ['它在蓄力，趁现在！',"It's charging. Now's our chance!",'力をためてる、今だ！','힘을 모으고 있어, 지금이야!'],
    miss: ['没打中，再试一次！','Missed! Try again!','外れた！もう一度！','빗나갔어! 다시 해 보자!'],
    broken: ['打掉一层盾了！','One shield down!','盾を一枚破ったよ！','보호막 하나 깼어!'],
    block: ['护盾挡住了一部分！','The shield helped!','盾で軽減できたよ！','보호막이 피해를 줄였어!'],
    topped: ['你回满了！恢复 @ 点。','Full health! +@ HP!','全快だよ！HP+@！','체력 가득! +@!'],
    healed: ['给你回了 @ 点血！','You got @ HP back!','HPを@回復したよ！','체력 @ 회복했어!'],
    thanks: ['谢谢！回了 @ 点血！','Thanks! +@ HP!','ありがとう！HP+@！','고마워! 체력 +@!'],
    ouch: ['小心，你掉了 @ 点血！','Ouch! You lost @ HP!','HPが@減ったよ！','체력이 @ 줄었어!'],
};

export function squadSpeech(key,languages,arg) {
    const row=Object.hasOwn(phrases,key)&&phrases[key];
    if(!row)return null;
    const [zh,en,ja,ko]=row;
    const lines={zh,en,ja,ko};
    const lang=typeof languages==='string'?languages:languages?.lang;
    const native=languages?.native;
    const fill=s=>s.replace('@',()=>String(arg));
    const hint=native!==lang&&Object.hasOwn(lines,native)?lines[native]:lang==='zh'?en:zh;
    return {text:fill(Object.hasOwn(lines,lang)?lines[lang]:en),hint:fill(hint)};
}

export function orderSpeech(order,previous,lang,battle,hp) {
    if(!['focus','heal','shield','combo'].includes(order))return null;
    const changed=previous&&previous!==order;
    if(!changed&&order==='focus'&&battle){
        const [leader,...helpers]=battle.sides.far;
        const visible=u=>hp?hp[u.id]:u.hp;
        if(battle.islandScene==='swarm'&&leader&&visible(leader)>0&&helpers.length&&helpers.every(u=>visible(u)===0))
            return squadSpeech('boss',lang);
        if(battle.lastDecision?.squadIntent?.intent==='focus')return squadSpeech('again',lang);
    }
    return squadSpeech(changed&&order==='heal'?'switchHeal':changed&&order==='focus'?'switchFocus':order,lang);
}

// Called only in the pick phase. Never read queued AI choices or a future turn.
export function islandTurnSpeech(battle,speaker,lang) {
    const {turn,islandScene:scene,sides:{near:[hero],far},phoenixMark:mark,phoenixGuard:guard}=battle;
    if(battle.finished||hero.hp<=0)return null;
    if(scene==='shadow'){
        const target=battle.unitsById[mark?.targetId];
        if(mark?.turn===turn&&target?.hp>0)return squadSpeech(target===speaker?'shadow':'marked',lang,battleUnitDisplayName(battle,target));
        return guard?.turn===turn-1&&battle.unitsById[guard.targetId]?.hp>0?squadSpeech('counter',lang):null;
    }
    if((scene==='chief'||scene==='spell')&&far.slice(1).some(u=>u.hp>0))return squadSpeech('spark',lang);
    if(scene==='swarm'&&far.filter(u=>u.hp>0).length===3&&turn===1)return squadSpeech('swarm',lang);
    if(scene==='tide'&&battle.firebirdSupport){
        if(turn===1)return squadSpeech('followBird',lang);
        if(turn===2&&battle.tideEscaped)return squadSpeech('ashore',lang);
    }
    if(turn===2&&battle.islandGuardVersion===1&&battle.islandResult)return squadSpeech('strikeBack',lang);
    if(hero.hp<hero.maxHp*.4)return squadSpeech('danger',lang);
    const first=battle.tacticalEncounter?.intents?.find(e=>e.turn===turn&&e.caster===far[0]?.id);
    if(first?.kind==='attack'&&first.scope==='single'&&first.targetId===hero.id)return squadSpeech('watch',lang);
    if(first?.effect==='蓄力')return squadSpeech('charge',lang);
    return null;
}

// Resolution has already advanced the simulation. Count only HP shown up to
// this exact impact, including the zero that identifies the final small crab.
export function islandImpactSpeech(battle,event,hp,speaker,lang) {
    const {type,target,caster,amount,targetId}=event;
    const {near:[hero],far}=battle.sides;
    if(type==='fizzle'&&caster===hero.id)return squadSpeech('miss',lang);
    if(type==='tactic_shield_break'&&far.some(u=>u.id===targetId))return squadSpeech('broken',lang);
    if(type==='tactic_block'&&targetId===hero.id)return squadSpeech('block',lang);
    if(!(amount>0))return null;
    if(type==='heal'){
        if(caster===speaker.id&&target===hero.id)return squadSpeech('healed',lang,amount);
        if(caster===hero.id&&target===speaker.id)return squadSpeech('thanks',lang,amount);
        // A pet may answer the heal request before the speaking ally acts.
        if(target===hero.id&&hp[target]===hero.maxHp&&battle.sides.near.slice(1).some(u=>u.id===caster))
            return squadSpeech('topped',lang,amount);
    }
    if(type!=='damage'||event.periodic||event.label==='reflection')return null;
    if(battle.islandScene==='swarm'&&far.slice(1).some(u=>u.id===target)&&
        hp[far[0].id]>0&&far.slice(1).every(u=>hp[u.id]===0))return squadSpeech('lastCrab',lang);
    if(target===hero.id&&hp[target]>0&&amount>=hero.maxHp*.25)return squadSpeech('ouch',lang,amount);
    return null;
}
