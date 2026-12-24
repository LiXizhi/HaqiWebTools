// A letter lasts for this encounter only. The writer chooses both the hiding
// place and which hint to give. Nothing here can change the agreed sign.
export const isLetter=s=>s.writer===0 || s.writer===1;
export function beginLetter(s) {
    return {phase:'offer',seat:0,writer:0,hand:false,received:null,sent:null,kept:s.kept,
        place:null,side:null,note:null,packet:null};
}
export function letterTarget(s) {
    if(s.hand)return null;
    switch(s.phase){
        case 'peek': case 'empty': case 'letter': return s.place;
        case 'offer': case 'acceptPost': case 'compose': case 'hide': case 'fold': return 'spring';
        default:return null;
    }
}
export const atOtherLandmark=s=>s.phase==='hint' && !!s.place && s.place!==s.packet.place;
export function letterLines(s) {
    switch(s.phase){
        case 'offer': return ['mail'];
        case 'compose': return ['patient','fun'];
        case 'hint': case 'fold': {
            const {place,side}=s.packet;
            const landmark=place==='fireflies'?'tree':'bell';
            if(atOtherLandmark(s))return [landmark];
            return s.received==='which'?[side,landmark]:[landmark,side];
        }
        case 'find':return ['where'];
        case 'peek':case 'empty':return ['which','again'];
        case 'letter':return ['found',s.note==='patient'?'welcome':s.note==='fun'?'together':'tomorrow'];
        case 'thanks':return ['turn','nextTime'];
        default:return [];
    }
}

export function letterActions(s) {
    switch(s.phase){
        case 'offer':return ['invitePost','leave'];
        case 'acceptPost':case 'swapOffer':return ['accept','decline'];
        case 'compose':return ['fireflies','bells',...(s.sent?['erase']:[])];
        case 'hide':return ['left','right','back'];
        case 'fold':return ['deliver','changeSpot',...(s.sent?['erase']:[])];
        case 'hint':return ['tell',...(s.sent?['erase']:[])];
        case 'find':return ['fireflies','bells','ask'];
        case 'peek':case 'empty':return ['left','right','ask','back'];
        case 'letter':return ['replyPost','replay','leave'];
        case 'thanks':return ['exchange','finish','replay'];
        default:return [];
    }
}

export function letterBeat(s) {
    if(s.hand)return 'idle';
    switch(s.phase){
        case 'compose':return 'post';
        case 'fold':case 'hint':case 'hide':return 'hide';
        case 'find':case 'peek':case 'empty':case 'letter':case 'thanks':return s.phase;
        default:return 'idle';
    }
}

// Return a public projection. During a handoff or search the renderer never
// receives the private packet, its note, or the writer's preview.
export function letterScene(s) {
    const preview=!s.hand && (s.phase==='fold'||(s.phase==='hint'&&!s.paired));
    const {place,side}=s.hand?{}:preview?s.packet:s;
    return {shape:s.kept.shape,count:s.kept.count,place,side,hand:s.hand};
}

// Action membership, owner, proximity and animation readiness are checked
// in stepEcho before calling this reducer.
export function stepLetter(s,action) {
    const next=(phase,fields={})=>({...s,phase,...fields});
    const pass=(phase,fields={})=>next(phase,{hand:true,seat:1-s.seat,received:s.sent,sent:null,...fields});
    switch(action){
        case 'invitePost':return pass('acceptPost');
        case 'accept':return s.phase==='swapOffer'?next('compose',{received:null}):pass('compose');
        case 'erase':return {...s,sent:null};
        case 'fireflies':case 'bells':
            if(s.phase==='compose')return next('hide',{place:action,side:null,note:s.sent,sent:null,received:null});
            return next('peek',{place:action,side:null,sent:null});
        case 'back':
            if(s.phase==='hide')return next('compose',{place:null,sent:s.note,note:null});
            return next('find',{place:null,side:null,sent:null});
        case 'left':case 'right': {
            if(s.phase==='hide')return next('fold',{packet:{place:s.place,side:action},place:null});
            const found=s.packet.place===s.place && action===s.packet.side;
            return next(found?'letter':'empty',{side:action,received:found?s.note:s.received,sent:null});
        }
        case 'changeSpot':return next('compose',{packet:null,place:null,side:null,sent:s.note,note:null});
        case 'deliver':return pass('find',{place:null,side:null});
        case 'ask':return pass('hint');
        case 'tell':
            // Offer the map again only if the writer actually redirected the reader.
            if(atOtherLandmark(s) && s.sent)return pass('find',{place:null,side:null});
            return pass(s.place?'peek':'find',{side:null});
        case 'replyPost':return pass('thanks',{packet:null,note:null,place:null,side:null});
        case 'exchange':return pass('swapOffer',{writer:1-s.writer});
        case 'finish':case 'leave':case 'decline':return null;
        case 'replay':return {...s};
        default:return s;
    }
}
