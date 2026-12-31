import {fill, tr} from '../locale_runtime.js';
import {envelopeRange,hitsEnvelope} from '../roam_note_core.js';
import {createRoamDraft,createLetterDrafts} from './roam_draft.js';
import {createWalkLinkReader} from './roam_link.js';
import {createRoamView} from '../views/adventure/view_roam.js';
import {giftMovement} from '../roam_gift_core.js';
import {echoOf} from '../roam_echo_core.js';
import {dist,whaleCard,lanternChoices} from '../roam_core.js';
import {roamPlaces} from '../roam_places_core.js';

const names=['橘子','薄荷'];
const acts={walk:'在路上',rest:'在附近',fish:'在钓鱼',gather:'在采集',battle:'在战斗',talk:'在交谈',map:'在看地图',away:'暂时离开'};
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
function session(key,value){
    try{
        if(value===undefined)return sessionStorage.getItem(key);
        if(value)sessionStorage.setItem(key,value);else sessionStorage.removeItem(key);
    }catch{}
}
// Older phone browsers have fetch but no AbortSignal.timeout. Bound both
// the request and response body, including when the engine can't abort I/O.
async function postRoam(body){
    const controller=typeof AbortController==='function'?new AbortController():null;
    let timer;
    const deadline=new Promise((_,reject)=>{
        timer=setTimeout(()=>{controller?.abort();reject(new Error('walk timeout'));},5000);
    });
    try{
        const response=await Promise.race([fetch('/__roam',{
            method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller?.signal,
        }),deadline]);
        // A static server may reject POST before reaching a room service.
        if((body.type==='create'||body.type==='join')&&[404,405,501].includes(response.status)&&
            !response.headers.get('content-type')?.toLowerCase().includes('application/json'))return null;
        const reply=await Promise.race([response.json(),deadline]);
        // A gateway can return JSON (even HTTP 200) after the room service
        // has reserved a seat or taken an action. It isn't a receipt.
        if(response.status>=500&&!(response.status===503&&reply?.reason==='capacity'&&!reply.token)){
            throw new Error('walk service unavailable');
        }
        if(reply?.status==='closed'&&reply.reason)return reply;
        if(!reply?.token&&!reply?.status&&typeof reply?.reason==='string'&&typeof reply.error==='string')return reply;
        if(body.type==='peek'&&['booked','pending'].includes(reply?.status))return reply;
        if(!reply?.token||typeof reply.token!=='string'||![0,1].includes(reply.seat)||!Number.isSafeInteger(reply.seq)||
            !['waiting','confirm','active'].includes(reply.status)||reply.status==='active'&&!reply.game){
            throw new Error('missing walk receipt');
        }
        return reply;
    }finally{clearTimeout(timer);}
}
export function createRoam({getContext,walk,openMap,close,toast,onMeet,openInvite}){
    let ticket=null,key='',room=null,flags={},next=0,epoch=0,pending=false,last=0,scene=null,actor=null;
    let offline=false,recentFish=0,mementos=[],sequence=Promise.resolve();
    let connecting=false,knock=null,invitation=null,verifyAction=false;
    const readLink=createWalkLinkReader();
    let passes=[],bookmarks=[],lookup=0,passUsed='',bookTime=0,walkId='',refreshAt=0;
    const draft=createRoamDraft(),writing=createLetterDrafts();
    const view=createRoamView({connect,act,go,openMap,leave,toast,bookAction,close,draft,writing});
    const readPasses=()=>{
        try{return JSON.parse(localStorage.getItem(key+'.dates')||'[]').filter(s=>typeof s==='string'&&/^[a-f0-9]{48}$/.test(s));}catch{return [];}
    };
    function remember(add='',remove=''){
        const stored=readPasses();
        passes=[...new Set([add,...stored])].filter(s=>s&&s!==remove);
        if(passes.join()===stored.join())return;
        try{localStorage.setItem(key+'.dates',JSON.stringify(passes));}
        catch{toast(tr('浏览器不能保存约定，请允许本地存储。'));}
    }
    async function loadDates(){
        const batch=++lookup,ownerKey=key;
        refreshAt=Date.now()+60000;
        const cards=await Promise.all(passes.map(async pass=>{
            try{
                const reply=await postRoam({type:'peek',pass});
                if(batch!==lookup||ownerKey!==key)return null;
                if(reply.status==='booked')return {...reply.booking,pass,today:reply.today};
                if(reply.status==='pending')return null;
                if(reply.reason==='expired'){remember('',pass);return null;}
            }catch{}
            return {pass,unavailable:true};
        }));
        if(batch!==lookup||ownerKey!==key)return;
        bookmarks=cards.filter(Boolean).sort((a,b)=>Number(!!b.ready)-Number(!!a.ready));
        view.dates(bookmarks,!!ticket);
        if(!ticket)view.panel(null,offline,invitation||knock);
    }
    function bookAction(type,pass){
        owner();
        if(!key||ticket||connecting||!passes.includes(pass))return;
        return meeting(type,{pass});
    }
    const active=()=>room?.status==='active';
    const zone=()=>getContext().save?.zone||'camp';
    function pose(){
        const c=getContext(),s=c.save;
        if(!s?.position)return null;
        const {headId,bodyId,appearance,school}=s;
        const activity=flags.fishing?'fish':c.stage==='battle'?'battle':c.dialog||c.characterChat?.active?'talk':
            ['map','worldmap','localmap'].includes(c.panel)?'map':flags.hidden||c.stage!=='world'?'away':c.moving?'walk':flags.harvesting?'gather':'rest';
        return {zone:zone(),x:s.position.x,y:s.position.y,facing:s.facing,moving:!!c.moving,activity,profile:{headId,bodyId,appearance,school}};
    }
    function go(p){
        if(!p||p.zone&&p.zone!==zone())return toast(tr('你们在不同地图，先从世界地图过去吧。'));
        if(getContext().stage!=='world'||flags.hidden)return toast(tr('先忙完手边的事吧。'));
        const place=roamPlaces.find(s=>s.zone===zone()&&dist(s,p)===0);
        const j=room?.game?.job;
        const center=j?.stage&&(place||dist(p,roamPlaces[j.id].b)===0||dist(p,roamPlaces[j.id].a)===0);
        const dx=(center?32:place?49:0)*(room?.seat?1:-1);
        walk({x:p.x+dx,y:p.y});
    }
    function reset(){
        epoch++;ticket=room=scene=actor=knock=invitation=null;pending=offline=connecting=verifyAction=false;
        session(key,null);session(key+'.visit',null);session(key+'.walk',null);
        view.clear();draft.clear();writing.clear();passUsed=walkId='';bookTime=recentFish=0;void loadDates();
    }
    function leave(){
        const token=ticket;
        reset();
        if(token)void fetch('/__roam',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'leave',token}),keepalive:true}).catch(()=>{});
    }
    function owner(){
        const c=getContext();
        const current=c.save&&c.stage!=='title'?'haqi.walk.'+JSON.stringify([c.roleStore?.owner||'guest',c.roleStore?.catalog?.activeId||c.save.seed]):'';
        if(current===key)return;
        if(key){
            leave();lookup++;key='';passes=[];bookmarks=[];mementos=[];view.dates([],false);
        }
        if(c.stage!=='world'||!current)return;
        key=current;ticket=session(key);walkId=ticket?session(key+'.walk'):'';next=0;lookup++;bookmarks=[];passes=readPasses();
        view.dates([],!!ticket);if(passes.length)void loadDates();
        try{mementos=JSON.parse(localStorage.getItem(key+'.album')||'[]').filter(m=>roamPlaces[m.id]&&typeof m.kind==='string');}catch{mementos=[];}
    }
    function refresh(){
        const c=getContext(),g=room?.game;
        if(!g){view.panel(room,offline,invitation||knock);return;}
        const seat=room.seat,peer=offline?null:room.peer,zoneId=zone(),same=peer?.zone===zoneId;
        if(!same)actor=null;
        else{
            const position=actor&&dist(actor.position,peer)<500?actor.position:{x:peer.x,y:peer.y};
            actor={id:'walk-friend',side:actor?.side,profile:{...peer.profile,name:tr(names[1-seat]),native:'en'},position,
                facing:peer.facing,moving:peer.moving,roam:fill('同行 · {activity}',{activity:acts[peer.activity]||'探索'}).text};
        }
        const sites=g.sites.filter(s=>roamPlaces[s.id].zone===zoneId).map(s=>({
            ...roamPlaces[s.id],...s,...(s.id===g.job?.id?g.job:{}),
        }));
        const note=g.notes[1-seat];
        const r=g.reunion;
        if(r?.opened[seat]&&scene?.promise?.phase==='letter')bookTime=performance.now();
        const reading=r?.letter&&(!r.opened[seat]||bookTime>0&&performance.now()-bookTime<5000);
        const point=r&&roamPlaces[reading?r.letter.id:r.id];
        let promise=null;
        if(point?.zone===zoneId){
            const near=dist(point,c.save.position)<=105;
            const phase=r.letter&&!r.opened[seat]?'letter':r.opened[seat]?'open':r.met.every(Boolean)?'together':'waiting';
            if(phase==='open'&&scene?.promise?.phase!=='open')bookTime=performance.now();
            promise={x:point.x,y:point.y,kind:reading?r.letter?.kind||r.kind:r.kind,phase,near,gift:r.letter?.gift,clue:r.met[seat]&&!r.thread&&!r.letter?.gift?echoOf(r.kind,seat)?.next:null,
                move:phase==='open'?Math.min(1,(performance.now()-bookTime)/5000):0};
        }
        const pod=g.whale,pointOfVisit=pod&&roamPlaces[pod.id];
        const whale=same&&pod&&pointOfVisit.zone===zoneId&&pod.near.every(Boolean)
            ?{...whaleCard(pod),x:pointOfVisit.x,y:pointOfVisit.y}:null;
        scene={sites,promise,whale,peer:actor?.position,note:note?.zone===zoneId&&dist(c.save.position,note)<=envelopeRange?note:null};
        const memo=g.memories.at(-1);
        if(memo&&!mementos.some(m=>m.walk===walkId&&m.n===memo.n&&m.id===memo.id)){
            mementos=[{...memo,walk:walkId,mine:seat===memo.host},...mementos].slice(0,18);
            try{localStorage.setItem(key+'.album',JSON.stringify(mementos));}catch{}
        }
        const wake=c.save.wildlife?.wake;
        draft.reconcile({g,seat,offline});
        writing.sync(g,seat,room.today);
        view.draw({g,seat,...lanternChoices(c.save.wildlife),sighting:whaleCard(wake?.last,wake?.song,wake?.brook),today:room.today,walk:walkId,peer,sites,me:c.save.position,zone:zoneId,same,names,activity:acts[peer?.activity],
            fish:Date.now()<recentFish,harvesting:flags.harvesting,offline,album:mementos});
        view.panel(room,offline);
    }
    async function exchange(t,type,data){
        owner();
        if(t!==epoch||!key)return;
        // If a previous action may have landed, learn the server's actual
        // sequence before sending the next one. Never replay the old action.
        if(type==='act'&&verifyAction){
            if(!await exchange(t,'sync')||t!==epoch||!active())return;
        }
        const body={type,token:ticket,pose:pose(),...data};
        if(type==='act'){
            body.seq=(room?.seq||0)+1;
            verifyAction=true;
        }
        let reply;
        try{
            reply=await postRoam(body);
            if(!reply){
                owner();
                if(t!==epoch)return;
                offline=false;
                refresh();
                view.problem('这里尚未开启双人房间，请和同伴进入同一个联机服务。');
                return;
            }
        }catch{
            if(t!==epoch)return;
            offline=true;
            // A meeting card owns its retry message. A delayed global toast
            // would remain on top of an already successful second attempt.
            if(type!=='sync'&&(active()||getContext().panel!=='chat'))toast(tr('连接中断，未确认送达。请检查朋友是否在同一服务。'));
            refresh();next=performance.now()+1600;return;
        }
        owner();
        if(t!==epoch)return;
        offline=false;
        if(reply.token)knock=null;
        if(type==='forget'||type==='arrive'&&!reply.token){
            if(['forgotten','expired'].includes(reply.reason)){
                remember('',data.pass);await loadDates();
            }
            if(reply.reason!=='forgotten')view.problem(reply.error||'请稍后再试。');
            else toast(tr('已取消这次约定。'));
            return;
        }
        if(reply.status==='closed'||reply.reason==='expired'){
            reset();
            if(getContext().panel==='chat')view.problem(reply.error||'同行结束');
            else toast(tr(reply.error||'同行结束'));
            return;
        }
        if(!reply.token||!reply.status){
            refresh();
            if(!room&&getContext().panel==='chat')view.problem(reply.error||'请重新连接');
            else toast(tr(reply.error||'请重新连接'));
            return;
        }
        const was=active();
        ticket=reply.token;session(key,ticket);
        const previous=room?.game?.plan,oldPass=room?.pass;
        room=reply;verifyAction=false;
        if(type==='arrive'){passUsed=data.pass;session(key+'.visit',passUsed);}
        else if(!was)passUsed=reply.game?.reunion?session(key+'.visit'):'';
        if(!was&&active()){
            // The album may outlive this stay. Never store a part of the live ticket in it.
            if(!walkId||type==='arrive'){walkId=id();session(key+'.walk',walkId);}
            lookup++;view.dates([],true);onMeet?.();
        }
        const future=reply.game?.plan;
        // Cache both seats before a yes can race with closing the other tab.
        if(future&&(!previous||previous.yes!==future.yes)){
            remember(reply.pass,future.yes?passUsed:'');
        }else if(previous&&!future)remember('',oldPass);
        if(!was&&active()&&getContext().panel==='chat'){close();flags.hidden=false;}
        refresh();
        if(reply.error){toast(tr(reply.error));return;}
        return true;
    }
    function send(type,data){
        const t=epoch;
        sequence=sequence.then(()=>exchange(t,type,data)).catch(e=>{console.error(e);toast(tr('同行暂时不可用'));});
        return sequence;
    }
    async function connect(type,code){
        owner();
        if(connecting||!key)return;
        const opening=type==='create'||type==='join';
        if(opening&&ticket||!opening&&(!ticket||room?.status!=='confirm'))return;
        // A lost reply may already have reserved the other seat. Retry the
        // same knock only for this visitor, operation and exact room code.
        if(opening&&(knock?.type!==type||knock.code!==code))knock={type,code,id:id()};
        return meeting(type,opening?{code,id:knock.id}:{code});
    }
    // Returning to a friend and creating a new invitation both change
    // the active ticket. Never queue one behind the other on a slow link.
    async function meeting(type,data){
        const t=epoch;
        if(type!=='refresh'&&type!=='forget')invitation=null;
        connecting=true;view.connecting(true);
        try{return await (type==='refresh'?loadDates():send(type,data));}
        finally{
            if(t===epoch){connecting=false;view.connecting(false);}
        }
    }
    async function act(action){
        if(!room?.game)return false;
        const call=room.game.calls[1-room.seat];
        if(!await send('act',{action}))return false;
        if(action.type==='answer'&&action.yes)go(call);
        if(action.type==='whale')go(roamPlaces[action.card.id]);
        return true;
    }
    return {
        get active(){return active()&&!flags.hidden;},
        get scene(){return active()&&!flags.hidden?scene:null;},
        get actor(){return active()&&!flags.hidden?actor:null;},
        mount(host){
            owner();view.mount(host);
            if(!ticket){passes=readPasses();view.dates(bookmarks,false);if(passes.length)void loadDates();}
            view.panel(room,offline,invitation||knock);
        },
        fish(size){if(active()&&size!=='miss')recentFish=Date.now()+60000;},
        tick(now,f){
            owner();flags=f;
            // A friend may send the replacement code while the first
            // invitation is still on screen. Don't overwrite typed digits.
            const inForm=globalThis.location?.hash&&getContext().panel==='chat'&&view.canPrefill(invitation?.code);
            if(key&&openInvite&&((f.canOpenInvite??!f.hidden)||inForm)){
                const code=readLink();
                if(code){
                    if(ticket||connecting)toast(tr('已有同行或邀请，请先结束再打开新链接。'));
                    else{
                        invitation={type:'link',code};
                        offline=false;
                        if(inForm)refresh();
                        else openInvite();
                        return;
                    }
                }
            }
            view.visible(active()&&!f.hidden);
            if(!ticket){
                // The world can stay open past midnight, even while its tab sleeps.
                if(passes.length&&Date.now()>=refreshAt)void loadDates();
                return;
            }
            if(actor&&room?.peer){
                const k=1-Math.exp(-Math.min(200,now-last)/97);
                // Shift only the drawing when both feet coincide. Server tests use real coordinates.
                const own=getContext().save?.position,peer=room.peer;
                const offset=own&&Math.abs(own.y-peer.y)<60?Math.max(0,79-Math.abs(peer.x-own.x)):0;
                if(!offset||!actor.side)actor.side=Math.sign(peer.x-(own?.x||0))||(room.seat?-1:1);
                actor.position.x+=(peer.x+actor.side*offset-actor.position.x)*k;
                actor.position.y+=(peer.y-actor.position.y)*k;
            }
            if(scene?.promise?.phase==='open')scene.promise.move=Math.min(1,(now-bookTime)/5000);
            if(scene)for(const s of scene.sites)if(s.phase==='done'&&s.move<1)s.move=Math.min(1,s.move+(now-last)/5000);
            last=now;
            if(pending||now<next)return;
            next=now+(f.hidden?900:active()?260:800);
            pending=true;const t=epoch;
            void send('sync').finally(()=>{if(t===epoch)pending=false;});
        },
        pick(p){
            if(!scene||flags.hidden)return false;
            if(scene.promise&&[46,-20].some(d=>dist(p,{x:scene.promise.x,y:scene.promise.y+d})<=42)){go(scene.promise);return true;}
            if(scene.note&&hitsEnvelope(scene,p)){go(scene.note);return true;}
            const closeTo=q=>dist(p,q)<45||dist(p,{x:q.x,y:q.y-26})<40;
            for(const s of scene.sites){
                const at=giftMovement(s.way)||(['star','duck'].includes(s.kind)?'b':'center');
                const targets=s.phase==='live'?(s.stage?[at==='center'?s:s[at]]:[s.a,s.b]):s.phase==='done'?[]:[s];
                const hit=targets.find(closeTo);
                if(hit){go(hit);return true;}
            }
            return false;
        },
    };
}
