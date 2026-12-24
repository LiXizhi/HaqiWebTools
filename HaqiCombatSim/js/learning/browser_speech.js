import {acquireAudioActivity} from '../audio/audio_activity.js';
let active = null;
export function cancelBrowserSpeech() {
    // Invalidate the old error callback before cancel() can dispatch it.
    active?.();
    globalThis.speechSynthesis?.cancel();
}
export function speakBrowserText(text, lang, {signal, volume, onError} = {}) {
    if (signal?.aborted || !globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) return false;
    cancelBrowserSpeech();
    let utterance;
    try {
        utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = .9;
        if (Number.isFinite(volume)) utterance.volume = Math.max(0, Math.min(volume, 1));
    } catch { return false; }
    const release = acquireAudioActivity();
    function finish() {
        if (active !== finish) return false;
        active = null;
        signal?.removeEventListener('abort', cancelBrowserSpeech);
        release();
        return true;
    }
    active = finish;
    signal?.addEventListener('abort', cancelBrowserSpeech, {once:true});
    utterance.onend = finish;
    utterance.onerror = event => { if (finish()) onError?.(event); };
    try { globalThis.speechSynthesis.speak(utterance); return true; }
    catch { finish(); return false; }
}
globalThis.document?.addEventListener?.('visibilitychange',()=>{if(document.hidden)cancelBrowserSpeech();});
globalThis.addEventListener?.('pagehide',cancelBrowserSpeech);
