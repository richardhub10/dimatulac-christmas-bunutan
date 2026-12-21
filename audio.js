/**
 * Dimatulac Christmas Bunutan — Web Audio Festive Sound Engine
 * Zero external audio files required; synthesizes crisp raffle ticks
 * and a celebratory Christmas chime fanfare on reveal.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY_MUTE = 'dimatulac_bunutan_mute_v1';
  let audioCtx = null;
  let muted = false;

  try {
    muted = localStorage.getItem(STORAGE_KEY_MUTE) === '1';
  } catch (_) {
    muted = false;
  }

  function getContext() {
    if (muted) return null;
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

  function isMuted() {
    return muted;
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    try {
      localStorage.setItem(STORAGE_KEY_MUTE, muted ? '1' : '0');
    } catch (_) {}
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  global.BunutanAudio = {
    playTick,
    playRevealFanfare,
    playHolidayGreetingChime,
    isMuted,
    setMuted,
    toggleMute
  };
})(window);
