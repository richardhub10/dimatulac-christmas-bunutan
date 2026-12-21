/**
 * Dimatulac Christmas Bunutan — Web Audio Festive Sound Engine
 * Zero external audio files required; synthesizes crisp raffle ticks
 * and a celebratory Christmas chime fanfare on reveal.
 */
(function (global) {
  'use strict';

  let audioCtx = null;
  let loloBuffer = null;
  let loloBufferPromise = null;
  let loloHtmlAudio = null;

  // Clear any legacy mute flag so audio is always forced ON
  try {
    localStorage.removeItem('dimatulac_bunutan_mute_v1');
  } catch (_) {}

  function getContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // Unlock & preload audio on the user's very first tap so mobile Safari/Chrome always plays cleanly
  function unlockAndPreload() {
    const ctx = getContext();
    if (ctx && typeof fetch === 'function' && window.location && window.location.protocol !== 'file:') {
      loadLoloBuffer(ctx);
    }
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((ev) => {
      document.addEventListener(ev, unlockAndPreload, { once: true, passive: true });
    });
  }

  /**
   * Play a crisp wooden/bell raffle tick that gradually rises in pitch for suspense.
   */
  function playTick(progress) {
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Gentle pitch ramp from ~460Hz to ~840Hz as suspense builds
    const baseFreq = 460 + Math.min(1, Math.max(0, progress || 0)) * 380;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, now + 0.04);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.14, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  }

  /**
   * Play a joyful festive Christmas bell chord fanfare (C5 - E5 - G5 - C6 - E6).
   */
  function playRevealFanfare() {
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, delay: 0.0, dur: 0.45, vol: 0.16 },  // C5
      { freq: 659.25, delay: 0.08, dur: 0.45, vol: 0.16 }, // E5
      { freq: 783.99, delay: 0.16, dur: 0.5, vol: 0.17 },  // G5
      { freq: 1046.5, delay: 0.25, dur: 0.85, vol: 0.2 },  // C6
      { freq: 1318.5, delay: 0.34, dur: 0.9, vol: 0.14 }   // E6 sparkle
    ];

    notes.forEach((n) => {
      const start = now + n.delay;

      // Primary bell tone
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(n.vol, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + n.dur + 0.02);

      // Subtle harmonic shimmer (octave overtone)
      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(n.freq * 2, start);

      shimmerGain.gain.setValueAtTime(0.0001, start);
      shimmerGain.gain.exponentialRampToValueAtTime(n.vol * 0.22, start + 0.01);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur * 0.55);

      shimmer.connect(shimmerGain);
      shimmerGain.connect(ctx.destination);
      shimmer.start(start);
      shimmer.stop(start + n.dur * 0.6);
    });
  }

  /**
   * Play a gentle, warm holiday music-box chime when tapping Lolo.
   */
  function playHolidayGreetingChime() {
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const phrase = [
      { freq: 659.25, delay: 0.0, dur: 0.28 },  // E5
      { freq: 739.99, delay: 0.14, dur: 0.28 }, // F#5
      { freq: 783.99, delay: 0.28, dur: 0.32 }, // G5
      { freq: 987.77, delay: 0.44, dur: 0.38 }, // B5
      { freq: 880.0, delay: 0.62, dur: 0.35 },  // A5
      { freq: 783.99, delay: 0.78, dur: 0.65 }  // G5
    ];

    phrase.forEach((n) => {
      const start = now + n.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + n.dur + 0.02);
    });
  }

  /**
   * Preload & play Lolo's real voice ("Maswerte ka!") with smooth fade-out & warm gain.
   * Falls back cleanly to HTMLAudioElement or holiday chime if unavailable.
   */
  function loadLoloBuffer(ctx) {
    if (loloBuffer) return Promise.resolve(loloBuffer);
    if (loloBufferPromise) return loloBufferPromise;

    loloBufferPromise = fetch('lolo-voice.mp3')
      .then((res) => {
        if (!res.ok) throw new Error('Audio fetch failed');
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        loloBuffer = decoded;
        return decoded;
      })
      .catch(() => {
        loloBufferPromise = null;
        return null;
      });

    return loloBufferPromise;
  }

  function playLoloVoice() {
    const ctx = getContext();

    if (ctx && typeof fetch === 'function' && window.location && window.location.protocol !== 'file:') {
      loadLoloBuffer(ctx).then((buf) => {
        if (!buf) {
          playLoloHtmlAudioFallback();
          return;
        }
        try {
          const now = ctx.currentTime;
          const src = ctx.createBufferSource();
          src.buffer = buf;

          const gain = ctx.createGain();
          const dur = buf.duration || 2.71;
          gain.gain.setValueAtTime(0.01, now);
          gain.gain.linearRampToValueAtTime(1.08, now + 0.04);
          gain.gain.setValueAtTime(1.08, Math.max(now + 0.1, now + dur - 0.14));
          gain.gain.linearRampToValueAtTime(0.001, now + dur);

          src.connect(gain);
          gain.connect(ctx.destination);
          src.start(now);
        } catch (_) {
          playLoloHtmlAudioFallback();
        }
      });
    } else {
      playLoloHtmlAudioFallback();
    }
  }

  function playLoloHtmlAudioFallback() {
    try {
      if (!loloHtmlAudio) {
        loloHtmlAudio = new Audio('lolo-voice.mp3');
      }
      loloHtmlAudio.currentTime = 0;
      loloHtmlAudio.volume = 1.0;
      const p = loloHtmlAudio.play();
      if (p && p.catch) {
        p.catch(() => playHolidayGreetingChime());
      }
    } catch (_) {
      playHolidayGreetingChime();
    }
  }

  function isMuted() {
    return false;
  }

  global.BunutanAudio = {
    playTick,
    playRevealFanfare,
    playHolidayGreetingChime,
    playLoloVoice,
    unlockAndPreload,
    isMuted
  };
})(window);
