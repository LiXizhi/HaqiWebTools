// Optional HaqiGameServerLite gateway extension. No key exchange, plaintext,
// game membership or rewards live here. The opaque address is shared privately
// by a pair. The first two authenticated roles to use it claim its two seats.
import {createHash} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openPartnerHomes,validHomeOp,validKeepsake} from './partner_home.mjs';
import {openIslandVisits,validVisit} from './island_visits.mjs';

const PATH='/api/partner-mail';
const WEEK=7*24*60*60*1000, MAX_BYTES=4096, KEEP=30;
const installed=new WeakSet();
const digest=(...parts)=>createHash('sha256').update(JSON.stringify(parts)).digest('hex');
const failure=(status,code)=>Object.assign(new Error(code),{status,code});
const fields=['username','roleId','channel','action'];

function validate(body) {
    const invalid=failure(400,'bad-request');
    if (!body || typeof body!=='object' || Array.isArray(body)) throw invalid;
    const {username,roleId,channel,action,id,box,through}=body;
    if (typeof username!=='string' || !username.trim() || username.length>128
        || typeof roleId!=='string' || roleId==='lobby' || !/^[a-zA-Z0-9_-]{1,64}$/.test(roleId)
        || ((action!=='visit' || channel!==undefined)
            && (typeof channel!=='string' || !/^[a-zA-Z0-9_-]{43}$/.test(channel)))) throw invalid;
    let keys=fields;
    if (action==='post') {
        if (typeof id!=='string' || !/^[0-9a-f]{32}$/.test(id)
            || typeof box!=='string' || !/^[a-zA-Z0-9_-]{40,2048}$/.test(box)
            || Buffer.from(box,'base64url').toString('base64url')!==box) throw invalid;
        if (body.keepsake!==undefined && (!validKeepsake(body.keepsake) || body.keepsake.source===id)) throw invalid;
        keys=fields.concat('id','box','keepsake');
    } else if (action==='visit') {
        if (!validVisit(body)) throw invalid;
        keys=fields.concat('name','nearby','op');
    } else if (action==='home') {
        if (body.op!==undefined && !validHomeOp(body.op)) throw invalid;
        keys=fields.concat('op');
    } else if (action==='read') {
        if (!Number.isSafeInteger(through) || through<0) throw invalid;
        keys=fields.concat('through');
    } else if (action!=='list' && action!=='unlink') throw invalid;
    if (Object.keys(body).some(k=>!keys.includes(k))) throw invalid;
    return body;
}

async function bodyOf(req) {
    if (!/^application\/json(?:\s*;\s*charset\s*=\s*utf-8)?$/i.test(req.headers['content-type']||''))
        throw failure(415,'content-type');
    if (Number(req.headers['content-length'])>MAX_BYTES) throw failure(413,'too-large');
    const chunks=[];
    let size=0;
    for await (const chunk of req.iterator({destroyOnReturn:false})) {
        size+=chunk.length;
        if (size>MAX_BYTES) throw failure(413,'too-large');
        chunks.push(chunk);
    }
    let data;
    try { data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks))); }
    catch { throw failure(400,'bad-json'); }
    return validate(data);
}

function openStore(directory,auth) {
    mkdirSync(directory,{recursive:true,mode:0o700});
    const db=new DatabaseSync(join(directory,'partner-mail.sqlite'));
    try {
        db.exec(`
            PRAGMA secure_delete=ON;
            PRAGMA busy_timeout=1000;
            PRAGMA max_page_count=131072;
            CREATE TABLE IF NOT EXISTS pairs (
                channel TEXT PRIMARY KEY, first TEXT NOT NULL, second TEXT,
                last INTEGER NOT NULL DEFAULT 0, closed INTEGER NOT NULL DEFAULT 0
            ) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS mail (
                channel TEXT NOT NULL, seq INTEGER NOT NULL, sender INTEGER NOT NULL,
                id TEXT NOT NULL, box TEXT, at INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY(channel,seq), UNIQUE(channel,sender,id)
            ) WITHOUT ROWID;
            CREATE INDEX IF NOT EXISTS mail_expiry ON mail(at);
            CREATE INDEX IF NOT EXISTS mail_visible ON mail(channel,seq) WHERE box IS NOT NULL;
        `);
        const homes=openPartnerHomes(db);
        const sql=statement=>db.prepare(statement);
        const expire=sql('DELETE FROM mail WHERE at<=?');
        const pair=sql('SELECT * FROM pairs WHERE channel=?');
        const claim=sql('INSERT INTO pairs(channel,first) VALUES(?,?)');
        const joinPair=sql('UPDATE pairs SET second=? WHERE channel=?');
        const revoke=sql('UPDATE pairs SET closed=1 WHERE channel=?');
        const erase=sql('DELETE FROM mail WHERE channel=?');
        const duplicate=sql('SELECT 1 FROM mail WHERE channel=? AND sender=? AND id=?');
        const increment=sql('UPDATE pairs SET last=last+1 WHERE channel=? RETURNING last');
        const insert=sql('INSERT INTO mail(channel,seq,sender,id,box,at) VALUES(?,?,?,?,?,?)');
        // Drop old ciphertext immediately but remember the id for retries for a week.
        const prune=sql('UPDATE mail SET box=NULL WHERE channel=? AND seq=?');
        const mark=sql('UPDATE mail SET seen=1 WHERE channel=? AND sender<>? AND seq<=? AND box IS NOT NULL');
        const list=sql('SELECT id,box,sender,seq,at,seen FROM mail WHERE channel=? AND box IS NOT NULL ORDER BY seq');
        const countPairs=sql('SELECT count(*) AS n FROM pairs');
        const countMail=sql('SELECT count(*) AS n FROM mail');
        const visits=openIslandVisits(db,auth);
        function processMail(request,identity,at,limit) {
            const {action,id,box,through}=request;
            // Scope pseudonyms to a single unpredictable address. The address
            // itself, authorization header and profile never enter the database.
            if (action==='visit' && !request.channel) return visits.visit(request,identity,at,null,0,limit);
            const channel=digest('mail',request.channel);
            const member=digest('member',request.channel,identity.username,identity.roleId);
            const current=pair.get(channel);
            let sender=current?.first===member?1:current?.second===member?2:0;
            if (current?.closed) {
                if (sender && action==='unlink') return {messages:[]};
                throw failure(sender?410:403,sender?'revoked':'forbidden');
            }
            if (!sender) {
                if (current?.second || !['list','post','home'].includes(action)) throw failure(403,'forbidden');
                limit('join',12);
                if (current) { joinPair.run(member,channel); sender=2; }
                else {
                    if (countPairs.get().n>=50000) throw failure(503,'capacity');
                    claim.run(channel,member); sender=1;
                }
            }
            if (action==='unlink') {
                erase.run(channel);
                homes.erase(channel);
                visits.unlink(channel);
                revoke.run(channel);
                return {messages:[]};
            }
            visits.remember(identity,channel);
            if (action==='visit') return visits.visit(request,identity,at,channel,sender,limit);
            if (action==='home') return {messages:[],home:homes.home(channel,sender,at,request.op)};
            if (action==='read') mark.run(channel,sender,through);
            if (action==='post' && !duplicate.get(channel,sender,id)) {
                limit('post',40);
                // At capacity reject new mail rather than evict another pair's data.
                if (countMail.get().n>=100000) throw failure(503,'capacity');
                const {last}=increment.get(channel);
                insert.run(channel,last,sender,id,box,at);
                if (request.keepsake)
                    homes.home(channel,sender,at,{kind:'collect',...request.keepsake,finish:id},last);
                if (last>KEEP) prune.run(channel,last-KEEP);
            }
            const messages=list.all(channel).map(row=>({id:row.id,box:row.box,mine:row.sender===sender,
                seq:row.seq,at:row.at,read:!!row.seen}));
            return {messages};
        }
        return {
            cleanup(at) {expire.run(at-WEEK);visits.cleanup(at);},
            request(body,identity,at,limit) {
                db.exec('BEGIN IMMEDIATE');
                try {
                    expire.run(at-WEEK);
                    visits.cleanup(at);
                    const result=processMail(body,identity,at,limit);
                    db.exec('COMMIT');
                    return result;
                } catch (error) {
                    if (db.isTransaction) db.exec('ROLLBACK');
                    throw error;
                }
            },
            close(){ visits.close(); db.close(); },
        };
    } catch (error) { db.close(); throw error; }
}

function respond(res,status,payload) {
    res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
    res.end(JSON.stringify(payload));
}

export function installPartnerMailbox({gateway,auth,directory,allowedOrigins=['*'],now=Date.now}) {
    const server=gateway?.server;
    if (!server || typeof auth?.verify!=='function' || !Array.isArray(allowedOrigins) || installed.has(server))
        throw new Error('Invalid partner mailbox installation');
    const previous=server.rawListeners('request');
    const store=openStore(directory,auth);
    const rates=new Map();
    let closed=false;
    function cleanup() {
        const at=now();
        for (const [key,record] of rates) if (record.until<=at) rates.delete(key);
        store.cleanup(at);
    }
    function limit(key,at,max) {
        let bucket=rates.get(key);
        if (!bucket || bucket.until<=at) {
            if (!bucket && rates.size>=50000) throw failure(429,'rate-limit');
            bucket={until:at+60000,count:0};
            rates.set(key,bucket);
        }
        if (++bucket.count>max) throw failure(429,'rate-limit');
    }
    async function handle(req,res) {
        const origin=req.headers.origin, wild=allowedOrigins.includes('*');
        if (origin && !wild && !allowedOrigins.includes(origin)) throw failure(403,'origin');
        if (origin) {
            res.setHeader('Access-Control-Allow-Origin',wild?'*':origin);
            res.setHeader('Vary','Origin');
            res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers','authorization, content-type');
        }
        if (req.url!==PATH) throw failure(400,'bad-request');
        if (req.method==='OPTIONS') { res.writeHead(204); res.end(); return; }
        if (req.method!=='POST') throw failure(405,'method');
        const header=req.headers.authorization;
        if (!/^Bearer [^\s]{1,8192}$/.test(header||'')) throw failure(401,'auth-required');
        const body=await bodyOf(req);
        limit('ip:'+req.socket.remoteAddress,now(),1200);
        let identity;
        try {
            identity=await auth.verify(header,{project:'haqi',username:body.username,roleId:body.roleId,roomId:'haqi:camp'});
        } catch (error) {
            if (error?.status===503) throw failure(503,'auth-unavailable');
            throw failure(401,'auth-required');
        }
        if (identity?.username!==body.username || identity.roleId!==body.roleId) throw failure(401,'auth-required');
        if (closed) throw failure(503,'unavailable');
        const at=now(),account=digest('account',identity.username);
        const accountLimit=(kind,max)=>limit(kind+account,at,max);
        accountLimit('all',180);
        respond(res,200,store.request(body,identity,at,accountLimit));
    }
    function route(req,res) {
        if (req.url!==PATH && !req.url.startsWith(PATH+'?')) {
            for (const listener of previous) listener.call(this,req,res);
            return;
        }
        handle(req,res).catch(error=>{
            req.resume();
            if (res.destroyed || res.headersSent) return;
            if (error?.status) respond(res,error.status,{error:error.code});
            else respond(res,503,{error:'unavailable'});
        });
    }
    try { cleanup(); } catch (error) { store.close(); throw error; }
    const timer=setInterval(()=>{try { cleanup(); } catch { /* Retry on next request. */ }},60000);
    timer.unref();
    installed.add(server);
    for (const listener of previous) server.off('request',listener);
    server.on('request',route);
    return {close() {
        if (closed) return;
        closed=true;
        clearInterval(timer);
        server.off('request',route);
        for (const listener of previous) server.on('request',listener);
        installed.delete(server);
        rates.clear();
        store.close();
    }};
}
