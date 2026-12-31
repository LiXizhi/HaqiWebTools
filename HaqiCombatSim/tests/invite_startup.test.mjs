import test from 'node:test';
import assert from 'node:assert/strict';
import {createJsonReader} from '../js/runtime_data.js';

const file='data/adventure/chapter.json';
const response=()=>Response.json({schemaVersion:1,files:{[file]:{level:1}}});
test('a transient packed entry failure retries once for both callers and still returns independent data',async()=>{
    let attempts=0;
    const read=createJsonReader({packed:true,retryTransient:true,request:async(path,options)=>{
        assert.equal(path,'data/adventure.json');
        assert.ok(options.signal);
        if(++attempts===1)return new Response(null,{status:503});
        assert.equal(options.cache,'reload');
        return response();
    }});
    const [a,b]=await Promise.all([read(file),read(file)]);
    assert.equal(attempts,2);
    assert.deepEqual(a,b);assert.notEqual(a,b);
});
test('mobile handover after response headers allows the fresh body to finish',async()=>{
    const progress=[];
    let calls=0;
    const read=createJsonReader({packed:true,retryTransient:true,onProgress:p=>progress.push(p),request:async()=>{
        if(++calls>1)return response();
        return new Response(new ReadableStream({
            start(c){c.enqueue(new TextEncoder().encode('{"bad":'));},
            pull(c){c.error(new TypeError('connection lost'));}
        }));
    }});
    assert.deepEqual(await read(file),{level:1});
    assert.equal(calls,2);
    assert.equal(progress.at(-1).done,true);
});
test('permanent errors stay actionable and a prolonged outage cannot loop or poison a later retry',async()=>{
    for(const [status,expected] of [[404,1],[503,2]]){
        let calls=0;
        const read=createJsonReader({packed:true,retryTransient:true,request:async()=>{
            if(++calls<=expected)return new Response(null,{status});
            return response();
        }});
        await assert.rejects(read(file),new RegExp(String(status)));
        assert.equal(calls,expected);
        assert.deepEqual(await read(file),{level:1});
    }
});
