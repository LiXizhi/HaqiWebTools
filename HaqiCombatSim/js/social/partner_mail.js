// The private mailbox is scoped to one partnership. Plaintext, the shared
// seed and derived keys stay in this controller and never enter presence.
import {visitData,visitFields} from './island_visits.js';
const POLL_MS=45000;
const LIFETIME=7*86400000;
const cipher={name:'AES-GCM',length:256};
const utf8=new TextEncoder();
const textDecoder=new TextDecoder('utf-8',{fatal:true});
const isId=id=>typeof id==='string' && /^[a-f0-9]{32}$/.test(id);
const fresh=at=>Number.isSafeInteger(at) && at>Date.now()-LIFETIME;
const mailError=status=>Object.assign(Error('partner mail'),{status});
const within=(n,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n) && n>=min && n<=max;

function homeOperation(op) {
    if (!op || typeof op!=='object' || Array.isArray(op)) throw mailError(400);
    const {kind,day,slot,value,previous,source,finish,pattern}=op;
    if (kind==='help' && within(day,1)) return {kind,day};
    if (kind==='place' && within(slot,0,3) && within(value,-1,2) && within(previous,-1,2))
        return {kind,slot,value,previous};
    if (kind==='collect' && isId(source) && isId(finish) && source!==finish && within(pattern,0,2))
        return {kind,source,finish,pattern};
    throw mailError(400);
}

// Project the browser request at the HTTP boundary. A finished relay shares
// only its source id and pattern with the home, never the note or its text.
export function partnerMailFields({action,channel,id,box,through,keepsake,op,name,nearby}) {
    if (action==='visit') return visitFields({channel,name,nearby,op});
    if (typeof channel!=='string' || !/^[A-Za-z0-9_-]{43}$/.test(channel)) throw mailError(400);
    const base={action,channel};
    if (action==='list' || action==='unlink') return base;
    if (action==='read' && within(through,1)) return {...base,through};
    if (action==='home') return op===undefined?base:{...base,op:homeOperation(op)};
    if (action==='post' && isId(id) && typeof box==='string' && /^[A-Za-z0-9_-]{40,2048}$/.test(box)) {
        const post={...base,id,box};
        if (keepsake===undefined) return post;
        const {source,pattern}=keepsake||{};
        if (isId(source) && source!==id && within(pattern,0,2)) return {...post,keepsake:{source,pattern}};
    }
    throw mailError(400);
}

function homeState(raw) {
    if (!raw || typeof raw!=='object' || Array.isArray(raw)) throw mailError(502);
    const {day,seat,days,done,art,decor,revision}=raw;
    if (!within(day,1) || !within(seat,1,2) || !within(days,0) || !within(done,0,3) || !within(revision,0)
        || !Array.isArray(art) || art.length!==3 || !Array.from(art).every(n=>within(n,0,day))
        || !Array.isArray(decor) || decor.length!==4 || !Array.from(decor).every(n=>within(n,-1,2))) throw mailError(502);
    return {day,seat,days,done,art:art.slice(),decor:decor.slice(),revision};
}

function encode(bytes) {
    return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}

async function mailboxKeys(seed) {
    const raw=Uint8Array.from(seed.match(/../g),hex=>parseInt(hex,16));
    const material=await crypto.subtle.importKey('raw',raw,'HKDF',false,['deriveBits','deriveKey']);
    const params=purpose=>({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(0),
        info:utf8.encode('haqi/partner/mail/'+purpose+'/v1')});
    const [channel,key]=await Promise.all([
        crypto.subtle.deriveBits(params('channel'),material,256),
        crypto.subtle.deriveKey(params('message'),material,cipher,false,['encrypt','decrypt']),
    ]);
    return {channel:encode(new Uint8Array(channel)),key};
}

function envelope(channel,id,iv) {
    return {name:cipher.name,iv,additionalData:utf8.encode('haqi/partner/mail/v1/'+channel+'/'+id),tagLength:128};
}

async function seal({channel,key},body) {
    const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const data=await crypto.subtle.encrypt(envelope(channel,id,iv),key,utf8.encode(body));
    return {id,box:encode([...iv,...new Uint8Array(data)])};
}

function note(value) {
    if (!value || typeof value!=='object' || Array.isArray(value)
        || Object.keys(value).some(k=>!['kind','text','pattern','replyTo'].includes(k))) return null;
    const {kind,pattern,replyTo}=value;
    if (!['note','relay','reply','finish'].includes(kind) || typeof value.text!=='string') return null;
    const text=value.text.trim();
    const relay=kind==='relay' || kind==='finish';
    const reply=kind==='reply' || kind==='finish';
    if ((!relay && !text) || text.length>160 || [...text].length>80
        || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\ud800-\udfff]/u.test(text)
        || (relay?![0,1,2].includes(pattern):pattern!==undefined)
        || (reply?!isId(replyTo):replyTo!==undefined)) return null;
    return {kind,text,...(relay?{pattern}:{}),...(reply?{replyTo}:{})};
}

function allowed(item,history,mine) {
    if (!item.replyTo) return true;
    const parent=history.find(row=>row.id===item.replyTo);
    if (!parent || parent.mine===mine || !fresh(parent.at)) return false;
    return item.kind!=='finish' || (parent.kind==='relay' && parent.pattern===item.pattern
        && !history.some(row=>row.kind==='finish' && row.replyTo===parent.id));
}

async function openRow({channel,key},row) {
    if (!row || !isId(row.id) || !fresh(row.at) || !Number.isSafeInteger(row.seq) || row.seq<1
        || typeof row.mine!=='boolean' || typeof row.read!=='boolean'
        || typeof row.box!=='string' || !/^[A-Za-z0-9_-]{40,2048}$/.test(row.box)) return null;
    const {id,box,at,seq,mine,read}=row;
    try {
        const bytes=Uint8Array.from(atob(box.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
        if (encode(bytes)!==box) return null;
        const data=await crypto.subtle.decrypt(envelope(channel,id,bytes.subarray(0,12)),key,bytes.subarray(12));
        const body=note(JSON.parse(textDecoder.decode(data)));
        return body && Object.freeze({id,seq,at,read,mine,...body});
    } catch { return null; }
}

function history(rows) {
    const messages=[];
    for (const row of rows) {
        if (!row || !fresh(row.at) || messages.some(m=>m.id===row.id || m.seq>=row.seq)) continue;
        // A reply has its own seven-day window. Its parent may already have
        // expired or fallen outside the 30-message page. Keep the reply
        // without a quote, while still checking any parent we can see.
        if (row.replyTo && messages.some(m=>m.id===row.replyTo) && !allowed(row,messages,row.mine)) continue;
        messages.push(row);
    }
    const unread=messages.filter(m=>!m.mine && !m.read).length;
    return {messages:Object.freeze(messages),unread};
}

const empty=status=>({status,sending:false,messages:[],unread:0});

export function createPartnerMail() {
    let current=null,model=empty('unavailable');

    function reset() {
        current=null;
        model=empty('unavailable');
    }
    function close(session) {
        session.revoked=true;
        session.retry=session.keys=null;
        model=empty('revoked');
    }

    async function keysFor(s) {
        if (s.keys) return s.keys;
        s.deriving??=mailboxKeys(s.seed);
        try {
            const keys=await s.deriving;
            if (current!==s || s.revoked) throw mailError(0);
            s.keys=keys;
            return keys;
        } finally {s.deriving=null;}
    }

    // Home operations share the same channel but do not join the mail queue,
    // advance its poll timer or consume unread messages. HTTP bounds the wait.
    async function home(op) {
        const s=current;
        const stale=()=>!s || current!==s || s.unlinking || s.revoked || s.server.connected===false;
        if (stale()) throw mailError(s?.revoked?410:0);
        try {
            const fields=op===undefined?{}:{op:homeOperation(op)};
            const {channel}=await keysFor(s);
            if (stale()) throw mailError(0);
            const result=await s.server.partnerMail({action:'home',channel,...fields});
            if (stale()) throw mailError(0);
            return homeState(result?.home);
        } catch (error) {
            throw mailError(!stale() && Number.isInteger(error?.status)?error.status:0);
        }
    }

    // Only a successful mailbox listing confirms that this role has a seat.
    // Leave the channel in the private transport, never in the visits model.
    async function visit({name,nearby,op}) {
        const s=current;
        const stale=()=>!s || current!==s || s.unlinking || s.revoked || s.server.connected===false;
        if (stale() || !s.listed || model.status!=='ready') throw mailError(0);
        const fields=visitFields({channel:s.keys.channel,name,nearby,op});
        try {
            const result=await s.server.partnerMail(fields);
            if (stale()) throw mailError(0);
            return visitData(result?.visits,fields.nearby);
        } catch (error) {
            throw mailError(!stale() && Number.isInteger(error?.status)?error.status:0);
        }
    }

    // Serialize operations within a visit. A new role gets a new queue and
    // old asynchronous work cannot publish a result or send a queued request.
    function run(session,task) {
        const execute=async()=>{
            if (current!==session || session.revoked) return false;
            try {
                await keysFor(session);
                if (current!==session) return false;
                return await task();
            } catch (error) {
                if (current===session) {
                    if (error?.status===410) close(session);
                    else if ([404,405,501].includes(error?.status)) model=empty('unavailable');
                    else model={...model,status:'error'};
                }
                return false;
            } finally {
                session.next=session.at+POLL_MS;
            }
        };
        session.tail=session.tail.then(execute);
        return session.tail;
    }
    async function request(session,action,fields={}) {
        if (current!==session || session.revoked) return false;
        const {channel}=session.keys;
        const result=await session.server.partnerMail({action,channel,...fields});
        if (current!==session) return false;
        if (!Array.isArray(result?.messages)) throw Error();
        if (action==='unlink') {close(session);return true;}
        const rows=await Promise.all(result.messages.slice(-30).map(row=>openRow(session.keys,row)));
        if (current!==session) return false;
        const next=history(rows);
        if (action==='post' && !next.messages.some(m=>m.id===fields.id && m.mine)) throw Error();
        if (action==='read' && next.messages.some(m=>!m.mine && !m.read && m.seq<=fields.through)) throw Error();
        session.loaded=true;
        if (action==='list') session.listed=true;
        model={...model,status:'ready',...next};
        return true;
    }

    function refresh() {
        const s=current;
        if (!s || s.revoked || s.unlinking) return Promise.resolve(false);
        if (!s.refreshing) {
            s.refreshing=run(s,()=>request(s,'list')).finally(()=>{s.refreshing=null;});
        }
        return s.refreshing;
    }

    function tick(server,seed,at=performance.now()) {
        if (typeof server?.partnerMail!=='function' || server.connected===false
            || typeof seed!=='string' || !/^[a-f0-9]{64}$/.test(seed)
            || !globalThis.crypto?.subtle) {
            if (current) reset();
            return;
        }
        if (!current || current.seed!==seed || current.server!==server) {
            current={server,seed,at,tail:Promise.resolve()};
            model=empty('loading');
            return refresh();
        }
        current.at=at;
        if (current.revoked || current.unlinking) return;
        const cutoff=Date.now()-LIFETIME;
        if (model.messages.some(m=>m.at<=cutoff)) model={...model,...history(model.messages)};
        if (at>=current.next && model.status!=='unavailable' && !model.sending && !current.reading) return refresh();
    }

    async function send(value) {
        const s=current;
        if (!s?.loaded || s.revoked || s.unlinking || model.sending || model.status==='unavailable') return false;
        const item=note(value);
        if (!item) return false;
        const body=JSON.stringify(item);
        model={...model,sending:true};
        try {
            return await run(s,async()=>{
                // An acknowledged POST may have lost its response. A retry
                // reuses both its id and its exact ciphertext, never a new IV.
                if (s.retry?.body===body && model.messages.some(m=>m.id===s.retry.fields.id && m.mine)) {
                    s.retry=null;
                    return true;
                }
                if (!allowed(item,model.messages,true)) return false;
                if (s.retry?.body!==body) {
                    const fields=await seal(s.keys,body);
                    if (item.kind==='finish') fields.keepsake={source:item.replyTo,pattern:item.pattern};
                    s.retry={body,fields};
                }
                const {fields}=s.retry;
                try {
                    if (!await request(s,'post',fields)) return false;
                } catch (error) {
                    // Older gateways reject the optional home metadata. Reuse
                    // the exact same encrypted message and id for one retry.
                    if (error?.status!==400 || !fields.keepsake || current!==s) throw error;
                    delete fields.keepsake;
                    if (!await request(s,'post',fields)) return false;
                }
                s.retry=null;
                return true;
            });
        } finally {
            if (current===s && model.sending) model={...model,sending:false};
        }
    }

    function read() {
        const s=current;
        if (!s?.loaded || s.revoked || s.unlinking || model.status==='unavailable') return Promise.resolve(false);
        // A refresh or post in flight may deliver newer mail. Only acknowledge
        // the messages that were visible at this explicit call.
        const through=model.messages.findLast(m=>!m.mine && !m.read && fresh(m.at))?.seq;
        if (!through) return Promise.resolve(model.status==='ready');
        if (!s.reading) s.reading=run(s,()=>request(s,'read',{through})).finally(()=>{s.reading=null;});
        return s.reading;
    }

    function unlink() {
        const s=current;
        if (!s || s.revoked) return Promise.resolve(false);
        if (!s.unlinking) s.unlinking=run(s,()=>request(s,'unlink')).finally(()=>{s.unlinking=null;});
        return s.unlinking;
    }

    return {tick,get model(){return model;},send,read,refresh,unlink,home,visit,reset};
}
