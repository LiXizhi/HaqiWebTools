import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installDungeons} from '../js/adventure_dungeons_core.js';
import {installRuneCatalog,runeObtainLines} from '../js/adventure_runes_core.js';
import {rollMonsterDrops} from '../js/monster_loot_core.js';

const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const {content,dataset}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));
content.worldMaps=Object.fromEntries(Object.entries(content.worldMapIndex.islands).map(([id,row])=>[id,JSON.parse(fs.readFileSync(new URL('../'+row.file,import.meta.url)))]));
installRuneCatalog(content,read('adventure/runes'));
installDungeons(content,dataset,read('adventure/dungeons'),read('kids/cards'));

test('rune source identifies a real playable Phoenix drop without promising its final rate',()=>{
 const source='config/Aries/Mob/MobTemplate_ShadowOfPhoenix.xml';
 const encounter=content.encounters.find(e=>!e.blocked?.length&&e.monsterIds?.some(id=>content.monsters[id].source===source));
 assert.ok(encounter);
 const monsters=encounter.monsterIds.map(id=>content.monsters[id]);
 assert.ok(rollMonsterDrops({seed:1,zone:encounter.zone},content,{id:'rune-check-1',monsterLootVersion:1},monsters).some(row=>row.itemId===23319));
 const line=runeObtainLines(content,23319).find(row=>row.includes('凤凰之影'));
 assert.match(line,/原表7%/);
 assert.match(line,/战斗可掉落/);
 assert.match(line,/掉落上限/);
});

test('rune source keeps unsupported tables and blocked or unloaded encounters unavailable',()=>{
 const lines=runeObtainLines(content,23319);
 assert.ok(lines.filter(row=>row.includes('原表10%')).every(row=>row.includes('此来源尚未开放掉落')));
 for(const encounters of [[],content.encounters.map(e=>({...e,blocked:['not migrated']}))]){
  const line=runeObtainLines({...content,encounters},23319).find(row=>row.includes('凤凰之影'));
  assert.match(line,/此来源尚未开放掉落/);
 }
 const unsupported={...content,items:{...content.items,23319:{...content.items[23319],kind:0}}};
 assert.match(runeObtainLines(unsupported,23319).find(row=>row.includes('凤凰之影')),/此来源尚未开放掉落/);
});
