// Ephemeral two-player rooms for a trusted local Vite dev/preview server.
// The meeting number admits a candidate. Only a private seat token can play.
import {randomBytes,randomInt} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const onlineMs=12000, pendingMs=60000, idleMs=20*60000, endedMs=120000;
const maxRooms=128, maxBody=4096;
const fail=(message,code='room',status=409)=>{throw Object.assign(Error(message),{code,status});};
const stale=()=>fail('冒险有了新进展，请再看一眼。','stale');

export function createTideRooms({rules,now=Date.now,limit=maxRooms}){
    const rooms=new Map(), seats=new Map(), entries=new Map(), attempts=new Map();
    function invite(room){
        const old=room.code;
        do room.code=String(randomInt(100000,1000000)); while(rooms.has(room.code));
        rooms.delete(old);
        rooms.set(room.code,room);
    }
    function open(room,seat,id,time){
        const token=randomBytes(24).toString('hex');
        const person={token,seat,id,time,room,seen:new Set()};
        room.people[seat]=person;
        seats.set(token,person);
        entries.set(id,person);
        return person;
    }
    function finish(person,reason,time){
        const {room,seat}=person;
        person.ended={reason,code:room.code,rev:room.rev};
        person.time=time;
        person.seen.clear();
        person.room=null;
        room.people[seat]=null;
    }
    function close(room,reason,time){
        room.rev++;
        rooms.delete(room.code);
        for(const person of room.people)if(person)finish(person,reason,time);
    }
    function reopen(room,reason,time){
        room.rev++;
        finish(room.people[1],reason,time);
        invite(room);
    }
    function sweep(time=now()){
        for(const room of [...rooms.values()]){
            const [host,guest]=room.people;
            if(time-Math.max(host.time,guest?.time??0)>=idleMs)close(room,'房间已过期，请重新相约。',time);
            else if(!room.game&&guest&&time-guest.time>=pendingMs)reopen(room,'等待超时，请重新相约。',time);
        }
        for(const [token,person] of seats){
            if(person.ended&&time-person.time>=endedMs){
                seats.delete(token);
                entries.delete(person.id);
            }
        }
        for(const [ip,attempt] of attempts)if(time>=attempt.until)attempts.delete(ip);
    }
    function view(person,time){
        const {token,seat,room,ended}=person;
        if(ended)return {token,seat,...ended,status:'ended',online:false};
        person.time=time;
        const other=room.people[1-seat];
        const online=!!other&&time-other.time<onlineMs;
        const data={token,seat,code:room.code,rev:room.rev,online};
        if(room.game)return {...data,status:'playing',game:rules.tideView(room.game,seat)};
        return {...data,status:other?'confirm':'waiting'};
    }
    // Mutate synchronously, including the role-specific projection. An HTTP retry
    // returns a fresh projection, never the other person's view or an old clue.
    function dispatch(body,ip){
        const time=now();
        sweep(time);
        const {op,id,token}=body;
        if(op!=='poll'&&(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)))fail('请重新发起请求。','room',400);
        if(op==='create'||op==='join'){
            const key=op+':'+id;
            if(entries.has(key))return view(entries.get(key),time);
            if(!attempts.has(ip))attempts.set(ip,{count:0,until:time+60000});
            if(++attempts.get(ip).count>30)fail('试得太快了，请稍后再试。','room',429);
            if(op==='create'){
                if(rooms.size>=limit)fail('房间暂时满了，请稍后再来。');
                const room={people:[null,null],rev:1};
                invite(room);
                return view(open(room,0,key,time),time);
            }
            const room=rooms.get(String(body.code));
            if(!room||room.people[1])fail('这个房间暂时不能加入，请和同伴核对房间号。');
            room.rev++;
            return view(open(room,1,key,time),time);
        }
        const person=seats.get(token);
        if(!person)fail('房间已经关闭，请重新相约。','expired',410);
        const {room,seat,seen}=person;
        if(!room||op==='poll'||seen.has(id)){
            const data=view(person,time);
            // A seat may check only its own last request after losing the
            // HTTP response. No extra message, revision, id or text is sent.
            if(room&&op==='poll'&&typeof body.check==='string')data.applied=seen.has(body.check);
            return data;
        }
        if(op==='leave'){
            if(!room.game&&seat===1)reopen(room,'你已离开邀请。',time);
            else close(room,'有一方离开了，房间已关闭。',time);
        }else if(op==='accept'||op==='decline'){
            // Bind the host's consent to the guest they actually saw.
            if(seat!==0||room.game||!room.people[1]||body.rev!==room.rev)stale();
            if(op==='accept'){
                if(time-room.people[1].time>=onlineMs)fail('同伴暂时离线，请等对方回来。');
                room.game=rules.newTide(randomInt(1,0x100000000));
                room.rev++;
            }else reopen(room,'同伴这次没有接下邀请。',time);
        }else if(op==='act'){
            if(!room.game||!body.action||typeof body.action!=='object'||Array.isArray(body.action))stale();
            const next=rules.stepTide(room.game,seat,body.action);
            if(!next)stale();
            room.game=next;
            room.rev++;
        }else fail('无法识别这个请求。','room',400);
        seen.add(id);
        if(seen.size>256)seen.delete(seen.values().next().value);
        return view(person,time);
    }
    return {dispatch,sweep};
}

async function readBody(req){
    const chunks=[];
    let size=0;
    for await(const chunk of req){
        size+=chunk.length;
        if(size>maxBody)fail('这次传送的内容太多了。','room',413);
        chunks.push(chunk);
    }
    let data;
    try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{}
    if(!data||typeof data!=='object'||Array.isArray(data))fail('请求格式有误。','room',400);
    return data;
}

export function tideMiddleware(load,{externalOrigin,clientAddress}={}){
    return async(req,res,next)=>{
        if(req.url!=='/__tide')return next();
        res.setHeader('Content-Type','application/json; charset=utf-8');
        res.setHeader('Cache-Control','no-store');
        try{
            const {origin,host}=req.headers;
            if(origin&&origin!==(externalOrigin??((req.socket.encrypted?'https://':'http://')+host)))fail('请从游戏内打开房间。','room',403);
            if(req.method!=='POST')fail('请从游戏内打开房间。','room',405);
            if(req.headers['content-type']?.split(';')[0]!=='application/json')fail('请求格式有误。','room',415);
            const body=await readBody(req);
            const service=await load();
            res.end(JSON.stringify(service.dispatch(body,clientAddress?.(req)??req.socket.remoteAddress)));
        }catch(error){
            res.statusCode=error.status||500;
            const data=error.status?{code:error.code,message:error.message}:{code:'offline',message:'房间暂时无法连接。'};
            res.end(JSON.stringify(data));
        }
    };
}

// Load the game only when a client actually visits a room. The static package
// does not ship a server, nor does a normal game launch open any connection.
export function tideRoomsPlugin(){
    function install(server){
        let rooms;
        const url=pathToFileURL(resolve(server.config.root,'js/tide_core.js')).href;
        server.middlewares.use(tideMiddleware(async()=>{
            if(rooms)return rooms;
            const rules=await import(url);
            if(!rooms){
                rooms=createTideRooms({rules});
                const sweep=setInterval(rooms.sweep,30000);
                sweep.unref();
                server.httpServer?.once('close',()=>clearInterval(sweep));
            }
            return rooms;
        }));
    }
    return {name:'local-tide-rooms',apply:'serve',configureServer:install,configurePreviewServer:install};
}
