// The same clue as on the page, phrased as a prediction or a request to the
// other seat. Keep the story order aligned with echo-spring-wait.md.
import {waiting} from '../echo_wait_core.js';
import {waitWord} from '../echo_pace_core.js';
import {crossKeys} from '../echo_cross_core.js';
const cloud='M6 15a4 4 0 1 1-1-8 5 5 0 0 1 9 1 4 4 0 0 1 0 8H7M7 18l-1 3m6-3-1 3';
const seed='M8 20V10M8 13Q0 13 2 5Q8 6 8 13M8 10Q9 2 16 3Q16 10 8 10M3 21h11';
const hand='M2 12h5l2 2h4q2 2-1 3l-5 3-5-2ZM8 14H5M5 7h6M8 4v6M16 9a3 3 0 1 1 4 2l-1 2M19 17h.01';
export function waitPhrases(line){
    const rows={};
    crossKeys.forEach((key,k)=>waiting[key].forEach((branch,i)=>branch.forEach((r,n)=>{
        const no=51+8*k+4*i+2*n;
        rows[waitWord(key,i,n)]=line('19-'+no,r.en,r.forecast,r.ja,r.ko,n?seed:cloud);
        rows[waitWord(key,i,n,true)]=line('19-'+(no+1),r.ask,'能帮我'+r.assist+'吗？',r.askJa,r.askKo,hand);
    })));
    return rows;
}
