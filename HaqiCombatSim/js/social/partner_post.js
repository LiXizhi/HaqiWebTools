import {createPartnerMail} from './partner_mail.js';
import {createPartnerGarden} from './partner_garden.js';
import {partnerReminder,partnerCalendar} from '../partner_reminder_core.js';

// Separate from the short-lived duel. A role or bond change detaches the
// entire client, including any response still arriving from the previous one.
export function createPartnerPost() {
    const garden=createPartnerGarden();
    let client,server,seed,role,owner,appointment,online=false,summary=null;
    function clear() {
        garden.reset();
        client?.reset();
        client=server=seed=role=owner=appointment=summary=null;
        online=false;
    }
    function tick(ctx,model,now) {
        const r=ctx.save?.campPartner, account=ctx.roleStore?.owner, roleId=ctx.roleStore?.catalog?.activeId;
        if (!r || ctx.stage==='title' || model?.partner?.view==='saving') {
            if (client) clear();
            return;
        }
        if (client && (server!==ctx.gameServerSession || seed!==r.seed || role!==roleId || owner!==account)) clear();
        if (!client) {
            client=createPartnerMail();
            seed=r.seed;
            server=ctx.gameServerSession;
            owner=account;
            role=roleId;
        }
        const live=!!server?.connected && !!server.partnerMail;
        if (live && !online) client.reset();
        online=live;
        if (online) client.tick(server,seed,now);
        garden.tick(online?client:null,now);
        appointment={meetDay:r.meetDay,lastDay:r.lastDay,slot:r.slot,name:r.name,instanceId:r.instanceId,days:r.days};
        const reminder=partnerReminder(appointment,Date.now());
        const {status,unread,messages}=client.model;
        const latest=unread?messages.findLast(m=>!m.mine && !m.read):null;
        const kind=latest?.kind,pattern=latest?.pattern;
        const island=garden.data;
        const waiting=!!island && island.done===(3-island.seat);
        if (!summary || summary.status!==status || summary.unread!==unread || summary.online!==online
            || summary.waiting!==waiting
            || summary.kind!==kind || summary.pattern!==pattern
            || summary.reminder.phase!==reminder.phase || summary.reminder.minutes!==reminder.minutes
            || summary.reminder.time!==reminder.time) summary={reminder,unread,status,online,kind,pattern,waiting};
    }
    // Detach a revoked mailbox so an old response cannot affect a new partner.
    function unlink() {
        const outgoing=client;
        if (outgoing && online) void outgoing.unlink();
        client=null;
        clear();
    }
    return {tick,unlink,garden,get client(){return client;},get online(){return online;},
        get appointment(){return appointment;},get summary(){return summary;},
        calendar:()=>partnerCalendar(appointment,Date.now())};
}
