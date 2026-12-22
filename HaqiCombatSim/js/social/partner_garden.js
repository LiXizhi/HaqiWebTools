import {oldPictures} from '../partner_home_core.js';

// Only a visible garden needs near-live updates. Keep polling separate from
// the mailbox so looking at the island can never acknowledge a letter.
export function createPartnerGarden() {
    let session,home=null,status='idle',busy=false,visible=false;
    function reset() {
        session=null;
        home=null;
        status='idle';
        busy=false;
    }
    function accept(s,data) {
        if (session!==s || status==='revoked') return;
        if (!home || data.revision>home.revision || data.day>home.day) home=data;
        status='ready';
    }
    function fail(s,err) {
        if (session!==s || status==='revoked') return;
        const code=err?.status;
        status=code===410?'revoked':[400,404,405,501].includes(code)?'unavailable':'error';
        s.unsupported=status==='unavailable';
        if (status!=='error') home=null;
    }
    async function load(s) {
        try {
            const data=await s.client.home();
            if (session!==s || status==='revoked') return;
            accept(s,data);
            for (const op of oldPictures(s.client.model.messages,home.art)) {
                if (session!==s || status==='revoked') return;
                try {accept(s,await s.client.home(op));}
                catch (e) {if (e?.status!==409) throw e;}
            }
        } catch (e) { fail(s,e); }
        finally {
            s.loading=false;
            s.next=s.now+(visible?2600:45000);
        }
    }
    function refresh() {
        const s=session;
        if (!s || s.loading || busy || status==='revoked') return;
        s.unsupported=false;
        s.loading=true;
        if (!home || status==='error') status='loading';
        return load(s);
    }
    function tick(client,now) {
        if (!client || client.model.status==='revoked') {
            if (session) reset();
            if (client) status='revoked';
            return;
        }
        if (session?.client!==client) {
            reset();
            session={client,next:0,checked:null};
        }
        const s=session;
        s.now=now;
        if (s.loading || busy || status==='revoked' || s.unsupported) return;
        if (client.model.status!=='ready' && !home) {
            if (['unavailable','error'].includes(client.model.status)) status=client.model.status;
            return;
        }
        if (s.checked!==client.model.messages) {
            s.checked=client.model.messages;
            if (home && oldPictures(s.checked,home.art).length) s.next=0;
        }
        if (now>=s.next) return refresh();
    }
    async function change(op) {
        const s=session;
        if (!s || !home || busy || status!=='ready') return 'error';
        busy=true;
        try {
            const data=await s.client.home(op);
            if (session!==s || status==='revoked') return 'stale';
            accept(s,data);
            return 'saved';
        } catch (e) {
            if (session!==s) return 'stale';
            if (e?.status===409) {
                s.next=0;
                return 'conflict';
            }
            fail(s,e);
            return 'error';
        } finally {
            if (session===s) busy=false;
        }
    }
    return {tick,reset,refresh,change,setVisible(value){
        visible=value;
        if (visible && session) session.next=0;
    },get data(){return home;},get status(){return status;},get busy(){return busy;}};
}
