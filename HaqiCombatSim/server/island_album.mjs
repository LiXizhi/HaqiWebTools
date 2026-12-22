// A photo belongs to its actual players, independent of their current home.
// The private site key never leaves SQLite. A photo id alone grants no access.
const validId=id=>typeof id==='string' && /^[a-f0-9]{32}$/.test(id);
const denied=()=>{throw Object.assign(Error('album-forbidden'),{status:403,code:'album-forbidden'});};
const conflict=()=>{throw Object.assign(Error('album-changed'),{status:409,code:'album-changed'});};

export function validAlbumOp({kind,photo,target,value,...rest}) {
    if (!validId(photo) || Object.keys(rest).length) return false;
    const choice=Number.isInteger(value) && value>=0 && value<=2;
    if (kind==='gift') return choice && validId(target);
    if (target!==undefined) return false;
    if (kind==='propose') return choice;
    if (kind==='rsvp') return value===1 || value===2;
    return value===undefined && ['poll','readStars','arrive','reunite'].includes(kind);
}

export function openIslandAlbum(db,{snapshot,present,open,admit}) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS island_photos (
            seq INTEGER PRIMARY KEY,id TEXT NOT NULL UNIQUE,site TEXT NOT NULL,
            day INTEGER NOT NULL,theme INTEGER NOT NULL,home TEXT NOT NULL,
            proposer TEXT,planned INTEGER,slot INTEGER
        );
        CREATE INDEX IF NOT EXISTS photo_plans ON island_photos(planned) WHERE planned IS NOT NULL;
        CREATE TABLE IF NOT EXISTS island_members (
            seq INTEGER REFERENCES island_photos(seq),member TEXT,position INTEGER NOT NULL,
            name TEXT NOT NULL,owner INTEGER NOT NULL,look TEXT NOT NULL,
            reply INTEGER NOT NULL DEFAULT 0,arrived INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(seq,member)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS personal_album ON island_members(member,seq);
        CREATE TABLE IF NOT EXISTS island_stars (
            seq INTEGER,giver TEXT,receiver TEXT,value INTEGER NOT NULL,seen INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(seq,giver,receiver),
            FOREIGN KEY(seq,giver) REFERENCES island_members(seq,member),
            FOREIGN KEY(seq,receiver) REFERENCES island_members(seq,member)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS unseen_stars ON island_stars(receiver,seq) WHERE seen=0;
        CREATE TABLE IF NOT EXISTS island_reunions (
            original INTEGER REFERENCES island_photos(seq),day INTEGER,
            souvenir INTEGER NOT NULL REFERENCES island_photos(seq),
            PRIMARY KEY(original,day)
        ) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS reunion_souvenirs ON island_reunions(souvenir);
        CREATE TEMP TABLE reunion_consent (
            seq INTEGER,member TEXT,site TEXT NOT NULL REFERENCES doors(site) ON DELETE CASCADE,
            connection TEXT NOT NULL,PRIMARY KEY(seq,member)
        ) WITHOUT ROWID;
    `);
    const sql=text=>db.prepare(text);
    const save=sql('INSERT INTO island_photos(id,site,day,theme,home) VALUES(?,?,?,?,?)');
    const add=sql('INSERT INTO island_members(seq,member,position,name,owner,look) VALUES(?,?,?,?,?,?)');
    const lookup=sql(`SELECT f.*,p.closed,m.owner,m.reply,m.arrived,
        EXISTS(SELECT 1 FROM island_reunions r WHERE r.souvenir=f.seq) AS reunion,
        EXISTS(SELECT 1 FROM island_reunions r WHERE r.original=f.seq AND r.day=f.planned) AS fulfilled
        FROM island_photos f
        JOIN island_members m ON m.seq=f.seq JOIN pairs p ON p.channel=f.site
        WHERE f.id=? AND m.member=?`);
    // Match every checked-in original player against the winning roster.
    // Extra players are welcome, but cannot fill a missing appointment.
    const fulfill=sql(`INSERT INTO island_reunions(original,day,souvenir)
        SELECT f.seq,f.planned,? FROM island_photos f
        JOIN island_members m ON m.seq=f.seq AND m.reply=1 AND m.arrived=1
        LEFT JOIN island_members winner ON winner.seq=? AND winner.member=m.member
        WHERE f.site=? AND f.planned=?
        GROUP BY f.seq HAVING count(*)>=3 AND count(winner.member)=count(*)
        ON CONFLICT(original,day) DO NOTHING RETURNING original`);
    const totals=sql('SELECT count(*) AS total,max(seq) AS latest FROM island_members WHERE member=?');
    const photoId=sql('SELECT id FROM island_photos WHERE seq=?');
    const older=sql('SELECT max(seq) AS seq FROM island_members WHERE member=? AND seq<?');
    const newer=sql('SELECT min(seq) AS seq FROM island_members WHERE member=? AND seq>?');
    const members=sql('SELECT * FROM island_members WHERE seq=? ORDER BY position');
    const member=sql('SELECT 1 FROM island_members WHERE seq=? AND member=?');
    const give=sql('INSERT OR IGNORE INTO island_stars(seq,giver,receiver,value) VALUES(?,?,?,?)');
    const stars=sql('SELECT * FROM island_stars WHERE seq=? AND (giver=? OR receiver=?)');
    const unseen=sql('SELECT count(*) AS n,max(seq) AS seq FROM island_stars WHERE receiver=? AND seen=0');
    const seen=sql('UPDATE island_stars SET seen=1 WHERE receiver=? AND seq=?');
    const next=sql(`SELECT f.id,f.planned,m.reply FROM island_photos f
        JOIN island_members m ON m.seq=f.seq JOIN pairs p ON p.channel=f.site
        WHERE f.planned>=? AND m.member=? AND m.reply<>2 AND p.closed=0
        AND NOT EXISTS(SELECT 1 FROM island_reunions r WHERE r.original=f.seq AND r.day=f.planned)
        ORDER BY CASE WHEN f.planned=? AND m.reply=1 THEN 0 WHEN m.reply=0 THEN 1 ELSE 2 END,f.seq DESC LIMIT 1`);
    const plan=sql('UPDATE island_photos SET proposer=?,planned=?,slot=? WHERE seq=?');
    const reset=sql('UPDATE island_members SET reply=(member=?),arrived=0 WHERE seq=?');
    const reply=sql('UPDATE island_members SET reply=?,arrived=arrived AND ?=1 WHERE seq=? AND member=?');
    const arrive=sql('UPDATE island_members SET arrived=1 WHERE seq=? AND member=?');
    const approve=sql('INSERT OR REPLACE INTO reunion_consent VALUES(?,?,?,?)');
    const cancel=sql('DELETE FROM reunion_consent WHERE seq=? AND member=?');
    const clear=sql('DELETE FROM reunion_consent WHERE seq=?');
    const permissions=sql('SELECT member,connection FROM reunion_consent WHERE seq=?');

    function capture(site,{id,theme,members},today) {
        const {lastInsertRowid:seq}=save.run(id,site,today,theme,JSON.stringify(snapshot(site,today)));
        members.forEach(({id,name,owner,look},i)=>add.run(seq,id,i,name,+owner,JSON.stringify(look)));
        for (const {original} of fulfill.all(seq,seq,site,today)) clear.run(original);
    }
    function find(photo,id) {
        const row=lookup.get(photo,id);
        if (!row) denied();
        return row;
    }
    // Ordinary invitations, a different photo and an earlier opening of the
    // same door never grant standing permission to return via this photo.
    function consent(row,id,today) {
        const here=row.planned===today && !row.closed
            ? permissions.all(row.seq).filter(p=>present(p.member)===p.connection):[];
        return {mineOpen:here.some(p=>p.member===id),bothOpen:here.length===2};
    }
    function perform(id,{kind,photo,target,value},today,site,seat,at) {
        const row=find(photo,id),{seq}=row;
        if (kind==='readStars') return seen.run(id,seq);
        if (kind==='gift') {
            if (id===target || !member.get(seq,target)) denied();
            if (!give.run(seq,id,target,value).changes) conflict();
            return;
        }
        if (row.closed) denied();
        if (kind==='propose') {
            if (row.planned>=today) conflict();
            plan.run(id,today+1,value,seq);
            reset.run(id,seq);
            clear.run(seq);
            return;
        }
        if (!row.planned || row.planned<today || row.fulfilled) conflict();
        if (kind==='rsvp') {
            reply.run(value,value,seq,id);
            if (value===2) cancel.run(seq,id);
            return;
        }
        if (row.planned!==today || row.reply!==1) conflict();
        if (kind==='arrive') return arrive.run(seq,id);
        if (kind!=='reunite' || !row.arrived) conflict();
        if (row.owner) {
            if (!seat || site!==row.site) denied();
            const connection=present(id);
            if (!connection) conflict();
            open(site,id,seat,at);
            approve.run(seq,id,site,connection);
        } else {
            if (!consent(row,id,today).bothOpen) conflict();
            admit(row.site,id);
        }
    }
    function reminder(id,today,unreadPhoto) {
        const n=next.get(today,id,today);
        if (n?.planned===today && n.reply===1) return {due:n.id,reason:'today'};
        if (unreadPhoto) return {due:unreadPhoto,reason:'stars'};
        if (n) return {due:n.id,reason:n.reply===0?'pending':'tomorrow'};
        return {due:'',reason:''};
    }
    function summary(id,today,requested) {
        const {total,latest}=totals.get(id);
        if (!total && !requested) return {};
        const row=find(requested||photoId.get(latest).id,id);
        const {seq,day,theme,planned}=row;
        const gifts=stars.all(seq,id,id);
        const list=members.all(seq).map(m=>({
            id:m.member,name:m.name,owner:!!m.owner,look:JSON.parse(m.look),
            sent:gifts.find(s=>s.giver===id && s.receiver===m.member)?.value??-1,
            received:gifts.find(s=>s.receiver===id && s.giver===m.member)?.value??-1,
            reply:m.reply,arrived:!!m.arrived,
        }));
        const photo={id:row.id,day,theme,home:JSON.parse(row.home),members:list,me:list.findIndex(m=>m.id===id),
            older:photoId.get(older.get(id,seq).seq)?.id||'',newer:photoId.get(newer.get(id,seq).seq)?.id||'',
            unread:gifts.filter(s=>s.receiver===id && !s.seen).length,
            plan:planned?{by:row.proposer,day:planned,slot:row.slot}:null,
            ...(row.reunion?{reunion:true}:{}),...(row.fulfilled?{fulfilled:true}:{}),
            ...consent(row,id,today),retired:!!row.closed};
        const unread=unseen.get(id);
        const unreadPhoto=unread.n?photoId.get(unread.seq).id:undefined;
        return {album:{total,unread:unread.n,...(unreadPhoto?{unreadPhoto}:{}),
            ...reminder(id,today,unreadPhoto),today,photo}};
    }
    return {capture,perform,summary};
}
