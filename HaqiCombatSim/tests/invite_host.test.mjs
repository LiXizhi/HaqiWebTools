import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {request} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createInviteServer} from '../scripts/invite_host.mjs';

const origin='https://friends.test';
const edge={host:'friends.test',origin,'x-forwarded-proto':'https','x-real-ip':'192.0.2.8'};
const cell={'x-real-ip':'2001:db8::7'};
async function start(t,{proxy=true,offline=false}={}){
    const dist=mkdtempSync(join(tmpdir(),'haqi-invite-'));
    t.after(()=>rmSync(dist,{recursive:true,force:true}));
    mkdirSync(join(dist,'data'));
    const home=join(dist,'Haqi.html');
    writeFileSync(home,'camp');
    writeFileSync(join(dist,'data/adventure.json'),JSON.stringify({s:'海边'.repeat(700)}));
    writeFileSync(join(dist,'data/kids.json'),'{}');
    const media=offline?new Map([['assets/sea.ogg',home]]):null;
    const {server,build}=createInviteServer({dist,origin:proxy?origin:null,media});
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    t.after(()=>server.close());
    const send=(path,payload,headers={})=>new Promise((resolve,reject)=>{
        const q=request({host:'127.0.0.1',port:server.address().port,path,method:payload?'POST':'GET',
            headers:{...(proxy?edge:{}),'content-type':'application/json',...headers}},r=>{
            const chunks=[];
            r.on('data',data=>chunks.push(data));
            r.on('end',()=>{
                const body=Buffer.concat(chunks);
                resolve({status:r.statusCode,headers:r.headers,body,
                    json:()=>JSON.parse(body.toString())});
            });
        });
        q.on('error',reject);
        q.end(payload?JSON.stringify(payload):undefined);
    });
    return {send,build,dist};
}

test('real room services share the website without sharing identity across networks',async t=>{
    const {send}=await start(t);
    const req=async (payload,headers)=>{const r=await send('/__roam',payload,headers);
        assert.equal(r.status,200);assert.equal(r.headers['cache-control'],'no-store');return r.json();};
    const a=await req({type:'create'});
    const b=await req({type:'join',code:a.code},cell);
    assert.equal(b.status,'confirm');assert.ok(!b.game&&!b.peer);
    assert.notEqual(a.token,b.token);
    const accepted=await req({type:'accept',token:a.token,code:a.code});
    assert.equal(accepted.status,'active');
    const moved=await req({type:'sync',token:b.token},{'x-real-ip':'198.51.100.11'});
    assert.equal(moved.status,'active');
    assert.equal(moved.seat,1);assert.equal(moved.token,b.token);
    await req({type:'leave',token:a.token});
    assert.equal((await req({type:'sync',token:b.token},cell)).status,'closed');
    const tide=async (op,id,opts,headers)=>{const r=await send('/__tide',{op,id:id.repeat(32),...opts},headers);
        assert.equal(r.status,200);return r.json();};
    const captain=await tide('create','a');
    const guest=await tide('join','b',{code:captain.code},cell);
    assert.equal(guest.status,'confirm');assert.ok(!guest.game);
    const result=await tide('accept','c',{token:captain.token,rev:guest.rev});
    assert.equal(result.status,'playing');
});

test('only the configured TLS origin and a single address supplied by the local gateway are accepted',async t=>{
    const {send}=await start(t);
    for(const path of ['/__tide','/__roam']){
        for(const change of [{origin:'https://other.test'},{host:'other.test'},{'x-forwarded-proto':'http'},
            {'x-real-ip':'192.0.2.2, 192.0.2.3'},{origin:''}]){
            const res=await send(path,{type:'create'},change);
            assert.equal(res.status,403,JSON.stringify(change));
        }
    }
    const direct=await start(t,{proxy:false});
    assert.equal((await direct.send('/__roam',{type:'create'},edge)).status,403);
    assert.equal((await direct.send('/__roam',{type:'create'},{origin,'x-forwarded-proto':'https'})).status,403);
    assert.equal((await direct.send('/Haqi.html')).status,200);
});

test('independent clients behind the same gateway keep independent invitation rate limits',async t=>{
    const {send}=await start(t);
    for(let i=0;i<24;i++)assert.equal((await send('/__roam',{type:'join',code:'bad'})).status,409);
    assert.equal((await send('/__roam',{type:'create'})).status,429);
    assert.equal((await send('/__roam',{type:'create'},cell)).status,200);
});

test('the invite snapshot is versioned, compressed and restricted to the release and registered local media',async t=>{
    const {send,build,dist}=await start(t,{offline:true});
    const health=(await send('/__invite/health')).json();
    assert.deepEqual(health,{build,rooms:['roam','tide'],assets:'local'});
    assert.equal((await send('/Haqi.html?lang=en')).headers.location,'/Haqi.html?lang=en&assets=local');
    assert.equal((await send('/Haqi.html?assets=local')).status,200);
    const pack=await send('/data/adventure.json',null,{'accept-encoding':'gzip, br'});
    assert.equal(pack.headers['content-encoding'],'gzip');
    assert.equal(JSON.parse(gunzipSync(pack.body)).s.length,1400);
    assert.equal((await send('/data/adventure.json',null,{'accept-encoding':'gzip','if-none-match':pack.headers.etag})).status,304);
    assert.equal((await send('/assets/sea.ogg',null,{range:'bytes=1-2'})).body.toString(),'am');
    assert.equal((await send('/assets/sea.ogg',null,{range:'bytes=99-'})).status,416);
    for(const file of ['/.env','/scripts/run_invite.mjs','/package.json','/assets/missing.webp','/serve.mjs','/data/%2e%2e%2fpackage.json']){
        assert.equal((await send(file)).status,404,file);
    }
    assert.throws(()=>createInviteServer({dist,expectedBuild:'other'}),/不一致/);
    assert.throws(()=>createInviteServer({dist,origin:'http://friends.test'}),/HTTPS/);
    writeFileSync(join(dist,'Haqi.html'),'new build');
    assert.equal((await send('/Haqi.html?assets=cdn')).body.toString(),'camp');
});

test('invalid or public calendar paths fail before any room is opened',async t=>{
    const {dist}=await start(t);
    const outside=mkdtempSync(join(tmpdir(),'haqi-calendar-'));
    t.after(()=>rmSync(outside,{recursive:true,force:true}));
    const file=join(outside,'bad');
    writeFileSync(file,'occupied');
    assert.throws(()=>createInviteServer({dist,dir:file}));
    assert.throws(()=>createInviteServer({dist,dir:join(dist,'data')}),/网页目录之外/);
    const {server}=createInviteServer({dist,dir:join(outside,'private')});
    server.close();
});
