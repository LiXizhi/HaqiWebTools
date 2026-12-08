import {prepareStoryLanguage,storyHasLanguage} from './story_language.js';
import {learningLesson} from '../learning_language_core.js';
import {compareDungeonSpeech} from '../dungeon_speech_core.js';
import {fill} from '../locale_runtime.js';
import {selectStory,storyReward} from '../language_encounter_core.js';
import {createLearningChatView} from './view_learning_chat.js';
import {createLineAttempt,startLineAttempt,finishLineAttempt} from '../adventure_dungeon_language_core.js';
import {learningSessionContext,learningSessionCurrent} from './learning_session_context.js';

export function createStoryChat({practiceOnly=false,allowedZone='camp',onClosed=()=>{},onSpeech=()=>{},onFreeTalk=()=>{},getState,commit,saveSettings=()=>{},openSettings=()=>{},voice,useReward=()=>{},viewFactory=createLearningChatView}){
    let session=null,recordTask=null;
    const view=viewFactory({free:()=>continueFree(),close,start,finish,cancel,hint,chinese,next,help,speak,useReward:()=>{if(!valid(session))return;const reward=session.reward;close();if(reward?.action)useReward(reward.action,reward.guid);},challenge:()=>challenge(),settings:()=>{if(!valid(session))return;close();openSettings();}});
    const valid=s=>!!s&&session===s&&!s.abort.signal.aborted&&getState().stage!=='battle'&&getState().save?.zone===allowedZone&&learningSessionCurrent(s.contextIdentity,getState());
    const paint=()=>{if(valid(session))view.render(session);};
    function close(){const old=session;session=null;clearTimeout(old?.timer);old?.abort.abort();recordTask=null;void voice.cancel();view.close();if(old)onClosed();}
    async function open(profile,story,portrait,options={}){
        close();const current=getState();if(current.stage==='battle'||current.save?.zone!==allowedZone||!current.save?.languageLearning?.enabled)return;
        if(!practiceOnly&&story.mode!=='challenge'&&current.save.languageAdventure?.stories?.[current.save.languageLearning.target]?.[story.id]?.completed){
            const next=selectStory(profile,current.save);
            if(next&&!current.save.languageAdventure?.stories?.[current.save.languageLearning.target]?.[next.id]?.completed)story=next;
            else {onFreeTalk(profile,{learningContinuation:true});return;}
        }
        session={practiceOnly,profile,story,portrait,locale:current.save.languageLearning.target,showChinese:current.save.languageLearning.showChinese!==false,role:current.role,identity:current.identity,abort:new AbortController(),operation:0,index:0,messages:[],proof:[],progressiveHints:!practiceOnly,hintLevel:practiceOnly&&story.mode!=='challenge'?3:0,hintsUsed:practiceOnly&&story.mode!=='challenge',busy:false,recording:false,done:false,phase:'ready',attemptId:crypto.randomUUID(),status:''};
        session.contextIdentity=learningSessionContext(current);session.stage=current.stage;session.sourceStory=story;session.glossLocale=current.save.languageLearning.native||'zh-CN';
        session.reward=practiceOnly?null:storyReward(current.save,current.content,story,Date.now());
        session.memento=current.save.languageAdventure?.stories?.[session.locale]?.[story.id]||null;
        const s=session;
        if(!storyHasLanguage(story,s.locale)){
            s.busy=true;s.phase='preparing';s.hintLevel=0;s.status='正在准备'+learningLesson(s.locale).name+'课程…';paint();
            try{s.story=await prepareStoryLanguage(story,s.locale,voice,s.abort.signal);if(!valid(s))return;story=s.story;s.busy=false;s.phase='ready';s.status='';s.hintLevel=practiceOnly&&story.mode!=='challenge'?3:0;}
            catch(error){if(valid(s)){s.busy=false;s.phase='ready';s.loadError=true;s.status=error.message+'。请点“重试准备课程”。';paint();}return;}
        }
        if(!valid(s))return;
        session.messages.push({role:'npc',text:story.turns[0].question});
        paint();
        if(!options.greeted)void speak(story.turns[0].question[session.locale]);
    }
    function challenge(){const s=session;if(!valid(s)||!s.done||s.busy||s.recording||(s.story.mode||'basic')!=='basic')return;open(s.profile,{...s.story,mode:'challenge'},s.portrait);}

    function continueFree(text=''){const s=session;if(!s||(s.busy&&s.phase!=='judging')||s.loadError||!valid(s))return;return onFreeTalk(s.profile,{learningContinuation:true,initialText:text,lessonMessages:s.messages.map(row=>({...row,role:row.role==='user'?'user':'assistant',text:typeof row.text==='string'?row.text:row.text[s.locale]}))});}
    function next(){const s=session;if(!valid(s)||s.busy||s.recording)return;if(s.loadError){void open(s.profile,s.sourceStory,s.portrait);return;}const stories=s.profile.stories;open(s.profile,stories[(stories.findIndex(x=>x.id===s.story.id)+1)%stories.length],s.portrait);}
    function hint(){if(!valid(session)||session.busy||session.loadError)return;session.hintLevel=session.progressiveHints?(session.hintLevel===0?1:session.hintLevel===1?3:0):(session.hintLevel?0:3);if(session.hintLevel)session.hintsUsed=true;paint();}
    function chinese(){const s=session;if(!s||!valid(s))return;try{const value=!s.showChinese;if(saveSettings({showChinese:value})===false)return;s.showChinese=value;paint();}catch(error){s.status=error.message;paint();}}
    async function readLine(s,text,role='npc'){
        if(!valid(s))return;
        if(s.suspended){s.status='';return;}
        s.phase='speaking';s.status='';paint();
        try{await voice.speak(text,s.locale,s.abort.signal,role==='user'?getState().save:s.profile);if(valid(s))s.status='';}
        catch(error){if(valid(s))s.status=error.message;}
    }
    async function speak(text,role='npc'){const s=session;if(!valid(s)||s.busy||s.recording||s.loadError)return;s.busy=true;await readLine(s,text,role);if(valid(s)){s.busy=false;s.phase='ready';paint();}}
    function suspend(){
        const s=session;if(!s)return;s.suspended=true;
        if(s.recording||s.phase==='connecting')void cancel();
        else if(s.phase==='speaking')void voice.cancel();
    }
    async function start(){
        const s=session;if(!valid(s)||s.busy||s.recording||s.loadError)return;
        const operation=++s.operation;
        s.busy=true;s.phase='connecting';s.release=false;s.cancelled=false;s.status='';paint();
        const task=(async()=>{try{await voice.start(s.abort.signal,{onPartial:text=>{if(!valid(s)||s.cancelled||operation!==s.operation||s.done)return;const turn=s.story.turns[s.index];if(s.practice?.id!==turn.id)s.practice=createLineAttempt(turn,Date.now(),getState().content);s.practice.feedback=compareDungeonSpeech(text,turn.answer[s.locale],s.locale);paint();}});if(!valid(s)||s.cancelled||operation!==s.operation)return;
            s.recording=true;s.busy=false;s.phase='recording';s.status='';s.timer=setTimeout(()=>void finish(),30000);paint();
            if(s.release)await finish();
        }catch(error){if(valid(s)&&operation===s.operation){s.phase='ready';s.busy=false;s.status=error.message;paint();}}})();
        recordTask=task;await task;if(recordTask===task)recordTask=null;
    }
    async function cancel(){const s=session;if(!valid(s)||s.phase==='judging')return;s.operation++;s.cancelled=true;s.release=false;s.busy=true;clearTimeout(s.timer);await voice.cancel();if(valid(s)){s.recording=false;s.busy=false;s.phase='ready';s.status='已取消录音，可重新说。';paint();}}
    async function finish(){
        const s=session;if(!valid(s))return;if(s.phase==='connecting'){s.release=true;return;}
        if(!s.recording||s.busy)return;
        clearTimeout(s.timer);s.recording=false;s.busy=true;s.phase='judging';s.status='';paint();
        try{
            const transcript=await voice.finish();if(!valid(s)||s.cancelled)return;
            if(s.done){continueFree(transcript);return;}await answer(s,transcript,'speech');
        }catch(error){if(valid(s))s.status=error.message+' 请重新回答再试一次。';}
        finally{if(valid(s)){s.busy=false;s.phase='ready';paint();}}
    }
    // Typed and recognized speech share the same validation, advancement and reward path.
    async function answer(s,transcript,input){
        if(!valid(s))return;
        try{
            const turn=s.story.turns[s.index];
            if(s.practice?.id!==turn.id)s.practice=createLineAttempt(turn,Date.now(),getState().content);
            startLineAttempt(s.practice,Date.now());
            const candidates=[turn.answer[s.locale],...(turn.variants?.[s.locale]||[])];
            const expected=candidates.reduce((best,line)=>compareDungeonSpeech(transcript,line,s.locale).accuracy>compareDungeonSpeech(transcript,best,s.locale).accuracy?line:best);
            const passed=finishLineAttempt(s.practice,transcript,expected,s.locale);
            if(!passed){s.status='这句还没接上。可以改一改，或点提示看看。';paint();return;}
            // Attempts update the existing reading prompt; only a passed answer enters history.
            const userMessage={role:'user',text:transcript,label:input==='text'?'文字回答':'语音回答'};s.messages.push(userMessage);
            const outcome={quote:transcript};
            if(transcript.toLowerCase().replace(/[.,!?]/g,'').trim()===turn.answer[s.locale].toLowerCase().replace(/[.,!?]/g,'').trim())userMessage.translation=turn.answer[s.glossLocale];
            userMessage.feedback='答对了';
            if(input==='speech'&&!s.memento?.completed){s.learningReward=onSpeech(practiceOnly?`${s.locale}:${s.story.id}:${turn.id}`:`${s.attemptId}:${turn.id}`)||null;s.learningRewardMessage=s.learningReward?'':'本次未新增学习加成';if(s.learningReward?.key)userMessage.learningReward={...s.learningReward};}
            if(!valid(s))return;
            s.proof.push({turnId:turn.id,quote:outcome.quote,hinted:s.hintLevel>0,input});
            if(s.index+1<s.story.turns.length){s.index++;s.hintLevel=practiceOnly&&s.story.mode!=='challenge'?3:0;if(s.hintLevel)s.hintsUsed=true;s.messages.push({role:'npc',text:s.story.turns[s.index].question});s.status='';}
            else{
                // Persist only after all three current-session answers passed.
                const completion={course:{id:s.story.rewardGroup,tier:'beginner'},mode:s.story.mode||'basic',locale:s.locale,attemptId:s.attemptId,now:Date.now(),score:100,answered:true,spoken:s.proof.every(p=>p.input==='speech'),story:{id:s.story.id,turnIds:s.story.turns.map(t=>t.id),proof:s.proof,hintsUsed:s.hintsUsed}};
                const result=commit(completion);
                if(!result||!Number.isFinite(result.amount))throw new Error('练习结果未能保存，请重试。');
                if(!valid(s))return;
                s.done=true;s.received=result.amount;userMessage.feedback=result.amount?fill('答对了 · +{amount} {currency}',{amount:result.amount,currency:result.currency===100?'奇豆':'仙豆'}).text:(practiceOnly?'答对了 · 时光练习已记录':s.memento?.completed?'答对了 · 已完成的故事不重复领奖':'答对了 · 今日奖励已领完，练习已记录');s.reward=practiceOnly?null:storyReward(getState().save,getState().content,s.story,Date.now(),result.amount);s.memento=getState().save.languageAdventure?.stories?.[s.locale]?.[s.story.id];s.messages.push({role:'npc',text:turn.response});s.status='';
            }
            await readLine(s,s.messages.at(-1).text[s.locale]);
            if(valid(s)&&!s.done)s.practice=null;
        }catch(error){if(valid(s)){s.status=error.message+' 请重新回答再试一次。';if(s.proof.length>s.index)s.proof.pop();if(s.practice?.phase==='awarded')s.practice=null;}}
    }
    async function help(text){
        const s=session;if(!valid(s)||s.busy||s.recording||s.loadError||!text.trim())return;
        if(s.done){return continueFree(text.trim().slice(0,500));}
        s.busy=true;s.phase='judging';
        try{await answer(s,text.trim().slice(0,500),'text');}
        finally{if(valid(s)){s.busy=false;s.phase='ready';paint();}}
    }
    return {open,close,suspend,resume(){if(session)session.suspended=false;},tick(){if(session&&!valid(session))close();},get active(){return !!session;}};
}
