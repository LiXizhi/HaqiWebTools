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

export function createSound({ seed = 5309, masterVolume = 0.58, pronunciationBaseUrl = '' } = {}) {
  let ctx = null;
  let master = null;
  let noise = null;
  let muted = false;
  let nCursor = 0;
  let activeAudio = null;
  const rng = mulberry32(seed);

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume?.().catch?.(() => {});
      return true;
    }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
    } catch {
      return false;
    }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : masterVolume;
    master.connect(ctx.destination);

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
    if (activeAudio) {
      try {
        activeAudio.muted = muted;
        if (muted) activeAudio.pause();
      } catch {}
    }
  }

  function setSuspended(v) {
    if (!ctx) return;
    if (v) {
      if (ctx.state === 'running') void ctx.suspend?.().catch?.(() => {});
      if (activeAudio) try { activeAudio.pause(); } catch {}
    } else if (ctx.state === 'suspended') {
      void ctx.resume?.().catch?.(() => {});
    }
  }

  function close() {
    if (activeAudio) {
      try { activeAudio.pause(); } catch {}
      activeAudio = null;
    }
    if (ctx) {
      const c = ctx;
      ctx = null;
      master = null;
      noise = null;
      void c.close?.().catch?.(() => {});
    }
  }

  function pluck(freq = NOTE.C5, vol = 0.12, dur = 1.7) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    for (const [m, a, tp] of [[1, 1, 'triangle'], [2, 0.34, 'sine'], [3.01, 0.14, 'sine'], [4.98, 0.06, 'sine']]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = tp;
      o.frequency.value = freq * m;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * a, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / m);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.05);
    }
  }

  function bell(freq = NOTE.C5, vol = 0.09) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    for (const [r, a, d] of [[1, 1, 2.6], [2.01, 0.38, 1.9], [2.98, 0.2, 1.3], [4.2, 0.09, 0.8]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq * r;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * a, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + d + 0.05);
    }
  }

  function filteredNoise({ dur = 0.8, vol = 0.05, freq = 1200, endFreq = null, q = 0.8 } = {}) {
    if (!ctx || !noise || muted) return;
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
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
    s.connect(bp); bp.connect(g); g.connect(master);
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
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(520, t);
      o.frequency.exponentialRampToValueAtTime(880, t + 0.14);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * 0.9, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.25);
    }
  }

  function fire(dur = 0.32, vol = 0.045) {
    filteredNoise({ dur, vol, freq: 2400 + rng() * 1400, endFreq: 900, q: 2.6 });
  }

  function stamp() {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(62, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + 0.46);
    filteredNoise({ dur: 0.22, vol: 0.05, freq: 900, q: 1.1 });
  }

  // Standard pronunciation playback: on-demand, fails silently when unavailable or muted.
  async function speak(audioSrc, { volume = 0.85 } = {}) {
    if (muted || !audioSrc) return { played: false, reason: muted ? 'muted' : 'missing' };
    const url = /^https?:|^data:|^blob:|^\//.test(audioSrc)
      ? audioSrc
      : (pronunciationBaseUrl ? `${pronunciationBaseUrl.replace(/\/$/, '')}/${audioSrc}` : audioSrc);
    if (typeof globalThis.Audio !== 'function') {
      return { played: false, reason: 'no-audio-element' };
    }
    try {
      if (activeAudio) {
        try { activeAudio.pause(); } catch {}
      }
      const el = new globalThis.Audio();
      el.preload = 'none';
      el.volume = clamp(volume, 0, 1);
      el.muted = muted;
      el.src = url;
      activeAudio = el;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        await playPromise;
      }
      return { played: true, url };
    } catch {
      return { played: false, reason: 'load-or-play-failed' };
    }
  }

  return {
    NOTE,
    PENTA,
    init,
    setMuted,
    setSuspended,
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
    get ctx() { return ctx; },
  };
}
