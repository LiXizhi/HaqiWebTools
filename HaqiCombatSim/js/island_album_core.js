import {
    visitId,visitNumber as number,visitError as invalid,visitCard,visitCards,visitHome,
} from './island_visits_core.js';

const assetId=id=>typeof id==='string' && /^[A-Za-z0-9_-]{1,48}$/.test(id);
const asset=id=>assetId(id) && !/^photo-/i.test(id);
const pointer=value=>value==='' || visitId(value);

// Take only built-in asset identifiers, never a custom head, URL, or owner.
export function basicLook(save) {
    const {appearance,headId,bodyId}=save||{};
    return {appearance:appearance==='girl'?'girl':'boy',...(asset(headId)?{headId}:{}),...(asset(bodyId)?{bodyId}:{})};
}

export function albumLook(look,status=502) {
    if (look===undefined) return {appearance:'boy'};
    if (!look || Array.isArray(look) || !['boy','girl'].includes(look.appearance)) throw invalid(status);
    for (const id of [look.headId,look.bodyId]) {
        if (id!==undefined && !assetId(id)) throw invalid(status);
    }
    return basicLook(look);
}

export function albumOperation({kind,photo,target,value}) {
    if (!visitId(photo)) throw invalid(400);
    if (['poll','readStars','arrive','reunite'].includes(kind)) return {kind,photo};
    if (kind==='gift' && visitId(target) && number(value,0,2)) return {kind,photo,target,value};
    if ((kind==='propose' && number(value,0,2)) || (kind==='rsvp' && number(value,1,2))) return {kind,photo,value};
    throw invalid(400);
}

function participant(row) {
    const card=visitCard(row);
    const {owner,sent,received,reply,arrived}=row;
    if (typeof owner!=='boolean' || typeof arrived!=='boolean' || !number(sent,-1,2)
        || !number(received,-1,2) || !number(reply,0,2)) throw invalid(502);
    return {...card,owner,look:albumLook(row.look),sent,received,reply,arrived};
}

function snapshot(raw) {
    if (!raw || Array.isArray(raw)) throw invalid(502);
    const {id,day,theme,me,older,newer,mineOpen,bothOpen,retired,unread,reunion,fulfilled}=raw;
    const members=visitCards(raw.members,10,participant);
    if (!visitId(id) || !number(day,1) || !number(theme,0,2) || !number(me,0,members.length-1)
        || members.length<3 || members.filter(m=>m.owner).length!==2
        || !pointer(older) || !pointer(newer) || older===id || newer===id || (older && older===newer)
        || ![mineOpen,bothOpen,retired].every(b=>typeof b==='boolean')
        || ![reunion,fulfilled].every(b=>b===undefined || typeof b==='boolean')
        || (unread!==undefined && !number(unread,0,members.length-1))) throw invalid(502);
    let plan=null;
    if (raw.plan!==null) {
        const {by,day:when,slot}=raw.plan||{};
        if (!members.some(m=>m.id===by) || !number(when,day+1) || !number(slot,0,2)) throw invalid(502);
        plan={by,day:when,slot};
    }
    return {id,day,theme,home:visitHome(raw.home),members,me,older,newer,plan,mineOpen,bothOpen,retired,
        ...(unread===undefined?{}:{unread}),...(reunion?{reunion:true}:{}),...(fulfilled?{fulfilled:true}:{})};
}

export function visitAlbum(raw) {
    if (!raw || Array.isArray(raw)) throw invalid(502);
    const {total,unread,unreadPhoto,due,today,reason}=raw;
    if (!number(total,1) || !number(unread) || !pointer(due) || !number(today,1)
        || (unreadPhoto!==undefined && (!unread || !visitId(unreadPhoto)))
        || (reason!==undefined && !['','today','stars','pending','tomorrow'].includes(reason))) throw invalid(502);
    const photo=snapshot(raw.photo);
    if (photo.unread>unread) throw invalid(502);
    return {total,unread,due,today,photo,...(reason===undefined?{}:{reason}),...(unreadPhoto?{unreadPhoto}:{})};
}
