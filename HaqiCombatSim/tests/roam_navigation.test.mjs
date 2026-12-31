import test from 'node:test';
import assert from 'node:assert/strict';
import {observeTranslations, setTranslator} from '../js/locale_runtime.js';
import {createRoamBar,roamSigns} from '../js/views/adventure/view_roam_navigation.js';
import {createCallReview} from '../js/views/adventure/view_roam_call.js';
import {openRoadNotes} from '../js/views/adventure/view_roam_note.js';
import {walkMessage} from '../js/views/adventure/view_roam_chat.js';
import {promiseViews} from '../js/views/adventure/view_roam_promise.js';
import {openTrailClues} from '../js/views/adventure/view_roam_clues.js';
import {privateSign,sharedTrace} from '../js/roam_gift_core.js';

function el(tag, cls, ...children) {
    return {
        tag, cls, children, dataset:{}, classList:{add(){}},
        setAttribute(key,value) { this[key]=value; },
        replaceChildren(...items) { this.children=items; },
        append(...items) { this.children.push(...items); },
        get textContent(){ return this.children.map(v=>v?.textContent ?? v).join(''); },
        set textContent(value){ this.children=[value]; },
    };
}
const row=(...items)=>el('div','roam-row',...items);
const button=(key,text,action,cls='')=>Object.assign(el('button',cls,text),{key,action});

test('the bar is built at startup but labels and actions follow the current visitor and UI language', t=>{
    t.after(()=>setTranslator(null));
    const who={peer:{zone:'camp',x:200,y:0},me:{x:0,y:0},same:true,names:['橘子','薄荷'],seat:0,activity:'在附近'};
    const trace=[];
    const controls=createRoamBar({el,row,button,get:()=>who,trip:p=>trace.push(p),atlas:()=>trace.push('map'),open:m=>trace.push(m)});
    const [find,paths,chat]=controls.bar.children;
    controls.draw(who);
    assert.match(find.textContent,/薄荷.*→ 10 步/);
    find.action();
    const en={'路标':'Paths','聊聊':'Chat','地图':'Map','薄荷':'Mint','找 TA':'Find','离线':'Offline','哈奇小镇':'Town'};
    setTranslator(s=>en[s]||s,'en');
    who.same=false;
    who.peer={zone:'town',x:10,y:10};
    controls.draw(who);
    assert.equal(paths.textContent,'Paths');
    assert.equal(chat.textContent,'Chat');
    assert.match(find['aria-label'],/Map.*Mint.*Town/);
    find.action();
    paths.action();
    chat.action();
    who.peer=null;
    controls.draw(who);
    assert.equal(find.disabled,true);
    assert.match(find.textContent,/Offline/);
    find.action();
    assert.deepEqual(trace,[{zone:'camp',x:200,y:0},'map','paths','chat']);
});

test('signposts disclose invitations and completed places, never an undiscovered wonder',()=>{
    const sites=['hidden','found','done','live','hidden'].map((phase,i)=>({id:i,x:200*(i+1),y:0,name:'Trail '+i,kind:'secret',phase}));
    const model={sites,me:{x:0,y:0},seat:1,g:{calls:[{id:4},null]}};
    const trips=[];
    const {list,refresh}=roamSigns(model,{el,button,trip:s=>trips.push(s)});
    assert.equal(list.textContent.includes('secret'),false);
    assert.deepEqual(list.children.map(child=>child.dataset.sign),['hidden','found','done','live','invited']);
    assert.match(list.children[0].textContent,/10 步/);
    assert.match(list.children[4].textContent,/朋友在等/);
    list.children[4].action();
    assert.deepEqual(trips,[sites[4]]);
    assert.ok(model.g.calls[0],'viewing the trail is not a reply');
    const buttonBefore=list.children[4];
    model.g.calls[0]=null;
    refresh(model);
    assert.equal(list.children[4],buttonBefore);
    assert.equal(buttonBefore.dataset.sign,'hidden');
    assert.doesNotMatch(buttonBefore.textContent,/朋友在等/);
    model.g.calls[0]={id:1};
    refresh(model);
    assert.equal(list.children[1].dataset.sign,'invited');
    assert.match(list.children[1].textContent,/朋友在等/);
});

test('private messages stay literal and out of the translation example collector',t=>{
    const seen=[];
    t.after(observeTranslations(event=>seen.push(event.source)));
    t.after(()=>setTranslator(null));
    setTranslator(s=>({'薄荷':'Mint','会合码':'Code','西帐篷旁':'West Tent','搁浅的纸船':'Boat'})[s]||s,'en');
    const model={seat:0,names:['橘子','薄荷']};
    const message=walkMessage({from:1,en:'会合码',zh:''},model,el);
    assert.equal(message.textContent,'Mint 会合码');
    assert.equal(seen.includes('会合码'),false);
    const note=walkMessage({from:1,en:'<b>do not parse</b>',zh:'路边的悄悄话'},model,el);
    assert.ok(note.textContent.includes('<b>do not parse</b>'));
    assert.equal(seen.some(v=>v.includes('do not parse')),false);
    const request=walkMessage({from:1,en:'Help?',zh:'西帐篷旁 · 搁浅的纸船'},model,el);
    assert.match(request.textContent,/West Tent · Boat/);
});

function invitation(initial = {id:0,zone:'camp',n:3},respond=()=>true) {
    const trace=[];
    const m={seat:0,names:['橘子','薄荷'],peer:{},zone:'camp',
        g:{calls:[null,initial],messages:[{n:3,zh:'西帐篷旁 · 搁浅的纸船',en:'Help?'}]}};
    const sheet=el('div'), header=el('div');
    const review=createCallReview({el,row,button,sheet,get:()=>m,
        act:a=>{trace.push(a);return respond(a);},
        show:v=>trace.push(v),atlas:()=>trace.push('map'),back:()=>trace.push('back'),hide:()=>trace.push('hide')});
    const actions=()=>sheet.children.at(-1).children.at(-1).children;
    return {trace,m,sheet,header,review,actions};
}

test('an invitation arriving in a sheet offers review without confirming, moving, or replacing the draft',async()=>{
    const {m,trace,review,header,sheet,actions}=invitation(null);
    review.attach(header);
    const badge=header.children[0];
    assert.equal(badge.hidden,true);
    m.g.calls[1]={id:0,zone:'camp',n:3};
    review.refresh();
    assert.equal(badge.textContent,'查看求助');
    assert.equal(badge.hidden,false);
    badge.action();
    assert.deepEqual(trace,['request']);
    review.unmount();
    review.open();
    assert.match(sheet.textContent,/搁浅的纸船.*Help\?/);
    const [yes]=actions();
    // A withdrawn request is stale even if a new one arrives before repaint.
    m.g.calls[1]={id:0,zone:'camp',n:6};
    await yes.action();
    assert.match(sheet.textContent,/邀请已结束/);
    assert.deepEqual(trace,['request']);
    review.refresh();
    await yes.action();
    assert.deepEqual(trace,['request']);
});

test('deferring returns to the previous sheet, accepting closes it, a map change never consents',async()=>{
    for (const [choice,expected] of [[0,'hide'],[1,'back']]) {
        const {review,actions,trace}=invitation();
        review.open();
        await actions()[choice].action();
        assert.deepEqual(trace,[{type:'answer',n:3,yes:!choice},expected]);
    }
    const {review,actions,trace,m,sheet}=invitation({zone:'town',n:5});
    review.open();
    assert.equal(actions()[0].key,'visit-map');
    actions()[0].action();
    assert.deepEqual(trace,['map']);
    m.peer=null;
    review.refresh();
    assert.match(sheet.textContent,/邀请已结束/);
});

test('answer exactly once and never automatically close a newer sheet after its receipt',async()=>{
    let complete;
    const {review,actions,trace}=invitation(undefined,()=>new Promise(resolve=>{complete=resolve;}));
    review.open();
    const [yes,no]=actions();
    const sent=yes.action();
    assert.equal(no.disabled,true);
    await no.action();
    review.unmount();
    complete(true);
    await sent;
    assert.deepEqual(trace,[{type:'answer',n:3,yes:true}]);
});

test('meet and find the letter share one trip only when both stops are the same',()=>{
    const trips=[];
    const letter={id:1};
    const reunion={id:1,day:50,arrived:[true,false],met:[false,false],opened:[false,false],answers:[null,null],letter};
    const m={g:{reunion},zone:'camp',me:{x:0,y:0},seat:0,today:50,names:['橘子','薄荷']};
    const sheet=el('section');
    const visit=promiseViews({el,row,button,sheet,get:()=>m,trip:place=>trips.push(place.name)});
    const destinations=()=>{
        sheet.replaceChildren();
        visit.show('visit');
        return sheet.children.flatMap(item=>item.children).filter(node=>node.tag==='button');
    };
    const shared=destinations();
    assert.deepEqual(shared.map(b=>b.key),['seek-letter']);
    shared[0].action();
    assert.deepEqual(trips,['青龙身旁']);
    letter.id=0;
    const separate=destinations();
    assert.deepEqual(separate.map(b=>b.key),['seek-letter','to-date']);
    for(const b of separate)b.action();
    assert.deepEqual(trips,['青龙身旁','西帐篷旁','青龙身旁']);
    m.me={x:1580,y:1800};
    assert.deepEqual(destinations().map(b=>b.key),['open-letter','to-date']);
    reunion.letter=null;
    assert.deepEqual(destinations().map(b=>b.key),['to-date']);
});

test('a quoted trail name remains literal even when it contains a separator and a dictionary key',t=>{
    const seen=[];
    t.after(observeTranslations(event=>seen.push(event.source)));
    t.after(()=>setTranslator(null));
    setTranslator(s=>({'橘子':'Orange','月光':'Moonlight','为什么想到叫它「{name}」？':'Named “{name}”?'})[s]||s,'en');
    const name='月光 · $&';
    const message=walkMessage({from:0,en:'Why?',zh:'为什么想到叫它「'+name+'」？'},{seat:1,names:['橘子','薄荷']},el);
    assert.ok(message.textContent.includes('Named “月光 · $&”?'));
    assert.equal(seen.some(line=>line.includes('月光')),false);
});

test('a guess page can display only a shared clue from the right speaker, never ordinary text or the other guess',async()=>{
    const route={id:0};
    const mine=privateSign({signs:[9]},0),other=privateSign({signs:[5]},0);
    const messages=[
        {n:1,from:1,en:other.en,zh:''},
        {n:2,from:1,en:other.en,zh:'留在约定里的回应'},
        {n:3,from:-1,en:other.en,zh:other.zh},
    ];
    assert.equal(sharedTrace(messages,1),null);
    const reunion={route,sign:mine,guesses:[null,null]};
    const sheet=el('div'),model={seat:0,peer:{},names:['橘子','薄荷'],g:{messages,reunion}};
    const sent=[];
    let release;
    const act=action=>{sent.push(action);return new Promise(resolve=>{release=resolve;});};
    const board=openTrailClues({el,row,button,sheet,act,get:()=>model,placeButton:key=>button(key,'go')});
    const [observations,,vote]=sheet.children;
    const [ours,theirs]=observations.children;
    assert.ok(ours.textContent.includes(mine.en));
    assert.equal(theirs.textContent.includes(other.en),false);
    assert.equal(theirs.children[1].hidden,false);
    assert.deepEqual(sent,[]);
    messages.push({n:4,from:1,en:'What did you notice? What makes you think so?',zh:'你注意到了什么？为什么这么想？'});
    board.refresh();
    assert.ok(ours.textContent.includes('薄荷想听听你的发现'));
    assert.equal(theirs.textContent.includes(other.en),false);
    assert.deepEqual(sent,[]);
    messages.push({n:5,from:1,en:other.en,zh:other.zh});
    board.refresh();
    assert.equal(theirs.children[1].hidden,true);
    assert.ok(theirs.textContent.includes(other.en));
    assert.equal(sheet.children[2],vote);
    const [first,second,go]=vote.children;
    assert.equal(go.key,'trail');
    assert.equal(first['aria-pressed'],'false');
    const choose=first.action();
    await second.action();
    assert.equal(first['aria-pressed'],'false');
    assert.equal(second.disabled,true);
    reunion.guesses[0]=mine.options[0];
    release(true);
    await choose;
    assert.equal(first['aria-pressed'],'true');
    assert.equal(second.disabled,false);
    await first.action();
    assert.deepEqual(sent,[{type:'guess',kind:mine.options[0]}]);
    const next=second.action();
    board.detach();
    reunion.guesses[0]=mine.options[1];
    release(true);
    await next;
    assert.equal(first['aria-pressed'],'true');
    assert.equal(second['aria-pressed'],'false');
});

test('a second letter announces itself without changing the action under my finger', async()=>{
    const sheet=el('div'), heading=el('b','','路边的信'), sent=[], trips=[];
    const note={zone:'camp',x:1450,y:1670};
    const model={seat:0,zone:'camp',me:{x:1640,y:1580},peer:{},names:['橘子','薄荷'],
        g:{notes:[note,null],noteIds:[7,0]}};
    function find(node,name) {
        if(node?.key===name)return node;
        for (const item of node?.children||[]) {
            const hit=find(item,name);
            if(hit)return hit;
        }
    }
    const controls={sheet,heading,el,row,button,get:()=>model,act:async a=>{sent.push(a);return false;},
        trip:p=>trips.push(p),hide(){},show(){},back(){}};
    const opened=openRoadNotes(controls,false);
    const hint=find(sheet,'hint-note');
    assert.ok(hint);
    assert.ok(!find(heading,'show-incoming'));
    model.g={notes:[note,note],noteIds:[7,8]};
    opened.refresh();
    assert.equal(find(sheet,'hint-note'),hint);
    assert.equal(find(heading,'show-mine')['aria-pressed'],'true');
    find(heading,'show-incoming').action();
    const oldAsk=find(sheet,'ask-note'), oldWalk=find(sheet,'approach-note');
    assert.ok(oldAsk && oldWalk && !find(sheet,'manage-note'));
    assert.equal(find(heading,'show-incoming')['aria-pressed'],'true');
    await hint.action();
    assert.deepEqual(sent,[]);
    model.g={notes:[note,null],noteIds:[7,0]};
    opened.refresh();
    assert.ok(!find(sheet,'ask-note'));
    assert.match(sheet.textContent,/收回或拆开/);
    model.g={notes:[note,note],noteIds:[7,9]};
    opened.refresh();
    await oldAsk.action();
    oldWalk.action();
    assert.deepEqual(sent,[]);
    assert.deepEqual(trips,[]);
    assert.ok(!find(sheet,'ask-note'),'a replacement cannot silently become the old button');
    find(sheet,'new-note').action();
    const ask=find(sheet,'ask-note');
    await ask.action();
    assert.deepEqual(sent,[{type:'say',key:'ask-note',n:9}]);
    opened.detach();
    await ask.action();
    assert.equal(sent.length,1);
    const back=openRoadNotes({...controls,preferMine:true,sheet:el('div')},false);
    assert.equal(find(heading,'show-mine')['aria-pressed'],'true','keep or back returns to my own letter');
    back.detach();
});
