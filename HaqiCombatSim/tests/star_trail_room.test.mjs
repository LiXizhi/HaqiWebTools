import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {readFile} from 'node:fs/promises';
import {createGameServerSession} from '../js/adventure_game_server.js';
import {createTrailPair} from '../js/social/star_trail_pair.js';
import {strollRequest,answeredStrollRequest} from '../js/star_stroll_core.js';

const root=process.env.HAQI_GAME_SERVER_LITE;
const roomId='haqi:camp';

// Run with a local checkout of HaqiGameServerLite. Real HTTP and WebSockets,
// ephemeral ports, three local profiles. No login service or account is used.
test('a public request reaches the whole island, while an invitation only starts one willing pair',
    {skip:!root,timeout:45000},async t=>{
        const load=file=>import(pathToFileURL(resolve(root,'src/presence',file)).href);
        const [{startPresence},{createAuthentication},raw]=await Promise.all([
            load('index.js'),load('auth.js'),readFile(new URL('../data/adventure/star-trail.json',import.meta.url),'utf8'),
        ]);
        const data=JSON.parse(raw);
        const names=['Leo','Luna','Nova'];
        const auth=createAuthentication({fetchImpl:async(_,options)=>{
            const username=names.find(name=>options.headers.Authorization==='Bearer local-'+name);
            return Response.json({username},{status:username?200:401});
        }});
        const service=await startPresence({host:'127.0.0.1',gatewayPort:0,gamePort:0,auth});
        const clients=[];
        t.after(async()=>{
            for(const player of clients) player.server.stop();
            await service.close();
        });
        for(const name of names) {
            const state={owner:name,roleId:'role-'+name,roomId,name,x:1100,y:1000,appearance:{name}};
            const server=createGameServerSession({
                getState:()=>state,getCredentials:()=>({username:name,token:'local-'+name}),gatewayUrl:service.gateway.url,
            });
            clients.push({state,server});
            server.start();
        }
        await Promise.all(clients.map(p=>p.server.waitUntilConnected(6000)));
        for(const [i,p] of clients.entries()) {
            p.pair=createTrailPair({
                server:p.server,roomId,route:i,language:i?'en':'zh',
                onLobby:lobby=>{p.lobby=lobby;},onPair:match=>{p.match=match;},
                onUpdate:badge=>{p.remote=badge;},onLeave:reason=>{p.left=reason;},
            });
            assert.ok(p.pair);
        }
        async function waitFor(what,check) {
            const deadline=Date.now()+6500;
            do {
                for(const p of clients) p.pair.tick();
                if (check()) return;
                await delay(50);
            } while (Date.now()<deadline);
            assert.fail(what);
        }
        const [a,b,c]=clients;
        const row=(player,name)=>player.lobby.rows.find(entry=>entry.profile.name===name);
        const badge=(player,name)=>row(player,name)?.profile.trail;
        await waitFor('all three volunteers should be listed',()=>clients.every(p=>p.lobby.rows.length===2));
        assert.ok(a.pair.say(16));
        await waitFor('both volunteers see the question',()=>[b,c].every(p=>badge(p,'Leo')?.card===16));
        const question=strollRequest(data,badge(b,'Leo'),'en');
        assert.equal(question.answer.word,'apple');
        assert.ok(b.pair.say(question.answer.card,question.reply));
        await waitFor('both can see the reply',()=>[a,c].every(p=>answeredStrollRequest(question,badge(p,'Luna'))));
        const luna=row(a,'Luna');
        a.pair.invite(luna.id,luna.profile.trail.key);
        await waitFor('invitation is for Luna',()=>badge(b,'Leo')?.phase==='ask' && !row(c,'Leo'));
        assert.ok(!b.match && !c.match);
        const leo=row(b,'Leo');
        b.pair.invite(leo.id,leo.profile.trail.key);
        await waitFor('pair started',()=>a.match && b.match && c.lobby.rows.length===0);
        assert.deepEqual([a.match.seat,b.match.seat],[0,1]);
        assert.equal(a.match.seed,b.match.seed);
        assert.equal(a.match.route,b.match.route);
        assert.ok(!c.match && !c.left);
        a.pair.append('1');
        await waitFor('first clue arrives',()=>b.remote?.moves==='1');
        b.server.stop();
        await waitFor('partner departure ends the hunt',()=>a.left);
        assert.ok(!c.match && !c.left);
    });
