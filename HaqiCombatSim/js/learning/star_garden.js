import {wordTreeKey} from '../word_lexicon_core.js';
import {trailLine,WISHES} from '../star_trail_core.js';
import {finishGarden,gardenPlan,gardenPuzzle,gardenVisitor,touchFirefly,typeGardenWord} from '../star_garden_core.js';
import {cancelBrowserSpeech} from './browser_speech.js';
import {recordWordPractice} from './language_course.js';
import {languageTreeStore,watchTreeText} from './language_tree_capture.js';
import {loadWordLexicon} from './word_lexicon.js';
import {createGardenView} from './view_star_garden.js';

function localDay() {
    const now=new Date();
    return Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
}

export function openStarGarden({page,assets,resources,trail,album,language,native,context,valid,back,close,listen,toast,sound,pond}) {
    const {data}=resources;
    const line=(id,locale=language)=>trailLine(data,id,locale);
    const key=context?.key && wordTreeKey(context.key,language);
    let state={starTrails:album},closed=false,receipt,day,plan,rounds,puzzle,timer,unwatch,seed;
    const current=()=>!closed && valid();
    const accepting=()=>current() && puzzle && !puzzle.solved;
    const view=createGardenView(page,{assets,resources,language,native,line},{
        close,back,begin,listen,
        pond() {
            if (!current() || !pond) return;
            const guest=gardenVisitor(data,state.starGarden,day);
            if (guest.today) pond(guest.id);
        },
        hear() {
            if (!accepting()) return;
            puzzle={...puzzle,heard:true};
            listen(puzzle.line.request);
        },
        help() {
            if (!accepting()) return;
            puzzle={...puzzle,help:true};
            view.update(puzzle);
        },
        touch(index,drag) {if (accepting()) change(touchFirefly(puzzle,index,drag),index);},
        submit(text) {if (accepting()) change(typeGardenWord(puzzle,text));},
    });

    async function begin() {
        const trip=receipt=crypto.randomUUID();
        cancelBrowserSpeech();
        unwatch?.();
        clearTimeout(timer);
        puzzle=null;
        view.loading();
        day=localDay();
        seed=parseInt(trip.slice(0,8),16);
        const [learner,index]=await Promise.all([
            key && languageTreeStore.read(key),loadWordLexicon(language).catch(()=>null),
        ]);
        if (!current() || trip!==receipt) return;
        if (learner) state=learner.state;
        // Local-only stickers may also exist when persistent storage is unavailable.
        state.starTrails={...album,...state.starTrails};
        plan=gardenPlan(data,trail,language,state,index,day,seed);
        rounds=[];
        view.start(gardenVisitor(data,state.starGarden,day));
        next();
    }

    function next() {
        if (!current()) return;
        unwatch?.();
        puzzle=gardenPuzzle(data,plan[rounds.length],language,seed+rounds.length*11);
        puzzle.demo=!rounds.length && !puzzle.entry.known && !puzzle.entry.missed;
        view.round(puzzle,rounds.length);
    }

    function change(after,index) {
        if (after===puzzle) return;
        const missed=after.misses>puzzle.misses;
        puzzle=after;
        if (puzzle.misses>=2) puzzle={...puzzle,help:true};
        view.update(puzzle,missed,index);
        if (!puzzle.solved) return;
        cancelBrowserSpeech();
        const step=rounds.length,trip=receipt;
        rounds.push(puzzle);
        sound.play('petJoin');
        const answer=view.bloom(puzzle,step);
        unwatch=watchTreeText(answer,{source:'star-garden',label:'萤火花园',locale:language,
            text:puzzle.line.reply,zh:line(puzzle.entry.id,'zh').reply});
        if (key) void recordWordPractice({
            words:[puzzle.line.word],id:'garden:'+trip+':'+step,language,source:'star-garden',
            input:puzzle.typed?'text':'read',assisted:puzzle.demo || puzzle.help || !!puzzle.heard || puzzle.picked.length>0 || puzzle.misses>0,
            attempts:puzzle.misses+1,
        },()=>current() && trip===receipt).catch(()=>{
            if(current() && trip===receipt) toast('这次练习未能保存，仍可继续。');
        });
        const done=rounds.length===WISHES;
        if (done) {
            const completed=rounds,date=day;
            finishGarden(state,completed,date,trip);
            Object.assign(album,state.starTrails);
            if (key) void languageTreeStore.update(key,learner=>{
                if (current() && trip===receipt) finishGarden(learner,completed,date,trip);
            }).then(result=>{
                if (current() && trip===receipt && !result.persisted) toast('本次花园记录只保留到关闭页面。');
            });
        }
        timer=setTimeout(()=>{
            if (!current() || trip!==receipt) return;
            if (done) view.finish(rounds,gardenVisitor(data,state.starGarden,day));
            else next();
        },1900);
    }
    void begin();
    return {dispose(){closed=true;clearTimeout(timer);unwatch?.();cancelBrowserSpeech();view.dispose();}};
}
