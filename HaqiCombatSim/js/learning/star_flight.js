import {finishFlight, startFlight, steerFlight, stepFlight} from '../star_flight_core.js';
import {trailLine} from '../star_trail_core.js';
import {wordTreeKey} from '../word_lexicon_core.js';
import {languageTreeStore, watchTreeText} from './language_tree_capture.js';
import {recordWordPractice} from './language_course.js';
import {cancelBrowserSpeech} from './browser_speech.js';
import {createFlightView} from './view_star_flight.js';

export function openStarFlight({page,assets,save,resources,trail,album,scores,language,native,context,valid,back,close,listen,toast,sound}) {
    const line=(id,lang=language)=>trailLine(resources.data,id,lang);
    const best=duo=>scores[trail.id]?.[duo?'duo':'solo']?.best || 0;
    let closed=false, run, paused=false, frame, last, receipt, stopWatching;
    const current=()=>!closed && valid();
    const view=createFlightView(page,{assets,save,resources,trail,line,native,language,best},{
        start,back,close,pause,listenWord:listen,
        steer:(i,lane)=>{if(canFly()) steerFlight(run,i,lane);},
        listen() {
            if (!canFly()) return;
            run.assisted=true;
            listen(line(run.target).request);
        },
        hint() {
            if (!canFly()) return;
            run.assisted=true;
            view.hint(run);
        },
    });
    function canFly() {return current() && run?.phase==='fall' && !paused;}
    function start(duo) {
        cancelAnimationFrame(frame);
        cancelBrowserSpeech();
        receipt=crypto.randomUUID();
        run=startFlight(trail,parseInt(receipt.slice(0,8),16),duo,album[trail.id]);
        paused=false;
        last=null;
        view.start(run);
        wave();
        frame=requestAnimationFrame(tick);
    }
    function watch(node,text,zh) {
        stopWatching?.();
        stopWatching=watchTreeText(node,{source:'star-flight',label:'星光飞毯',text,zh,locale:language});
    }
    function wave() {
        cancelBrowserSpeech();
        stopWatching?.();
        view.wave(run);
        const question=view.prompt();
        if (question.textContent===line(run.target).request) watch(question,question.textContent,line(run.target,'zh').request);
    }
    function pause(on) {
        if (!run || run.phase==='won' || closed || paused===on) return;
        paused=on;
        cancelAnimationFrame(frame);
        cancelBrowserSpeech();
        view.pause(paused);
        if (!paused) {last=null;frame=requestAnimationFrame(tick);}
    }
    function hidden() { if (document.hidden) pause(true); }
    function match(event) {
        const answer=line(event.target);
        const reply=view.match(run,event);
        watch(reply,answer.reply,line(event.target,'zh').reply);
        if (!context?.key) return;
        const trip=receipt;
        void recordWordPractice({
            language,words:[answer.word],input:'read',source:'star-flight',id:'flight:'+trip+':'+event.step,
            assisted:event.assisted,attempts:event.attempts,
        },()=>current() && trip===receipt).catch(()=>{
            if(current() && trip===receipt) toast('这次阅读未能保存，仍可继续飞行。');
        });
    }
    function complete() {
        const previous=best(run.duo);
        const finished=run, trip=receipt;
        finishFlight({starTrails:album,starFlights:scores},finished,trip);
        view.victory(finished,finished.score>previous);
        if (context?.key) void languageTreeStore.update(wordTreeKey(context.key,language),state=>{
            if(current() && trip===receipt) finishFlight(state,finished,trip);
        }).then(result=>{
            if(current() && trip===receipt && !result.persisted) toast('本次飞行记录只保留到关闭页面。');
        });
    }
    function tick(now) {
        if (!current() || paused || !run) return;
        if (document.hidden) {pause(true);return;}
        const dt=last===null?0:(now-last)/1000;
        last=now;
        for(const event of stepFlight(run,dt)) {
            if (event.type==='won') {complete();return;}
            if (event.type==='match') {sound.play('petJoin');match(event);}
            else if (event.type==='wave') wave();
            else view.effect(run,event);
        }
        view.place(run);
        frame=requestAnimationFrame(tick);
    }
    document.addEventListener('visibilitychange',hidden);
    view.intro();
    return {dispose(){
        closed=true;
        stopWatching?.();
        document.removeEventListener('visibilitychange',hidden);
        cancelAnimationFrame(frame);
        view.dispose();
    }};
}
