import {localRolePending} from '../../adventure_local_coop_core.js';
import {buildBattleResultViewModel} from './battle_view_model.js';
import {createRng} from '../../rng_core.js';

// Mirror settlement order on a private RNG. Rendering never consumes a drop roll.
export function buildLocalBattleResults({saves,battle,pending,assets,now=Date.now()}){
 const state=battle.rng.state();
 const rng=createRng(state||((-0x6d2b79f5)>>>0));
 if(state===0)rng.int(1,100);
 const ids=battle.localHumanIds||Object.keys(battle.localHumans||{});
 return saves.map((save,owner)=>{
  const checkpoint=localRolePending(pending,saves,owner);
  const roleSave={...save,zone:saves[0].zone,dungeonRuns:saves[0].dungeonRuns,pendingEncounter:checkpoint};
  const resources=battle.localHumans?.[ids[owner]]||{};
  const view={...battle,...resources,rng,campfireBuff:checkpoint.campfireBuff};
  const result=buildBattleResultViewModel({save:roleSave,battle:view,assets,now});
  const monsterId=checkpoint.monster?.id??assets.content.encounters?.find(e=>e.id===checkpoint.encounterId)?.monsterId;
  if(result.won&&!result.rewardExhausted&&!battle.redMushroom&&!battle.tacticsField&&monsterId==='water-bubble')rng.int(1,100);
  return result;
 });
}
