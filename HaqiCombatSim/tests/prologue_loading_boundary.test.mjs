import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createPrologueLoading} from '../js/prologue/view_prologue_loading.js';

function host() {
    const doc = {createElement(tag) {
        return {tag, attributes:{}, children:[], open:false,
            setAttribute(k,v){this.attributes[k]=v;}, append(...nodes){this.children.push(...nodes);},
            showModal(){this.open=true;}, close(){this.open=false;}, remove(){this.removed=true;}};
    }};
    return {ownerDocument:doc, children:[], append(node){this.children.push(node);}};
}
function fixture() {
    let load, reject, exit, mounted;
    const ready=new Promise(resolve=>{mounted=resolve;});
    const body=host(), messages=[], errors=[];
    const module=new Promise((resolve,fail)=>{load=resolve;reject=fail;});
    const context=vm.createContext({document:{body}, createPrologueLoading,
        isLocaleId:()=>true, displayLocale:()=> 'zh-CN',
        loadModule:()=>module, console:{error:(...args)=>errors.push(args)},
    });
    const source=fs.readFileSync(new URL('../js/adventure/prologue_controller.js',import.meta.url),'utf8')
        .replace(/^import .*;\r?\n/gm,'').replace('export function','function')
        .replace("import('../prologue/prologue_app.js')",'loadModule()');
    vm.runInContext(source+'\nthis.factory=createPrologueController;',context);
    const controller=context.factory({getContext:()=>({assets:{}}), secondLocaleFor:()=> 'en', toast:m=>messages.push(m)});
    return {body,controller,messages,errors,reject,
        async load(){load({async mountPrologue(_host,ctx){assert.equal(ctx.loadingView.layer,body.children.at(-1));const exited=new Promise(resolve=>{exit=resolve;});mounted();return {exited};}});await ready;},
        exit(){exit({finished:false});}};
}
test('the loading modal claims focus synchronously, before the cinematic module arrives', async()=>{
    const f=fixture(), pending=f.controller.runPrologue();
    assert.equal(f.body.children.length,1);
    const layer=f.body.children[0];
    assert.equal(layer.open,true);assert.equal(layer.attributes['aria-busy'],'true');
    assert.equal(layer.children[1].attributes.role,'status');
    let prevented=false;layer.oncancel({preventDefault(){prevented=true;}});assert.equal(prevented,true);
    assert.equal(f.controller.isRunning(),true);
    assert.equal(f.controller.runPrologue(),pending);assert.equal(f.body.children.length,1);
    await f.load();f.exit();await pending;
    assert.equal(layer.open,false);assert.equal(layer.removed,true);
    assert.equal(f.controller.isRunning(),false);assert.equal(f.messages.length,0);
});
test('failed lazy loading removes only its own modal and releases the entry', async()=>{
    const f=fixture(), pending=f.controller.runPrologue();
    f.reject(Error('offline'));assert.equal(await pending,null);
    assert.equal(f.body.children[0].removed,true);assert.equal(f.controller.isRunning(),false);
    assert.equal(f.errors.length,1);assert.match(f.messages[0],/可以直接开始冒险/);
    // A retry can start independently; it must not retain the old focus lock.
    await f.controller.runPrologue();assert.equal(f.body.children.length,2);
    assert.ok(f.body.children.every(layer=>layer.removed));
});
