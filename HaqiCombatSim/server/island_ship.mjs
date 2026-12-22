// All reads and writes share the visit transaction. The single squad row is
// bounded by three routes, four slots per route and six recent crew lists.
const empty=()=>({
    route:0,clears:[0,0,0],counts:Array(12).fill(0),gear:Array(4).fill(-1),
    edits:Array(4).fill(0),makers:Array(4).fill(''),history:[],bonusWeek:0,
});
const conflict=()=>{throw Object.assign(Error('ship-changed'),{status:409,code:'ship-changed'});};
const within=(n,max)=>Number.isInteger(n) && n>=0 && n<=max;

// A public ship projects equipped parts and their visible glow only. Never
// send the voyage log, maker identities or the rest of its inventory.
export function shipDisplay(state) {
    const {gear,counts}=state?JSON.parse(state):empty();
    return {gear,shine:gear.map(i=>counts[i]>=5?2:counts[i]>=2?1:0)};
}

export function validShipOp({kind,value,slot,revision,previous},n) {
    if (kind==='fitSquad') return n===6 && within(slot,3)
        && (value===-1 || (within(value,11) && value%4===slot))
        && Number.isSafeInteger(revision) && revision>=0;
    return kind==='routeSquad' && n===5 && within(value,2) && within(previous,2);
}

export function openShip(db) {
    db.exec(`CREATE TABLE IF NOT EXISTS voyage_ships (
        squad TEXT PRIMARY KEY REFERENCES island_squads(id) ON DELETE CASCADE,
        state TEXT NOT NULL
    ) WITHOUT ROWID`);
    const read=db.prepare('SELECT state FROM voyage_ships WHERE squad=?');
    const write=db.prepare(`INSERT INTO voyage_ships(squad,state) VALUES(?,?)
        ON CONFLICT(squad) DO UPDATE SET state=excluded.state`);
    function load(squad) {
        const row=read.get(squad);
        return row?JSON.parse(row.state):empty();
    }
    const save=(squad,ship)=>write.run(squad,JSON.stringify(ship));

    function change(squad,id,{kind,value,slot,revision,previous}) {
        const ship=load(squad);
        if (kind==='fitSquad') {
            if (ship.edits[slot]!==revision || (value!==-1 && !ship.counts[value])) conflict();
            if (ship.gear[slot]===value) return false;
            ship.gear[slot]=value;
            ship.edits[slot]++;
            ship.makers[slot]=id;
        } else {
            if (ship.route!==previous || (value && !ship.clears[value-1])) conflict();
            if (ship.route===value) return false;
            ship.route=value;
        }
        save(squad,ship);
        return true;
    }

    function collect(squad,week,day,route,crew) {
        const ship=load(squad);
        const bonus=route===((week+3)/7)%3 && ship.bonusWeek!==week;
        // Distinct parts for the actual crew, prioritizing the least-owned.
        // A three-person squad can obtain the fourth part on its next trip.
        const items=[0,1,2,3].map(slot=>4*route+slot)
            .sort((a,b)=>ship.counts[a]-ship.counts[b] || a-b).slice(0,crew.length);
        for (const item of items) ship.counts[item]+=bonus?2:1;
        ship.clears[route]++;
        if (bonus) ship.bonusWeek=week;
        ship.history.unshift({day,route,bonus,crew,items});
        ship.history.length=Math.min(6,ship.history.length);
        save(squad,ship);
    }

    // Keep the team's collection without exposing the former member to new
    // arrivals. Empty slots preserve the item-to-crew correspondence.
    function depart(squad,id) {
        const row=read.get(squad);
        if (!row) return;
        const ship=JSON.parse(row.state);
        const forget=member=>member===id?'':member;
        ship.makers=ship.makers.map(forget);
        for (const entry of ship.history) entry.crew=entry.crew.map(forget);
        save(squad,ship);
    }

    function summary(squad,week,nextPlan) {
        const {bonusWeek,...ship}=load(squad);
        return {...ship,bonusTaken:bonusWeek===week,nextPlan};
    }
    return {collect,depart,summary,change,route:squad=>load(squad).route};
}
