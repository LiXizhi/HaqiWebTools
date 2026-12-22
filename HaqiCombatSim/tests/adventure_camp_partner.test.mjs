import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makePartner,growPartner,partnerDay,planPartner,validateCampPartner} from '../js/camp_partner_core.js';
import {createAdventure,parseSave,playerSpec} from '../js/adventure_save_core.js';
import {createRoleStore} from '../js/adventure_roles.js';
import {createRuntimeStore} from '../js/adventure_runtime_store.js';
import {saveLocal,readLocal} from '../js/adventure_assets.js';
import {createCloudClient} from '../js/adventure_cloud.js';
import {presenceAppearance} from '../js/adventure_presence_core.js';
import {makeSocialSnapshot,validatePublicProfile} from '../js/adventure_social_core.js';
import {directCacheStore} from './helpers/direct_cache_store.js';

const load=file=>JSON.parse(readFileSync(new URL('../data/adventure/'+file+'.json',import.meta.url)));
const content=load('chapter'),dataset=load('combat');
const day=partnerDay(Date.UTC(2026,11,19,8));
const input={seed:'a1'.repeat(32),name:'小溪',instanceId:3,day,slot:'evening'};

test('partnership days roll over at midnight in Beijing, independently of device timezone',()=>{
    assert.equal(partnerDay(0),0);
    assert.equal(partnerDay(Date.UTC(2026,11,19,15,59,59,999)),day);
    assert.equal(partnerDay(Date.UTC(2026,11,19,16)),day+1);
    assert.equal(partnerDay(Date.UTC(2026,11,20,0)),day+1);
});

test('shared wins count distinct days, without streak penalties, catch-up or automatic rescheduling',()=>{
    const first=Object.freeze(makePartner(input));
    assert.deepEqual(first,{v:1,seed:input.seed,name:input.name,instanceId:3,days:1,lastDay:day,meetDay:day+1,slot:'evening'});
    for (const earlier of [day,day-1,day+0.1,NaN,Infinity]) assert.equal(growPartner(first,earlier),first);
    const second=growPartner(first,day+1);
    assert.deepEqual(second,{...first,days:2,lastDay:day+1});
    assert.equal(growPartner(second,day+1),second);
    const third=growPartner(second,day+9);
    assert.deepEqual(third,{...first,days:3,lastDay:day+9});
    assert.equal(growPartner(null,day),null);
    assert.equal(growPartner(undefined,day),undefined);
});

test('tomorrow’s time and server can be changed without granting another shared win',()=>{
    const first=Object.freeze(makePartner(input));
    const noon=planPartner(first,day,'noon',5);
    assert.deepEqual(noon,{...first,slot:'noon',instanceId:5});
    assert.equal(planPartner(noon,day,'noon',5),noon);
    const another=planPartner(noon,day+7,'any',4);
    assert.deepEqual(another,{...first,slot:'any',instanceId:4,meetDay:day+8});
    for (const args of [[day,'any',2],[day+8,'late',2],[day+8,'noon',0],[NaN,'any',1]]) {
        assert.equal(planPartner(another,...args),another);
    }
    assert.equal(planPartner(null,day,'evening',1),null);
});

test('an optional invalid record never blocks an existing character, extra data cannot follow it',()=>{
    const save=createAdventure(content),partner=makePartner(input);
    assert.equal(Object.hasOwn(parseSave(save,content),'campPartner'),false);
    assert.equal(makePartner({...input,name:' \u202e小溪\n '}).name,'小溪');
    assert.equal(makePartner({...input,name:'甲'.repeat(25)}).name.length,18);
    for (const invalid of [{seed:'a'.repeat(63)},{seed:'A'.repeat(64)},{name:' '},{instanceId:-1},{instanceId:'1'},{day:NaN},{slot:'now'}]) {
        assert.equal(makePartner({...input,...invalid}),null);
    }
    for (const bad of [null,false,{},[],{...partner,v:2},{...partner,days:0},{...partner,days:1.5},
        {...partner,lastDay:1.5},{...partner,meetDay:0},{...partner,seed:'bad'},{...partner,slot:'now'}]) {
        const restored=parseSave({...save,campPartner:bad},content);
        assert.equal(Object.hasOwn(restored,'campPartner'),false);
        assert.equal(restored.name,save.name);
        assert.deepEqual(restored.inventory,save.inventory);
    }
    const dirty={campPartner:{...partner,stats:{},history:[],playerId:'discard'}};
    validateCampPartner(dirty);
    assert.deepEqual(dirty,{campPartner:partner});
});

test('the private partner record stays out of presence, public profiles and combat projections',()=>{
    const save=createAdventure(content);
    save.campPartner=makePartner(input);
    const profile=validatePublicProfile({...save,version:1,userId:'1',username:'test',visible:true,native:'zh',target:'en'});
    assert.ok(profile);
    for (const view of [profile,presenceAppearance(save),makeSocialSnapshot(playerSpec(save,content),dataset)]) {
        const serialized=JSON.stringify(view);
        assert.equal(serialized.includes('campPartner'),false);
        assert.equal(serialized.includes(input.seed),false);
        assert.equal(serialized.includes(input.name),false);
    }
});

// Exercise the real role and cloud storage projections with an in-memory SDK.
// Each reader starts with a cold cache. No network or user accounts are used.
function stores() {
    let serial=0;
    const uuid=()=>String(++serial).padStart(32,'0');
    const local=new Map(),files=new Map();
    const storage={getItem:key=>local.get(key)??null,setItem:(key,value)=>local.set(key,value)};
    const sdk={
        token:true,getUserProfile:async()=>({username:'fixture'}),onAuthStateChange:()=>()=>{},
        getFileByFullPath:async path=>files.get(path)??null,
        editFileByFullPath:async(path,text)=>{files.set(path,text);return {success:true};},
        async loadPage({sitePath,pagePath}) {
            const path=sitePath+'/'+pagePath;
            if (!files.has(path)) throw Error('Page not found: '+path);
            return {success:true,content:files.get(path)};
        },
    };
    const workspace=directCacheStore({getUsername:()=>'fixture',isUseLocal:()=>false,
        getRemotePagePath:path=>'fixture/edunotes/store/HaqiAdventure/'+path},sdk);
    sdk.personalPageStore={withWorkspace:()=>workspace};
    return {
        open() {
            const roles=createRoleStore({content,dataset,storage,uuid,runtimeStore:createRuntimeStore({indexedDB:null})});
            roles.open('fixture');
            return roles;
        },
        async cloud() {
            const client=createCloudClient({content,dataset,uuid,loadSDK:async()=>sdk});
            await client.connect();
            return client;
        },
    };
}

test('a partner change alone persists through role reload, cloud read on a second device and removal',async()=>{
    const {open,cloud}=stores();
    const roles=open();
    const other=roles.create(createAdventure(content,{name:'另一个角色'}));
    const main=roles.create(createAdventure(content));
    const client=await cloud();
    let revision=await client.saveRoles(roles.catalog,null);
    roles.markSynced(revision,roles.checkpoint());
    assert.equal(roles.dirty,false);
    const bound=makePartner(input);
    const grown=planPartner(growPartner(bound,day+2),day+2,'noon',7);
    for (const record of [bound,grown,undefined]) {
        const scoped=roles.scoped(main);
        const save=JSON.parse(readLocal(scoped));
        if (record) save.campPartner=record;
        else delete save.campPartner;
        saveLocal(save,scoped);
        assert.equal(roles.dirty,true);
        const local=open();
        assert.deepEqual(JSON.parse(readLocal(local.scoped(main))).campPartner,record);
        assert.equal(JSON.parse(readLocal(local.scoped(other))).campPartner,undefined);
        const next=await client.saveRoles(local.catalog,revision);
        assert.notEqual(next,revision);
        const remote=await (await cloud()).roles();
        assert.equal(remote.revision,next);
        assert.deepEqual(remote.catalog.roles.find(row=>row.id===main).save.campPartner,record);
        assert.equal(remote.catalog.roles.find(row=>row.id===other).save.campPartner,undefined);
        roles.markSynced(next,roles.checkpoint());
        revision=next;
    }
});
