// Purely cosmetic pair progress. All updates run inside the mailbox transaction.
const beijingDay=at=>Math.floor((at+8*3600000)/86400000);
const index=value=>Number.isInteger(value) && value>=0 && value<=2;
const choice=value=>value===-1 || index(value);
const id=value=>typeof value==='string' && /^[0-9a-f]{32}$/.test(value);
const shape=(raw,keys)=>!!raw && typeof raw==='object' && !Array.isArray(raw)
    && Object.keys(raw).length===keys.length && keys.every(k=>Object.hasOwn(raw,k));
const fail=(status,code)=>Object.assign(new Error(code),{status,code});

export function validKeepsake(raw) {
    return shape(raw,['source','pattern']) && id(raw.source) && index(raw.pattern);
}

export function validHomeOp(op) {
    switch (op?.kind) {
        case 'help': return shape(op,['kind','day']) && Number.isSafeInteger(op.day) && op.day>=0;
        case 'place': return shape(op,['kind','slot','value','previous'])
            && Number.isInteger(op.slot) && op.slot>=0 && op.slot<=3 && choice(op.value) && choice(op.previous);
        case 'collect': return shape(op,['kind','source','finish','pattern']) && id(op.source) && id(op.finish)
            && op.source!==op.finish && index(op.pattern);
        default: return false;
    }
}

function change(home,seat,op,proof) {
    if (!op) return false;
    if (op.kind==='help') {
        if (op.day!==home.day) throw fail(409,'day-changed');
        if (home.done & seat) return false;
        home.done|=seat;
        if (home.done===3) home.days++;
        return true;
    }
    if (op.kind==='place') {
        const {slot,value,previous}=op;
        if (home.decor[slot]!==previous) throw fail(409,'decor-changed');
        if (previous===value) return false;
        if (value!==-1 && (slot===0?!home.art[value]:home.days<[0,0,1,3][slot]))
            throw fail(403,'locked');
        home.decor[slot]=value;
        return true;
    }
    if (op.kind==='collect') {
        const day=proof(op);
        if (home.art[op.pattern]) return false;
        home.art[op.pattern]=day;
        return true;
    }
    throw fail(400,'bad-request');
}

export function openPartnerHomes(db) {
    db.exec(`CREATE TABLE IF NOT EXISTS homes (
        channel TEXT PRIMARY KEY, day INTEGER NOT NULL, days INTEGER NOT NULL, done INTEGER NOT NULL,
        art TEXT NOT NULL, decor TEXT NOT NULL, revision INTEGER NOT NULL
    ) WITHOUT ROWID`);
    // Only a pattern number follows a message until the normal mail purge.
    // Old databases need no access to the client key or historical plaintext.
    if (!db.prepare('PRAGMA table_info(mail)').all().some(row=>row.name==='pattern'))
        db.exec('ALTER TABLE mail ADD COLUMN pattern INTEGER');
    const read=db.prepare('SELECT day,days,done,art,decor,revision FROM homes WHERE channel=?');
    const write=db.prepare(`INSERT OR REPLACE INTO homes(channel,day,days,done,art,decor,revision)
        VALUES(?,?,?,?,?,?,?)`);
    const remove=db.prepare('DELETE FROM homes WHERE channel=?');
    const evidence=db.prepare(`SELECT a.seq AS start,b.seq AS end,b.at,a.pattern AS first,b.pattern AS second
        FROM mail a JOIN mail b ON a.channel=b.channel AND a.sender<>b.sender AND b.seq>a.seq
        WHERE a.channel=? AND a.id=? AND b.id=? AND a.box IS NOT NULL AND b.box IS NOT NULL
            AND (? IS NULL OR b.seq=?)
        ORDER BY b.seq LIMIT 1`);
    const stamp=db.prepare('UPDATE mail SET pattern=? WHERE channel=? AND seq IN (?,?)');
    function home(channel,seat,at,op,finishSeq=null) {
        const day=beijingDay(at),row=read.get(channel);
        const state=row?{...row,art:JSON.parse(row.art),decor:JSON.parse(row.decor)}
            :{day,days:0,done:0,art:[0,0,0],decor:[-1,-1,-1,-1],revision:0};
        const rollover=state.day!==day;
        if (rollover) { state.day=day; state.done=0; }
        // The server can check participants, order and availability, but not
        // the encrypted subject. Reusing a message for a different pattern
        // is refused. Nothing in homes refers back to a message or its ID.
        const changed=change(state,seat,op,({source,finish,pattern})=>{
            const pair=evidence.get(channel,source,finish,finishSeq,finishSeq);
            if (!pair || (pair.first!==null && pair.first!==pattern) || (pair.second!==null && pair.second!==pattern))
                throw fail(409,'invalid-relay');
            if (pair.first===null || pair.second===null) stamp.run(pattern,channel,pair.start,pair.end);
            return beijingDay(pair.at);
        });
        if (changed || rollover) state.revision++;
        if (!row || changed || rollover)
            write.run(channel,state.day,state.days,state.done,JSON.stringify(state.art),JSON.stringify(state.decor),state.revision);
        return {...state,seat};
    }
    return {home,erase:channel=>remove.run(channel)};
}
