// In-memory private presence for two willing visitors on one local game host.
// A code only lets a guest knock. It never grants a view of the world.
import {randomBytes,randomInt} from 'node:crypto';
import {homedir} from 'node:os';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {validHeroBodyId} from '../js/hero_body_core.js';
import {createRoamCalendar,newPasses,roamDay} from './roam_calendar.mjs';

const onlineMs=6000, idleMs=30*60000, closedMs=60000, bodyLimit=4096;
const activities=new Set(['walk','fish','battle','away','talk','gather','map','rest']);
const schools=new Set(['fire','ice','life','storm','death']);
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const problem=(reason,error)=>({reason,error});
const fail=(status,reason,error)=>{throw Object.assign(new Error(error),{status,reason});};
const badRequest=()=>fail(400,'invalid','请重新发送请求。');
const closed=(reason,error)=>({status:'closed',peer:null,online:false,game:null,...problem(reason,error)});
const validId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(v)&&!Object.hasOwn(Object.prototype,v);

function readPose(p){
    if(p==null)return null;
    if(!object(p)||!validId(p.zone)||![p.x,p.y].every(v=>Number.isFinite(v)&&v>=0&&v<=100000)){
        fail(400,'position','暂时无法分享这个位置。');
    }
    // No custom names, URLs, credentials, equipment lists or progress.
    const profile={},source=p.profile;
    if(object(source)){
        if(['girl','boy'].includes(source.appearance))profile.appearance=source.appearance;
        if(validId(source.headId)&&/^[a-z0-9-]+-(girl|boy)$/.test(source.headId)&&!source.headId.startsWith('photo-')){
            profile.headId=source.headId;
        }
        if(validHeroBodyId(source.bodyId,profile.appearance))profile.bodyId=source.bodyId;
        if(schools.has(source.school))profile.school=source.school;
    }
    return {zone:p.zone,x:p.x,y:p.y,facing:[0,1,2,3].includes(p.facing)?p.facing:0,
        moving:p.moving===true,activity:activities.has(p.activity)?p.activity:'walk',profile};
}

export function createRoamRooms({rules,now=Date.now,limit=128,dir}){
    const rooms=new Map(),players=new Map(),entries=new Map(),attempts=new Map();
    const calendar=createRoamCalendar(dir);
    function openCode(room){
        let code;
        do code=String(randomInt(100000,1000000));while(rooms.has(code));
        rooms.delete(room.code);
        room.code=code;
        rooms.set(code,room);
    }
    function seat(room,n,pose,entry,time){
        const token=randomBytes(24).toString('hex');
        const player={seat:n,token,entry,room,pose,time,seq:0};
        players.set(token,player);
        if(entry)entries.set(entry,player);
        room.players[n]=player;
        return player;
    }
    function release(player,time,end){
        player.end={code:player.room.code,...end};
        player.time=time;
        player.pose=player.room=null;
    }
    function close(room,time,end){
        rooms.delete(room.privateKey??room.code);
        for(const p of room.players)if(p)release(p,time,end);
    }
    function unbook(room){
        room.book=null;
        room.passes=newPasses();
        room.game={...room.game,plan:null};
    }
    function sweep(time=now(),init=true){
        const today=roamDay(time);
        calendar.sweep(today,init);
        for(const room of rooms.values()){
            // A saved tab can resume polling across midnight. A promise for
            // today requires fresh consent from each seat before sharing poses.
            // An already resumed visit lives in room.previous, never room.book.
            if(room.book&&today>=room.book.plan.day){
                close(room,time,today>room.book.plan.day+2
                    ?closed('expired','约定已过期，请重新相约。')
                    :closed('due','今天的约定到了，去私聊点「赴约」吧。'));
                continue;
            }
            if(room.previous&&today>room.previous.plan.day+2)room.previous=null;
            if(room.players.every(p=>!p||time-p.time>=idleMs)){
                close(room,time,closed('expired','会合已过期，请重新邀请同伴。'));
            }
        }
        for(const [key,p] of players){
            if(p.end&&time-p.time>=closedMs){
                players.delete(key);
                if(p.entry)entries.delete(p.entry);
            }
        }
        for(const [ip,bucket] of attempts)if(time>=bucket.until)attempts.delete(ip);
    }
    const online=(p,time)=>!!p&&time-p.time<onlineMs;
    function view(p,time,issue){
        const {token,seat,seq,room}=p;
        if(p.end)return {token,seat,seq,...p.end};
        const other=room.players[1-seat],live=online(other,time);
        return {token,seat,seq,code:room.code,status:room.game?'active':other?'confirm':'waiting',
            ...(room.game?{pass:room.passes[seat],today:roamDay(time)}:{}),
            online:live,peer:room.game&&live?other.pose:null,
            game:room.game?rules.roamView(room.game,seat):null,...issue};
    }
    const posesAt=(room,time)=>room.players.map(p=>online(p,time)&&time-p.time<1600?p.pose:null);
    function saveStory(room,next,today){
        if(next.plan?.yes){
            room.book=calendar.save(room.book??room.previous,room.passes,next.plan,null,today);
            room.previous=null;
        }else if(room.book){
            calendar.remove(room.book);
            unbook(room);
        }else if(room.previous){
            room.previous=calendar.save(room.previous,null,room.previous.plan,next.reunion,today);
        }
        room.game=next;
    }
    function appointment(body,time){
        const today=roamDay(time),{type,pass}=body;
        const match=calendar.find(pass,today);
        // A second tab must not discard the first tab's pass while its invitation
        // is in flight. Reveal no plan details or locations before consent.
        if(!match&&type==='peek'&&typeof pass==='string'&&[...rooms.values()].some(r=>
            r.game?.plan&&!r.game.plan.yes&&r.passes.includes(pass)))return {status:'pending'};
        if(!match)fail(410,'expired','约定已取消或过期，请重新相约。');
        const {record,seat:n}=match,{plan,reunion}=record;
        const {id,kind,from,slot,day}=plan,ready=today>=day;
        if(type==='peek'){
            const arrived=[0,1].map(i=>!!reunion?.arrived?.[i]);
            return {status:'booked',today,pass,booking:{id,kind,from,slot,day,seat:n,ready,arrived,
                sealed:!!plan.seals?.[n],seenByOther:!!reunion?.opened?.[1-n]}};
        }
        const current=[...rooms.values()].find(r=>r.previous===record||r.book===record);
        if(type==='forget'){
            calendar.remove(record);
            if(current?.previous===record)close(current,time,closed('forgotten','这次约定已取消。'));
            if(current?.book===record)unbook(current);
            return {status:'closed',reason:'forgotten',today};
        }
        if(!ready)fail(409,'early','赴约日还没到，明天再来吧。');
        if(!current&&rooms.size>=limit)fail(503,'capacity','暂时没有空位，请稍后再试。');
        const pose=readPose(body.pose);
        // The return visit is addressable only by individual passes. Its two
        // seats never enter the public meeting-code namespace.
        const room=current?.previous===record?current:{
            privateKey:Symbol(),code:null,players:[null,null],passes:newPasses(),previous:record,
            game:rules.returnRoam(randomInt(1,0x100000000),structuredClone(plan),structuredClone(reunion)),
        };
        const arrived=[...room.game.reunion.arrived];
        arrived[n]=true;
        const next={...room.game,reunion:{...room.game.reunion,arrived}},poses=posesAt(room,time);
        poses[n]=pose;
        saveStory(room,rules.stepRoam(next,n,null,poses,time)??next,today);
        if(current&&current!==room)close(current,time,closed('renewed','同伴已赴约，欢迎你也来。'));
        if(room.players[n])release(room.players[n],time,closed('replaced','已在另一页赴约。'));
        rooms.set(room.privateKey,room);
        return view(seat(room,n,pose,null,time),time);
    }
    function knock(body,ip,time){
        const {id,type}=body;
        if(id!==undefined&&(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)))badRequest();
        const entry=id&&type+':'+id;
        if(entries.has(entry))return view(entries.get(entry),time);
        if(!attempts.has(ip))attempts.set(ip,{count:0,until:time+60000});
        if(++attempts.get(ip).count>24)fail(429,'slow','尝试太频繁了，请稍后再试。');
        const pose=readPose(body.pose);
        if(type==='create'){
            if(rooms.size>=limit)fail(503,'capacity','暂时没有空位，请稍后再试。');
            const room={players:[null,null],game:null};
            openCode(room);
            return view(seat(room,0,pose,entry,time),time);
        }
        const room=rooms.get(Number.isInteger(body.code)?String(body.code):body.code);
        if(!room||room.privateKey||room.players[1])fail(409,'unavailable','暂时不能加入，请向朋友核对会合码。');
        return view(seat(room,1,pose,entry,time),time);
    }
    function dispatch(body,ip='local'){
        const time=now();
        sweep(time,false);
        if(!object(body))badRequest();
        const {type,token,seq,action}=body;
        if(type==='create'||type==='join')return knock(body,ip,time);
        if(type==='peek'||type==='arrive'||type==='forget')return appointment(body,time);
        const p=players.get(token);
        if(!p)fail(410,'expired','会合已结束，请重新邀请同伴。');
        const {room,seat}=p;
        if(!room)return view(p,time);
        if(type==='leave'){
            close(room,time,closed('left','一位同伴已离开。'));
            return view(p,time);
        }
        if(type==='accept'||type==='decline'){
            // Bind consent to this guest. A delayed tap cannot admit the next one.
            const guest=room.players[1];
            const code=Number.isInteger(body.code)?String(body.code):body.code;
            if(seat===0&&code===room.code&&room.game&&type==='accept')return view(p,time);
            if(seat!==0||code!==room.code||!guest||room.game){
                return view(p,time,problem('stale','邀请已经变化，请重新确认。'));
            }
            if(type==='accept'&&!online(guest,time))return view(p,time,problem('offline','同伴暂时离线，请等对方回来。'));
            if(body.pose!==undefined)p.pose=readPose(body.pose);
            p.time=time;
            if(type==='decline'){
                release(guest,time,closed('declined','同伴暂时不方便一起玩。'));
                room.players[1]=null;
                openCode(room);
            }else{
                room.game=rules.newRoam(randomInt(1,0x100000000));
                room.passes=newPasses();
            }
            return view(p,time);
        }
        if(type!=='act'&&type!=='sync')badRequest();
        if(type==='act'){
            if(!room.game)return view(p,time,problem('waiting','请等双方同意后再试。'));
            if(!Number.isSafeInteger(seq)||seq<=0||seq>p.seq+1){
                return view(p,time,problem('sequence','请先同步进度。'));
            }
            if(seq<=p.seq)return view(p,time);
            if(!object(action))return view(p,time,problem('invalid','这次操作无效。'));
        }
        if(body.pose!==undefined)p.pose=readPose(body.pose);
        p.time=time;
        if(room.game){
            const poses=posesAt(room,time);
            const next=rules.stepRoam(room.game,seat,type==='act'?action:null,poses,time);
            if(!next&&type==='act')return view(p,time,problem('rejected','情况有变，请再看一眼。'));
            if(next)saveStory(room,next,roamDay(time));
            if(type==='act')p.seq=seq;
        }
        return view(p,time);
    }
    return {dispatch,sweep};
}

async function readBody(req){
    const chunks=[];
    let length=0;
    for await(const data of req){
        length+=data.length;
        if(length>bodyLimit)fail(413,'size','消息太长了。');
        chunks.push(data);
    }
    try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{badRequest();}
}
export function roamMiddleware(load,{externalOrigin,clientAddress}={}){
    return async(req,res,next)=>{
        if(req.url!=='/__roam')return next();
        res.setHeader('Content-Type','application/json; charset=utf-8');
        res.setHeader('Cache-Control','no-store');
        try{
            const {origin,host}=req.headers;
            if(origin&&origin!==(externalOrigin??((req.socket.encrypted?'https://':'http://')+host)))fail(403,'origin','请从同一游戏页面发起邀请。');
            if(req.method!=='POST')fail(405,'method','请从游戏内发起请求。');
            if(req.headers['content-type']?.split(';')[0]!=='application/json')fail(415,'format','请求格式有误。');
            const body=await readBody(req);
            const rooms=await load();
            res.end(JSON.stringify(rooms.dispatch(body,clientAddress?.(req)??req.socket.remoteAddress)));
        }catch(e){
            res.statusCode=e.status||500;
            const info=e.status?problem(e.reason,e.message):problem('unavailable','暂时无法连接同伴。');
            res.end(JSON.stringify(e.status===410?closed(info.reason,info.error):info));
        }
    };
}

export function roamRoomsPlugin({dir=resolve(homedir(),'.haqi-local','roam'),now}={}){
    function install(server){
        const url=pathToFileURL(resolve(server.config.root,'js/roam_core.js')).href;
        let rooms;
        server.middlewares.use(roamMiddleware(async()=>{
            if(rooms)return rooms;
            const rules=await import(url);
            if(!rooms){
                rooms=createRoamRooms({rules,dir,now});
                const timer=setInterval(()=>{try{rooms.sweep();}catch{/* Retry local cleanup on the next tick. */}},30000);
                timer.unref();
                server.httpServer?.once('close',()=>clearInterval(timer));
            }
            return rooms;
        }));
    }
    return {name:'local-roam-rooms',apply:'serve',configureServer:install,configurePreviewServer:install};
}
