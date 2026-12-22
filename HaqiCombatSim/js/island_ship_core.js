import {visitNumber as number,visitError as invalid} from './island_visits_core.js';

// The server uses the Beijing date of Monday. One route gets a double haul
// on its first clear each week, regardless of when the team won its medal.
export const shipFeature=week=>((week+3)/7)%3;
export const shipUnlocked=(ship,route)=>route===0 || (number(route,1,2) && ship.clears[route-1]>0);
export const shipShine=ship=>ship.gear.map(id=>{
    const count=id<0?0:ship.counts[id];
    return count>=5?2:count>=2?1:0;
});

// Compass order is up, right, down, left. Sail against the wind in the bay,
// with the wind at the ice cliffs, and a quarter turn clockwise at the volcano.
export function shipSteer(route,wind) {
    if (!number(route,0,2) || !number(wind,0,3)) return -1;
    return (wind+[2,0,1][route])%4;
}

export function shipItem(slot,id) {
    return number(slot,0,3) && (id===-1 || (number(id,0,11) && id%4===slot));
}

function vector(raw,size,valid) {
    if (!Array.isArray(raw) || raw.length!==size || !Array.from(raw).every(valid)) throw invalid(502);
    return raw.slice();
}

function plan(raw,joined) {
    if (raw===null) return null;
    const {slot,host,yes}=raw||{};
    if (!number(slot,0,3) || !Array.isArray(yes) || yes.length>joined.length || !yes.includes(host)
        || new Set(yes).size!==yes.length || !Array.from(yes).every(id=>joined.includes(id))) throw invalid(502);
    return {slot,host,yes:yes.slice()};
}

function entry(raw,today,known,counts) {
    const {day,route,bonus,crew,items}=raw||{};
    if (!number(day,1,today) || (day+3)%7<5 || !number(route,0,2) || typeof bonus!=='boolean'
        || !Array.isArray(crew) || !number(crew.length,3,4)) throw invalid(502);
    // A departed teammate leaves an empty seat. Never shift their item to
    // the next teammate, or expose a stale role id or a historical nickname.
    const names=vector(crew,crew.length,known),visible=names.filter(Boolean);
    const loot=vector(items,crew.length,id=>number(id,route*4,route*4+3) && counts[id]>0);
    if (new Set(visible).size!==visible.length || new Set(loot).size!==loot.length) throw invalid(502);
    return {day,route,bonus,crew:names,items:loot};
}

export function visitShip(raw,joined,today) {
    const {route,bonusTaken}=raw||{};
    if (!number(route,0,2) || typeof bonusTaken!=='boolean'
        || !Array.isArray(raw.history) || raw.history.length>6) throw invalid(502);
    const known=id=>id==='' || joined.includes(id);
    const clears=vector(raw.clears,3,n=>number(n));
    if (!shipUnlocked({clears},route) || (clears[1] && !clears[0]) || (clears[2] && !clears[1])) throw invalid(502);
    const counts=vector(raw.counts,12,(n,id)=>number(n) && (!n || clears[Math.floor(id/4)]>0));
    const gear=vector(raw.gear,4,(id,slot)=>shipItem(slot,id) && (id===-1 || counts[id]>0));
    const edits=vector(raw.edits,4,n=>number(n));
    const makers=vector(raw.makers,4,known);
    const history=Array.from(raw.history,row=>entry(row,today,known,counts));
    if (history.some((e,i)=>i && e.day>history[i-1].day)) throw invalid(502);
    return {route,clears,counts,gear,edits,makers,history,bonusTaken,nextPlan:plan(raw.nextPlan,joined)};
}
