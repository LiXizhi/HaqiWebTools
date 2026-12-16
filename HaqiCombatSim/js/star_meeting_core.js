import {ISLANDS,islandName} from './adventure_world_map_core.js';
import {hashSeed} from './rng_core.js';

// A short locator for a visible marker. It grants no permissions. The
// public island roster and both players' explicit choices still apply.
const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const knownZone=id=>ISLANDS.some(island=>island.id===id);
function check(text) {
    let value=0;
    for (const ch of text) value=(value*17+(alphabet.includes(ch)?alphabet.indexOf(ch):ch.charCodeAt(0)))%32;
    return alphabet[value];
}
export function meetingCode(instanceId,zone,key) {
    if (!Number.isSafeInteger(instanceId) || instanceId<1 || !knownZone(zone) || typeof key!=='string' || !/^[0-9a-f]{12}$/.test(key)) return '';
    let digits=hashSeed(key)>>>0,short='';
    for (let i=0;i<6;i++) {
        short+=alphabet[digits%32];
        digits>>>=5;
    }
    const prefix=instanceId+'-'+zone.toUpperCase()+'-'+short;
    return prefix+check(prefix);
}

export function parseMeeting(value) {
    if (typeof value!=='string' || value.length>1024) return null;
    const input=value.normalize('NFKC').trim();
    const marker='#haqi-meet=';
    const raw=input.includes(marker)?input.slice(input.indexOf(marker)+marker.length):input;
    const code=raw.replaceAll(' ','').toUpperCase();
    const match=/^([1-9][0-9]{0,15})-([A-Z]{1,16})-([2-9A-HJ-NP-Z]{7})$/.exec(code);
    if (!match || check(code.slice(0,-1))!==code.at(-1)) return null;
    const instanceId=Number(match[1]),zone=match[2].toLowerCase();
    if (!Number.isSafeInteger(instanceId) || !knownZone(zone)) return null;
    return {code,instanceId,zone,name:islandName(zone)};
}

export function meetingLink(address,code) {
    const meeting=parseMeeting(code);
    if (!meeting || typeof address!=='string') return '';
    let url;
    try {url=new URL(address);} catch {return '';}
    if (!['https:','http:'].includes(url.protocol) || !url.pathname.endsWith('/Haqi.html')) return '';
    return url.origin+url.pathname+'#haqi-meet='+meeting.code;
}

export function findMeeting(lobby,zone,meeting) {
    const {rows,badge,instanceId}=lobby;
    const mine=meetingCode(instanceId,zone,badge.key);
    if (!meeting) return {mine,rows};
    const result={mine,rows:[],meeting};
    if (meeting.code===mine) return {...result,message:'这是自己的会合码，试试朋友发来的那一个。'};
    if (instanceId!==meeting.instanceId || zone!==meeting.zone) return {...result,travel:true};
    const matches=rows.filter(p=>meetingCode(instanceId,zone,p.profile.trail.key)===meeting.code);
    if (matches.length===1) return {...result,rows:matches,peer:matches[0]};
    return {...result,message:matches.length?'找到了重名标记，请朋友重新打开「在线语伴」。':'还没找到朋友。等对方上线，或请对方发来新的会合码。'};
}
