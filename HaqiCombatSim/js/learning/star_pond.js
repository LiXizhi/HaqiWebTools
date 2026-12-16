import {startPond,hopPond,pondRound,pondAnswer,finishPond} from '../star_pond_core.js';
import {wordTreeKey} from '../word_lexicon_core.js';
import {recordWordPractice} from './language_course.js';
import {languageTreeStore,watchTreeText} from './language_tree_capture.js';
import {cancelBrowserSpeech} from './browser_speech.js';
import {createPondView} from './view_star_pond.js';

export function openStarPond({page,assets,resources,language,native,context,valid,back,close,listen,toast,sound},visitor,companion) {
    const {pond}=resources.data;
    let run,trip,timer,busy=false,closed=false,unwatch;
    const current=()=>!closed && valid();
    const ready=()=>current() && !busy && pondRound(run).phase!=='won';
    const won=()=>current() && !busy && pondRound(run).phase==='won';
    const key=context?.key && wordTreeKey(context.key,language);
    const view=createPondView(page,{assets,visitor,language,native,resources},{
        close,back,
        again(){if (won()) begin();},
        follow:companion && (()=>{
            if (!won()) return;
            close();
            companion.start({visitor,language,native,pond});
        }),
        listen() {
            if (!ready()) return;
            const {target,phase}=pondRound(run);
            listen(phase==='jump'?pond[target][language][1]:pond.ask[language]);
        },
        hint(){
            if (!ready()) return;
            run={...run,help:true};
            view.hint(run);
        },
        hop(id,source) {
            if (!ready() || source!==pondRound(run).phase) return;
            choose(id,false);
        },
        submit(text) {
            if (!ready()) return;
            const id=pondAnswer(pond,run,language,text);
            if (id) choose(id,true);
        },
    });
    function begin() {
        trip=crypto.randomUUID();
        run=startPond(parseInt(trip.slice(0,8),16));
        view.begin();
        show();
    }
    function show() {
        const {target,phase}=pondRound(run);
        const prompt=view.round(run);
        const phrase=locale=>phase==='jump'?pond[target][locale][1]:pond.ask[locale];
        unwatch=watchTreeText(prompt,{source:'star-pond',label:'荷叶指路',text:phrase(language),zh:phrase('zh'),locale:language});
    }
    function choose(id,typed) {
        const prev=run;
        run=hopPond(run,id,typed);
        if (run===prev) return;
        cancelBrowserSpeech();
        if (run.step===prev.step) {view.retry(run,id);return;}
        busy=true;
        unwatch?.();
        const receipt=trip,done=pondRound(run).phase==='won';
        const word=pond[id][language][0];
        sound.play('petJoin');
        if (key) void recordWordPractice({
            words:[word],language,source:'star-pond',id:'pond:'+receipt+':'+prev.step,
            input:typed?'text':'read',attempts:prev.mistakes+1,assisted:!prev.step || prev.help || prev.mistakes>0,
        },()=>current() && receipt===trip).catch(()=>{
            if(current() && receipt===trip) toast('这次练习未能保存，仍可继续。');
        });
        const answer=view.hop(run,id);
        unwatch=watchTreeText(answer,{source:'star-pond',label:'荷叶指路',text:pond[id][language][1],zh:pond[id].zh[1],locale:language});
        if (done && key) {
            const completed=run;
            void languageTreeStore.update(key,state=>{
                if (current() && receipt===trip) finishPond(state,completed,receipt);
            }).then(result=>{
                if (current() && receipt===trip && !result.persisted) toast('本局记录只保留到关闭页面。');
            });
        }
        timer=setTimeout(()=>{
            if (!current() || receipt!==trip) return;
            busy=false;
            unwatch?.();
            if (done) view.finish(run);
            else show();
        },1130);
    }
    begin();
    return {dispose(){closed=true;clearTimeout(timer);unwatch?.();view.dispose();cancelBrowserSpeech();}};
}
