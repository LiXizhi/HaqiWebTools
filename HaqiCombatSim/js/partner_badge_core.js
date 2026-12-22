import {duetPlayerId} from './camp_duet_core.js';

// Unpadded base64url. All three lengths leave two zero bits in the last digit.
// A raw P-256 public key is 65 bytes starting with 04. WebCrypto checks
// the point itself when the invitation is accepted.
const validWire=(s,length)=>typeof s==='string' && s.length===length && /^[A-Za-z0-9_-]+[AEIMQUYcgkosw048]$/.test(s);
export const validPartnerOffer=s=>validWire(s,87) && /^B[A-P]/.test(s);
export const validPartnerProof=s=>validWire(s,43);
export const validPartnerBox=s=>validWire(s,39);

// Public camp presence. Never spread an incoming object or a saved record.
export function partnerBadge(raw) {
    if (!raw || typeof raw!=='object' || Array.isArray(raw) || raw.v!==1) return null;
    const result={v:1};
    if (validPartnerProof(raw.proof)) result.proof=raw.proof;
    const {key,game,to,offer,mode,box}=raw;
    if (typeof key==='string' && /^[a-f0-9]{16}$/.test(key) && duetPlayerId(to)
        && Number.isSafeInteger(game) && game>0 && validPartnerOffer(offer)
        && (mode==='open' || mode==='pass' || (['ask','yes','done','ack'].includes(mode) && validPartnerBox(box)))) {
        Object.assign(result,{key,game,to,offer,mode});
        if (mode!=='open' && mode!=='pass') result.box=box;
    }
    return result.proof || result.offer ? result : null;
}
