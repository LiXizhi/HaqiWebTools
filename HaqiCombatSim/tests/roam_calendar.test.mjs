import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdirSync,mkdtempSync,readdirSync,readFileSync,renameSync,rmdirSync,unlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRoamRooms} from '../scripts/roam_rooms.mjs';
import {roamDay} from '../scripts/roam_calendar.mjs';
import * as rules from '../js/roam_core.js';
import {roamPlaces} from '../js/roam_places_core.js';

const dayMs=86400000;
const at=i=>{
    const {zone,x,y}=roamPlaces[i];
    return {zone,x,y,activity:'rest',profile:{appearance:'boy',headId:'elf-boy'}};
};
const expired=err=>err.status===410&&err.reason==='expired';
const early=err=>err.status===409&&err.reason==='early';

function fixture(t){
    // Use only this test's own files, including when emulating a process restart.
    const dir=mkdtempSync(join(tmpdir(),'haqi-visit-'));
    const files=()=>readdirSync(dir);
    const saved=()=>files().map(f=>readFileSync(join(dir,f),'utf8')).join('\n');
    t.after(()=>{
        for(const f of files())unlinkSync(join(dir,f));
        rmdirSync(dir);
    });
    let now=Date.UTC(2026,8,5,15,59,58),rooms;
    const restart=()=>{rooms=createRoamRooms({dir,rules,now:()=>now});};
    const ask=body=>rooms.dispatch(body);
    const peek=pass=>ask({type:'peek',pass});
    const arrive=(pass,i=0)=>ask({type:'arrive',pass,pose:at(i)});
    const sync=(p,pose)=>ask({type:'sync',token:p.token,pose});
    const act=(p,action,pose)=>ask({type:'act',token:p.token,seq:p.seq+1,action,pose});
    const play=(p,action,pose)=>{
        const next=act(p,action,pose);
        assert.equal(next.error,undefined,action.type);
        assert.equal(next.seq,p.seq+1);
        return next;
    };
    const pair=()=>{
        const a=ask({type:'create',pose:at(1)});
        const b=ask({type:'join',code:a.code,pose:at(2)});
        assert.equal(a.pass,undefined);
        assert.equal(b.pass,undefined);
        return [ask({type:'accept',code:a.code,token:a.token}),sync(b)];
    };
    const book=([a,b]=pair(),id=0)=>{
        a=play(a,{type:'offer',id,slot:'evening'});
        b=play(b,{type:'keep',n:a.game.plan.n});
        return [sync(a),b];
    };
    restart();
    return {dir,files,saved,ask,peek,arrive,sync,act,play,pair,book,restart,
        sweep:()=>rooms.sweep(),wait:ms=>now+=ms,day:()=>roamDay(now)};
}

test('consent precedes persistence, passes are private and peek discloses only appointment details',t=>{
    const f=fixture(t);
    let [a,b]=f.pair();
    assert.equal(a.today,f.day());
    assert.equal(b.today,a.today);
    for(const p of [a,b])assert.match(p.pass,/^[a-f0-9]{48}$/);
    assert.equal(new Set([a.token,b.token,a.pass,b.pass]).size,4);
    a=f.play(a,{type:'text',text:'Keep chat private.'});
    a=f.play(a,{type:'offer',id:0,slot:'morning'});
    const n=a.game.plan.n;
    assert.equal(f.act(a,{type:'keep',n}).reason,'rejected');
    assert.deepEqual(f.peek(a.pass),{status:'pending'});
    assert.throws(()=>f.arrive(a.pass),expired);
    assert.deepEqual(f.files(),[]);
    b=f.play(b,{type:'keep',n});
    assert.equal(f.files().length,1);
    a=f.play(a,{type:'seal',id:0,text:'I remember your kite!',n});
    assert.ok(f.saved().includes('I remember your kite!'));
    assert.ok(!JSON.stringify(f.sync(b)).includes('I remember your kite!'));
    assert.deepEqual(f.peek(a.pass),{status:'booked',pass:a.pass,today:a.today,
        booking:{day:a.today+1,id:0,kind:null,from:0,slot:'morning',seat:0,ready:false,
            arrived:[false,false],sealed:true,seenByOther:false}});
    assert.equal(f.peek(b.pass).booking.sealed,false);
    for(const raw of [a.token,b.token,a.pass,b.pass,'Keep chat private.','elf-boy','"zone"','"x"','"y"']){
        assert.ok(!f.saved().includes(raw));
    }
    for(const pass of [a.token,b.token,a.code,{},'0'.repeat(48),null]){
        assert.throws(()=>f.peek(pass),expired);
    }
    assert.throws(()=>f.ask({type:'arrive',pass:b.pass,seat:0,now:Date.now()+dayMs*90,today:b.today+1}),early);
    a=f.play(a,{type:'unseal',n});
    assert.ok(!f.saved().includes('I remember your kite!'));
    f.wait(1999);
    assert.throws(()=>f.arrive(a.pass),early);
    f.wait(1);
    assert.equal(f.peek(a.pass).booking.ready,true);
    assert.equal(f.day(),a.today+1);
});

test('a solo visit survives restart, keeps the letter sealed until found and leaves a reply without position sharing',t=>{
    const f=fixture(t);
    let [a,b]=f.book();
    a=f.play(a,{type:'seal',n:a.game.plan.n,id:0,text:'This is our tent.'});
    assert.equal(f.ask({type:'leave',token:b.token}).status,'closed');
    f.wait(2000);
    f.restart();
    let reader=f.arrive(b.pass,1);
    assert.equal(reader.seat,1);
    assert.equal(reader.peer,null);
    assert.equal(reader.online,false);
    assert.notEqual(reader.pass,b.pass);
    assert.deepEqual(reader.game.reunion.arrived,[false,true]);
    assert.ok(!JSON.stringify(reader).includes('This is our tent.'));
    assert.equal(f.act(reader,{type:'open'}).reason,'rejected');
    assert.throws(()=>f.ask({type:'join',code:reader.code}),e=>e.reason==='unavailable');
    f.ask({type:'peek',pass:a.pass,pose:at(0)});
    assert.equal(f.sync(reader).online,false);
    reader=f.play(reader,{type:'open'},at(0));
    assert.equal(reader.game.reunion.letter.text,'This is our tent.');
    assert.match(reader.game.messages.at(-1).zh,/^昨天留在/);
    reader=f.play(reader,{type:'reply',text:'I found it!'});
    assert.equal(f.peek(a.pass).booking.seenByOther,true);
    assert.equal(f.peek(b.pass).booking.seenByOther,false);
    assert.ok(!JSON.stringify(f.peek(a.pass)).includes('I found it!'));
    f.restart();
    const author=f.arrive(a.pass);
    assert.equal(author.seat,0);
    assert.equal(author.online,false);
    assert.equal(author.peer,null);
    assert.deepEqual(author.game.reunion.arrived,[true,true]);
    assert.equal(author.game.reunion.answers[1],'I found it!');
    const back=f.arrive(b.pass,2);
    assert.equal(back.peer.x,at(0).x);
    assert.equal(f.sync(author).peer.x,at(2).x);
    assert.equal(back.game.reunion.letter.text,'This is our tent.');
    const replaced=f.arrive(b.pass,3);
    assert.notEqual(back.token,replaced.token);
    assert.equal(f.sync(back).reason,'replaced');
    assert.equal(f.sync(author).peer.x,at(3).x);
    f.ask({type:'leave',token:author.token});
    assert.equal(f.sync(replaced).status,'closed');
    assert.equal(f.arrive(b.pass).peer,null);
});

test('a letter opened a day late still belongs to the original walk',t=>{
    const f=fixture(t);
    const [a,b]=f.book();
    f.play(a,{type:'seal',n:a.game.plan.n,id:0,text:'Remember this place?'});
    f.wait(2000+dayMs);
    f.restart();
    const reader=f.play(f.arrive(b.pass),{type:'open'},at(0));
    assert.equal(reader.game.reunion.letter.text,'Remember this place?');
    assert.match(reader.game.messages.at(-1).zh,/^那天留在/);
});

test('only mutual confirmation replaces the return passes and the pair can meet again on day three',t=>{
    const f=fixture(t),[a,b]=f.book();
    f.wait(dayMs);
    let left=f.arrive(a.pass),right=f.arrive(b.pass);
    left=f.play(left,{type:'offer',id:3,slot:'any'});
    assert.equal(f.peek(a.pass).booking.id,0);
    assert.deepEqual(f.peek(left.pass),{status:'pending'});
    assert.throws(()=>f.arrive(left.pass),expired);
    right=f.play(right,{type:'keep',n:left.game.plan.n});
    for(const p of [a,b])assert.throws(()=>f.peek(p.pass),expired);
    assert.equal(f.peek(left.pass).booking.id,3);
    assert.equal(f.peek(right.pass).booking.day,a.today+2);
    assert.throws(()=>f.arrive(left.pass),early);
    assert.equal(f.files().length,1);
    f.wait(dayMs);
    f.restart();
    assert.throws(()=>f.arrive(b.pass),expired);
    const third=f.arrive(right.pass,3);
    assert.equal(third.seat,1);
    assert.equal(third.game.reunion.id,3);
    assert.deepEqual(third.game.reunion.arrived,[false,true]);
    assert.equal(f.arrive(left.pass,3).online,true);
});

test('midnight closes a restored live session until both people choose to arrive, including a new date on day three',t=>{
    const f=fixture(t);
    let pair=f.book();
    for(let day=2;day<=3;day++){
        const [a,b]=pair;
        f.wait(1999); // 23:59:59.999 in Beijing. Neither side has timed out.
        assert.equal(f.sync(a).online,true);
        f.wait(1);
        const restored=f.sync(b,at(3)),other=f.sync(a,at(4));
        for(const closed of [restored,other]){
            assert.equal(closed.status,'closed');
            assert.equal(closed.reason,'due');
            assert.equal(closed.peer,null);
            assert.equal(closed.game,null);
        }
        assert.deepEqual(f.peek(a.pass).booking.arrived,[false,false]);
        const left=f.arrive(a.pass);
        assert.equal(left.online,false);
        assert.equal(f.sync(b,at(5)).status,'closed');
        assert.equal(f.sync(left).peer,null);
        const right=f.arrive(b.pass,1);
        assert.equal(f.sync(left).peer.x,at(1).x);
        assert.equal(f.sync(right).peer.x,at(0).x);
        assert.deepEqual(f.peek(a.pass).booking.arrived,[true,true]);
        if(day===3)break;
        // Keep today's return room alive and agree on the same time tomorrow.
        for(let i=0;i<144;i++){
            f.wait(600000-(i===143?2000:0));
            assert.equal(f.sync(left).status,'active');
            assert.equal(f.sync(right).online,true);
        }
        pair=f.book([left,right],1);
        assert.throws(()=>f.peek(a.pass),expired);
        assert.equal(f.peek(pair[1].pass).booking.slot,'evening');
    }
});

test('dropping or forgetting revokes both passes, including across later invitations in the same walk',t=>{
    const f=fixture(t),[a,b]=f.book();
    const cancelled=f.play(b,{type:'drop',n:b.game.plan.n});
    assert.equal(f.files().length,0);
    const [c,d]=f.book([f.sync(a),cancelled],1);
    assert.notEqual(c.pass,a.pass);
    assert.notEqual(d.pass,b.pass);
    for(const p of [a,b])assert.throws(()=>f.peek(p.pass),expired);
    assert.equal(f.ask({type:'forget',pass:c.pass}).reason,'forgotten');
    assert.equal(f.sync(d).game.plan,null);
    const [e,g]=f.book([f.sync(c),f.sync(d)],2);
    for(const p of [a,b,c,d])assert.throws(()=>f.peek(p.pass),expired);
    f.wait(dayMs);
    const live=f.arrive(e.pass);
    f.ask({type:'forget',pass:g.pass});
    assert.equal(f.sync(live).reason,'forgotten');
    assert.deepEqual(f.files(),[]);
    f.restart();
    for(const p of [e,g])assert.throws(()=>f.peek(p.pass),expired);
});

test('expiry includes two late days, cleans up on restart, and isolates unrelated appointments',t=>{
    const f=fixture(t),[a,b]=f.book(),[c,d]=f.book(undefined,2);
    f.wait(2000+dayMs*2);
    f.restart();
    assert.equal(f.arrive(a.pass).seat,0);
    assert.equal(f.arrive(d.pass).seat,1);
    assert.equal(f.sync(f.arrive(b.pass)).peer.x,at(0).x);
    assert.equal(f.peek(c.pass).booking.arrived[0],false);
    f.wait(dayMs);
    f.restart();
    f.sweep();
    assert.deepEqual(f.files(),[]);
    for(const p of [a,b,c,d])assert.throws(()=>f.arrive(p.pass),expired);
});

function finish(f,[a,b],id){
    const spot=roamPlaces[id];
    a=f.play(a,{type:'call',id},at(id));
    b=f.play(b,{type:'answer',yes:true,n:a.game.calls[0].n},at(id));
    let left={...at(id),...spot.a},right={...at(id),...spot.b};
    a=f.sync(a,left);
    b=f.sync(b,right);
    if(b.game.job.stage){
        const escort=['star','duck'].includes(b.game.sites[id].kind);
        left=right=escort?right:at(id);
        a=f.sync(a,left);
        b=f.sync(b,right);
    }
    for(let i=0;i<3;i++){
        f.wait(1000);
        a=f.sync(a,left);
        b=f.sync(b,right);
    }
    assert.equal(b.game.sites[id].phase,'done');
    return [a,b];
}

test('a real completed memory leads to a suggestion, a decision and a finished shared route after reconnecting',t=>{
    const f=fixture(t),[a,b]=f.book(finish(f,f.pair(),0));
    const original=a.game.memories[0].kind;
    assert.equal(f.peek(b.pass).booking.kind,original);
    f.wait(dayMs);
    let first=f.arrive(a.pass);
    const id=first.game.reunion.paths[0];
    first=f.play(first,{type:'suggest',id,version:0});
    f.restart();
    let second=f.arrive(b.pass);
    const request=second.game.reunion.request;
    assert.equal(request.id,id);
    first=f.arrive(a.pass);
    second=f.play(second,{type:'decide',yes:true,n:request.n});
    const nextKind=second.game.reunion.route.kind;
    f.restart();
    first=f.arrive(a.pass);
    second=f.arrive(b.pass);
    assert.equal(second.game.reunion.route.kind,nextKind);
    finish(f,[first,second],id);
    f.restart();
    const later=f.arrive(b.pass);
    assert.equal(later.game.sites[id].phase,'done');
    assert.equal(later.game.reunion.finish.kind,nextKind);
    assert.equal(later.game.memories[0].id,id);
    assert.equal(later.game.messages.length,0);
});

test('failed replacement leaves no temporary file or acknowledged action and the same sequence can retry',t=>{
    const f=fixture(t),[a]=f.book();
    const action={type:'seal',id:0,n:a.game.plan.n,text:'Only after a successful write.'};
    const record=join(f.dir,f.files()[0]),backup=join(f.dir,'initial');
    // Block only the destination for this one replacement, including on Windows.
    renameSync(record,backup);
    mkdirSync(record);
    try{
        assert.throws(()=>f.act(a,action));
        assert.equal(f.files().length,2);
    }finally{
        rmdirSync(record);
        renameSync(backup,record);
    }
    assert.equal(f.sync(a).seq,a.seq);
    assert.equal(f.peek(a.pass).booking.sealed,false);
    f.play(a,action);
    f.restart();
    assert.equal(f.peek(a.pass).booking.sealed,true);
});

test('an older local server cannot use a cached pass to resurrect a cancelled visit',t=>{
    const f=fixture(t),[a,b]=f.book();
    const older=createRoamRooms({dir:f.dir,rules,now:()=>Date.UTC(2026,8,6,0)});
    const request={type:'arrive',pass:a.pass,pose:at(0)};
    const solo=older.dispatch(request);
    f.restart();
    f.ask({type:'forget',pass:b.pass});
    const stale=e=>e.status===409&&e.reason==='stale';
    assert.throws(()=>older.dispatch(request),stale);
    assert.throws(()=>older.dispatch({type:'act',token:solo.token,seq:1,action:{type:'reply',text:'Too late.'}}),stale);
    assert.deepEqual(f.files(),[]);
});
