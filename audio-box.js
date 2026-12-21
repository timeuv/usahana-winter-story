/**
 * audio-box.js
 * =====================================================================
 * กล่องดนตรีคริสต์มาสแบบ Web Audio API (ไม่ต้องพึ่งไฟล์เสียงภายนอก!)
 * - บรรเลงทำนองกล่องดนตรี "Silent Night" แสนอบอุ่นวนซ้ำอย่างนุ่มนวล
 * - ปลอดภัยบน iOS Safari เมื่อเรียก start() จากการแตะหน้าจอของผู้ใช้
 * - หากผู้ใช้กำหนด STORY_CONFIG.customAudioSrc จะเล่นไฟล์เสียงนั้นแทนอัตโนมัติ
 * =====================================================================
 */

(function () {
  const NOTE = {
    C3: 130.81,
    F3: 174.61,
    G3: 196.0,
    C4: 261.63,
    D4: 293.66,
    E4: 329.63,
    F4: 349.23,
    G4: 392.0,
    A4: 440.0,
    B4: 493.88,
    C5: 523.25,
    D5: 587.33,
    E5: 659.25,
    F5: 698.46,
    G5: 783.99,
    A5: 880.0,
    C6: 1046.5,
  };

  // Gentle 6/8 lullaby arrangement of "Silent Night" (24 measures)
  // Each entry: [timeInEighths, melodyFreq, bassFreqOrNull, vel]
  const BEAT_SEC = 0.44;
  const LOOP_BEATS = 72;
  const MELODY_SCORE = [
    // Phrase 1: Silent night, holy night
    [0, NOTE.G4, NOTE.C3, 0.9], [1.5, NOTE.A4, null, 0.72], [2, NOTE.G4, NOTE.G3, 0.78], [3, NOTE.E4, NOTE.C4, 0.84],
    [6, NOTE.G4, NOTE.C3, 0.86], [7.5, NOTE.A4, null, 0.72], [8, NOTE.G4, NOTE.G3, 0.76], [9, NOTE.E4, NOTE.C4, 0.82],
    // Phrase 2: All is calm, all is bright
    [12, NOTE.D5, NOTE.G3, 0.92], [15, NOTE.D5, null, 0.78], [16, NOTE.B4, NOTE.G3, 0.86],
    [18, NOTE.C5, NOTE.C3, 0.92], [21, NOTE.C5, null, 0.78], [22, NOTE.G4, NOTE.C4, 0.76],
    // Phrase 3: Round yon virgin, mother and child
    [24, NOTE.A4, NOTE.F3, 0.9], [27, NOTE.A4, null, 0.76],
    [28, NOTE.C5, NOTE.F3, 0.86], [29.5, NOTE.B4, null, 0.72], [30, NOTE.A4, NOTE.C4, 0.76],
    [31, NOTE.G4, NOTE.C3, 0.88], [32.5, NOTE.A4, null, 0.74], [33, NOTE.G4, NOTE.G3, 0.76], [34, NOTE.E4, NOTE.C4, 0.82],
    // Phrase 4: Holy infant so tender and mild
    [36, NOTE.A4, NOTE.F3, 0.88], [39, NOTE.A4, null, 0.76],
    [40, NOTE.C5, NOTE.F3, 0.88], [41.5, NOTE.B4, null, 0.72], [42, NOTE.A4, NOTE.C4, 0.76],
    [43, NOTE.G4, NOTE.C3, 0.88], [44.5, NOTE.A4, null, 0.74], [45, NOTE.G4, NOTE.G3, 0.76], [46, NOTE.E4, NOTE.C4, 0.82],
    // Phrase 5: Sleep in heavenly peace
    [48, NOTE.D5, NOTE.G3, 0.92], [51, NOTE.D5, null, 0.8],
    [52, NOTE.F5, NOTE.G3, 0.94], [53.5, NOTE.D5, null, 0.78], [54, NOTE.B4, NOTE.G3, 0.78],
    [55, NOTE.C5, NOTE.C3, 0.94], [58, NOTE.E5, NOTE.G3, 0.92],
    // Phrase 6: Sleep in heavenly peace (warm cadence)
    [61, NOTE.C5, NOTE.C3, 0.86], [62.5, NOTE.G4, null, 0.76], [63, NOTE.E4, NOTE.C4, 0.78],
    [64, NOTE.G4, NOTE.G3, 0.86], [65.5, NOTE.F4, null, 0.74], [66, NOTE.D4, NOTE.G3, 0.76],
    [67, NOTE.C4, NOTE.C3, 0.92], [69, NOTE.E4, NOTE.G3, 0.56], [70, NOTE.G4, NOTE.C4, 0.52],
  ];

  // Subtle shimmering music-box arpeggios layered softly on measure downbeats
  const ARPEGGIOS = [
    [1, NOTE.E5], [4, NOTE.G4], [7, NOTE.C5], [10, NOTE.E5],
    [13, NOTE.F4], [19, NOTE.G4], [25, NOTE.C5], [31, NOTE.C5],
    [37, NOTE.C5], [43, NOTE.E5], [49, NOTE.G4], [56, NOTE.G5],
    [61, NOTE.E5], [67, NOTE.C5],
  ];

  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let delayNode = null;
  let started = false;
  let muted = false;
  let loopTimer = null;
  let nextLoopTime = 0;
  let customAudio = null;
  let usingCustom = false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();

    // Gentle warm lowpass filter for cozy wooden music-box tone
    const warmthFilter = ctx.createBiquadFilter();
    warmthFilter.type = "lowpass";
    warmthFilter.frequency.value = 3400;
    warmthFilter.Q.value = 0.6;

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0.0001 : 0.78;

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.62;

    // Soft dreamy echo tail
    delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = 0.34;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.28;
    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.22;

    musicGain.connect(warmthFilter);
    warmthFilter.connect(masterGain);

    warmthFilter.connect(delayNode);
    delayNode.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayNode.connect(delayWet);
    delayWet.connect(masterGain);

    masterGain.connect(ctx.destination);
    return ctx;
  }

  function unlockIOS(audioCtx) {
    try {
      const buffer = audioCtx.createBuffer(1, 1, 22050);
      const src = audioCtx.createBufferSource();
      src.buffer = buffer;
      src.connect(audioCtx.destination);
      src.start(0);
    } catch (_) {
      // Ignore unlock failures on non-iOS browsers
    }
  }

  function playMusicBoxBell(freq, time, duration, volume, targetNode) {
    if (!ctx || !targetNode) return;

    // Fundamental pure sine
    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, time);

    // Soft crystalline second harmonic
    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, time);

    // Delicate bell overtone (decays fast like a music-box tine)
    const osc3 = ctx.createOscillator();
    osc3.type = "sine";
    osc3.frequency.setValueAtTime(freq * 3, time);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const g3 = ctx.createGain();

    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(volume, time + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(volume * 0.22, time + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.52);

    g3.gain.setValueAtTime(0.0001, time);
    g3.gain.linearRampToValueAtTime(volume * 0.09, time + 0.006);
    g3.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(0.45, duration * 0.35));

    osc1.connect(g1).connect(targetNode);
    osc2.connect(g2).connect(targetNode);
    osc3.connect(g3).connect(targetNode);

    const stopAt = time + duration + 0.05;
    osc1.start(time);
    osc2.start(time);
    osc3.start(time);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  function scheduleLoop() {
    if (!ctx || usingCustom) return;
    const baseTime = Math.max(ctx.currentTime + 0.08, nextLoopTime);

    for (const [beat, mel, bass, vel] of MELODY_SCORE) {
      const t = baseTime + beat * BEAT_SEC;
      playMusicBoxBell(mel, t, 2.3, 0.16 * vel, musicGain);
      if (bass) {
        playMusicBoxBell(bass, t, 3.2, 0.085 * vel, musicGain);
      }
    }

    for (const [beat, freq] of ARPEGGIOS) {
      const t = baseTime + beat * BEAT_SEC;
      playMusicBoxBell(freq, t, 1.5, 0.045, musicGain);
    }

    nextLoopTime = baseTime + LOOP_BEATS * BEAT_SEC;
    const delayMs = Math.max(400, (nextLoopTime - ctx.currentTime - 1.2) * 1000);
    loopTimer = window.setTimeout(scheduleLoop, delayMs);
  }

  function startCustomAudio(src) {
    try {
      customAudio = new Audio(src);
      customAudio.loop = true;
      customAudio.preload = "auto";
      customAudio.volume = muted ? 0 : 0.65;
      usingCustom = true;
      const playPromise = customAudio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Graceful fallback to synthesized music box if file is missing/blocked
          usingCustom = false;
          customAudio = null;
          nextLoopTime = ctx.currentTime + 0.12;
          scheduleLoop();
        });
      }
    } catch (_) {
      usingCustom = false;
      customAudio = null;
      nextLoopTime = ctx.currentTime + 0.12;
      scheduleLoop();
    }
  }

  window.StoryAudio = {
    start() {
      const audioCtx = ensureContext();
      if (audioCtx) unlockIOS(audioCtx);

      if (started) {
        if (usingCustom && customAudio && !muted) {
          customAudio.play().catch(() => {});
        }
        return;
      }
      started = true;

      const customSrc =
        window.STORY_CONFIG && typeof window.STORY_CONFIG.customAudioSrc === "string"
          ? window.STORY_CONFIG.customAudioSrc.trim()
          : "";

      if (customSrc) {
        startCustomAudio(customSrc);
      } else if (audioCtx) {
        nextLoopTime = audioCtx.currentTime + 0.18;
        scheduleLoop();
      }
    },

    toggleMute() {
      muted = !muted;
      if (customAudio) {
        customAudio.volume = muted ? 0 : 0.65;
      }
      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.78, now, 0.06);
      }
      return muted;
    },

    isMuted() {
      return muted;
    },

    playChime() {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.02;
      // Warm sparkling major-9th bell arpeggio for opening the envelope
      [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.B4 * 2, NOTE.D5 * 2].forEach((freq, i) => {
        playMusicBoxBell(freq, t + i * 0.075, 1.85, 0.12 - i * 0.012, masterGain);
      });
    },

    playFlip() {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.01;
      // Gentle soft page-turn shimmer + delicate pluck
      playMusicBoxBell(NOTE.G5, t, 0.55, 0.065, masterGain);
      playMusicBoxBell(NOTE.C6, t + 0.045, 0.45, 0.045, masterGain);
    },

    playGift() {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.01;
      // Joyful sparkling gift-box celesta cascade
      [NOTE.E5, NOTE.G5, NOTE.A5, NOTE.C6].forEach((freq, i) => {
        playMusicBoxBell(freq, t + i * 0.065, 1.25, 0.115 - i * 0.01, masterGain);
      });
    },

    playLantern() {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.01;
      // Airy pentatonic chime floating skyward
      const notes = [NOTE.C5, NOTE.D5, NOTE.E5, NOTE.G5, NOTE.A5, NOTE.C6];
      const base = notes[Math.floor(Math.random() * 4)];
      playMusicBoxBell(base, t, 1.7, 0.095, masterGain);
      playMusicBoxBell(base * 1.5, t + 0.09, 1.9, 0.06, masterGain);
    },
  };
})();
