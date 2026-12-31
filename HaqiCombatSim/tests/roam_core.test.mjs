import test from 'node:test';
import assert from 'node:assert/strict';
import {lines,newRoam,roamView,stepRoam,suggestCircle,wonders} from '../js/roam_core.js';
import {envelopeBox,envelopeLean,hitsEnvelope,letterDestination,letterHint,envelopeRange} from '../js/roam_note_core.js';
import {roamPlaces} from '../js/roam_places_core.js';

const pose=(place,point=place,activity='rest')=>({zone:place.zone,x:point.x,y:point.y,activity});
const answer=(n,yes=true)=>({type:'answer',n,yes});
const siteCall=id=>({type:'call',id});
const stop={type:'stop'};

// Use the two independent positions sent by room sync. No tests set seen,
// stage, progress or completion flags directly.
function walk(kind,seed=923){
    let g=newRoam(seed),now=0;
    const id=kind?g.sites.find(s=>s.kind===kind).id:0;
    const place=roamPlaces[id],poses=[pose(place),pose(roamPlaces[1])];
    function step(seat,action){
        const next=stepRoam(g,seat,action,poses,now);
        assert.ok(next,'unexpected rejection '+JSON.stringify(action));
        g=next;
        return g;
    }
    return {
        id,place,poses,step,
        get game(){return g;},
        view:seat=>roamView(g,seat),
        tick(ms=0){now+=ms;return step(0,null);},
        reject(seat,action){
            const before=structuredClone(g);
            assert.equal(stepRoam(g,seat,action,poses,now),null);
            assert.deepEqual(g,before);
        },
        invite(host){
            poses[host]=pose(place);
            const call=step(host,siteCall(id)).calls[host];
            return step(1-host,answer(call.n));
        },
    };
}

test('replay deals one of each wonder per six places and keeps discoveries private',()=>{
    const g=newRoam(10);
    assert.deepEqual(newRoam(10),g);
    assert.notDeepEqual(newRoam(11).sites,g.sites);
    assert.equal(g.sites.length,roamPlaces.length);
    for(let i=0;i<g.sites.length;i+=6){
        assert.deepEqual(g.sites.slice(i,i+6).map(s=>s.kind).sort(),Object.keys(wonders).sort());
    }
    const w=walk();
    const previous=w.game;
    w.poses[0].x+=106;
    w.poses[1].activity='battle';
    w.tick();
    for(const seat of [0,1])assert.ok(w.view(seat).sites.every(s=>s.phase==='hidden'&&s.kind===null));
    w.reject(0,siteCall(0));
    w.reject(1,siteCall(1));
    w.poses[0].x--;
    w.poses[1].activity='walk';
    w.tick();
    for(const seat of [0,1]){
        const sites=w.view(seat).sites;
        assert.equal(sites[seat].phase,'found');
        assert.equal(sites[seat].kind,w.game.sites[seat].kind);
        assert.equal(sites[1-seat].kind,null);
    }
    assert.ok(previous.sites.every(s=>!s.seen));
});

test('two visitors see one consistent nudge even when they choose or swap the same side',()=>{
    for(const host of [0,1]){
        const w=walk('boat'),{place:p,poses}=w;
        poses[0]=poses[1]=pose(p);
        w.invite(host);
        const check=(circles,sides)=>{
            for(const seat of [0,1]){
                const j=w.view(seat).job;
                assert.deepEqual(j.circles,circles);
                assert.equal(suggestCircle(j,seat),sides[seat]);
            }
        };
        check([0,0],host?[2,1]:[1,2]);
        poses[0]=pose(p,p.b);
        w.tick();check([2,0],[2,1]);
        poses[1]=pose(p,p.b);
        const old=w.tick(4000);
        check([2,2],host?[1,2]:[2,1]);
        assert.equal(old.job.progress,0);
        poses[0]=poses[1]=pose(p,p.a);
        w.tick(4000);
        check([1,1],host?[2,1]:[1,2]);
        assert.deepEqual(old.job.circles,[2,2],'stale snapshot mutated');
        // Ignore the suggestion. Either player can change places freely.
        poses[host]=pose(p,p.b);
        w.tick();check(host?[1,2]:[2,1],host?[1,2]:[2,1]);
        assert.equal(w.tick(2999).memories.length,0);
        assert.equal(w.tick(1).memories.length,1);
    }
});

test('circles use actual distance, zone and readiness and clear on disconnect or rendezvous',()=>{
    const w=walk('sprout'),{place:p,poses}=w;
    w.invite(0);
    poses[0]=pose(p,p.a);
    poses[1]=pose(p,{x:p.a.x+58,y:p.a.y});
    assert.deepEqual(w.tick().job.circles,[1,1]);
    for(const gone of [null,pose(p,p.a,'battle'),pose(p,p.a,'away'),pose({...p,zone:'other'},p.a),pose(p,{x:p.a.x+59,y:p.a.y})]){
        poses[1]=gone;
        assert.deepEqual(w.tick(4000).job.circles,[1,0]);
        assert.equal(w.game.job.progress,0);
    }
    poses[1]=pose(p,p.b);
    const job=w.tick().job;
    assert.equal(job.stage,1);
    assert.equal(job.circles,undefined);
    assert.equal(suggestCircle(job,0),0);
    assert.deepEqual(job.taken,[false,false]);
    assert.equal(suggestCircle({stage:0,taken:[false,true]},1),0);
});

// A and B are places, never assigned roles. Either player can invite and
// either can be the one who ends up leading the friend home.
const endings={kite:'hold',boat:'hold',duck:'escort',star:'escort',firefly:'meet',sprout:'meet'};
for(const [kind,ending] of Object.entries(endings)){
    test(kind+' allows either host and either side, then records one shared memory',()=>{
        for(const host of [0,1])for(const runner of [0,1]){
            const w=walk(kind),{id,place:p,poses}=w;
            w.invite(host);
            const [name,discovery,ask,,result,reply]=wonders[kind];
            const invitation=w.game.messages[0];
            assert.equal(invitation.from,host);
            assert.equal(invitation.en,discovery+' '+p.en+'. '+ask);
            assert.ok(invitation.zh.includes(name));
            for(const seat of [0,1])assert.equal(w.view(seat).sites[id].phase,'live');
            poses[0]=poses[1]=pose(p,p.a);
            w.tick(4000);
            assert.deepEqual(w.game.job.taken,[true,false]);
            assert.equal(w.game.job.progress,0);
            poses[1-runner]=pose(p,p.b,'walk');
            w.tick();
            assert.equal(w.game.job.runner,runner);
            assert.equal(w.game.job.stage,ending==='hold'?0:1);
            if(ending!=='hold'){
                // Reaching the opposite target or just waiting cannot finish.
                poses[0]=poses[1]=pose(p,ending==='escort'?p:p.b);
                w.tick();
                assert.equal(w.tick(4000).job.progress,0);
                poses[0]=poses[1]=pose(p,ending==='escort'?p.b:p);
                w.tick();
            }
            const pending=w.tick(2999);
            assert.ok(pending.job.progress>0&&pending.job.progress<1);
            assert.equal(pending.memories.length,0);
            const done=w.tick(1);
            assert.equal(done.job,null);
            assert.equal(pending.sites[id].done,null);
            assert.equal(pending.memories.length,0);
            const settled=done.messages.at(-1);
            assert.equal(settled.from,-1);
            assert.equal(settled.en,result);
            assert.deepEqual(done.memories,[{n:settled.n,id,kind,host,runner}]);
            for(const seat of [0,1]){
                assert.equal(w.view(seat).sites[id].phase,'done');
                assert.deepEqual(w.view(seat).memories,done.memories);
            }
            w.tick(2500);
            assert.equal(w.view(0).sites[id].move,.5);
            w.tick(4000);
            assert.equal(w.view(1).sites[id].move,1);
            assert.equal(w.game.memories.length,1);
            poses[host]=pose(p);
            w.reject(host,siteCall(id));
            w.reject(1-host,{type:'recall',n:invitation.n});
            const recalled=w.step(1-host,{type:'recall',n:settled.n}).messages.at(-1);
            assert.equal(recalled.en,reply);
            assert.equal(recalled.from,1-host);
            assert.ok(recalled.zh.includes(p.name));
        }
    });
}

test('absence, busy activity, changing islands or walking away breaks the three-second hold',()=>{
    for(const kind of ['kite','duck','sprout']){
        const w=walk(kind),{place:p,poses}=w;
        w.invite(1);
        poses[0]=pose(p,p.a);
        poses[1]=pose(p,p.b);
        w.tick();
        if(kind!=='kite'){
            poses[0]=poses[1]=pose(p,kind==='duck'?p.b:p);
            w.tick();
        }
        const stay=poses[1];
        for(const away of [null,{...stay,x:stay.x+59},{...stay,zone:'town'},
            ...['fish','battle','talk','away','map'].map(activity=>({...stay,activity}))]){
            assert.equal(w.tick(1500).job.progress,.5);
            poses[1]=away;
            assert.equal(w.tick(100).job.progress,0);
            assert.equal(w.tick(4000).job.since,null);
            poses[1]=stay;
            assert.equal(w.tick(100).job.progress,0);
        }
        assert.equal(w.tick(2999).memories.length,0);
        assert.equal(w.tick(1).memories.length,1);
    }
});

test('crossed invitations keep separate numbers and only the first acceptance starts a job',()=>{
    for(const first of [0,1]){
        const w=walk();
        const n0=w.step(0,siteCall(0)).calls[0].n;
        const n1=w.step(1,siteCall(1)).calls[1].n;
        assert.notEqual(n0,n1);
        w.reject(0,answer(n0));
        w.reject(1,siteCall(1));
        const accepted=w.step(first,answer(first?n0:n1));
        assert.deepEqual(accepted.calls,[null,null]);
        assert.equal(accepted.job.id,1-first);
        w.reject(1-first,answer(first?n1:n0));
        w.reject(first,{type:'call'});
        const stopped=w.step(first,stop);
        assert.equal(stopped.job,null);
        assert.equal(stopped.memories.length,0);
        assert.equal(w.view(first).sites[1-first].phase,'found');
        w.invite(0);
        assert.equal(w.step(0,stop).job,null);
    }
});

test('declining, withdrawing and expiry affect only their own invitation, never a later one',()=>{
    const w=walk();
    const first=w.step(0,siteCall(0)).calls[0];
    w.reject(1,stop);
    const own=w.step(1,siteCall(1)).calls[1];
    w.reject(1,answer(first.n,'yes'));
    assert.deepEqual(w.step(1,answer(first.n,false)).calls,[null,own]);
    assert.equal(w.view(1).sites[0].phase,'hidden');
    assert.deepEqual(w.step(1,stop).calls,[null,null]);
    w.reject(0,answer(own.n));
    const retry=w.step(0,siteCall(0)).calls[0];
    w.reject(1,answer(first.n));
    w.tick(179999);
    const later=w.step(1,siteCall(1)).calls[1];
    const expired=w.tick(2);
    assert.deepEqual(expired.calls,[null,later]);
    assert.equal(expired.messages.at(-1).from,-1);
    w.reject(1,answer(retry.n));
    assert.equal(w.step(0,answer(later.n)).job.id,1);
});

test('a marker stays where it was sent and requires the right island, even for a fishing invitation',()=>{
    const w=walk(),{poses}=w;
    const town=roamPlaces.findIndex(p=>p.zone==='town');
    poses[1]=pose(roamPlaces[town]);
    poses[0]={...poses[1],zone:'camp'};
    w.reject(0,siteCall(town));
    const call=w.step(1,siteCall(town)).calls[1];
    w.reject(0,answer(call.n));
    assert.equal(w.view(0).sites[town].kind,null);
    poses[0]={...poses[1],activity:'fish'};
    w.reject(0,answer(call.n));
    poses[0].activity='walk';
    assert.equal(w.step(0,answer(call.n)).job.id,town);
    w.step(0,stop);
    for(const fish of [false,true]){
        const here={...poses[1]};
        const pin=w.step(1,{type:'call',fish}).calls[1];
        poses[1].x+=200;
        assert.equal(w.tick().calls[1].x,here.x);
        assert.equal(pin.fish,fish);
        assert.equal(pin.id,undefined);
        const accepted=w.step(0,answer(pin.n));
        assert.equal(accepted.job,null);
        assert.deepEqual(accepted.calls,[null,null]);
    }
});

test('a caller can roam to a different island after pinning a place or stop while their friend is offline',()=>{
    const w=walk('kite'),{poses,id,place}=w;
    const here=pose(place);
    const call=w.step(0,siteCall(id)).calls[0];
    poses[0]={...pose(place,place.a),zone:'town'};
    poses[1]=pose(place,place.b);
    assert.equal(w.step(1,answer(call.n)).job.id,id);
    assert.equal(w.tick(4000).job.progress,0);
    poses[0]=pose(place,place.a);
    w.tick();
    assert.equal(w.tick(1500).job.progress,.5);
    poses[1]=null;
    assert.equal(w.step(0,stop).job,null);
    assert.equal(w.tick(4000).memories.length,0);
    poses[0]=here;
    w.reject(0,siteCall(id));
    poses[1]=pose(roamPlaces[1]);
    w.step(0,siteCall(id));
    poses[1]=null;
    assert.equal(w.step(0,stop).calls[0],null);
});

test('two notes can be hidden off the trail, each private until its recipient visits the right island',()=>{
    const w=walk(),{poses}=w;
    const left={zone:'camp',x:1720,y:1700},right={...left,x:left.x+155};
    poses[0]=pose(left);
    poses[1]={...pose(right),x:right.x-1};
    const a={type:'note',text:'I saved you a seat.'},b={type:'note',text:'Meet by the tent?'};
    w.reject(0,a);
    poses[1].x++;
    const before=w.game;
    w.step(0,a);
    assert.deepEqual(before.notes,[null,null]);
    w.reject(0,b);
    w.step(1,b);
    w.reject(1,a);
    for(const seat of [0,1]){
        const view=w.view(seat);
        assert.deepEqual(view.notes,[left,right]);
        assert.ok(!JSON.stringify(view).includes(a.text));
        assert.ok(!JSON.stringify(view).includes(b.text));
    }
    poses[0]=null;
    poses[1]={...pose(left),zone:'town'};
    w.tick();
    poses[1]=pose(left,left,'battle');
    w.tick();
    poses[1]={...pose(left),x:left.x+106};
    w.tick();
    assert.deepEqual(w.view(1).notes,[left,right]);
    poses[1].x--;
    w.tick();
    assert.deepEqual(w.view(1).notes,[null,right]);
    assert.equal(w.view(1).messages.at(-1).en,a.text);
    assert.equal(w.view(1).messages.at(-1).from,0);
    poses[0]=pose(right);
    w.tick();
    w.tick(1000);
    for(const seat of [0,1]){
        const view=w.view(seat);
        assert.deepEqual(view.notes,[null,null]);
        assert.deepEqual(view.messages.map(m=>[m.from,m.en]),[[0,a.text],[1,b.text]]);
    }
});

test('a note can be withdrawn only by its sender, even after a disconnect',()=>{
    const w=walk(),{poses}=w;
    const takeback={type:'takeback'};
    const note={type:'note',text:' \nThe\u202efish got away!  '};
    w.reject(0,takeback);
    for(const text of ['\n \t',12,'x'.repeat(97)])w.reject(0,{type:'note',text});
    poses[0].activity='map';
    w.reject(0,note);
    poses[0].activity='walk';
    poses[1]={...poses[0],zone:'town'};
    w.step(0,note);
    w.reject(1,takeback);
    poses[1]=null;
    w.step(0,takeback);
    poses[1]={...poses[0]};
    w.tick();
    assert.deepEqual(w.view(1).notes,[null,null]);
    assert.equal(w.view(1).messages.length,0);
    poses[1].zone='town';
    w.step(0,note);
    poses[1].zone='camp';
    assert.equal(w.tick().messages.at(-1).en,'The fish got away!');
    w.reject(0,takeback);
});

test('both islands share optional bilingual lines, bounded text and a rolling 30-message history',()=>{
    const w=walk();
    w.poses[1]=pose(roamPlaces.at(-1),undefined,'fish');
    for(const [key,[en,zh]] of Object.entries(lines)){
        const msg=w.step(1,{type:'say',key}).messages.at(-1);
        assert.deepEqual([msg.from,msg.en,msg.zh],[1,en,zh]);
    }
    for(const text of ['',null,123,' \t\n ','\u202e\u2069','x'.repeat(97)])w.reject(0,{type:'text',text});
    w.reject(0,{type:'say',key:'missing'});
    w.reject(1,{type:'recall',n:1});
    const sent=w.step(0,{type:'text',text:'  Hey!\nLook\u202eover there.\u0000  '}).messages.at(-1);
    assert.equal(sent.en,'Hey! Look over there.');
    assert.equal(sent.zh,'');
    assert.equal(w.step(1,{type:'text',text:'x'.repeat(96)}).messages.at(-1).en.length,96);
    for(let i=0;i<31;i++)w.step(i%2,{type:'text',text:'Line '+i});
    const log=w.view(0).messages;
    assert.equal(log.length,30);
    assert.deepEqual(w.view(1).messages,log);
    assert.equal(log[0].en,'Line 1');
    assert.ok(log.every((m,i)=>m.n===log[0].n+i));
});

test('a request and a voluntary landmark hint refer to one letter and never transmit the contents',()=>{
    const w=walk();
    const text='One private sentence.';
    const send=(key,n)=>({type:'say',key,n});
    w.step(0,{type:'note',text});
    const n=w.view(1).noteIds[0];
    assert.equal(n,w.view(0).noteIds[0]);
    assert.ok(n>0);
    assert.equal(w.view(1).messages.length,0);
    w.reject(0,send('ask-note',n));
    w.reject(1,send('hint-note',n));
    w.reject(0,send('hint-note',null));
    w.reject(0,send('hint-note',String(n)));
    w.step(1,send('ask-note',n));
    assert.equal(w.view(0).messages.length,1);
    assert.equal(w.view(0).messages[0].en,'Can I have a hint?');
    w.step(0,send('hint-note',n));
    const hint=w.view(1).messages.at(-1);
    assert.equal(hint.en,'It’s by the west tent!');
    assert.match(hint.zh,/西帐篷旁/);
    assert.equal(JSON.stringify(w.view(1)).includes(text),false);
    w.step(0,{type:'takeback',n});
    w.reject(1,send('ask-note',n));
    w.step(0,{type:'note',text:'Second letter at the same place.'});
    assert.notEqual(w.view(1).noteIds[0],n);
    w.reject(0,send('hint-note',n));
    w.reject(1,send('ask-note',n));
    w.reject(0,{type:'takeback',n});
    w.poses[1]=pose(w.place);
    w.tick();
    assert.equal(w.view(1).messages.at(-1).en,'Second letter at the same place.');
    assert.ok(!w.view(1).noteIds);
});

test('each friend can give a different hint or follow a visible envelope silently',()=>{
    const w=walk();
    w.step(0,{type:'note',text:'left'});
    w.step(1,{type:'note',text:'right'});
    const [a,b]=w.view(1).noteIds;
    w.reject(1,{type:'say',key:'hint-note',n:a});
    w.step(1,{type:'say',key:'hint-note',n:b});
    assert.equal(w.view(0).messages.at(-1).en,'It’s by the Azure Dragon!');
    const dest=letterDestination(w.poses[1],w.view(1).notes[0]);
    w.poses[1]=pose(dest);
    w.tick();
    assert.ok(Math.hypot(dest.x-w.place.x,dest.y-w.place.y)<=envelopeRange);
    assert.equal(w.view(1).messages.length,1);
    assert.ok(w.view(1).notes[0]);
    w.poses[1]=pose(letterDestination(dest,w.view(1).notes[0]));
    w.tick();
    assert.equal(w.view(1).messages.at(-1).en,'left');
    assert.ok(w.view(0).notes[1]);
    assert.equal(w.view(1).messages.length,2);
    assert.equal(letterHint({...w.place,zone:'fire'})[0],'Follow the arrow to my note.');
    assert.equal(letterHint({...w.place,x:1,y:1})[0],'Follow the arrow to my note.');
});

test('the corners of a leaning envelope remain tappable, the next landmark stays free',()=>{
    const note={x:400,y:300};
    for(const side of [-1,0,1]){
        const scene={note,sites:side?[{x:note.x-44*side,y:note.y}]:[]};
        assert.equal(envelopeLean(scene),side*24);
        const {x,y,w,h}=envelopeBox(scene);
        for(const dx of [-26,26])for(const dy of [-53,8]){
            const p={x:note.x+side*24+dx,y:note.y+dy};
            assert.ok(p.x>=x&&p.x<=x+w&&p.y>=y&&p.y<=y+h);
            assert.ok(hitsEnvelope(scene,p));
        }
        assert.ok(hitsEnvelope(scene,note));
        assert.ok(!hitsEnvelope(scene,{x:note.x+70,y:note.y-20}));
        assert.ok(!hitsEnvelope(scene,{x:note.x,y:note.y-68}));
    }
});

test('the approach to a note leaves room to choose the last step from every direction',()=>{
    const note={x:1620,y:1700,zone:'camp'};
    for (const screen of [{width:320,height:480},{width:568,height:320},{width:844,height:390},{width:390,height:844}]){
        for (const d of [envelopeRange+1,480,900]){
            for(let i=0;i<72;i++){
                const angle=i*Math.PI/36;
                const me={x:note.x+Math.cos(angle)*d,y:note.y+Math.sin(angle)*d};
                const end=letterDestination(me,note,screen);
                assert.equal(end.zone,note.zone);
                assert.ok(Math.hypot(end.x-note.x,end.y-note.y)<=envelopeRange);
                const dx=end.x-me.x,dy=end.y-me.y;
                const u=Math.max(0,Math.min(1,((note.x-me.x)*dx+(note.y-me.y)*dy)/(dx*dx+dy*dy)));
                const nearest=Math.hypot(me.x+u*dx-note.x,me.y+u*dy-note.y);
                assert.ok(nearest>105,'the straight approach must not open a letter');
                assert.equal(letterDestination(end,note,screen),note);
            }
        }
    }
});

test('a short portrait approach frames the seal below the HUD without crossing the reading radius',()=>{
    const note={x:2600,y:1850,zone:'camp'};
    for (const [width,height] of [[320,480],[320,568],[360,640],[390,844]]) {
        for(const lean of [-24,0,24]) {
            const sites=lean?[{x:note.x-lean,y:note.y}]:[];
            for(const radius of [280.01,365,800])for(let i=0;i<360;i++){
                const a=i*Math.PI/180;
                const me={x:note.x+Math.cos(a)*radius,y:note.y+Math.sin(a)*radius};
                const end=letterDestination(me,note,{width,height,sites});
                const x=width/2+.82*(note.x+lean-end.x);
                const top=height/2+.82*(note.y-end.y-50-56);
                assert.ok(x>=28 && x<=width-28 && top>=230,
                    JSON.stringify({width,height,lean,radius,i,x,top}));
                const dx=end.x-me.x,dy=end.y-me.y;
                const u=Math.max(0,Math.min(1,((note.x-me.x)*dx+(note.y-me.y)*dy)/(dx*dx+dy*dy)));
                assert.ok(Math.hypot(me.x+u*dx-note.x,me.y+u*dy-note.y)>105);
                assert.ok(Math.hypot(end.x-note.x,end.y-note.y)<=envelopeRange);
            }
        }
    }
});
