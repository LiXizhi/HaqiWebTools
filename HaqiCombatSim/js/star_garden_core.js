import {createRng} from './rng_core.js';
import {canonicalWord} from './word_lexicon_core.js';
import {normalizeLearningAnswer} from './learning_language_core.js';
import {trailLine,WISHES} from './star_trail_core.js';

// Dates are local civil days supplied by the UI. Watering is decorative.
// Practice counts always come from the shared WordTree.
export function gardenPlan(data,route,language,state,index,day,seed) {
    const garden=state.starGarden;
    const rows=[];
    for (const trail of data.trails) for (const id of trail.items) {
        const book=state.starTrails?.[trail.id];
        const word=trailLine(data,id,language).word;
        const count=(index && state.words?.[canonicalWord(index,word)]?.practiceCount) || 0;
        const missed=!!book?.review?.includes(id);
        const known=!!book?.stickers?.includes(id) || count>0;
        const last=garden?.watered?.[id];
        const interval=count>=6 ? 7 : count>=2 ? 3 : 1;
        const recent=Number.isInteger(last) && day>=last && day-last<interval;
        const rank=missed && last!==day ? 0 : recent ? 5 : known ? 1 : trail.id===route.id ? 2 : 3;
        rows.push({id,route:trail.id,missed,known,rank,count,last:last??-1});
    }
    // Shuffle before stable sorting so ties vary across voluntary replays.
    const ordered=createRng(seed).shuffle(rows).sort((a,b)=>a.rank-b.rank || a.last-b.last || a.count-b.count);
    return ordered.slice(0,WISHES);
}

export function gardenPuzzle(data,entry,language,seed) {
    const line=trailLine(data,entry.id,language);
    const letters=Array.from(line.word.normalize('NFC'));
    const others=new Set(Object.values(data.items).flatMap(item=>Array.from(item[language][0].normalize('NFC'))));
    for(const ch of letters) others.delete(ch);
    const rng=createRng(seed);
    const count=Math.max(5,Math.min(10,letters.length+2));
    const tiles=rng.shuffle([...letters,...rng.shuffle([...others]).slice(0,count-letters.length)]);
    if (tiles.slice(0,letters.length).join('')===line.word) tiles.unshift(tiles.pop());
    return {entry,language,line,letters,tiles,picked:[],misses:0,help:false,solved:false};
}

export function touchFirefly(puzzle,index,drag=false) {
    if (puzzle.solved || !Number.isInteger(index) || !puzzle.tiles[index] || puzzle.picked.includes(index)) return puzzle;
    if (puzzle.tiles[index]!==puzzle.letters[puzzle.picked.length]) {
        // A drag may pass over other lights while connecting two letters.
        return drag ? puzzle : {...puzzle,misses:puzzle.misses+1};
    }
    const picked=[...puzzle.picked,index];
    return {...puzzle,picked,solved:picked.length===puzzle.letters.length};
}

export function typeGardenWord(puzzle,text) {
    if (puzzle.solved || typeof text!=='string' || !text.trim()) return puzzle;
    const clean=word=>normalizeLearningAnswer(word,puzzle.language);
    return clean(text)===clean(puzzle.line.word) ? {...puzzle,solved:true,typed:true} :
        {...puzzle,misses:puzzle.misses+1};
}

export function gardenVisitor(data,garden,day) {
    const guests=data.garden.visitors;
    const visits=garden?.visits||0;
    const today=garden?.day===day;
    const index=(today ? Math.max(0,visits-1) : visits)%guests.length;
    return {id:guests[index],today,found:Math.min(guests.length,visits),visits};
}

// Save one whole round. Retrying a receipt or visiting twice on the same
// day never awards another guest. Skipping a day never removes one.
export function finishGarden(state,rounds,day,id) {
    if (rounds.length!==WISHES || !rounds.every(p=>p.solved)
        || new Set(rounds.map(p=>p.entry.id)).size!==WISHES || state.starGarden?.id===id) return false;
    const garden=state.starGarden??={};
    if (garden.day!==day) garden.visits=(garden.visits||0)+1;
    garden.day=day;
    garden.id=id;
    garden.trips=(garden.trips||0)+1;
    garden.watered??={};
    const album=state.starTrails??={};
    for (const puzzle of rounds) {
        const entry=puzzle.entry;
        const book=album[entry.route]??={};
        garden.watered[entry.id]=day;
        book.stickers=[...new Set([...(book.stickers||[]),entry.id])];
        book.review=(book.review||[]).filter(item=>item!==entry.id);
        if (puzzle.misses || puzzle.help) book.review.push(entry.id);
    }
    return true;
}

export function fireflyLayout(count) {
    return Array.from({length:count},(_,i)=>{
        const angle=i*2*Math.PI/count-Math.PI/2;
        return {x:50+39*Math.cos(angle),y:50+39*Math.sin(angle)};
    });
}
