/**
 * audio-box.js (V3 — 3-Mood Adaptive Synthesizer + Deliberate Silence + Ritual SFX)
 * =====================================================================
 * ระบบเสียงดนตรีปรับอารมณ์ตามจังหวะของนิทาน 3 โหมด (ไม่ต้องพึ่งไฟล์เสียงภายนอก!)
 *   - 'winter'    (Act I–II):   Am9 → Fmaj7 → Csus2 → Em7 อะคูสติก celesta-piano เบา ๆ ชวนฝัน
 *   - 'heartbeat' (Act III):    เพิ่มจังหวะหัวใจ lub-dub อุ่น ๆ ที่แน่นและเร็วขึ้นตาม setHoldIntensity(0..1)
 *   - 'climax'    (Act IV–V):   คลี่คลายสู่เมเจอร์อันอบอุ่น C → G/B → Am7 → Fmaj7 → G → C พร้อมทำนองคริสต์มาส
 * V3 additions:
 *   - enterSilence(durationMs): ค่อย ๆ หรี่ดนตรีลงจนเกือบเงียบสนิท (เทคนิคความเงียบก่อนเฉลยแบบ Florence)
 *   - playSettle():             เสียงกระดิ่งอุ่นต่ำตอนวางสัมภาระใน Act I สำเร็จ
 *   - playRub():                เสียงเกล็ดน้ำแข็งใส ๆ (throttled ไม่ให้เสียงซ้อนรัว)
 * =====================================================================
 */

(function () {
  const N = {
    A2: 110.0, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
    C6: 1046.5, D6: 1174.66, E6: 1318.51,
  };

  const WINTER_CHORDS = [
    { bass: N.A2, arp: [N.E3, N.B3, N.C4, N.G4], mel: [[1.1, N.E5], [2.2, N.D5]] },
    { bass: N.F3, arp: [N.C4, N.E4, N.A4, N.C5], mel: [[1.2, N.A4], [2.3, N.G4]] },
    { bass: N.C3, arp: [N.G3, N.D4, N.E4, N.G4], mel: [[1.0, N.D5], [2.1, N.C5]] },
    { bass: N.E3, arp: [N.B3, N.D4, N.G4, N.B4], mel: [[1.3, N.B4], [2.4, N.A4]] },
  ];

  const CLIMAX_CHORDS = [
    { bass: N.C3, arp: [N.G3, N.C4, N.E4, N.G4, N.C5], mel: [[0.0, N.G5], [0.95, N.A5], [1.4, N.G5], [1.9, N.E5]] },
    { bass: N.B2, arp: [N.G3, N.D4, N.G4, N.B4, N.D5], mel: [[0.0, N.D5], [1.0, N.G5], [1.85, N.B4]] },
    { bass: N.A2, arp: [N.E3, N.G3, N.C4, N.E4, N.G4], mel: [[0.0, N.C5], [0.95, N.D5], [1.8, N.E5]] },
    { bass: N.F3, arp: [N.C4, N.E4, N.A4, N.C5, N.E5], mel: [[0.0, N.A5], [1.0, N.G5], [1.85, N.F5]] },
    { bass: N.G3, arp: [N.D4, N.G4, N.B4, N.D5, N.F5], mel: [[0.0, N.D5], [0.95, N.E5], [1.85, N.F5]] },
    { bass: N.C3, arp: [N.G3, N.C4, N.E4, N.G4, N.C5], mel: [[0.0, N.E5], [1.0, N.C5], [1.9, N.G4]] },
  ];

  let ctx = null;
  let masterGain = null;
  let musicFilter = null;
  let musicGain = null;
  let heartGain = null;
  let started = false;
  let muted = false;
  let mood = "winter"; // 'winter' | 'heartbeat' | 'climax'
  let holdIntensity = 0; // 0..1
  let inSilence = false;

  let musicTimer = null;
  let barIndex = 0;
  let heartTimer = null;
  let silenceTimer = null;
  let lastRubMs = 0;
  let customAudio = null;
  let usingCustom = false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();

    musicFilter = ctx.createBiquadFilter();
    musicFilter.type = "lowpass";
    musicFilter.frequency.value = 2300;
    musicFilter.Q.value = 0.55;

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0.0001 : 0.8;

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.68;

    heartGain = ctx.createGain();
    heartGain.gain.value = 0.0001;

    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.38;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    const wet = ctx.createGain();
    wet.gain.value = 0.25;

    musicGain.connect(musicFilter);
    musicFilter.connect(masterGain);

    musicFilter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(masterGain);

    heartGain.connect(masterGain);
    masterGain.connect(ctx.destination);
    return ctx;
  }

  function unlockIOS(audioCtx) {
    try {
      const buf = audioCtx.createBuffer(1, 1, 22050);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.connect(audioCtx.destination);
      src.start(0);
    } catch (_) {
      // Safe no-op
    }
  }

  function playTone(freq, time, duration, volume, type = "sine", dest = musicGain) {
    if (!ctx || !dest) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(volume, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(g).connect(dest);
    osc.start(time);
    osc.stop(time + duration + 0.04);
  }

  function playCelesta(freq, time, duration, volume, dest = musicGain) {
    playTone(freq, time, duration, volume, "sine", dest);
    playTone(freq * 2, time, duration * 0.56, volume * 0.2, "triangle", dest);
    if (mood === "climax") {
      playTone(freq * 3, time, Math.min(0.45, duration * 0.3), volume * 0.08, "sine", dest);
    }
  }

  function playPadNote(freq, time, duration, volume) {
    if (!ctx || !musicGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(volume, time + duration * 0.32);
    g.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(g).connect(musicGain);
    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  function scheduleMusicBar() {
    if (!ctx || usingCustom || !started) return;

    const now = ctx.currentTime + 0.06;

    if (mood === "winter" || mood === "heartbeat") {
      const chord = WINTER_CHORDS[barIndex % WINTER_CHORDS.length];
      const barSec = mood === "heartbeat" ? 2.9 : 3.2;

      const padVol = mood === "heartbeat" ? 0.06 + holdIntensity * 0.04 : 0.05;
      playPadNote(chord.bass, now, barSec * 1.12, padVol);
      playPadNote(chord.bass * 2, now, barSec * 1.05, padVol * 0.55);

      const arpStep = mood === "heartbeat" ? 0.42 : 0.55;
      chord.arp.forEach((freq, i) => {
        const vol = mood === "heartbeat" ? 0.055 + holdIntensity * 0.04 : 0.062;
        playCelesta(freq, now + i * arpStep, 2.5, vol);
      });

      if (mood === "winter") {
        chord.mel.forEach(([off, freq]) => {
          playCelesta(freq, now + off, 2.7, 0.082);
        });
      } else if (holdIntensity > 0.25) {
        const shimmerFreq = chord.arp[chord.arp.length - 1] * 2;
        playCelesta(shimmerFreq, now + 0.85, 1.9, 0.038 + holdIntensity * 0.045);
      }

      barIndex += 1;
      musicTimer = window.setTimeout(scheduleMusicBar, barSec * 1000);
      return;
    }

    const chord = CLIMAX_CHORDS[barIndex % CLIMAX_CHORDS.length];
    const barSec = 2.85;

    playPadNote(chord.bass, now, barSec * 1.18, 0.082);
    playPadNote(chord.arp[2], now, barSec * 1.12, 0.034);

    chord.arp.forEach((freq, i) => {
      playCelesta(freq, now + i * 0.36, 2.4, 0.068);
    });

    chord.mel.forEach(([off, freq]) => {
      playCelesta(freq, now + off, 2.3, 0.108);
    });

    barIndex += 1;
    musicTimer = window.setTimeout(scheduleMusicBar, barSec * 1000);
  }

  function triggerHeartbeatPulse() {
    if (!ctx || !heartGain || mood !== "heartbeat" || !started || inSilence) {
      heartTimer = null;
      return;
    }

    const t = ctx.currentTime + 0.02;
    const strength = 0.14 + holdIntensity * 0.22;

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(66 + holdIntensity * 10, t);
    osc1.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g1.gain.setValueAtTime(0.0001, t);
    g1.gain.linearRampToValueAtTime(strength, t + 0.02);
    g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc1.connect(g1).connect(heartGain);
    osc1.start(t);
    osc1.stop(t + 0.26);

    const t2 = t + 0.21;
    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(58 + holdIntensity * 8, t2);
    osc2.frequency.exponentialRampToValueAtTime(38, t2 + 0.12);
    g2.gain.setValueAtTime(0.0001, t2);
    g2.gain.linearRampToValueAtTime(strength * 0.68, t2 + 0.018);
    g2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.2);
    osc2.connect(g2).connect(heartGain);
    osc2.start(t2);
    osc2.stop(t2 + 0.22);

    const intervalMs = Math.round(940 - holdIntensity * 310);
    heartTimer = window.setTimeout(triggerHeartbeatPulse, intervalMs);
  }

  function applyMoodParameters() {
    if (!ctx || !musicFilter || !heartGain || !musicGain) return;
    const now = ctx.currentTime;
    if (!inSilence) {
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setTargetAtTime(0.68, now, 0.35);
    }
    if (mood === "winter") {
      musicFilter.frequency.setTargetAtTime(2200, now, 0.35);
      heartGain.gain.setTargetAtTime(0.0001, now, 0.2);
    } else if (mood === "heartbeat") {
      musicFilter.frequency.setTargetAtTime(1900 + holdIntensity * 1400, now, 0.18);
      heartGain.gain.setTargetAtTime(muted || inSilence ? 0.0001 : 0.85, now, 0.18);
      if (!heartTimer && started && !usingCustom && !inSilence) {
        triggerHeartbeatPulse();
      }
    } else if (mood === "climax") {
      musicFilter.frequency.setTargetAtTime(3800, now, 0.45);
      heartGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  function exitSilence() {
    if (silenceTimer) {
      window.clearTimeout(silenceTimer);
      silenceTimer = null;
    }
    if (!inSilence) return;
    inSilence = false;
    if (customAudio && !muted) {
      customAudio.volume = 0.65;
    }
    if (ctx && musicGain) {
      const now = ctx.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setTargetAtTime(0.68, now, 0.45);
    }
  }

  function resolveCustomAudioSrc() {
    const cfg = window.STORY_CONFIG;
    if (!cfg) return "";
    if (cfg.act5 && typeof cfg.act5.customAudioSrc === "string" && cfg.act5.customAudioSrc.trim()) {
      return cfg.act5.customAudioSrc.trim();
    }
    if (typeof cfg.customAudioSrc === "string" && cfg.customAudioSrc.trim()) {
      return cfg.customAudioSrc.trim();
    }
    return "";
  }

  function startCustomAudio(src) {
    try {
      customAudio = new Audio(src);
      customAudio.loop = true;
      customAudio.preload = "auto";
      customAudio.volume = muted ? 0 : 0.65;
      usingCustom = true;
      const p = customAudio.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          usingCustom = false;
          customAudio = null;
          scheduleMusicBar();
        });
      }
    } catch (_) {
      usingCustom = false;
      customAudio = null;
      scheduleMusicBar();
    }
  }

  window.StoryAudio = {
    start() {
      const audioCtx = ensureContext();
      if (audioCtx) unlockIOS(audioCtx);

      if (started) {
        if (usingCustom && customAudio && !muted && !inSilence) {
          customAudio.play().catch(() => {});
        }
        return;
      }
      started = true;
      barIndex = 0;

      const customSrc = resolveCustomAudioSrc();
      if (customSrc) {
        startCustomAudio(customSrc);
      } else if (audioCtx) {
        applyMoodParameters();
        scheduleMusicBar();
      }
    },

    setMood(nextMood) {
      if (nextMood !== "winter" && nextMood !== "heartbeat" && nextMood !== "climax") return;
      exitSilence();
      const changed = mood !== nextMood;
      mood = nextMood;
      if (changed) barIndex = 0;
      if (ctx) applyMoodParameters();
      if (changed && started && !usingCustom && ctx) {
        if (musicTimer) {
          window.clearTimeout(musicTimer);
          musicTimer = null;
        }
        scheduleMusicBar();
      }
    },

    // Deliberate emotional breath of near-silence before Act IV climax (Florence technique)
    enterSilence(durationMs = 1800) {
      const dur = Math.max(400, Number(durationMs) || 1800);
      inSilence = true;
      if (silenceTimer) {
        window.clearTimeout(silenceTimer);
        silenceTimer = null;
      }
      if (customAudio) {
        customAudio.volume = muted ? 0 : 0.04;
      }
      if (ctx && musicGain && heartGain) {
        const now = ctx.currentTime;
        musicGain.gain.cancelScheduledValues(now);
        musicGain.gain.setTargetAtTime(0.015, now, 0.24);
        heartGain.gain.cancelScheduledValues(now);
        heartGain.gain.setTargetAtTime(0.0001, now, 0.18);
      }
      return new Promise((resolve) => {
        silenceTimer = window.setTimeout(() => {
          silenceTimer = null;
          resolve();
        }, dur);
      });
    },

    setHoldIntensity(progress) {
      holdIntensity = Math.max(0, Math.min(1, Number(progress) || 0));
      if (ctx && musicFilter && mood === "heartbeat") {
        musicFilter.frequency.setTargetAtTime(1900 + holdIntensity * 1450, ctx.currentTime, 0.12);
      }
    },

    toggleMute() {
      muted = !muted;
      if (customAudio) {
        customAudio.volume = muted ? 0 : inSilence ? 0.04 : 0.65;
      }
      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.8, now, 0.06);
      }
      return muted;
    },

    isMuted() {
      return muted;
    },

    playTouchWarmth() {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.01;
      [N.C5, N.G5, N.B5].forEach((freq, i) => {
        playCelesta(freq, t + i * 0.09, 2.2, 0.088 - i * 0.012, masterGain);
      });
    },

    playSettle() {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.01;
      // Gentle grounding warm chord for putting down today's weight
      [N.C4, N.G4, N.E5].forEach((freq, i) => {
        playCelesta(freq, t + i * 0.11, 2.6, 0.09 - i * 0.014, masterGain);
      });
    },

    playRub() {
      if (muted) return;
      const nowMs = Date.now();
      if (nowMs - lastRubMs < 95) return; // gentle throttle so rubbing stays crystalline
      lastRubMs = nowMs;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.005;
      const frostNotes = [N.G5, N.A5, N.B5, N.C6, N.D6, N.E6];
      const f = frostNotes[Math.floor(Math.random() * frostNotes.length)];
      playTone(f, t, 0.34, 0.036, "sine", masterGain);
      playTone(f * 1.5, t + 0.02, 0.22, 0.014, "triangle", masterGain);
    },

    playChoice() {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.01;
      playCelesta(N.E5, t, 1.0, 0.072, masterGain);
      playCelesta(N.A5, t + 0.06, 1.25, 0.056, masterGain);
    },

    playClimaxBurst() {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.01;
      [N.C4, N.G4, N.C5, N.E5, N.G5, N.B5, N.D6].forEach((freq, i) => {
        playCelesta(freq, t + i * 0.055, 2.8, 0.115 - i * 0.009, masterGain);
      });
    },

    playSpark() {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.01;
      const pool = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6];
      const base = pool[Math.floor(Math.random() * 4)];
      playCelesta(base, t, 1.5, 0.08, masterGain);
      playCelesta(base * 1.5, t + 0.07, 1.7, 0.048, masterGain);
    },

    playOrb() {
      if (muted) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const t = audioCtx.currentTime + 0.01;
      playCelesta(N.G5, t, 0.9, 0.07, masterGain);
      playCelesta(N.C6, t + 0.05, 1.0, 0.052, masterGain);
    },

    // Safe backwards-compatible aliases
    playChime() {
      this.playTouchWarmth();
    },
    playFlip() {
      this.playOrb();
    },
    playGift() {
      this.playClimaxBurst();
    },
    playLantern() {
      this.playSpark();
    },
  };
})();
