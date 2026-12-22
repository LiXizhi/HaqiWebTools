// The owner, visiting friend, and adventure partner are separate roles.
// No name-based matching: a person must still be the same visible player
// when a camp challenge begins.
export {partyReady,partyRoute} from './island_party_core.js';

// Visit and album responses share the same public card and home formats.
export const visitId=value=>typeof value==='string' && /^[a-f0-9]{32}$/.test(value);
export const visitNumber=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n) && n>=min && n<=max;
export const displayName=value=>typeof value==='string' && value.trim() && value.length<=48 && [...value].length<=24
    && !/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(value);
export const visitError=status=>Object.assign(Error('island visits'),{status});

export function visitCard(row) {
    if (!row || Array.isArray(row) || !visitId(row.id) || !displayName(row.name)) throw visitError(502);
    return {id:row.id,name:row.name};
}

export function visitCards(rows,max,project) {
    if (!Array.isArray(rows) || rows.length>max) throw visitError(502);
    const result=Array.from(rows,project);
    if (new Set(result.map(row=>row.id)).size!==result.length) throw visitError(502);
    return result;
}

export function visitHome(raw) {
    const {days,done,decor}=raw||{};
    if (!visitNumber(days) || !visitNumber(done,0,3) || !Array.isArray(decor) || decor.length!==4
        || !Array.from(decor).every(n=>visitNumber(n,-1,2))) throw visitError(502);
    return {days,done,decor:decor.slice()};
}

export function visitName(data,person) {
    const others=[...data.people,...data.inbox,...(data.party?.members||[])].filter(p=>p.name===person.name && p.id!==person.id);
    if (!others.length) return person.name;
    let n=4;
    while (others.some(p=>p.id.slice(-n)===person.id.slice(-n))) n++;
    return person.name+' #'+person.id.slice(-n);
}

export function visitCandidates(data,model) {
    if (data?.host?.open!==true || data.away) return [];
    const owner=model?.partner?.found;
    const members=new Set((data.host.guests||[]).map(g=>g.id));
    // The gateway counts both outstanding invitations and guests inside.
    // Keep existing "已邀请" rows visible even when no new seats remain.
    const pending=data.people.filter(p=>p.invited && !members.has(p.id)).length;
    const full=members.size+pending>=8;
    const yard=Number.isInteger(data.host.yard);
    return data.people.filter(p=>p.id!==data.host.coowner && (!owner || p.playerId!==owner) && !members.has(p.id)
        && (p.invited || (!full && (p.friend==='yes' || (!yard && p.near===true)))));
}

export function visitNotice(data) {
    if (!data) return '';
    const party=data.party;
    if (party && (party.phase==='lobby' || (party.me>=0 && ['play','light'].includes(party.phase)))) {
        return data.inbox.length?'收到请帖':'星空庆典';
    }
    if (!data.inbox.length && data.album) {
        const {due,reason,today,photo,unread}=data.album;
        // A completed plan may still be the selected page or receive stars.
        // It must neither reappear as an appointment nor hide another one.
        const current=photo?.id===due;
        const scheduled=due && (!current || (!photo.retired && !photo.fulfilled));
        const plan=scheduled && current && reason===undefined?photo.plan:null;
        const reply=photo?.members[photo.me]?.reply;
        if ((scheduled && reason==='today') || (plan?.day===today && reply===1)) return '今天重聚';
        if (unread) return '收到纪念星';
        if ((scheduled && reason==='pending') || (plan?.day>=today && reply===0)) return '庆典之约';
    }
    if (data.away) return '正在做客';
    if (data.inbox.length) return '收到请帖';
    if (data.people.some(p=>p.friend==='received'||p.buddy==='received')) return '新申请';
    if (data.host?.other && !data.host.mine) return '搭档想待客';
    if (data.host?.guests.length) return '有客来访';
    return '';
}

export function visitDuelTarget(data,id,model) {
    const peer=data?.people.find(p=>p.id===id);
    if (peer?.near!==true || !peer.playerId || peer.buddy!=='yes' || peer.friend!=='yes') return null;
    if (model?.phase!=='nearby' || !model.candidates?.some(p=>p.id===peer.playerId)) return null;
    return peer.playerId;
}

export function visitorActions(peer) {
    if (peer.friend==='none') return [['friend','加岛友']];
    if (peer.friend==='received') return [['friend','同意加岛友'],['remove','婉拒']];
    if (peer.friend==='sent') return [['remove','撤回申请']];
    if (peer.friend!=='yes') return [];
    if (peer.buddy==='received') return [['buddy','成为冒险搭档'],['unbuddy','婉拒']];
    if (peer.buddy==='sent') return [['unbuddy','撤回邀请']];
    if (peer.buddy==='none') return [['buddy','约为冒险搭档']];
    return [];
}
