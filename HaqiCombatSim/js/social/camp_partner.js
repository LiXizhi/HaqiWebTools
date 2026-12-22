import {makePartner,growPartner,partnerDay,planPartner} from '../camp_partner_core.js';
import {createPartnerIdentity,partnerProof,verifyPartnerProof,sealPartnerSlot,openPartnerSlot} from './partner_identity.js';

const ROOM='haqi:camp';
const keyOf=(state,day)=>[state.key,state.game,day].join('/');
const exchanging=mode=>['sending','ask','offer','yes','saving'].includes(mode);

// Lives beside the short-lived battle state. A reconnect invalidates every
// outstanding offer, while the role's saved bond can recognize a new session.
export function createCampPartner(getContext,saveChange=()=>true,clock=Date.now) {
    let session,identity,win,receipt,now=0,peerId=null;
    const day=()=>partnerDay(clock());
    const record=()=>getContext().save?.campPartner;
    function commit(next) {
        const save=getContext().save;
        const previous=save.campPartner;
        if (next===previous) return true;
        if (next) save.campPartner=next;
        else delete save.campPartner;
        try {
            if (saveChange()!==false) return true;
        } catch { /* keep the previous role record on failed persistence */ }
        if (previous) save.campPartner=previous;
        else delete save.campPartner;
        return false;
    }
    function rollback(w) {
        if (!w?.pending) return;
        const {save,before}=w.pending;
        w.pending=null;
        if (getContext().save===save && record()?.seed===w.seed) {
            if (!commit(before)) w.view='error';
            w.together=!!before;
        }
    }
    function reset() {
        rollback(win);
        if (session) session.server.wearPartner?.(ROOM,session.selfId,null);
        session=identity=win=receipt=null;
        peerId=null;
    }
    function observe(current,room,at) {
        now=at;
        if (session!==current) {
            reset();
            session=current;
        }
        // A final receipt may arrive in the same snapshot as a departure.
        // Consume it before the battle controller retires the invitation.
        if (win?.pending?.proposer && win.mode==='ack') {
            const last=room.peers.find(p=>p.id===win.to)?.profile?.bloom;
            if (last?.mode==='ack') exchange(win,last);
        }
        const seed=record()?.seed;
        if (!seed) {identity=null;peerId=null;return;}
        if (identity?.seed!==seed) {
            const mine=identity={seed,checks:new Map()};
            partnerProof(seed,room.selfId).then(proof=>{mine.proof=proof;}).catch(()=>{mine.failed=true;});
        }
        const live=new Set();
        peerId=null;
        for (const peer of room.peers) {
            const proof=peer.profile?.bloom?.proof;
            if (!proof) continue;
            live.add(peer.id);
            let entry=identity.checks.get(peer.id);
            if (entry?.proof!==proof) {
                const check={proof};
                identity.checks.set(peer.id,check);
                verifyPartnerProof(seed,peer.id,proof).then(ok=>{check.ok=ok;});
                entry=check;
            }
            if (entry.ok) peerId=peer.id;
        }
        for (const id of identity.checks.keys()) if (!live.has(id)) identity.checks.delete(id);
    }
    const matches=id=>!!id && id===peerId;
    const reunion=id=>matches(id) && !!record() && (record().days>=2 || record().lastDay<day());

    function begin(state,peer) {
        const old=record(),together=matches(peer.id),today=day();
        const w=win={key:state.key,game:state.game,to:peer.id,day:today,me:state.me,
            name:state.players[1-state.me].name,together,mode:'open',view:'idle',started:now};
        if (old && !together) {w.view='other';return;}
        if (old) {
            const grown=growPartner(old,today);
            if (grown!==old) {
                if (!commit(grown)) {w.view='error';return;}
                w.grown=true;
            }
            if (grown.meetDay>today) {w.view='booked';return;}
            w.seed=grown.seed;
            w.existing=true;
        }
        // An ephemeral public offer only enables a private proposal. Neither
        // it nor winning the battle is consent to form a relationship.
        createPartnerIdentity().then(keys=>{w.keys=keys;}).catch(()=>{w.view='error';});
    }
    function writeAgreement(w) {
        const old=record();
        const next=w.existing && old?.seed===w.seed
            ? planPartner(old,w.day,w.slot,session.instanceId)
            : !old && makePartner({seed:w.seed,name:w.name,instanceId:session.instanceId,day:w.day,slot:w.slot});
        if (!next || !commit(next)) {
            w.view='error';w.mode='pass';return;
        }
        // Keep the previous appointment on both clients until each has seen
        // a receipt from the other. A rejected write must not erase growth.
        w.pending={save:getContext().save,before:old,proposer:w.mode==='ask'};
        w.together=true;
        w.mode='done';
        w.view='saving';
        w.until=now+12000;
    }
    function send(w,slot) {
        w.view='sending';
        w.until=now+35000;
        w.slot=slot;
        sealPartnerSlot(w.seed,keyOf(w,w.day),slot).then(box=>{
            if (w.view!=='sending') return;
            w.box=box;w.mode='ask';w.view='ask';
        }).catch(()=>{w.view='error';});
    }
    function exchange(w,other) {
        if (now-w.started>12000 && !w.remote && ['idle','pick'].includes(w.view)) {
            w.view='other';return;
        }
        if (w.until && now>=w.until && exchanging(w.view)) {
            w.view='expired';w.mode='pass';rollback(w);return;
        }
        if (!w.keys || !other?.offer || other.to!==session.selfId || other.key!==w.key || other.game!==w.game
            || ['error','other','booked','expired','pass','done'].includes(w.view)) return;
        if (w.remote && w.remote!==other.offer) {w.mode='pass';w.view='expired';rollback(w);return;}
        w.remote=other.offer;
        if (!w.seed) {
            if (!w.deriving) {
                w.deriving=true;
                w.keys.agree(w.remote).then(seed=>{w.seed=seed;}).catch(()=>{w.view='error';});
            }
            return;
        }
        if (other.mode==='pass') {w.mode='pass';w.view='pass';rollback(w);return;}
        if (other.mode==='ask' && !w.reading && (['idle','pick'].includes(w.view)
            || (w.me===1 && (w.view==='ask' || w.view==='sending')))) {
            // Crossed requests keep seat zero's proposal. Seat one still
            // explicitly accepts that time, even when both picked the same one.
            w.reading=true;
            openPartnerSlot(w.seed,keyOf(w,w.day),other.box).then(slot=>{
                if (!slot) {w.view='expired';w.mode='pass';return;}
                if (!['idle','pick','ask','sending'].includes(w.view)) return;
                w.box=other.box;w.slot=slot;w.mode='open';w.view='offer';w.until=now+35000;
            });
        }
        if (other.box!==w.box || !w.box) return;
        if (w.mode==='ask' && other.mode==='yes') writeAgreement(w);
        else if (w.mode==='yes' && other.mode==='done') writeAgreement(w);
        else if (w.mode==='done' && other.mode==='done' && w.pending?.proposer) {
            w.mode='ack';
        } else if (w.mode==='done' && other.mode==='ack') {
            w.pending=null;w.view='done';w.mode='ack';
        } else if (w.mode==='ack' && other.mode==='ack') {w.pending=null;w.view='done';}
    }
    function sync(state,peers) {
        const peer=state && peers.find(p=>p.id===state.players[1-state.me].id);
        if (!peer || state.phase!=='won') {
            if (win?.view==='done') {
                const {key,game,to,keys,box}=win;
                receipt={until:now+2500,badge:{key,game,to,offer:keys.offer,mode:'ack',box}};
            }
            rollback(win);
            win=null;
        }
        else {
            if (!win || win.key!==state.key || win.game!==state.game) begin(state,peer);
            exchange(win,peer.profile.bloom);
        }
        const badge={v:1};
        if (identity?.proof) badge.proof=identity.proof;
        if (win?.keys) {
            const {key,game,to,keys,mode,box}=win;
            Object.assign(badge,{key,game,to,offer:keys.offer,mode,box});
        } else if (receipt && now<receipt.until) Object.assign(badge,receipt.badge);
        else receipt=null;
        session.server.wearPartner?.(ROOM,session.selfId,badge.proof || badge.offer ? badge : null);
        if (win && win.sent!==win.mode) {
            win.sent=win.mode;
            if (win.mode!=='open') session.server.tick?.();
        }
    }
    function act(kind,value) {
        const w=win;
        if (kind==='forget' && !w && record()) {
            if (!commit(null)) return false;
            identity=receipt=null;peerId=null;
            session?.server.wearPartner?.(ROOM,session.selfId,null);
            return true;
        }
        if (kind==='meet' && !w && record() && session.instanceId!==record().instanceId) {
            session.server.switchInstance(record().instanceId);
            return true;
        }
        if (!w) return false;
        if (kind==='plan' && w.view==='idle') w.view='pick';
        else if (kind==='slot' && w.view==='pick' && w.seed && w.remote && ['any','noon','evening'].includes(value)) send(w,value);
        else if (kind==='back' && w.view==='pick') w.view='idle';
        else if (kind==='agree' && w.view==='offer') {w.mode='yes';w.view='yes';w.until=now+12000;}
        else if (kind==='pass' && ['offer','ask','sending'].includes(w.view)) {w.mode='pass';w.view='pass';}
        else return false;
        return true;
    }
    function decorate(model) {
        const r=record();
        if (!r && !win) return model;
        const today=day();
        const together=!!win?.together || matches(model?.players?.[1-model.me]?.id);
        const partner={
            name:r?.name,days:r?.days||0,today:r?.lastDay===today,
            due:r?.meetDay===today,tomorrow:r?.meetDay>today,slot:r?.slot,
            instance:r?.instanceId,elsewhere:!!r && !!session && r.instanceId!==session.instanceId,
            away:!session && getContext().save.zone!=='camp',offline:!session && getContext().save.zone==='camp',
            found:peerId,together,failed:!!identity?.failed,
        };
        if (win) Object.assign(partner,{view:win.view,proposal:win.slot,canSend:!!win.remote && !!win.seed,
            grown:!!win.grown,existing:!!win.existing});
        return {...(model||{phase:'nearby',candidates:[]}),partner};
    }
    return {observe,sync,act,decorate,reset,matches,reunion,
        get busy(){return exchanging(win?.view);}};
}
