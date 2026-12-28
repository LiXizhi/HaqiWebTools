import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {habitats} from '../js/wildlife_core.js';
import {createWorld,walkable,distance,findPath,followPath,clearSegment,WALK_SPEED} from '../js/adventure_world_core.js';
import {sceneryCoversActor} from '../js/adventure_island_layout_core.js';
import {inMonsterTerritory} from '../js/adventure_monster_motion_core.js';
import {defaultParams} from '../js/combat_params_core.js';
import {installDungeonIndex} from '../js/adventure_dungeons_core.js';
import {installNpcCatalog} from '../js/adventure_npc_core.js';
import {installNpcArt} from '../js/adventure_npc_art_core.js';
import {createCampToys} from '../js/camp_toys.js';

const read=name=>JSON.parse(readFileSync(new URL('../data/adventure/'+name+'.json',import.meta.url)));
const content=read('chapter');
content.balanceParams=defaultParams('kids');
content.worldMaps={camp:read('maps/camp'),town:read('maps/town')};
content.dungeonJourneys=read('dungeon-journeys');
installDungeonIndex(content,read('dungeon-index'));
installNpcCatalog(content,read('npc-catalog'));
installNpcArt(content,read('npc-art'));
// Include post-intro quest markers when checking existing interactions.
const camp=createWorld('camp',content,{zone:'camp',level:20});
createCampToys({warm(){}}).prepare(camp);
const worlds={camp,town:createWorld('town',content)};

for(const [zone,world] of Object.entries(worlds)){
    test(zone+' tracks are on walkable ground, both hiding places are clear of NPCs and reachable',()=>{
        const sites=habitats.filter(h=>h.zone===zone);
        assert.equal(sites.length,zone==='camp'?16:6);
        const objects=[...world.npcs,...world.landmarks,world.portal,...(world.campToyTargets||[])];
        for(const p of sites){
            assert.ok(clearSegment(world,p.a,p.b),p.name);
            assert.ok(sites.every(q=>p===q||distance(p,q)>260),p.name);
            for(const point of [p,p.a,p.b]){
                assert.ok(walkable(world,point.x,point.y),p.name);
                assert.ok(objects.every(n=>distance(n,point)>=100),p.name);
                assert.ok(![...world.trees,...world.buildings].some(n=>sceneryCoversActor(n,point)),p.name);
                assert.ok(!world.encounters.some(n=>inMonsterTerritory(world,n,point)),p.name);
                let pos=world.layout.initialSpawn||world.layout.spawn;
                let path=findPath(world,pos,point);
                for(let step=0;path.length&&step<500;step++){
                    const next=followPath(world,pos,path,WALK_SPEED/10);
                    assert.ok(!next.blocked,p.name);
                    path=next.path;
                    pos=next.position;
                }
                assert.ok(distance(pos,point)<1,p.name);
            }
        }
    });
}
