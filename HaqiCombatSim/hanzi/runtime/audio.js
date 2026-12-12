// A8: Shared WebAudio synthesizer (pentatonic pluck, bell, wind/water/fire noise, stamp) + standard pronunciation playback.
import { clamp, mulberry32 } from './lifecycle.js';

export const NOTE = {
  C3: 130.81, G3: 196.0,
  C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0,
  C5: 523.25, D5: 587.33, E5: 659.26, G5: 783.99, A5: 880.0,
  C6: 1046.5, D6: 1174.66, E6: 1318.51,
};

export const PENTA = [
  NOTE.C4, NOTE.D4, NOTE.E4, NOTE.G4, NOTE.A4,
  NOTE.C5, NOTE.D5, NOTE.E5, NOTE.G5, NOTE.A5, NOTE.C6,
];

// Browser voices cannot reliably choose a reading for an isolated polyphone.
// Give them a short example matching the story's pinyin. Recorded readings and
// complete words already carry their own context.
const HANZI_READING_EXAMPLES = {
  '的de': '我的书', '得dé': '得到', '地dì': '大地', '发fā': '出发',
  '个gè': '个人', '和hé': '和平', '会huì': '学会', '可kě': '可以',
  '了le': '好了', '脉mài': '山脉', '那nà': '那里', '说shuō': '说话',
  '为wèi': '为了', '行xíng': '行走', '要yào': '重要', '有yǒu': '有趣',
  '这zhè': '这里', '着zhe': '看着', '种zhǒng': '种子', '子zǐ': '子女',
  '经jīng': '经线', '么me': '什么', '都dōu': '全都', '同tóng': '相同',
  '当dāng': '应当', '没méi': '没有', '看kàn': '看见', '分fēn': '分开',
  '还hái': '还有', '好hǎo': '美好', '其qí': '其中', '只zhī': '一只鸟',
  '长zhǎng': '长大', '把bǎ': '把手', '与yǔ': '我与你',
  '正zhèng': '正好', '将jiāng': '将来', '间jiān': '中间', '重zhòng': '轻重',
  '并bìng': '并排', '应yīng': '应该', '体tǐ': '身体',
};

export function createSound({ seed = 5309, masterVolume = 0.58, pronunciationBaseUrl = '', win = globalThis } = {}) {
  let ctx = null;
  let master = null, effects = null, ambience = null;
  const enabled = { ambience: true, effects: true };
  function setChannel(name, value) {
    if (name !== 'ambience' && name !== 'effects') return;
    enabled[name] = !!value;
    const node = name === 'ambience' ? ambience : effects;
    if (node) node.gain.setTargetAtTime(value ? 1 : 0, ctx.currentTime, 0.03);
  }
  let noise = null;
  let muted = false;
  let narrationMuted = false;
  let suspended = false;
  let nCursor = 0;
  let activeAudio = null;
  let activeSpeech = null;
  let revision = 0;
  const sources = new Set();
  let rng = mulberry32(seed);

  function init() {
    if (ctx) {
      if (!suspended && ctx.state === 'suspended') void ctx.resume?.().catch?.(() => {});
      return true;
    }
    const AC = win.AudioContext || win.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
    } catch {
      return false;
    }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : masterVolume;
    master.connect(ctx.destination);
    effects = ctx.createGain();
    ambience = ctx.createGain();
    effects.gain.value = +enabled.effects;
    ambience.gain.value = +enabled.ambience;
    effects.connect(master);
    ambience.connect(master);

    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = rng() * 2 - 1;
    noise = buf;
    return true;
  }

  function setMuted(v) {
    muted = !!v;
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : masterVolume, ctx.currentTime, 0.05);
    }
    if (muted) cancelNarration();
  }

  function setNarrationMuted(v) {
    narrationMuted = !!v;
    if (narrationMuted) cancelNarration();
  }

  function setSuspended(v) {
    if (suspended === !!v) return;
    suspended = !!v;
    if (suspended) cancelNarration();
    // Queue both transitions even if the preceding one hasn't settled yet.
    const op = suspended ? ctx?.suspend?.() : ctx?.resume?.();
    void op?.catch?.(() => {});
  }

  function cancelNarration() {
    revision++;
    if (activeAudio) {
      try { activeAudio.pause(); } catch {}
      activeAudio = null;
    }
    if (activeSpeech) {
      activeSpeech = null;
      try { win.speechSynthesis.cancel(); } catch {}
    }
  }

  function track(source) {
    sources.add(source);
    source.onended = () => sources.delete(source);
    return source;
  }

  function reset() {
    cancelNarration();
    for (const source of sources) {
      try { source.stop(); } catch {}
      source.disconnect?.();
    }
    sources.clear();
    nCursor = 0;
    rng = mulberry32(seed);
  }

  function close() {
    reset();
    if (ctx) {
      const c = ctx;
      ctx = null;
      master = effects = ambience = null;
      noise = null;
      void c.close?.().catch?.(() => {});
    }
  }

  function pluck(freq = NOTE.C5, vol = 0.12, dur = 1.7) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    for (const [m, a, tp] of [[1, 1, 'triangle'], [2, 0.34, 'sine'], [3.01, 0.14, 'sine'], [4.98, 0.06, 'sine']]) {
      const o = track(ctx.createOscillator()), g = ctx.createGain();
      o.type = tp;
      o.frequency.value = freq * m;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * a, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / m);
      o.connect(g); g.connect(effects);
      o.start(t); o.stop(t + dur + 0.05);
    }
  }

  function bell(freq = NOTE.C5, vol = 0.09) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    for (const [r, a, d] of [[1, 1, 2.6], [2.01, 0.38, 1.9], [2.98, 0.2, 1.3], [4.2, 0.09, 0.8]]) {
      const o = track(ctx.createOscillator()), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq * r;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * a, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(effects);
      o.start(t); o.stop(t + d + 0.05);
    }
  }

  function filteredNoise({ dur = 0.8, vol = 0.05, freq = 1200, endFreq = null, q = 0.8, output = ambience } = {}) {
    if (!ctx || !noise || muted) return;
    const t = ctx.currentTime;
    const s = track(ctx.createBufferSource());
    s.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(freq, t);
    if (endFreq !== null) bp.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.14, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(output);
    nCursor = (nCursor + 0.29) % 1.2;
    s.start(t, nCursor);
    s.stop(t + dur + 0.06);
  }

  function wind(dur = 1.6, vol = 0.032, freq = 580) {
    filteredNoise({ dur, vol, freq, endFreq: freq * 0.8, q: 0.55 });
  }

  function water(dur = 0.45, vol = 0.05) {
    filteredNoise({ dur, vol, freq: 920, endFreq: 2200, q: 1.8 });
    if (ctx && !muted) {
      const t = ctx.currentTime;
      const o = track(ctx.createOscillator()), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(520, t);
      o.frequency.exponentialRampToValueAtTime(880, t + 0.14);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.9, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(ambience);
      o.start(t); o.stop(t + 0.25);
    }
  }

  function fire(dur = 0.32, vol = 0.045) {
    filteredNoise({ dur, vol, freq: 2400 + rng() * 1400, endFreq: 900, q: 2.6 });
  }

  function stamp() {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const o = track(ctx.createOscillator()), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(62, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g); g.connect(effects);
    o.start(t); o.stop(t + 0.46);
    filteredNoise({ dur: 0.22, vol: 0.05, freq: 900, q: 1.1, output: effects });
  }

  // Standard pronunciation playback: on-demand, fails silently when unavailable or muted.
  async function playRecording(audioSrc, volume, turn) {
    const url = /^https?:|^data:|^blob:|^\//.test(audioSrc)
      ? audioSrc
      : (pronunciationBaseUrl ? `${pronunciationBaseUrl.replace(/\/$/, '')}/${audioSrc}` : audioSrc);
    if (typeof win.Audio !== 'function') {
      return { played: false, reason: 'no-audio-element' };
    }
    try {
      const el = new win.Audio();
      el.preload = 'none';
      el.volume = clamp(volume, 0, 1);
      el.muted = muted;
      el.src = url;
      activeAudio = el;
      el.onended = () => { if (activeAudio === el) activeAudio = null; };
      await el.play();
      if (turn !== revision) return { played: false, reason: 'cancelled' };
      return { played: true, url };
    } catch {
      if (turn === revision) activeAudio = null;
      return { played: false, reason: 'load-or-play-failed' };
    }
  }

  async function narrate(text, { src, pinyin = '', kind = 'word', volume = 0.85 } = {}) {
    if (muted || narrationMuted || suspended) return { played: false, reason: suspended ? 'suspended' : 'muted' };
    const phrase = String(text ?? '').trim();
    if (!src && !phrase) return { played: false, reason: 'missing' };
    cancelNarration();
    const turn = revision;
    if (src) {
      const result = await playRecording(src, volume, turn);
      if (turn !== revision) return { played: false, reason: 'cancelled' };
      if (result.played || !phrase) return result;
    }
    try {
      const synth = win.speechSynthesis;
      if (!synth || !win.SpeechSynthesisUtterance) return { played: false, reason: 'no-speech' };
      const spoken = kind === 'glyph' ? HANZI_READING_EXAMPLES[phrase + pinyin] || phrase : phrase;
      const utterance = new win.SpeechSynthesisUtterance(spoken);
      utterance.lang = 'zh-CN';
      utterance.rate = kind === 'stroke' ? 1 : 0.9;
      utterance.volume = clamp(volume);
      const voice = synth.getVoices?.().find(v => /^(zh|cmn)([-_]Hans)?[-_]CN$/i.test(v.lang));
      if (voice) utterance.voice = voice;
      activeSpeech = utterance;
      utterance.onend = utterance.onerror = () => {
        if (activeSpeech === utterance) activeSpeech = null;
      };
      synth.speak(utterance);
      return { played: true, text: spoken };
    } catch {
      activeSpeech = null;
      return { played: false, reason: 'speech-failed' };
    }
  }

  function speak(src, options) {
    return narrate('', { ...options, src });
  }

  return {
    NOTE,
    PENTA,
    init,
    setMuted,
    setNarrationMuted,
    setChannel,
    cancelNarration,
    narrate,
    setSuspended,
    reset,
    close,
    pluck,
    bell,
    wind,
    water,
    fire,
    stamp,
    filteredNoise,
    speak,
    get muted() { return muted; },
    get narrationMuted() { return narrationMuted; },
    get ctx() { return ctx; },
  };
}
