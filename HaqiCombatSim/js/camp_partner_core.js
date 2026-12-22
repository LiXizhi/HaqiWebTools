// Optional, role-scoped record. Only callers that have received both players'
// consent create it. No account id, presence badge or conversation is stored.
const slots=['any','noon','evening'];
const positive=n=>Number.isSafeInteger(n) && n>0;
const validDay=day=>Number.isSafeInteger(day) && day>=0 && day<Number.MAX_SAFE_INTEGER;
const partnerName=value=>typeof value==='string'
    ? value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim()
        .slice(0,18).replace(/[\ud800-\udbff]$/,'').trimEnd() : '';

export function partnerDay(now=Date.now()) {
    return Math.floor((now+8*3600000)/86400000);
}

function readRecord(raw) {
    if (!raw || raw.v!==1 || Array.isArray(raw)) return null;
    const {seed,name,instanceId,days,lastDay,meetDay,slot}=raw;
    if (typeof seed!=='string' || !/^[a-f0-9]{64}$/.test(seed)
        || !name || name!==partnerName(name) || !positive(instanceId) || !slots.includes(slot)
        || !validDay(lastDay) || !positive(days) || days>lastDay+1 || !positive(meetDay)) return null;
    return {v:1,seed,name,instanceId,days,lastDay,meetDay,slot};
}

export function makePartner({seed,name,instanceId,day,slot='any'}={}) {
    if (!validDay(day)) return null;
    return readRecord({v:1,seed,name:partnerName(name),instanceId,days:1,lastDay:day,meetDay:day+1,slot});
}

// One shared win per Beijing calendar day counts. Missing a date neither
// breaks the bond nor makes the next win worth more than one day.
export function growPartner(record,day) {
    const current=readRecord(record);
    if (!current || !validDay(day) || day<=current.lastDay) return record;
    return {...current,days:current.days+1,lastDay:day};
}

export function planPartner(record,day,slot,instanceId) {
    const current=readRecord(record);
    if (!current || !validDay(day) || day<current.lastDay || day+1<current.meetDay
        || !slots.includes(slot) || !positive(instanceId)) return record;
    if (day+1===current.meetDay && slot===current.slot && instanceId===current.instanceId) return record;
    return {...current,meetDay:day+1,slot,instanceId};
}

export function validateCampPartner(save) {
    if (!Object.hasOwn(save,'campPartner')) return;
    const partner=readRecord(save.campPartner);
    // Corrupt optional social data must never lock a character out of play.
    if (partner) save.campPartner=partner;
    else delete save.campPartner;
}
