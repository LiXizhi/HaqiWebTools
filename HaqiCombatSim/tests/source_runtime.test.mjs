import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
const {runtimePath,sourceFiles,sourceFingerprint,routeSource}=createRequire(import.meta.url)('../scripts/tests/source_runtime.cjs');

function fixture(t) {
    const root=fs.mkdtempSync(path.join(os.tmpdir(),'haqi-source-runtime-'));
    t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
    const write=(name,value)=>{const target=path.join(root,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,value);};
    for(const [name,value] of Object.entries({'Haqi.html':'entry','js/app.js':'app','css/theme.css':'theme','data/quest.json':'{}','assets/word_zh.txt':'你好','docs/private.md':'internal','js/.private/token.js':'secret','assets/image.png':'not a runtime text asset'})) write(name,value);
    return {root,write};
}

test('source fingerprint includes only runtime inputs and changes when those inputs change',t=>{
    const {root,write}=fixture(t);
    assert.deepEqual(sourceFiles(root).map(x=>x.path).sort(),['Haqi.html','assets/word_zh.txt','css/theme.css','data/quest.json','js/app.js'].sort());
    const before=sourceFingerprint(root);
    write('docs/private.md','new internal record');write('tmp/report.json','{}');
    assert.equal(sourceFingerprint(root),before);
    write('js/app.js','changed app');
    assert.notEqual(sourceFingerprint(root),before);
    assert.equal(runtimePath('docs/private.md'),false);
});

test('browser routing refuses documents, unknown paths and encoded traversal',async t=>{
    const {root}=fixture(t);let handler;
    await routeSource({route:async(pattern,fn)=>{assert.equal(pattern,'https://test.local/game/**');handler=fn;}},'https://test.local/game/Haqi.html',root);
    const request=async url=>{
        let result;
        await handler({request:()=>({url:()=>url}),abort:async()=>{result={aborted:true};},fulfill:async value=>{result=value;}});
        return result;
    };
    assert.equal((await request('https://test.local/game/Haqi.html?v=1')).path,path.join(root,'Haqi.html'));
    assert.equal((await request('https://test.local/game/js/app.js?v=1')).contentType,'text/javascript');
    for(const suffix of ['docs/private.md','js/unknown.js','js/%2e%2e%2fdocs%2fprivate.md','%ZZ','assets/image.png'])
        assert.deepEqual(await request('https://test.local/game/'+suffix),{aborted:true},suffix);
});

test('missing source entry fails before browser requests',async t=>{
    const {root}=fixture(t);fs.unlinkSync(path.join(root,'Haqi.html'));
    await assert.rejects(routeSource({route:async()=>assert.fail('must not route')},'https://test.local/Haqi.html',root),/entry Haqi.html is missing/);
});
