import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,realpathSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {offlineMedia,offlineOrigin} from '../scripts/run_invite_offline.mjs';

test('独立离线包仅供本机直连或同机 HTTPS .test 网关',()=>{
    assert.equal(offlineOrigin(),undefined);
    const gateway='https://haqi.test:55470';
    assert.equal(offlineOrigin(gateway),gateway);
    for(const other of ['http://haqi.test','https://haqi.invalid','https://haqi.test.invalid',
        'https://haqi.test/','https://haqi.test?q=1','https://tag@haqi.test','https://127.0.0.1']){
        assert.throws(()=>offlineOrigin(other),/网关/);
    }
});

test('服务仅开放核对过的独立媒体副本，拒绝改包或混用其他版本的清单',t=>{
    const root=realpathSync.native(mkdtempSync(join(tmpdir(),'haqi-offline-test-')));
    t.after(()=>rmSync(root,{recursive:true,force:true}));
    const digest=text=>createHash('sha256').update(text).digest('hex');
    const name='assets/adventure/scene.webp',file=join(root,'media',name);
    mkdirSync(join(root,'media/assets/adventure'),{recursive:true});
    writeFileSync(file,'scene');
    writeFileSync(join(root,'media/assets/other.webp'),'extra');
    const list=JSON.stringify([[name,digest('scene')]]);
    writeFileSync(join(root,'media.json'),list);
    const hash=digest(list);
    assert.deepEqual([...offlineMedia(root,hash)],[[name,file]]);
    assert.throws(()=>offlineMedia(root,digest('another version')),/清单/);
    writeFileSync(file,'changed');
    assert.throws(()=>offlineMedia(root,hash),/校验失败/);
    const outside=JSON.stringify([['../dist/scene.webp',digest('scene')]]);
    writeFileSync(join(root,'media.json'),outside);
    assert.throws(()=>offlineMedia(root,digest(outside)),/校验失败/);
});
