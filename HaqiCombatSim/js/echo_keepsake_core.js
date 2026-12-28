// A memory refers to a deed the pair actually chose first. Calling back a
// friend, discussing a choice or saying why never creates a new page.
import {animals,objects,tools} from './echo_clue_core.js';
import {hasWish} from './echo_wish_core.js';

const places=['bells','fireflies','spring'];
const roots={fog:['path','kitten'],rain:['bunny','boat'],heat:['plant','bird']};
export const keepsakeIndex=(scene,echo)=>Object.hasOwn(roots,scene)?roots[scene].indexOf(echo):-1;
export const keepsakeOf=p=>hasWish(p)&&!p.echo?roots[p.scene][p.first]:null;
const maxEarlier=3;
function cleanPlan(row){
    const {key,place,power,target,tool,object,leader}=row||{};
    if(!animals.includes(key)||!places.includes(place)||!['glow','wind'].includes(power)||
        !['egg','bud'].includes(target)||!tools.includes(tool)||!objects.includes(object)||![0,1].includes(leader))return;
    const basic={key,place,power,target,tool,object,leader};
    if(!hasWish(row))return basic;
    const {scene,first,echo,from}=row;
    if(echo===undefined)return {...basic,scene,first};
    // Never reinterpret a damaged sequel as a first visit with a different ending.
    return keepsakeIndex(scene,echo)!==-1&&animals.includes(from)?{...basic,scene,first,echo,from}:basic;
}

export function readProjects(raw){
    const rows=[];
    if(Array.isArray(raw))for(const row of raw.slice(0,animals.length)){
        const plan=cleanPlan(row);
        if(plan&&!rows.some(r=>r.key===plan.key))rows.push(plan);
    }
    return rows;
}

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function readJournal(raw){
    const projects=readProjects(raw?.projects);
    if(!projects.length)return {};
    const earlier=[];
    if(Array.isArray(raw.earlier))for(const item of raw.earlier.slice(0,maxEarlier*animals.length)){
        const plan=cleanPlan(item);
        if(!plan||!projects.some(p=>p.key===plan.key))continue;
        const saved=earlier.filter(p=>p.key===plan.key);
        if(saved.length<maxEarlier&&!saved.some(p=>same(p,plan)))earlier.push(plan);
    }
    return earlier.length?{projects,earlier}:{projects};
}

export function keepProject(paper,s){
    const {key,place}=s.secret,{tool,object}=s.puzzle;
    const row=cleanPlan({...s.project,key,place,tool,object,leader:s.finder});
    if(!row)return paper;
    const {projects=[],earlier=[]}=readJournal(paper);
    const previous=projects.find(p=>p.key===key);
    if(same(previous,row))return same(projects[0],row)?paper:{...paper,projects:[row,...projects.filter(p=>p.key!==key)]};
    // Keep the very first adventure even after many returns. The other
    // two older pages rotate. An exact replay never pushes out an old page.
    const first=earlier.findLast(p=>p.key===key);
    const history=earlier.filter(p=>p===first||!same(p,row));
    const saved=history.filter(p=>p.key===key);
    if(previous&&!saved.some(p=>same(p,previous))){
        if(saved.length===maxEarlier)history.splice(history.indexOf(saved.at(-2)),1);
        history.unshift(previous);
    }
    return {...paper,projects:[row,...projects.filter(p=>p.key!==key)],...(history.length?{earlier:history}:{})};
}

export function pagesFor(home,key){
    const current=home.phase==='answerDesk'?home.projects.find(p=>p.key===key):home.previous;
    return current?[current,...(home.earlier||[]).filter(p=>p.key===key)]:[];
}

// On a familiar day, give an unplayed consequence priority. If the last
// encounter here was already that consequence, let the pair try the other
// original choice before offering it again. Prefer the visitor's own past.
export function earlierStory(projects,earlier,weather,key){
    const today=p=>p.scene===weather;
    const history=[...projects,...earlier].filter(today);
    const original=history.filter(keepsakeOf);
    const fresh=original.filter(p=>!history.some(r=>r.echo===keepsakeOf(p)));
    const candidates=fresh.length?fresh:history[0]?.echo?[]:original;
    const source=candidates.find(p=>p.key===key)||candidates[0];
    return source?{echo:keepsakeOf(source),from:source.key}:{};
}

const cap=x=>x[0].toUpperCase()+x.slice(1);
export const keepsakeLine=(echo,end)=>'k'+cap(echo)+end;
// The old page can remind us of a decision, but the new discovery is
// still sealed until the two partners actually go looking for it.
export function askAboutPage(s,i){
    const echo=keepsakeOf(s.previous);
    if(!s.page||!echo)return;
    const line=end=>keepsakeLine(echo,end);
    const heard=s.speaker===1-i?s.sent:null;
    if(heard==='kWhy')return [line('A'),line('B')];
    if(heard===line('Then'))return ['kWhy','wRemember'];
    if(heard==='kWhat'||heard===line('Ask'))return [line('Then'),'wRemember'];
    if(heard===line('A')||heard===line('B'))return ['wRemember','hCall'];
    return [i===s.finder?line('Ask'):'kWhat','wRemember'];
}
export function reminisce(s,i){
    const line=end=>keepsakeLine(s.echo,end);
    const heard=s.speaker===1-i?s.sent:null;
    // Asking to see a clue never turns it over for the other seat.
    if(!s.seenThen){
        if(!s.seenNow)return ['kWhat','kShow'];
        if(heard===line('Now'))return ['kShow','kWhat'];
        return i===s.finder?['kWhat','kShow']:[line('Now'),'kWhat'];
    }
    if(heard==='kWhy')return [line('A'),line('B')];
    if(heard===line('Then'))return ['kWhy',s.seenNow?line('Now'):'kShow'];
    if(heard===line('Ask')||heard==='kWhat')return [line('Then'),'kShow'];
    if(heard===line('A')||heard===line('B'))return [s.seenNow?line('Now'):'kShow','kAgain'];
    if(heard===line('Now'))return ['kShow','kAgain'];
    if(heard==='kShow')return s.seenNow?[line('Now'),line('Then')]:[line('Then'),'kWhat'];
    if(heard==='kAgain')return ['hTogether','hInstead'];
    if(!s.project.power&&!s.project.target){
        return i===s.finder?[line('Ask'),'kWhat']:[s.seenNow?line('Now'):'kWhat',line('Ask')];
    }
}
