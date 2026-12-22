import {validPartnerOffer,validPartnerProof,validPartnerBox} from '../partner_badge_core.js';
export {validPartnerOffer,validPartnerProof,validPartnerBox};

// Recognition between consenting teammates only. A shared seed lets either
// teammate produce a proof, so it cannot authorize accounts, items or rewards.
const curve={name:'ECDH',namedCurve:'P-256'};
const mac={name:'HMAC',hash:'SHA-256',length:256};
const cipher={name:'AES-GCM',length:256};
const slots=['noon','evening','any'];
const utf8=new TextEncoder();
const validSeed=s=>typeof s==='string' && /^[0-9a-f]{64}$/.test(s);
const validId=s=>typeof s==='string' && /^[a-zA-Z0-9_.:-]{1,96}$/.test(s);
const validContext=s=>typeof s==='string' && s.length>0 && s.length<=256;

function subtle() {
    const api=globalThis.crypto?.subtle;
    if (!api) throw new Error('WebCrypto unavailable');
    return api;
}

function encode(bytes) {
    return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function decode(text) {
    return Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
}

// Create a fresh exchange after consent and discard it once paired. Only
// the public offer is sent. The derived hex seed belongs in the local save.
export async function createPartnerIdentity() {
    const api=subtle();
    const pair=await api.generateKey(curve,false,['deriveBits']);
    const offer=encode(new Uint8Array(await api.exportKey('raw',pair.publicKey)));
    return {offer,async agree(peerOffer) {
        if (!validPartnerOffer(peerOffer) || peerOffer===offer) throw new Error('Invalid partner offer');
        const publicKey=await api.importKey('raw',decode(peerOffer),curve,false,[]);
        const shared=await api.deriveBits({name:curve.name,public:publicKey},pair.privateKey,256);
        const material=await api.importKey('raw',shared,'HKDF',false,['deriveBits']);
        const salt=utf8.encode([offer,peerOffer].sort().join('.'));
        const info=utf8.encode('haqi/partner/seed/v1');
        const seed=await api.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},material,256);
        return Array.from(new Uint8Array(seed),b=>b.toString(16).padStart(2,'0')).join('');
    }};
}

async function partnerKey(seed,algorithm,usage) {
    const bytes=Uint8Array.from(seed.match(/../g),s=>parseInt(s,16));
    const material=await subtle().importKey('raw',bytes,'HKDF',false,['deriveKey']);
    const info=utf8.encode(algorithm===mac?'haqi/partner/proof/v1':'haqi/partner/slot/v1');
    return subtle().deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(0),info},material,algorithm,false,[usage]);
}

// Bind to the connection ID assigned by the server, never a name or role.
const message=id=>utf8.encode('haqi/partner/proof/v1/'+id);
export async function partnerProof(seed,selfId) {
    if (!validSeed(seed) || !validId(selfId)) throw new Error('Invalid partner proof input');
    const key=await partnerKey(seed,mac,'sign');
    return encode(new Uint8Array(await subtle().sign(mac.name,key,message(selfId))));
}

export async function verifyPartnerProof(seed,playerId,proof) {
    if (!validSeed(seed) || !validId(playerId) || !validPartnerProof(proof)) return false;
    try {
        const key=await partnerKey(seed,mac,'verify');
        return await subtle().verify(mac.name,key,decode(proof),message(playerId));
    } catch { return false; }
}

// One byte for every choice keeps the public envelope the same size.
// Both partners supply the same invitation context as authenticated data.
const slotParams=(iv,context)=>({name:cipher.name,iv,additionalData:utf8.encode(context),tagLength:128});
export async function sealPartnerSlot(seed,context,slot) {
    const index=slots.indexOf(slot);
    if (!validSeed(seed) || !validContext(context) || index<0) throw new Error('Invalid partner slot input');
    const key=await partnerKey(seed,cipher,'encrypt');
    const iv=globalThis.crypto.getRandomValues(new Uint8Array(12));
    const body=await subtle().encrypt(slotParams(iv,context),key,Uint8Array.of(index));
    return encode([...iv,...new Uint8Array(body)]);
}

export async function openPartnerSlot(seed,context,box) {
    if (!validSeed(seed) || !validContext(context) || !validPartnerBox(box)) return null;
    try {
        const key=await partnerKey(seed,cipher,'decrypt');
        const bytes=decode(box);
        const params=slotParams(bytes.subarray(0,12),context);
        const plain=await subtle().decrypt(params,key,bytes.subarray(12));
        return slots[new Uint8Array(plain)[0]] ?? null;
    } catch { return null; }
}
