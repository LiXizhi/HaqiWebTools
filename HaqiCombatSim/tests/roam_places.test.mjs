import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roamPlaces} from '../js/roam_places_core.js';
import {createWorld,walkable,distance,findPath,followPath,clearSegment,WALK_SPEED} from '../js/adventure_world_core.js';
import {sceneryCoversActor} from '../js/adventure_island_layout_core.js';
import {inMonsterTerritory} from '../js/adventure_monster_motion_core.js';
import {defaultParams} from '../js/combat_params_core.js';
import {installDungeonIndex} from '../js/adventure_dungeons_core.js';
import {installNpcCatalog} from '../js/adventure_npc_core.js';
import {installNpcArt} from '../js/adventure_npc_art_core.js';
import {createCampToys} from '../js/camp_toys.js';
import {createFrameContextBuilder} from '../js/adventure/renderer/frame_context.js';
import {fishingSpot} from '../js/adventure_fishing_spot_core.js';
import {gatheringNodes,gatheringParams} from '../js/adventure_gathering_core.js';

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

test('two different discoveries are in view from a new guest’s first step',()=>{
    const position=camp.layout.initialSpawn;
    const {computeCameraOrigin}=createFrameContextBuilder({cameraZoom:{value:1}});
    const phone={w:360,h:640,dpr:2};
    const camera=computeCameraOrigin(camp,{position},phone);
    for(const point of roamPlaces.slice(0,2)){
        assert.equal(point.zone,'camp');
        assert.ok(distance(position,point)>=160&&distance(position,point)<=200);
        const x=(point.x-camera.x)*camera.scale,y=(point.y-camera.y)*camera.scale;
        assert.ok(x>32&&x<phone.w-32&&y>100&&y<phone.h-100,point.name);
        assert.ok(clearSegment(camp,position,point));
    }
    assert.ok(distance(roamPlaces[0],roamPlaces[1])>270);
});

function checkWalk(world,start,end,label){
    let path=findPath(world,start,end),position=start;
    for(let step=0;path.length&&step<400;step++){
        const next=followPath(world,position,path,WALK_SPEED/10);
        assert.ok(!next.blocked,label);
        path=next.path;
        position=next.position;
        assert.ok(!world.encounters.some(e=>inMonsterTerritory(world,e,position)),label);
    }
    assert.ok(distance(position,end)<1,label);
}

for(const [zone,world] of Object.entries(worlds)){
    test(zone+' discoveries and both players’ spots are visible, clear and reachable on foot',()=>{
        const places=roamPlaces.filter(p=>p.zone===zone);
        assert.equal(places.length,zone==='camp'?12:6);
        const objects=[...world.npcs,...world.landmarks,world.portal,...(world.campToyTargets||[])];
        for(const p of places){
            assert.ok(p.en&&p.name);
            assert.ok(places.every(q=>p===q||distance(p,q)>270),p.name);
            assert.ok(distance(p.a,p.b)>165&&clearSegment(world,p.a,p.b),p.name);
            for(const side of [p.a,p.b])assert.ok(distance(side,p)>=100&&distance(side,p)<=135,p.name);
            for(const point of [p,p.a,p.b]){
                const label=p.name+' ('+point.x+','+point.y+')';
                assert.ok(walkable(world,point.x,point.y),label);
                assert.ok(objects.every(o=>distance(o,point)>=100),label);
                assert.ok(world.encounters.every(o=>distance(o,point)>200),label);
                assert.ok(![...world.trees,...world.buildings].some(o=>sceneryCoversActor(o,point)),label);
                checkWalk(world,world.layout.initialSpawn||world.layout.spawn,point,label);
            }
        }
    });
}

test('both partners can cast from the four beaches and gather different items by the gate',()=>{
    const shores=roamPlaces.filter(p=>['西南海湾','码头东岸','南岸沙滩','东海岸'].includes(p.name));
    assert.equal(shores.length,4);
    for(const place of shores){
        for(const point of [place,place.a,place.b]){
            const cast=fishingSpot(worlds[place.zone],point,{x:point.x,y:point.y+165});
            assert.ok(cast&&distance(cast.shore,point)===0,place.name);
        }
    }
    const gate=roamPlaces.find(p=>p.name==='南门小径');
    const config=read('gathering'),params=gatheringParams(content);
    const items=[gate.a,gate.b].map(p=>gatheringNodes(camp,p,config,params).find(node=>distance(node,p)<params.gatherDistance)?.itemId);
    assert.deepEqual(items,['stone','flower']);
});
