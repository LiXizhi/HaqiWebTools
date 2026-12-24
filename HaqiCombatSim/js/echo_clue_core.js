// Two independent observations intersect in exactly one of four cards.
// Store only the last *opened* card for each visitor. Guesses and unopened
// cases stay in the current scene.
import {createRng} from './rng_core.js';

export const animals=['snail','moth','frog','seal','bird','hedgehog'];
const marks=['star','moon','heart'],counts=[1,2,3];
export const tools=['tape','ribbon','parcel'],objects=['boat','kite','bell'];
const cap=k=>k[0].toUpperCase()+k.slice(1);
export function readClueBook(raw){
    const rows=[];
    if(Array.isArray(raw))for(const row of raw.slice(0,animals.length)){
        const {key,mark,beats,tool,object,finder}=row||{};
        if(animals.includes(key)&&!rows.some(r=>r.key===key)&&marks.includes(mark)&&counts.includes(beats)&&
            tools.includes(tool)&&objects.includes(object)&&[0,1].includes(finder))rows.push({key,mark,beats,tool,object,finder});
    }
    return rows;
}
export function rememberCase(book,s){
    const {mark,beats,tool,object}=s.puzzle;
    const entry={key:s.secret.key,finder:s.finder,mark,beats,tool,object};
    return [entry,...readClueBook(book).filter(r=>r.key!==entry.key)];
}
const pairs=(xs,ys)=>xs.flatMap(x=>ys.map(y=>[x,y]));
// Draw the whole rectangle before choosing the answer. An old card must
// not disqualify one decoy and turn a single observation into a giveaway.
function boards(xs,ys){
    return pairs(xs,ys).map(([x,y])=>pairs(xs.filter(k=>k!==x),ys.filter(k=>k!==y)));
}
export function makePuzzle(key,book,seed){
    const rng=createRng(seed^0x9f148f23),old=book.find(r=>r.key===key);
    // Vary both the invitation and the response after two similar visits.
    // Remove an entire row or column, including decoys, so history never
    // singles out a winning card. The last two visitors are always distinct.
    const [last,prior]=book;
    const restTool=prior&&prior.tool===last.tool?last.tool:null;
    const restObject=prior&&!restTool&&prior.object===last.object?last.object:null;
    const grids=boards(tools,objects).filter(rows=>rows.every(([x,y])=>
        x!==restTool&&y!==restObject&&![old,last].some(r=>x===r?.tool&&y===r.object)));
    const reasons=rng.shuffle(rng.pick(grids)).map(([tool,object])=>({tool,object}));
    const {tool,object}=rng.pick(reasons);
    const cards=rng.shuffle(boards(marks,counts));
    const visitors=[key,...rng.shuffle(animals.filter(k=>k!==key&&k!==book[0]?.key)).slice(0,3)];
    function assign(rows,i){
        if(i===visitors.length)return [];
        const name=visitors[i],last=book.find(r=>r.key===name);
        for(const card of rows){
            const [mark,beats]=card;
            if(mark===last?.mark&&beats===last.beats)continue;
            const rest=assign(rows.filter(r=>r!==card),i+1);
            if(rest)return [{key:name,mark,beats},...rest];
        }
    }
    // Each visitor excludes at most one cell. If all four exclude the
    // same cell, another rectangle omits that cell entirely.
    for(const rows of cards){
        const matches=assign(rng.shuffle(rows),0);
        if(matches){
            const {mark,beats}=matches[0];
            return {mark,beats,tool,object,suspects:rng.shuffle(matches),reasons};
        }
    }
}
export const purposeId=r=>r.tool+'-'+r.object;
export const purposeLine=r=>'c'+cap(r.tool)+cap(r.object);
export const helpingLine=p=>({tape:'cMend',ribbon:'cDecorate',parcel:'pMe'})[p.tool];
export const helpedLine=p=>({tape:'cDone',ribbon:'cPretty',parcel:'cThanks'})[p.tool];
export function clueLines(s,i){
    const finder=i===s.finder,p=s.puzzle,who=s.phase==='answerWho';
    if(s.mismatch)return finder===['mark','tool'].includes(s.mismatch)?['cWrong','cAgain']:['cCheck','cAgain'];
    if(s.solved)return s.purpose?(finder?['cMatch','cWhy']:['cMatch','dShow']):(finder?['cWhy','dWho']:['dShow','cCheck']);
    const ask=who?(finder?'cCount':'cMark'):(finder?'cFor':'cCarrying');
    const reply=who?(finder?'c'+cap(p.mark):['','cOne','cTwo','cThree'][p.beats]):
        finder?'c'+cap(p.tool):p.object==='kite'?'pFoundKite':'c'+cap(p.object);
    return [ask,s.inspected[i]?reply:who?'cWho':'cWhy'];
}
export function clueActions(s,i){
    const finder=i===s.finder,who=s.phase==='answerWho';
    if(s.solved)return finder?['unveil']:['backEnding'];
    const inspect=who?(finder?'seeMark':'countRipples'):(finder?'lookTool':'lookObject');
    if(!s.inspected.every(Boolean))return [...(s.inspected[i]?[]:[inspect]),...(finder===who?['backEnding']:[])];
    if(finder!==who)return who?s.puzzle.suspects.map(r=>'predict-'+r.key):s.puzzle.reasons.map(r=>'purpose-'+purposeId(r));
    const choice=who?s.prediction:s.purpose;
    return [...(choice&&!s.mismatch?[who?'checkWho':'checkWhy']:[]),who?'skipWho':'skipWhy','backEnding'];
}
export const firstClues=()=>({phase:'answerWho',inspected:[false,false]});
export function chooseClue(s,i,id){
    if(['seeMark','countRipples','lookTool','lookObject'].includes(id))return {inspected:s.inspected.map((v,j)=>i===j||v)};
    if(id.startsWith('predict-'))return {prediction:id.slice(8),mismatch:null};
    if(id.startsWith('purpose-'))return {purpose:id.slice(8),mismatch:null};
    const p=s.puzzle;
    if(id==='checkWho'||id==='skipWho'){
        const r=p.suspects.find(r=>r.key===s.prediction);
        if(id==='checkWho'&&r.key!==s.secret.key)return {mismatch:r.mark!==p.mark?'mark':'beats'};
        return {phase:'answerWhy',inspected:[false,false],prediction:id==='checkWho'?s.prediction:null,mismatch:null};
    }
    if(id==='checkWhy'||id==='skipWhy'){
        const r=p.reasons.find(r=>purposeId(r)===s.purpose);
        if(id==='checkWhy'&&s.purpose!==purposeId(p))return {mismatch:r.tool!==p.tool?'tool':'object'};
        return {solved:true,purpose:id==='checkWhy'?s.purpose:null,mismatch:null};
    }
}
