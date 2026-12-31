// A seat is a short-lived capability. Do not put it or any request id in
// a URL, an invitation or the game save; it belongs to this tab and role.
export const tideStorageKey=context=>'haqi:tide:1:'+context?.key;

// The lobby can offer a way back without publishing the room code or
// promising that a peer is still connected. Only the server confirms a seat.
export function readTideSeat(context){
    if(!context?.key)return null;
    try{
        const seat=JSON.parse(globalThis.sessionStorage.getItem(tideStorageKey(context)));
        return typeof seat?.token==='string'&&seat.token&&typeof seat.id==='string'&&seat.id?seat:null;
    }catch{return null;}
}
export const hasTideSeat=context=>!!readTideSeat(context);

export function tideRequestId(){
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
}

function failure(message,code='offline'){
    return Object.assign(Error(message),{code});
}

export async function tideRequest(body){
    const poll=body.op==='poll';
    const wire=JSON.stringify(poll?body:{...body,id:body.id??tideRequestId()});
    for(let attempt=0;;attempt++){
        const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),5000);
        let response,data;
        try{
            response=await fetch('/__tide',{
                method:'POST',body:wire,signal:controller.signal,mode:'same-origin',
                headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'same-origin',redirect:'error',
            });
            if(response.headers.get('content-type')?.includes('application/json'))data=await response.json();
        }catch{
            // One automatic retry of a lost acknowledgement with the SAME id.
            if(!poll&&!attempt)continue;
            throw failure('连接暂时中断，请检查网络。');
        }finally{
            clearTimeout(timer);
        }
        if(!data)throw failure('这里尚未开启双人房间，请和同伴进入同一个联机服务。');
        if(!response.ok)throw failure(data.message||'房间暂时无法连接。',data.code);
        return data;
    }
}
