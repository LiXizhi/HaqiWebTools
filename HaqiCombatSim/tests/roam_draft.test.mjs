import assert from 'node:assert/strict';
import test from 'node:test';
import {createRoamDraft,createLetterDrafts} from '../js/social/roam_draft.js';

function phone() {
    const draft = createRoamDraft();
    const model = {peer:{}, seat:1, g:{messages:[{n:5, from:1, en:'hello', zh:''}]}};
    const actions = [];
    let resolve;
    const act = action => {
        actions.push(action);
        return new Promise(done => { resolve = done; });
    };
    return {draft, actions, model, send:(type='text')=>draft.submit({type}, model, act), reply:ok=>resolve(ok)};
}

test('a reply to the first message leaves later edits and the next page alone', async () => {
    for (const next of ['hold on', 'hello', '']) {
        const f = phone();
        f.draft.change('hello');
        const reply = f.send();
        f.draft.change(next);
        await f.send('note');
        await f.send();
        assert.deepEqual(f.actions, [{type:'text', text:'hello'}]);
        assert.ok(f.draft.busy);
        f.reply(true);
        assert.deepEqual(await reply, {ok:true, unchanged:false});
        assert.equal(f.draft.text, next);
        assert.ok(!f.draft.busy);
    }
});

test('only a fresh echo of the same visitor’s lost sentence can retire that draft', async () => {
    const f = phone();
    f.draft.change(' hello ');
    const result = f.send();
    f.reply(false);
    assert.deepEqual(await result, {ok:false, unchanged:true});
    assert.equal(f.actions[0].text, 'hello');
    const lines = f.model.g.messages;
    lines.push({n:6, from:0, en:'hello'}, {n:7, from:1, en:'hello', zh:'a note'}, {n:8, from:1, en:'other'});
    assert.equal(f.draft.reconcile(f.model), false);
    assert.equal(f.draft.text, ' hello ');
    lines.push({n:9, from:1, en:'hello', zh:''});
    assert.equal(f.draft.reconcile({...f.model, offline:true}), false);
    assert.equal(f.draft.reconcile({...f.model, seat:0}), false);
    assert.equal(f.draft.reconcile(f.model), true);
    assert.equal(f.draft.text, '');
    assert.equal(f.draft.reconcile(f.model), false);
});

test('old room completions and old echoes cannot consume the next visitor’s matching text', async () => {
    const f = phone();
    f.draft.change('hello');
    const result = f.send();
    f.draft.clear();
    f.draft.change('hello');
    f.reply(true);
    assert.equal(await result, undefined);
    const retry = f.send();
    f.reply(false);
    await retry;
    f.draft.change('hello');
    f.model.g.messages.push({n:6, from:1, en:'hello'});
    assert.equal(f.draft.reconcile(f.model), false);
    assert.equal(f.draft.text, 'hello');
});

test('failed notes keep the draft, planned or preset actions never send unsent words', async () => {
    const f = phone();
    f.draft.change('See you.');
    for (const [type, ok] of [['note',false],['takeback',true],['say',true],['note',true]]) {
        const reply = f.send(type);
        f.reply(ok);
        await reply;
        assert.equal(f.draft.text, type==='note'&&ok ? '' : 'See you.');
    }
    assert.deepEqual(f.actions, [
        {type:'note',text:'See you.'}, {type:'takeback'}, {type:'say'}, {type:'note',text:'See you.'}
    ]);
});

test('offline or invalid text never queues or sends on reconnect', async () => {
    const f = phone();
    for (const text of ['', '  ', '\u202e\u0001', 'x'.repeat(97)]) {
        f.draft.change(text);
        await f.send();
    }
    f.model.peer=null;
    f.draft.change('Later?');
    await f.send();
    f.model.peer={};
    f.model.offline=true;
    await f.send();
    f.model.offline=false;
    assert.equal(f.draft.reconcile(f.model), false);
    assert.equal(f.draft.text,'Later?');
    assert.deepEqual(f.actions,[]);
});

test('unsent letters and replies remain local to the seat and appointment that own them',async()=>{
    const book=createLetterDrafts();
    const plan={n:11,day:123,yes:true},reunion={day:122};
    const data={text:'One thought',id:0,manual:true,chosen:''};
    book.sync({plan:{...plan,yes:false}},0,122);
    assert.equal(book.letter,undefined);
    book.sync({plan,reunion},0,122);
    const before=book.letter;
    before.edit(data);
    book.reply.edit({text:'Some other words'});
    book.sync({plan:{...plan,sealed:[false,true]},reunion},0,122);
    assert.equal(book.letter,before);
    assert.deepEqual(book.letter.value,data);
    assert.equal(book.reply.value.text,'Some other words');
    book.sync({plan:{...plan,n:16},reunion},0,122);
    assert.equal(before.value,undefined);
    assert.equal(book.letter.value,undefined);
    assert.equal(await before.save({},()=>assert.fail('retired page cannot send')),false);
    book.letter.edit(data);
    book.sync({plan,reunion},1,122);
    assert.equal(book.letter.value,undefined);
    assert.equal(book.reply.value,undefined);
    book.sync({plan,reunion},1,123);
    assert.equal(book.letter,undefined);
    book.clear();
    assert.equal(book.reply,undefined);
});

test('failed or delayed saves preserve later edits and never dismiss a different visitor’s reply',async()=>{
    const book=createLetterDrafts(),model={reunion:{day:14}};
    book.sync(model,1,14);
    const form=book.reply;
    const sent=[];
    let approve;
    const save=a=>{sent.push(a);return new Promise(resolve=>{approve=resolve;});};
    form.edit({text:'First'});
    assert.equal(await form.save(1,()=>false),false);
    assert.equal(form.value.text,'First');
    const first=form.save(1,save);
    assert.equal(await form.save(1,save),false);
    form.edit({text:'Second'});
    approve(true);
    assert.equal(await first,false);
    assert.equal(form.value.text,'Second');
    const second=form.save(2,save);
    book.clear();
    book.sync(model,1,14);
    book.reply.edit({text:'Third'});
    approve(true);
    assert.equal(await second,false);
    assert.equal(book.reply.value.text,'Third');
    assert.deepEqual(sent,[1,2]);
    assert.ok(await book.reply.save(3,()=>true));
    assert.equal(book.reply.value,undefined);
});
