import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {installPartnerMailbox} from './partner_mailbox.mjs';

// Use the separate server checkout in place. In particular, never load a
// browser fixture or substitute a local identity provider in this entry.
export async function startPartnerGateway() {
    const env=process.env;
    if (!env.HAQI_SERVER_SOURCE?.trim()) throw new Error('Set HAQI_SERVER_SOURCE to the HaqiGameServerLite root');
    const root=resolve(env.HAQI_SERVER_SOURCE);
    const load=file=>import(pathToFileURL(join(root,'src','presence',file)).href);
    const {startPresence}=await load('index.js');
    const {createAuthentication}=await load('auth.js');
    const auth=createAuthentication({
        coordinationDirectory:env.KEEPWORK_COORDINATION_DIR || join(root,'var','coordination'),
    });
    const allowedOrigins=(env.PRESENCE_ALLOWED_ORIGINS || '*').split(',').map(s=>s.trim()).filter(Boolean);
    const directory=resolve(env.HAQI_PARTNER_MAIL_DIR || join(root,'var','partner-mail'));
    const analytics=env.PRESENCE_ANALYTICS==='0'?null:(await load('analytics/index.js')).createAnalytics({
        directory:env.PRESENCE_ANALYTICS_DIR || join(root,'var','analytics'),
    });
    // startPresence reads the official host, ports, machine and WebSocket URL
    // settings. An occupied gateway port must never evict a running service.
    const service=await startPresence({auth,allowedOrigins,analytics});
    let mailbox;
    try {
        mailbox=installPartnerMailbox({gateway:service.gateway,auth,directory,allowedOrigins});
    } catch (error) {
        await service.close();
        throw error;
    }
    let stopping;
    async function stop() {
        try { mailbox.close(); }
        finally { await service.close(); }
    }
    return {gateway:service.gateway,game:service.game,close:()=>stopping??=stop()};
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
    const service=await startPartnerGateway();
    const shutdown=async()=>{
        await service.close();
        console.log('Partner gateway stopped');
    };
    process.once('SIGINT',shutdown);
    process.once('SIGTERM',shutdown);
    console.log(`Partner gateway ready ${service.gateway.url}/api/partner-mail game=${service.game.url}`);
}
