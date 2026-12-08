import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseLocaleFile} from '../js/locale_core.js';
import {setTranslator} from '../js/locale_runtime.js';
import {createCharacterDetails} from '../js/views/adventure/view_character_details.js';

class NodeStub {
    constructor(tag,text=''){this.tag=tag;this.nodeType=tag==='#text'?3:1;this.text=text;this.childNodes=[];this.dataset={};this.attributes={};this.listeners={};this.classList={add(){}};this.open=false;}
    append(...rows){this.childNodes.push(...rows.map(row=>row instanceof NodeStub?row:new NodeStub('#text',String(row))));}
    replaceChildren(...rows){this.childNodes=[];this.append(...rows);}
    setAttribute(key,value){this.attributes[key]=value;}
    addEventListener(key,fn){(this.listeners[key]??=[]).push(fn);}
    focus(){} closest(){return null;} remove(){}
    showModal(){this.open=true;} close(){this.open=false;for(const fn of this.listeners.close||[])fn();}
    click(){if(!this.disabled)return this.onclick?.();}
    set textContent(value){this.text=String(value);this.childNodes=[];}
    get textContent(){return this.text+this.childNodes.map(row=>row.textContent).join('');}
}
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const record=name=>({peer:{name},affinity:10,initialAffinity:10,summary:'',events:[],messages:[],history:'older'});
function fixture(options={}){
    const oldDocument=globalThis.document,oldNode=globalThis.Node;
    globalThis.Node=NodeStub;globalThis.document={createElement:tag=>new NodeStub(tag),createElementNS:(_ns,tag)=>new NodeStub(tag),createTextNode:text=>new NodeStub('#text',text)};
    const parent=new NodeStub('main');
    const api=createCharacterDetails(parent,{getModel:()=>({save:{inventory:{1:2}},assets:{content:{items:{1:{name:'苹果',kind:'food'}}}}}),onGift:async()=>{},onHistory:async()=>({messages:[],previous:null}),onList:async()=>({rows:[],next:null}),onSelect(){},...options});
    const dialog=parent.childNodes[0],body=dialog.childNodes[1],footer=dialog.childNodes[2];
    const button=label=>{const walk=node=>node.tag==='button'&&node.textContent===label?node:node.childNodes.map(walk).find(Boolean);const found=walk(dialog);assert.ok(found,'button '+label);return found;};
    return {api,dialog,body,footer,button,cleanup(){api.close();globalThis.document=oldDocument;globalThis.Node=oldNode;}};
}
for(const outcome of ['resolve','reject'])test(`stale relationship listing ${outcome} cannot append to newly opened relationship`,async()=>{
    const request=deferred(),t=fixture({onList:()=>request.promise});
    try{t.api.relation(record('安娜'));t.button('所有关系').click();t.api.relation(record('贝贝'));const before=t.body.textContent;
        if(outcome==='resolve')request.resolve({rows:[{id:'old',name:'旧角色',affinity:1}],next:null});else request.reject(Error('旧列表错误'));
        await flush();assert.equal(t.body.textContent,before);
    }finally{t.cleanup();}
});
test('closing the detail dialog suppresses a late list response',async()=>{
    const request=deferred(),t=fixture({onList:()=>request.promise});
    try{t.api.relation(record('安娜'));t.button('所有关系').click();t.api.close();const before=t.body.textContent;request.resolve({rows:[{id:'old',name:'旧角色',affinity:1}],next:null});await flush();assert.equal(t.body.textContent,before);assert.equal(t.dialog.open,false);}finally{t.cleanup();}
});
test('a history error cannot appear in another relationship',async()=>{
    const request=deferred(),t=fixture({onHistory:()=>request.promise});
    try{t.api.relation(record('安娜'));const reading=t.button('更早的对话').click();t.api.relation(record('贝贝'));const before=t.body.textContent;request.reject(Error('旧历史错误'));await reading;assert.equal(t.body.textContent,before);}finally{t.cleanup();}
});
for(const outcome of ['resolve','reject'])test(`late gift confirmation ${outcome} cannot change a new detail page`,async()=>{
    const request=deferred(),t=fixture({onGift:()=>request.promise});
    try{t.api.gifts({name:'安娜'},{items:{1:{canGift:true,bindType:0,stackOnly:true,kind:'food'}}});t.button('选择').click();const sending=t.button('确认赠送').click();t.api.relation(record('贝贝'));const before=t.body.textContent;
        if(outcome==='resolve')request.resolve();else request.reject(Error('旧赠礼错误'));
        await sending;assert.equal(t.body.textContent,before);assert.equal(t.dialog.open,true);
    }finally{t.cleanup();}
});
test('current list pagination and gift completion still update their own dialog',async()=>{
    const t=fixture({onList:async()=>({rows:[{id:'a',name:'安娜',affinity:10}],next:null})});
    try{t.api.relation(record('安娜'));t.button('所有关系').click();await flush();assert.match(t.body.textContent,/安娜 · 好感度 10/);assert.equal(t.button('加载更多').hidden,true);
        t.api.gifts({name:'安娜'},{items:{1:{canGift:true,bindType:0,stackOnly:true,kind:'food'}}});t.button('选择').click();await t.button('确认赠送').click();assert.equal(t.dialog.open,false);
    }finally{t.cleanup();}
});

for(const language of ['zh-CN','en','ja','ko'])test('relationship and gift details translate dynamic fields in '+language,async()=>{
    const table=language==='zh-CN'?{}:parseLocaleFile(fs.readFileSync(new URL('../data/adventure/locale/'+language+'.txt',import.meta.url),'utf8'));
    setTranslator(source=>table[source]||source);
    const t=fixture({onList:async()=>({rows:[{id:'a',name:'Anna',affinity:37}],next:null}),getModel:()=>({save:{inventory:{1:2}},assets:{content:{items:{1:{name:'Apple',kind:'food'}}}}})});
    try{
        const r={...record('Anna'),temporary:true,affinity:37,initialAffinity:12,messages:[{role:'user',text:'你好，Anna。'}]};
        t.api.relation(r);assert.match(t.body.textContent,/37.*100/);assert.match(t.body.textContent,/12/);assert.match(t.body.textContent,/你好，Anna。/);
        const field=t.body.childNodes[1];if(language==='ja')assert.doesNotMatch(field.textContent,/临时|初次相遇/);if(['en','ko'].includes(language))assert.doesNotMatch(field.textContent,/[一-鿿]/);
        t.footer.childNodes[1].click();await flush();const entry=t.body.childNodes.find(row=>row.tag==='button');assert.match(entry.textContent,/Anna.*37/);if(['en','ko'].includes(language))assert.doesNotMatch(entry.textContent,/[一-鿿]/);
        t.api.gifts({name:'Anna'},{items:{1:{canGift:true,bindType:0,stackOnly:true,kind:'food'}}});const heading=t.body.childNodes[0];assert.match(heading.textContent,/Anna/);if(['en','ko'].includes(language))assert.doesNotMatch(heading.textContent,/[一-鿿]/);
        t.body.childNodes[1].childNodes[1].click();const confirmation=t.body.childNodes[0];if(language==='ja')assert.doesNotMatch(confirmation.textContent,/将实际扣除|并赠送给/);assert.match(confirmation.textContent,/Anna/);if(['en','ko'].includes(language))assert.doesNotMatch(confirmation.textContent,/[一-鿿]/);
        assert.equal(t.body.childNodes[1].attributes['aria-label'],table['赠送数量']||'赠送数量');
    }finally{t.cleanup();setTranslator(null);}
});

test('selecting a relationship supplies a ticket invalidated by a different detail or closing',async()=>{
 let isCurrent;const t=fixture({onList:async()=>({rows:[{id:'a',name:'安娜',affinity:10}],next:null}),onSelect:(_id,current)=>{isCurrent=current;}});
 try{
  t.api.relation(record('安娜'));t.button('所有关系').click();await flush();t.button('安娜 · 好感度 10').click();
  assert.equal(typeof isCurrent,'function');assert.equal(isCurrent(),true);t.api.relation(record('贝贝'));assert.equal(isCurrent(),false);
  t.button('所有关系').click();await flush();t.button('安娜 · 好感度 10').click();assert.equal(isCurrent(),true);t.api.close();assert.equal(isCurrent(),false);
 }finally{t.cleanup();}
});
