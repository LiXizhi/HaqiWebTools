import {parseDialogueJson,dialogueReplyPreview} from '../dialogue_json_core.js';
import {selectDialogueVoice} from '../dialogue_speaker_core.js';
import {cancelBrowserSpeech} from '../learning/browser_speech.js';
import {acquireAudioActivity} from './audio_activity.js';
import {captureLearningReportKey,reportSpeakingPractice} from '../learning/learning_report.js';
// Keepwork IO only. Microphone audio/transcripts are not persisted; completed TTS may be cached.
import {loadKeepwork} from '../adventure_cloud.js';
import {cachedLearningAudio,rememberLearningAudio} from './learning_audio_cache.js';

function deadline(promise, ms, signal) {
    return new Promise((resolve,reject)=>{
        const end=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);};
        const abort=()=>{end();reject(Error('对话已结束'));};
        const timer=setTimeout(()=>{end();reject(Error('语音服务超时，请重试'));},ms);
        if(signal?.aborted){abort();return;}
        signal?.addEventListener('abort',abort,{once:true});
        Promise.resolve(promise).then(v=>{end();resolve(v);},e=>{end();reject(e);});
    });
}
async function sdkReady(signal) {
    const sdk=await deadline(loadKeepwork(),20000,signal);
    await deadline(sdk.loadAIChat(),25000,signal);
    if(signal?.aborted)throw Error('对话已结束');
    return sdk;
}
export function pcm16(samples, sampleRate) {
    const ratio=sampleRate/16000,out=new Int16Array(Math.floor(samples.length/ratio));
    for(let i=0;i<out.length;i++){
        const value=Math.max(-1,Math.min(1,samples[Math.min(samples.length-1,Math.floor(i*ratio))]));
        out[i]=Math.round(value*(value<0?32768:32767));
    }
    return out;
}
export async function loadLearningOptions(signal=new AbortController().signal) {
    const sdk=await sdkReady(signal);
    return {models:sdk.aiGenerators?.getModels?.('chat')||[],voices:sdk.speech?.getSupportedVoices?.()||[]};
}
async function requestMicrophone() {
    try {
        return await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false});
    } catch (error) {
        if (['NotAllowedError','SecurityError','PermissionDeniedError'].includes(error?.name)) {
            throw Error('无法使用麦克风，请检查浏览器权限后重试。');
        }
        throw Error('麦克风暂时不可用，请检查设备后重试。');
    }
}
export function createLearningVoice({load=sdkReady,getSettings=()=>({}),asrFinishTimeoutMs=8000,cleanupTimeoutMs=1000}={}) {
    let current=null,playback=null,epoch=0,cleanup=Promise.resolve(),playbackCleanup=Promise.resolve(),sessionRtc=null,sessionToken=null;
    const sessions=new Map();
    function reusableSession(sdk,config){
        if(sessionRtc!==sdk.speechRTC||sessionToken!==sdk.token){sessions.clear();sessionRtc=sdk.speechRTC;sessionToken=sdk.token;}
        const key=JSON.stringify(config);
        if(!sessions.has(key))sessions.set(key,sdk.speechRTC.createSession(config));
        return sessions.get(key);
    }
    function forgetSession(stream){
        for(const [key,value] of sessions)if(value===stream)sessions.delete(key);
    }
    function dispose(old){
        if(!old)return cleanup;
        if(old.disposal)return old.disposal;
        if(current===old)current=null;
        old.releaseAudio?.();old.unlink?.();old.abort.abort();
        old.media?.getTracks().forEach(t=>t.stop());
        old.processor?.disconnect();old.source?.disconnect();
        old.stream?.off?.('asr',old.onAsr);old.stream?.off?.('asrError',old.onError);
        old.disposal=cleanup=(async()=>{
            // A stuck SDK finish/start must not trap cancel(), the timeout UI,
            // or the next recording. Retire that session before allowing retry.
            let retired=!!old.failed;
            const finish=async()=>{
                await old.startTask;
                if(retired)return;
                if(old.started&&!old.finishing)old.finishing=old.stream.finishASR();
                await old.finishing;
            };
            try{
                await deadline(Promise.all([
                    Promise.resolve().then(()=>old.context?.close()),
                    retired?Promise.resolve():finish(),
                ]),cleanupTimeoutMs);
            }catch{retired=true;}
            if(retired)forgetSession(old.stream);
            try{await deadline(Promise.resolve().then(()=>old.stream?.stop({finish:false,closeConnection:retired})),cleanupTimeoutMs);}
            catch{forgetSession(old.stream);}
        })();
        return old.disposal;
    }
    async function cancel(){
        epoch++;
        const playing=playback;playback=null;
        if(playing)playbackCleanup=Promise.resolve(playing.stop());
        await dispose(current);await playbackCleanup;
        cancelBrowserSpeech();
    }
    return {
        cancel,
        async start(signal,{onPartial,onAudio}={}){
            await cancel();
            if(signal.aborted)throw Error('对话已结束');
            const Context=globalThis.AudioContext || globalThis.webkitAudioContext;
            if (typeof globalThis.navigator?.mediaDevices?.getUserMedia !== 'function' || !Context) {
                throw Error('麦克风暂时不可用，请检查设备后重试。');
            }
            const state={reportKey:captureLearningReportKey(),abort:new AbortController(),text:'',error:null,onAudio,chunks:[],samples:0,releaseAudio:acquireAudioActivity()};current=state;
            const abort=()=>void dispose(state);
            state.unlink=()=>signal.removeEventListener('abort',abort);
            signal.addEventListener('abort',abort,{once:true});
            try{
                const sdk=await load(state.abort.signal);
                if(state.abort.signal.aborted||current!==state)throw Error('对话已结束');
                const speech=sdk.speechRTC;
                if(!speech?.createSession)throw Error('当前Keepwork版本尚未提供语音识别');
                const stream=state.stream=reusableSession(sdk,{asrSampleRate:16000});
                if(typeof stream.startASR!=='function')throw Error('当前Keepwork版本尚未提供语音识别');
                state.onAsr=m=>{if(current===state&&!state.abort.signal.aborted&&typeof m.text==='string'){state.text=m.text;onPartial?.(m.text);}};
                state.onError=()=>{if(!state.abort.signal.aborted)state.error=Error('没有识别成功，请重新录音');};
                stream.on('asr',state.onAsr);stream.on('asrError',state.onError);
                state.startTask=stream.startASR().then(()=>{state.started=true;});
                await deadline(state.startTask,20000,state.abort.signal);
                if(state.abort.signal.aborted||current!==state)throw Error('对话已结束');
                const request=requestMicrophone();
                request.then(media=>{if(state.abort.signal.aborted)media.getTracks().forEach(t=>t.stop());}).catch(()=>{});
                state.media=await deadline(request,20000,state.abort.signal);
                state.context=new Context();await deadline(state.context.resume(),10000,state.abort.signal);
                if(state.abort.signal.aborted)throw Error('对话已结束');
                state.source=state.context.createMediaStreamSource(state.media);
                state.processor=state.context.createScriptProcessor(4096,1,1);
                state.processor.onaudioprocess=e=>{
                    if(state.abort.signal.aborted)return;
                    try{const chunk=pcm16(e.inputBuffer.getChannelData(0),state.context.sampleRate);stream.sendAudio(chunk);if(state.onAudio&&state.samples<16000*20){state.chunks.push(chunk);state.samples+=chunk.length;}}catch{state.error=Error('录音连接中断，请重试');}
                };
                state.source.connect(state.processor);state.processor.connect(state.context.destination);
                return true;
            }catch(error){state.failed=true;await dispose(state);throw error;}
            finally{if(current!==state)signal.removeEventListener('abort',abort);}
        },
        async finish(){
            const state=current;if(!state)throw Error('请先录音');
            state.media?.getTracks().forEach(t=>t.stop());state.processor?.disconnect();state.source?.disconnect();
            try{
                state.finishing=state.stream.finishASR();
                await deadline(state.finishing,asrFinishTimeoutMs,state.abort.signal);
                if(state.error)throw state.error;
                if(!state.text.trim())throw Error('没有听清，请重新说一遍');
                if(state.onAudio&&state.samples){
                    const buffer=new ArrayBuffer(44+state.samples*2),v=new DataView(buffer),ascii=(offset,text)=>{for(let i=0;i<text.length;i++)v.setUint8(offset+i,text.charCodeAt(i));};
                    ascii(0,'RIFF');v.setUint32(4,36+state.samples*2,true);ascii(8,'WAVE');ascii(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ascii(36,'data');v.setUint32(40,state.samples*2,true);let offset=44;for(const chunk of state.chunks)for(const sample of chunk){v.setInt16(offset,sample,true);offset+=2;}
                    state.onAudio(new Blob([buffer],{type:'audio/wav'}));
                }
                if(current===state&&!state.abort.signal.aborted&&!state.reported){state.reported=true;reportSpeakingPractice(state.reportKey);}
                return state.text.trim().slice(0,2000);
            }catch(error){state.failed=true;throw error;}finally{await dispose(state);}
        },
        async speak(text,locale,signal,character,{playbackRate=1,onPlaying=null}={}){
            if(current)throw Error('请先结束录音');
            await cancel();
            const turn=epoch;
            const sdk=await load(signal);
            if(turn!==epoch||signal.aborted)throw Error('对话已结束');
            if(!sdk.speechRTC?.createSession)throw Error('当前Keepwork版本尚未提供朗读');
            // HelloLearner/js/speech.js: synthesize MP3 without autoPlay, then
            // await actual playback. Finishing synthesis is not finishing speech.
            sdk.speech?.resumeSharedAudioEngine?.();
            const savedVoice=getSettings().voiceType;
            const speaker=character||{sex:savedVoice?.includes('_female_')?'female':'male'};
            const voiceType=character||/^(?:ko|ja)(?:[-_]|$)/i.test(locale)?selectDialogueVoice(speaker,sdk.speech?.getSupportedVoices?.(),locale):savedVoice;
            const config={audioFormat:'mp3',autoPlay:false,enableSubtitle:false,speechRate:-8,...(voiceType?{voiceType}:{})};
            const key=JSON.stringify([text,locale,config]);
            let stream=null,audio=null,finishPlayback=null,release=null;
            const request=new AbortController(),releaseAudio=acquireAudioActivity();
            let stopTask;
            const stop=()=>{if(stopTask)return stopTask;releaseAudio();request.abort();audio?.pause();finishPlayback?.();return stopTask=(async()=>{
                let retired=false;
                try{await deadline(Promise.resolve().then(()=>stream?.cancel?.()),cleanupTimeoutMs);}catch{retired=true;forgetSession(stream);}
                try{await deadline(Promise.resolve().then(()=>stream?.stop({finish:false,closeConnection:retired})),cleanupTimeoutMs);}catch{forgetSession(stream);}
            })();};
            signal.addEventListener('abort',stop,{once:true});
            const active={stop};playback=active;
            try{
                let result;
                // The SDK cached helper closes its transport on a cache miss.
                // Keep our audio cache, and retain SDK sessions so its 60s idle timer owns sockets.
                {
                    const cached=cachedLearningAudio(key);
                    if(cached){const audioUrl=URL.createObjectURL(cached);result={audioUrl};release=()=>URL.revokeObjectURL(audioUrl);}
                    else{
                        stream=reusableSession(sdk,config);
                        result=await deadline(stream.synthesize(text,{close:true,closeConnection:false}),30000,signal);
                        if(result?.audioUrl?.startsWith('blob:'))release=()=>URL.revokeObjectURL(result.audioUrl);
                        if(turn===epoch&&!signal.aborted&&result?.audioUrl){
                            try{const blob=await deadline(fetch(result.audioUrl,{signal:request.signal}).then(r=>r.blob()),3000,signal);if(turn===epoch&&!signal.aborted)rememberLearningAudio(key,blob);}catch{/* Playback still works when copying to cache fails. */}
                        }
                    }
                }
                if(turn!==epoch||signal.aborted)throw Error('对话已结束');
                if(!result?.audioUrl)throw Error('朗读服务没有返回音频，请重试');
                audio=new Audio(result.audioUrl);
                // A listening aid applied to playback, so both speeds reuse the
                // same synthesized audio and existing callers keep their speed.
                audio.playbackRate=playbackRate===0.8?0.8:1;
                audio.preservesPitch=true;
                await deadline(new Promise((resolve,reject)=>{
                    let started=false,ended=false;
                    finishPlayback=resolve;audio.onended=()=>{ended=true;resolve();};
                    audio.onplaying=()=>{if(!started&&!ended&&turn===epoch&&!signal.aborted&&!request.signal.aborted){started=true;onPlaying?.();}};
                    audio.onerror=()=>reject(Error('朗读播放失败，请重试'));
                    audio.play().catch(reject);
                }),60000,signal);
            }finally{await stop();release?.();signal.removeEventListener('abort',stop);if(playback===active)playback=null;}
        },
        async judge(messages,signal,{maxTokens=800,rawText=false,onReply=null}={}){
            let sdk;try{sdk=await load(signal);if(!sdk.token)throw Error('使用AI服务需要先登录Keepwork');}catch(error){error.requestUncertain=false;throw error;}
            let received=false;
            const abortController=new AbortController(),abort=()=>abortController.abort();
            signal.addEventListener('abort',abort,{once:true});
            try{
                const model=getSettings().model||'keepwork-flash';
                const result=await deadline(sdk.aiChat.chat({messages,...(model?{model}:{}),stream:!!onReply,...(onReply?{onMessage:text=>{if(!signal.aborted&&!abortController.signal.aborted)onReply(dialogueReplyPreview(text));}}:{}),tools:[],enableTools:[],needMqttTools:false,needPersonalTools:false,reasoning:false,maxTokens,abortController}),45000,signal);
                received=true;
                const text=typeof result==='string'?result:result?.choices?.[0]?.message?.content||result?.result;
                if(typeof text!=='string')throw Error('对话服务未返回有效内容');
                return rawText?text:parseDialogueJson(text);
            }catch(error){error.requestUncertain=!received&&![400,401,403,429].includes(Number(error.status));throw error;}finally{abort();signal.removeEventListener('abort',abort);}
        },
    };
}
