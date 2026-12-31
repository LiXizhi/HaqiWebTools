import {readTideSeat,tideRequest,tideRequestId,tideStorageKey} from './tide_transport.js';
import {createTideView} from '../views/adventure/view_tide_post.js';
import {watchTreeText} from '../learning/language_tree_capture.js';
import {speakBrowserText} from '../learning/browser_speech.js';
import {islands} from '../tide_tales_core.js';

function validCard(c){
    const island=islands[c?.island];
    if(!Number.isInteger(c?.island)||!island||!Number.isInteger(c.round)||!Number.isInteger(c.time)||
        ![0,1].includes(c.choice)||!Array.isArray(c.gifts)||c.gifts.length!==2||![0,1].includes(c.seat))return false;
    return c.gifts.every(g=>g&&[0,1].includes(g.side)&&[0,1].includes(g.note)&&
        [g.place,g.where,g.memory,g.clue].every(k=>[0,1,2].includes(k)));
}
function read(store,key){
    try{return JSON.parse(globalThis[store].getItem(key));}catch{return null;}
}
function write(store,key,data){
    try{
        if(data)globalThis[store].setItem(key,JSON.stringify(data));
        else globalThis[store].removeItem(key);
        return true;
    }catch{return false;}
}
// Keep invitations, typed chat and credentials out of the role's save.
// Temporary capabilities stay in this tab. Only opened, authored cards persist.
export function openTidePost({page,context,valid,back,close,toast,language,
    makeView=createTideView,send=tideRequest,watch=watchTreeText,speak=speakBrowserText}){
    const key=tideStorageKey(context);
    const readAlbum=()=>{
        const cards=context?.key&&read('localStorage',key);
        return Array.isArray(cards)?cards.filter(validCard).slice(0,36):[];
    };
    let session=readTideSeat(context),retry=null;
    let deck=readAlbum(),room=null,dead=false,writing=false,polling=false,epoch=0;
    let alert='',warning='',failed=false,mask='',reading,timer;
    const alive=()=>!dead&&valid();
    function stopReading(){
        reading?.stop();
        reading=null;
    }
    const view=makeView(page,{
        close,back,
        call:(op,extra)=>request(op,extra),
        play(type,v){
            if(!room?.game)return Promise.resolve(false);
            const {round,stage}=room.game;
            const action={round,stage,type,v};
            if(type!=='text')return request('act',{action});
            // A lost reply does not prove delivery failed. Let the room
            // recognize the same draft on an explicit retry. The id and
            // draft never leave this view's lifetime or enter the save.
            const id=retry?.text===v?retry.id:tideRequestId();
            return request('act',{action,id});
        },
        language,
        listen(m){
            const chinese=language==='zh'&&m.kind!=='text'&&m.zh;
            const unavailable=()=>{if(alive())toast('这台设备暂时不能朗读，可以看译文。');};
            if(!speak(chinese?m.zh:m.en,chinese?'zh-CN':'en-US',{onError:unavailable}))unavailable();
        },
        read(english,m,chinese){
            // Watch the authored line actually shown in the target language.
            // Neither speech playback nor a free message is a practice attempt.
            const node=language==='zh'?chinese:english;
            if(reading&&reading.node===node&&reading.n===m?.n)return;
            stopReading();
            if(!node||!m?.n||m.kind==='text'||!context?.key)return;
            if((language!=='en'&&language!=='zh')||!m[language])return;
            const stop=watch(node,{text:m[language],zh:m.zh,locale:language==='zh'?'zh-CN':'en',
                source:'star-stroll',label:'潮汐邮局 · 同伴的来信'});
            reading={node,n:m.n,stop};
        }
    });
    function paint(receipt=''){
        if(!alive())return;
        view.show({room,deck,alert,warning,failed,receipt,retryText:retry?.text||'',resuming:!!session&&!room});
    }
    function keep(game){
        // Catch up when a phone was put to sleep just as both postcards opened.
        const cards=game.card?[game.card,...game.book]:game.book;
        if(!cards.length)return;
        // Another tab may have added cards since this voyage began. The room's
        // local id distinguishes two first rounds held by the same player.
        const latest=readAlbum();
        deck=[...latest,...deck.filter(c=>!latest.some(x=>x.id===c.id&&x.round===c.round))]
            .sort((a,b)=>b.time-a.time).slice(0,36);
        const incoming=cards.filter((c,j)=>cards.findIndex(x=>x.round===c.round)===j&&
            !deck.some(x=>x.round===c.round&&x.id===session.id));
        if(!incoming.length)return;
        const now=Date.now();
        deck=[...incoming.map(c=>({...c,id:session.id,time:now,seat:game.seat})),...deck].slice(0,36);
        if(!context?.key||!write('localStorage',key,deck))warning='本机无法保存，记得在离开前看看明信片。';
    }
    function clear(){
        session=null;room=null;retry=null;epoch++;stopReading();
        if(context?.key)write('sessionStorage',key,null);
    }
    async function request(op,extra={}){
        const poll=op==='poll',posting=op==='act'&&extra.action?.type==='text';
        if(!alive()||writing||(poll&&(polling||!session)))return false;
        if(poll)polling=true;
        else{
            writing=true;
            view.busy(true);
        }
        const ticket=poll?epoch:++epoch;
        try{
            const check=poll?retry?.id:undefined;
            const data=await send({op,token:session?.token,rev:room?.rev,...extra,...(check?{check}:{})});
            if(!alive()||ticket!==epoch){
                // A first reply arriving after close has no tab to own its seat.
                // Only release that new seat. Ordinary pauses must remain resumable.
                if((op==='create'||op==='join')&&data.token&&data.status!=='ended'){
                    void send({op:'leave',token:data.token}).catch(()=>{});
                }
                return false;
            }
            const receipt=check&&data.applied===true&&retry?.id===check?retry.text:'';
            if(posting||receipt)retry=null;
            if(data.status==='ended'||op==='leave'){
                clear();alert=data.reason||'已离开，打开过的明信片还在。';failed=false;
            }else{
                if(!session){
                    session={token:data.token,id:Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-')};
                    if(!context?.key||!write('sessionStorage',key,session))warning='浏览器不能暂存本次席位，请不要刷新。';
                }
                const changed=!room||data.rev!==room.rev||data.online!==room.online||failed;
                room=data;
                if(poll&&!changed&&!receipt)return true;
                failed=false;alert='';
                if(data.game)keep(data.game);
            }
            mask='';paint(receipt);
            return true;
        }catch(e){
            if(!alive()||ticket!==epoch)return false;
            if(e.code==='expired')clear();
            failed=e.code==='offline';
            if(posting)retry=failed&&room?.game?{id:extra.id,text:extra.action.v}:null;
            const message=e.code==='stale'?'刚有新进展，请看一下再选。':e.message;
            if(mask!==message||!poll){mask=message;alert=message;paint();}
            return false;
        }finally{
            if(poll)polling=false;
            else{writing=false;if(alive())view.busy(false);}
        }
    }
    const refresh=()=>request('poll');
    paint();
    if(session)void refresh();
    timer=setInterval(refresh,950);
    globalThis.addEventListener('online',refresh);
    document.addEventListener('visibilitychange',refresh);
    return {dispose(){
        dead=true;clearInterval(timer);stopReading();view.dispose();
        globalThis.removeEventListener('online',refresh);
        document.removeEventListener('visibilitychange',refresh);
    }};
}
