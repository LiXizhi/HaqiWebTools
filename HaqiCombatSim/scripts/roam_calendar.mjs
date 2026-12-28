// Only mutually agreed plans and their return story survive a visit.
// Bearer passes, live poses, session tokens and ordinary chat stay off disk.
import {createHash,randomBytes} from 'node:crypto';
import {mkdirSync,readdirSync,readFileSync,renameSync,unlinkSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

export const roamDay=time=>Math.floor((time+8*3600000)/86400000);
export const newPasses=()=>[0,1].map(()=>randomBytes(24).toString('hex'));
const digest=pass=>createHash('sha256').update(pass).digest('hex');
const snapshot=({keys,plan,reunion})=>JSON.stringify({keys,plan,reunion});
const valid=r=>r?.plan?.yes===true&&Number.isSafeInteger(r.plan.day)&&Array.isArray(r.keys)&&
    r.keys.length===2&&r.keys.every(k=>typeof k==='string'&&/^[0-9a-f]{64}$/.test(k))&&r.keys[0]!==r.keys[1];

function writeAtomic(file,bytes){
    const temp=file+'.'+randomBytes(12).toString('hex')+'.tmp';
    try{
        writeFileSync(temp,bytes,{flag:'wx',mode:0o600,flush:true});
        renameSync(temp,file);
    }catch(error){
        if(error.code!=='EEXIST')try{unlinkSync(temp);}catch{}
        throw error;
    }
}

// A single record per pair makes replacing today's invitation with tomorrow's
// atomic. Only the server chooses file names. Tests can use an isolated directory
// or omit it for a purely in-memory calendar.
export function createRoamCalendar(dir){
    const records=new Map(),index=new Map();
    const path=id=>join(dir,'roam-'+id+'.json');
    let checkedDay=null;
    function drop(r){
        records.delete(r.id);
        for(const key of r.keys)index.delete(key);
    }
    function remember(r){
        records.set(r.id,r);
        r.keys.forEach((key,seat)=>index.set(key,{record:r,seat}));
        return r;
    }
    // An older preview server can outlive a restart. Its cached passes must
    // never restore a cancelled record or replace a more recent booking.
    function onDisk(r){
        if(!dir)return true;
        try{return readFileSync(path(r.id),'utf8')===snapshot(r);}
        catch(e){if(e.code==='ENOENT')return false;throw e;}
    }
    function stale(){
        throw Object.assign(Error('约定已变更，请重新确认。'),{status:409,reason:'stale'});
    }
    function load(){
        if(!dir)return;
        let files;
        try{files=readdirSync(dir,{withFileTypes:true});}
        catch(e){if(e.code==='ENOENT')return;throw e;}
        for(const f of files){
            const id=/^roam-([a-f0-9]{32})\.json$/.exec(f.name)?.[1];
            if(!id||!f.isFile())continue;
            try{
                const r=JSON.parse(readFileSync(path(id),'utf8'));
                if(valid(r))remember({...r,id});
            }catch(e){
                // An unreadable record must not give access to any other pair.
                if(!(e instanceof SyntaxError)&&e.code!=='ENOENT')throw e;
            }
        }
    }
    function remove(r){
        if(records.get(r.id)!==r)return;
        if(dir&&onDisk(r)){
            try{unlinkSync(path(r.id));}catch(e){if(e.code!=='ENOENT')throw e;}
        }
        drop(r);
    }
    function sweep(today,init=true){
        if(today===checkedDay)return;
        if(checkedDay===null){
            if(!init)return;
            load();
        }
        for(const r of records.values())if(today>r.plan.day+2)remove(r);
        checkedDay=today;
    }
    function find(pass,today){
        if(typeof pass!=='string'||!/^[0-9a-f]{48}$/.test(pass))return null;
        sweep(today);
        const match=index.get(digest(pass));
        if(match&&!onDisk(match.record))stale();
        return match;
    }
    function save(previous,passes,plan,reunion,today){
        sweep(today);
        const id=previous?.id??randomBytes(16).toString('hex');
        const keys=passes?passes.map(digest):previous.keys;
        const data={keys,plan,reunion};
        if(!valid(data)||today>plan.day+2||(previous&&records.get(id)!==previous))stale();
        const bytes=snapshot(data);
        if(previous&&bytes===snapshot(previous))return previous;
        if(previous&&!onDisk(previous))stale();
        if(dir){
            mkdirSync(dir,{recursive:true,mode:0o700});
            writeAtomic(path(id),bytes);
        }
        if(previous)drop(previous);
        return remember({...JSON.parse(bytes),id});
    }
    return {find,save,remove,sweep};
}
