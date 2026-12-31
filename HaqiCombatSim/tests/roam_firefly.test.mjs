import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fireflyScene,lanternChoices,newRoam,stepRoam,roamView,whaleCard,whaleWords} from '../js/roam_core.js';
import {roamPlaces} from '../js/roam_places_core.js';
import {createRoamRooms} from '../scripts/roam_rooms.mjs';

const at=id=>({...roamPlaces[id],activity:'walk'});
const garden={id:7,origin:3,lead:4,day:12,kind:'turtle',sky:'rain',tint:'gust',color:'gold',bloom:'star',deep:false};
const choice=view=>lanternChoices({firefly:{view}}).firefly;
const names={bell:['铃兰花园','铃兰花海'],fan:['银杏花园','银杏花海'],star:['星花园','繁星花海']};
const animals={hare:'bunny',turtle:'turtle',bird:'bird',fox:'fox'};

test('the newest garden coexists with the saved promise, flight and star trail, even in one place',()=>{
    const keepsake={id:7,kind:'fox',variant:1,sky:'glow',source:'seed',depth:1,sail:'hush'};
    const starwake={view:{id:7,day:11,origin:1,lead:2,sky:'rain',rare:false,pair:false,kind:'fox',tint:'gust'}};
    const old={lantern:{...keepsake,flight:'rain'},keepsake,starwake};
    const options=lanternChoices({...old,firefly:{view:{...garden,secret:'local'},tomorrow:'local'}});
    const {firefly,...others}=options;
    assert.deepEqual(others,lanternChoices(old));
    assert.deepEqual(firefly,{id:7,firefly:{sky:'rain',kind:'turtle',color:'gold',bloom:'star',deep:false,tint:'gust'}});
    assert.deepEqual(whaleCard(firefly),firefly);
    assert.deepEqual(whaleCard({...firefly,n:8,host:0,near:[false,false]}),firefly);
    const changed=lanternChoices({...old,firefly:{view:{...garden,bloom:'fan',deep:true}}});
    assert.equal(fireflyScene(changed.firefly.firefly).name,'银杏花海');
    assert.equal(Object.values(changed).filter(c=>c?.firefly).length,1);
    assert.equal(choice(null),undefined);
    assert.equal(choice({}),undefined);
    for(const bad of [{day:1.25},{origin:7},{lead:7},{lead:3},{lead:'3'},{origin:12},{origin:90}]){
        assert.equal(choice({...garden,...bad}),undefined);
    }
    const send=(card,details={})=>stepRoam(newRoam(17),0,{type:'whale',card,...details},[at(7),at(3)],220);
    for(const bad of [{sky:'crown'},{color:'red'},{color:['blue']},{tint:'mist'},{kind:'toString'},
        {deep:1},{bloom:'constructor'},{bloom:['bell']},{kind:'bug'},{tint:null}]){
        assert.equal(choice({...garden,...bad}),undefined);
        assert.equal(send({id:7,firefly:{...firefly.firefly,...bad}}),null);
    }
    for(const bad of [{id:12},{id:'7'},{id:99},{starwake:others.starwake.starwake},{lantern:keepsake},
        {firefly:null},{firefly:[]},{firefly:garden},{day:12},{firefly:{...firefly.firefly,lead:1}}]){
        assert.equal(send({...firefly,...bad}),null);
    }
    assert.equal(send(firefly,{saved:true}),null);
});

test('the invitation, guest question and host answer follow the flowers, wings and animal',()=>{
    for(const [bloom,labels] of Object.entries(names))for(const deep of [true,false]){
        for(const [kind,who] of Object.entries(animals))for(const color of ['gold','blue']){
            const v={...garden,bloom,deep,kind,color,sky:color==='gold'?'moon':'rain'};
            const card=choice(v),sight=fireflyScene(v);
            assert.deepEqual(fireflyScene(card.firefly),sight);
            assert.equal(sight.name,labels[Number(deep)]);
            assert.ok(sight.q[0].includes(color==='gold'?'moth':'butterfly'));
            assert.ok(sight.q[0].includes(deep?'riding':'followed'));
            assert.ok(sight.a[0].includes(who));
            assert.ok(sight.a[0].includes(bloom==='bell'?'lilies':bloom));
            assert.ok(sight.a[1].includes(color==='gold'?'灯蛾':'月蝶'));
            assert.deepEqual(whaleWords(card,false),sight.q);
            assert.deepEqual(whaleWords(card,true),sight.a);
        }
    }
});

test('the room shares the scene only on arrival, supports leaving without a word and never gives a reward',()=>{
    for(const deep of [false,true]){
        const card=choice({...garden,deep,color:deep?'blue':'gold'});
        const scene=fireflyScene(card.firefly);
        const rooms=createRoamRooms({rules:{newRoam,stepRoam,roamView},now:()=>9000});
        const send=(p,type,data={})=>rooms.dispatch({type,token:p.token,...data});
        const a=rooms.dispatch({type:'create',pose:at(7)}),b=rooms.dispatch({type:'join',code:a.code,pose:at(2)});
        send(a,'accept',{code:a.code});
        let first=0,second=0;
        const act=(p,action)=>send(p,'act',{seq:p===a?++first:++second,action}).game;
        const invite=()=>act(a,{type:'whale',card}).calls[0].n;
        const n=invite();
        const accepted=act(b,{type:'answer',n,yes:true});
        assert.deepEqual(accepted.whale.near,[true,false]);
        assert.equal(stepRoam({...newRoam(8),whale:accepted.whale},1,{type:'watch',n},[at(7),at(2)],9001),null);
        const both=send(b,'sync',{pose:at(7)}).game;
        assert.ok(both.messages.some(m=>m.zh.includes(scene.name)&&m.en.includes(scene.look)));
        assert.deepEqual(both.whale.near,[true,true]);
        assert.deepEqual(whaleCard(both.whale),card);
        assert.deepEqual(both.whale,send(a,'sync').game.whale);
        if(deep){
            assert.equal(act(b,{type:'watch',n}).messages.at(-1).en,scene.q[0]);
            assert.equal(act(a,{type:'watch',n}).messages.at(-1).en,scene.a[0]);
        }
        const bye=act(b,{type:'stop',n});
        assert.equal(bye.whale,undefined);
        assert.deepEqual(bye.memories,[]);
        const declined=act(b,{type:'answer',n:invite(),yes:false});
        assert.deepEqual(declined.calls,[null,null]);
        const cancelled=act(a,{type:'stop',n:invite()});
        assert.deepEqual(cancelled.calls,[null,null]);
    }
});

