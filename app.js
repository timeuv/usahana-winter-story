/* ==========================================================================
   Usahana Winter Storybook V3 — Slow UX 5-Act Research-Backed Story
   Ritual Safety + Check-in + Settle Hold + Florence Rub-to-Reveal +
   Deep Metaphors + Reciprocal Whispers + Silence Climax + PNG Keepsake
   ========================================================================== */

(function () {
  "use strict";

  const CFG = window.STORY_CONFIG || {};
  const ART = window.USAHANA_ART || {};
  const AUDIO = window.StoryAudio || null;

  const RING_CIRC = 2 * Math.PI * 48; // 301.59

  const state = {
    step: "1a", // "1a"|"1b"|"1c"|"2q"|"2rub"|"3q"|"3hold"|"4"|"5crystal"|"5sanctuary"
    act: 1,
    maxVisitedAct: 1,
    warmth: 0,
    audioBooted: false,

    // Player inputs & emotional memory
    playerName: (CFG.act1 && CFG.act1.defaultName) || CFG.partnerName || "คนเก่งของเค้า",
    checkinLevel: 2,
    answers: [], // indexed 0..5 (0..1 warmup, 2..5 deep)
    nextYearWord: "",
    hesitated: false,

    // Question flow
    qGroup: "warmup", // "warmup" | "deep"
    qLocalIdx: 0,
    questionShownAt: 0,
    whisperTimer: null,
    whisperCallback: null,

    // Act I-C Settle Hold
    settleProgress: 0,
    settleHolding: false,
    settleCompleted: false,
    settleRaf: 0,
    settleLastTs: 0,

    // Act II-Rub
    rubCleared: false,
    rubDown: false,
    rubMoveCount: 0,

    // Act III Hold Heart
    holdProgress: 0,
    isHoldingHeart: false,
    holdHeartDone: false,

    // Act IV Mirror
    mirrorLines: [],
    mirrorIdx: 0,
    mirrorTimer: null,
    silenceTimer: null,

    // Act V Sanctuary
    act5Form: "tree",
    whisperHidden: false,
    act5WhisperTimer: null,
    activeOrbFlipped: false,
    keepsakeDataUrl: "",

    // WebGL engines
    universe: null,
    universeInitTried: false,
    treeViewer: null,
    treeInitTried: false,
  };

  /* -------------------- HELPERS -------------------- */

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let svgSeq = 0;

  function scopeSvgIds(svgMarkup) {
    if (!svgMarkup || typeof svgMarkup !== "string") return "";
    const ids = new Set();
    svgMarkup.replace(/\bid=(["'])([^"']+)\1/g, (_, _q, id) => {
      ids.add(id);
      return _;
    });
    if (ids.size === 0) return svgMarkup;
    svgSeq += 1;
    const prefix = `u${svgSeq}_`;
    let out = svgMarkup;
    ids.forEach((id) => {
      const esc = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      out = out
        .replace(new RegExp(`(\\bid=["'])${esc}(["'])`, "g"), `$1${prefix}${id}$2`)
        .replace(new RegExp(`url\\(#${esc}\\)`, "g"), `url(#${prefix}${id})`)
        .replace(new RegExp(`((?:xlink:)?href=["'])#${esc}(["'])`, "g"), `$1#${prefix}${id}$2`);
    });
    return out;
  }

  function safeArt(key, fallbackKey) {
    const raw =
      (key && ART[key]) ||
      (fallbackKey && ART[fallbackKey]) ||
      ART["snowglobe"] ||
      ART["mini-usahana"] ||
      "";
    return scopeSvgIds(raw);
  }

  function audioCall(method, ...args) {
    try {
      if (AUDIO && typeof AUDIO[method] === "function") return AUDIO[method](...args);
    } catch {
      /* audio must never break UI */
    }
    return undefined;
  }

  function setWarmth(w) {
    const c = Math.max(0, Math.min(1, Number(w) || 0));
    state.warmth = c;
    document.documentElement.style.setProperty("--warmth", c.toFixed(3));
    state.universe?.setWarmth?.(c);
  }

  function spawnSparkles(x, y, count = 16) {
    const layer = $("sparkle-layer");
    if (!layer) return;
    const colors = ["#ffd88a", "#fff2c2", "#f9a8c9", "#9fd8ff", "#ffe470"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "burst-sparkle";
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 30 + Math.random() * 92;
      const size = 4 + Math.random() * 5;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.color = colors[i % colors.length];
      el.style.background = colors[i % colors.length];
      el.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      el.style.setProperty("--dy", `${Math.sin(angle) * dist - 14}px`);
      layer.appendChild(el);
      window.setTimeout(() => el.remove(), 920);
    }
  }

  function attachPhotoFallback(img, container, fallbackKey) {
    const swap = () => {
      if (!container || container.dataset.fellBack === "1") return;
      container.dataset.fellBack = "1";
      img.remove();
      const wrap = document.createElement("div");
      wrap.style.width = "100%";
      wrap.style.height = "100%";
      wrap.innerHTML = safeArt(fallbackKey, "snowglobe");
      container.insertBefore(wrap, container.firstChild);
    };
    img.addEventListener("error", swap, { once: true });
    if (img.complete && img.naturalWidth === 0) swap();
  }

  function getWarmupQs() {
    return Array.isArray(CFG.warmupQuestions) ? CFG.warmupQuestions : [];
  }

  function getDeepQs() {
    return Array.isArray(CFG.deepQuestions) ? CFG.deepQuestions : [];
  }

  function getDaysTogether() {
    const raw = CFG.anniversaryStart;
    if (!raw || typeof raw !== "string") return null;
    const m = raw.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const start = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(raw);
    if (Number.isNaN(start.getTime())) return null;
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - start.getTime()) / 86400000);
    return diffDays;
  }

  /* -------------------- SUBTLE AMBIENT STAR/SNOW CANVAS -------------------- */

  const skyFX = (function createSkyFX() {
    const canvas = $("sky-canvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0;
    let stars = [], flakes = [];
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function seed() {
      stars = Array.from({ length: Math.min(50, Math.max(26, Math.round((w * h) / 18000))) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.85,
        r: 0.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 1.1,
      }));
      flakes = Array.from({ length: Math.min(26, Math.max(14, Math.round((w * h) / 32000))) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.9 + Math.random() * 1.6,
        vy: 10 + Math.random() * 18,
        sway: Math.random() * Math.PI * 2,
        alpha: 0.14 + Math.random() * 0.25,
      }));
    }

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function frame(ts) {
      if (!ctx) return;
      const dt = last ? Math.min((ts - last) / 1000, 0.05) : 0.016;
      last = ts;
      const sec = ts * 0.001;
      ctx.clearRect(0, 0, w, h);

      for (const s of stars) {
        const a = 0.2 + 0.6 * (0.5 + 0.5 * Math.sin(sec * s.speed + s.phase));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,240,210,${a.toFixed(3)})`;
        ctx.fill();
      }
      for (const f of flakes) {
        if (!reduced) {
          f.y += f.vy * dt;
          f.x += Math.sin(sec * 0.6 + f.sway) * 8 * dt;
          if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,252,246,${f.alpha.toFixed(3)})`;
        ctx.fill();
      }
      if (!reduced) raf = requestAnimationFrame(frame);
    }

    return {
      start() {
        if (!canvas || !ctx) return;
        resize();
        window.addEventListener("resize", resize);
        if (reduced) frame(1000);
        else raf = requestAnimationFrame(frame);
      },
    };
  })();

  /* -------------------- DUAL ISOLATED WEBGL LIFECYCLE -------------------- */

  function hideLoader() {
    $("stage-loader")?.classList.add("is-hidden");
  }

  function ensureUniverse() {
    if (state.universe) return state.universe;
    if (state.universeInitTried) return null;
    state.universeInitTried = true;

    const canvas = $("universe-canvas");
    if (!canvas || typeof window.ParticleUniverse !== "function") {
      hideLoader();
      return null;
    }

    try {
      const words = CFG.act5?.treeWhisperWords || undefined;
      const u = new window.ParticleUniverse(canvas, {
        binUrl: "./morphs.bin",
        words,
        onHoldProgress: (p) => handleHeartHoldProgress(p),
        onHoldComplete: () => handleHeartHoldComplete(),
        onFirstTouch: () => hideAct5Whisper(),
      });
      state.universe = u;
      Promise.resolve(u.readyPromise)
        .then(() => {
          hideLoader();
          u.resize?.();
          u.setWarmth?.(state.warmth);
          syncUniverseToCurrentStep();
        })
        .catch(() => hideLoader());
      return u;
    } catch {
      hideLoader();
      return null;
    }
  }

  function ensureTreeViewer() {
    if (state.treeViewer) return state.treeViewer;
    if (state.treeInitTried) return null;
    state.treeInitTried = true;

    const canvas = $("tree-canvas");
    if (!canvas || typeof window.UsahanaTreeViewer !== "function") return null;

    try {
      const viewer = new window.UsahanaTreeViewer(canvas, {
        binUrl: "./tree.bin",
        words: CFG.act5?.treeWhisperWords || undefined,
        onFirstZoom: () => hideAct5Whisper(),
      });
      state.treeViewer = viewer;
      Promise.resolve(viewer.readyPromise)
        .then(() => {
          if (state.act === 5 && state.act5Form === "tree") {
            viewer.resize?.();
            viewer.triggerLightUp?.();
          }
        })
        .catch(() => {});
      return viewer;
    } catch {
      return null;
    }
  }

  function showCanvas(which) {
    const uLayer = $("universe-layer");
    const tLayer = $("tree-layer");
    const showTree = which === "tree";

    uLayer?.classList.toggle("is-visible", !showTree);
    tLayer?.classList.toggle("is-visible", showTree);

    if (showTree) {
      state.universe?.setPaused?.(true);
      const t = ensureTreeViewer();
      t?.setPaused?.(false);
      t?.resize?.();
    } else {
      state.treeViewer?.setPaused?.(true);
      const u = ensureUniverse();
      u?.setPaused?.(false);
      u?.resize?.();
    }
  }

  function syncUniverseToCurrentStep() {
    const u = state.universe;
    if (!u || !u.ready) return;
    if (state.step === "1a" || state.step === "1b") {
      u.setMode?.("ambient");
      u.setTarget?.(0, 600);
    } else if (state.step === "1c") {
      u.setMode?.("settle");
      u.setTarget?.(0, 600);
      u.setSettleProgress?.(state.settleProgress);
    } else if (state.step === "2q") {
      const q = getWarmupQs()[state.qLocalIdx];
      u.setMode?.("ambient");
      if (q) u.setTarget?.(q.targetIndex, 900);
    } else if (state.step === "2rub") {
      u.setMode?.("ambient");
      u.setTarget?.(1, 900);
    } else if (state.step === "3q") {
      const q = getDeepQs()[state.qLocalIdx];
      u.setMode?.("ambient");
      if (q) u.setTarget?.(q.targetIndex, 900);
    } else if (state.step === "3hold") {
      u.setTarget?.(4, 900);
      u.setMode?.("hold-heart");
    } else if (state.step === "4") {
      u.setTarget?.(5, 900);
      u.setMode?.("vortex");
    } else if (state.step === "5sanctuary" && state.act5Form !== "tree") {
      u.setMode?.("showcase");
      u.setTarget?.(state.act5Form === "rose" ? 1 : 4, 800);
    }
  }

  /* -------------------- HUD & AUDIO -------------------- */

  function bootAudioOnce() {
    if (state.audioBooted) return;
    state.audioBooted = true;
    audioCall("start");
    updateMuteBtn();
  }

  function updateMuteBtn() {
    const btn = $("mute-btn");
    if (!btn) return;
    const muted = Boolean(audioCall("isMuted"));
    btn.classList.toggle("is-muted", muted);
    btn.setAttribute("aria-pressed", muted ? "true" : "false");
  }

  function updateActDots() {
    document.querySelectorAll(".act-dot").forEach((dot) => {
      const n = Number(dot.dataset.act);
      dot.classList.toggle("is-active", n === state.act);
      dot.classList.toggle("is-visited", n <= state.maxVisitedAct && n !== state.act);
    });
  }

  function setupHUD() {
    document.querySelectorAll(".act-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        const n = Number(dot.dataset.act);
        if (n <= state.maxVisitedAct) {
          if (n === 1) goToStep("1a");
          else if (n === 2) goToStep("2q", 0);
          else if (n === 3) goToStep("3q", 0);
          else if (n === 4) goToStep("4");
          else if (n === 5) goToStep("5sanctuary");
        }
      });
    });

    $("mute-btn")?.addEventListener("click", () => {
      if (!state.audioBooted) {
        bootAudioOnce();
        return;
      }
      audioCall("toggleMute");
      updateMuteBtn();
    });
    updateMuteBtn();
  }

  /* -------------------- RECIPROCAL PARTNER WHISPER -------------------- */

  function hidePartnerWhisper() {
    window.clearTimeout(state.whisperTimer);
    document.body.classList.remove("is-whispering");
    const el = $("partner-whisper");
    if (el) el.hidden = true;
    const cb = state.whisperCallback;
    state.whisperCallback = null;
    return cb;
  }

  function showPartnerWhisper(text, onDone, delayMs = 2800) {
    if (!text) {
      onDone?.();
      return;
    }
    const el = $("partner-whisper");
    const txt = $("partner-whisper-text");
    if (!el || !txt) {
      onDone?.();
      return;
    }
    txt.textContent = text;
    el.hidden = false;
    document.body.classList.add("is-whispering");
    state.whisperCallback = onDone;

    window.clearTimeout(state.whisperTimer);
    state.whisperTimer = window.setTimeout(() => {
      const cb = hidePartnerWhisper();
      cb?.();
    }, delayMs);
  }

  function setupPartnerWhisper() {
    $("partner-whisper")?.addEventListener("click", () => {
      const cb = hidePartnerWhisper();
      cb?.();
    });
  }

  /* -------------------- STEP NAVIGATION -------------------- */

  function setVisibleSection(id) {
    document.querySelectorAll(".step").forEach((el) => {
      el.classList.toggle("is-active", el.id === id);
    });
  }

  function goToStep(stepName, extra) {
    window.clearTimeout(state.mirrorTimer);
    window.clearTimeout(state.silenceTimer);
    window.clearTimeout(state.act5WhisperTimer);
    window.cancelAnimationFrame(state.settleRaf);
    hidePartnerWhisper();
    closeModal();

    // Normalize numeric aliases for convenience
    const map = { 1: "1a", 2: "2q", 3: "3q", 4: "4", 5: "5sanctuary" };
    const s = map[stepName] || String(stepName || "1a");
    state.step = s;

    if (s.startsWith("1")) state.act = 1;
    else if (s.startsWith("2")) state.act = 2;
    else if (s.startsWith("3")) state.act = 3;
    else if (s === "4") state.act = 4;
    else state.act = 5;

    if (state.act > state.maxVisitedAct) state.maxVisitedAct = state.act;
    updateActDots();

    if (s === "1a") {
      showCanvas("universe");
      setWarmth(0);
      setVisibleSection("step-1a");
      ensureUniverse()?.setMode?.("ambient");
      ensureUniverse()?.setTarget?.(0, 900);
    } else if (s === "1b") {
      showCanvas("universe");
      setWarmth(0.08);
      setVisibleSection("step-1b");
      ensureUniverse()?.setMode?.("ambient");
      ensureUniverse()?.setTarget?.(0, 900);
    } else if (s === "1c") {
      showCanvas("universe");
      setWarmth(0.14);
      state.settleProgress = 0;
      state.settleCompleted = false;
      state.settleHolding = false;
      setRingStroke("settle-progress-circle", 0);
      const msg = $("settle-message");
      if (msg) msg.textContent = CFG.act1?.settlePrompt || "กดค้างไว้เบา ๆ 3 วินาที... ค่อย ๆ วางสัมภาระของวันนี้ลงตรงนี้ก่อนนะ";
      setVisibleSection("step-1c");
      const u = ensureUniverse();
      u?.setMode?.("settle");
      u?.setTarget?.(0, 800);
      u?.setSettleProgress?.(0);
    } else if (s === "2q") {
      showCanvas("universe");
      audioCall("setMood", "winter");
      state.qGroup = "warmup";
      state.qLocalIdx = Math.max(0, Math.min(getWarmupQs().length - 1, Number(extra) || 0));
      setVisibleSection("step-q");
      renderCurrentQuestion();
    } else if (s === "2rub") {
      showCanvas("universe");
      setWarmth(0.45);
      setVisibleSection("step-2rub");
      const u = ensureUniverse();
      u?.setMode?.("ambient");
      u?.setTarget?.(1, 1100);
      setupRubBoard();
    } else if (s === "3q") {
      showCanvas("universe");
      state.qGroup = "deep";
      state.qLocalIdx = Math.max(0, Math.min(getDeepQs().length - 1, Number(extra) || 0));
      setVisibleSection("step-q");
      renderCurrentQuestion();
    } else if (s === "3hold") {
      enterAct3Hold();
    } else if (s === "4") {
      enterAct4Mirror();
    } else if (s === "5crystal") {
      enterAct5Crystal();
    } else if (s === "5sanctuary") {
      enterAct5Sanctuary();
    }
  }

  function setRingStroke(circleId, p) {
    const c = $(circleId);
    if (c) {
      const clamped = Math.max(0, Math.min(1, Number(p) || 0));
      c.style.strokeDashoffset = (RING_CIRC * (1 - clamped)).toFixed(2);
    }
  }

  /* -------------------- ACT I: RITUAL, CHECK-IN & SETTLE -------------------- */

  function updateCheckinUI() {
    const levels = Array.isArray(CFG.act1?.checkinLevels) ? CFG.act1.checkinLevels : [];
    const slider = $("checkin-slider");
    const val = slider ? Number(slider.value) : state.checkinLevel;
    state.checkinLevel = val;
    const lvl = levels[val] || { emoji: "⛅", label: "พอไหวอยู่บ้าง" };
    const em = $("checkin-emoji");
    const lb = $("checkin-label");
    if (em) em.textContent = lvl.emoji || "⛅";
    if (lb) lb.textContent = lvl.label || "";
  }

  function tickSettle(ts) {
    if (state.step !== "1c" || state.settleCompleted) return;
    const dt = state.settleLastTs ? Math.min((ts - state.settleLastTs) / 1000, 0.08) : 0.016;
    state.settleLastTs = ts;

    if (state.settleHolding) {
      state.settleProgress = Math.min(1, state.settleProgress + dt / 2.5);
    } else {
      state.settleProgress = Math.max(0, state.settleProgress - dt * 0.45);
    }

    setRingStroke("settle-progress-circle", state.settleProgress);
    state.universe?.setSettleProgress?.(state.settleProgress);

    if (state.settleProgress >= 1) {
      state.settleCompleted = true;
      state.settleHolding = false;
      $("settle-hold-btn")?.classList.remove("is-holding");
      audioCall("playSettle");
      const btn = $("settle-hold-btn");
      if (btn) {
        const r = btn.getBoundingClientRect();
        spawnSparkles(r.left + r.width / 2, r.top + r.height / 2, 22);
      }
      const msg = $("settle-message");
      if (msg) msg.textContent = CFG.act1?.settleDone || "วางลงเรียบร้อยแล้ว... หายใจเข้าลึก ๆ นะ";
      window.setTimeout(() => {
        if (state.step === "1c") goToStep("2q", 0);
      }, 1150);
      return;
    }

    state.settleRaf = requestAnimationFrame(tickSettle);
  }

  function setupAct1() {
    const a1 = CFG.act1 || {};
    if ($("act1-eyebrow") && a1.eyebrow) $("act1-eyebrow").textContent = a1.eyebrow;
    if ($("act1-duration") && a1.durationHint) $("act1-duration").textContent = a1.durationHint;
    if ($("act1-sound") && a1.soundReminder) $("act1-sound").textContent = `🎧 ${a1.soundReminder}`;
    if ($("act1-safety") && a1.safetyNote) $("act1-safety").textContent = a1.safetyNote;
    if ($("act1-name-prompt") && a1.namePrompt) $("act1-name-prompt").textContent = a1.namePrompt;
    if ($("start-ritual-btn") && a1.startBtn) $("start-ritual-btn").textContent = a1.startBtn;
    if ($("checkin-prompt") && a1.checkinPrompt) $("checkin-prompt").textContent = a1.checkinPrompt;

    const nameInput = $("player-name-input");
    if (nameInput && a1.defaultName) nameInput.placeholder = a1.defaultName;

    $("start-ritual-btn")?.addEventListener("click", () => {
      bootAudioOnce();
      audioCall("setMood", "winter");
      audioCall("playTouchWarmth");
      const raw = nameInput?.value.trim();
      state.playerName = raw || a1.defaultName || CFG.partnerName || "คนเก่งของเค้า";
      goToStep("1b");
    });

    const slider = $("checkin-slider");
    slider?.addEventListener("input", updateCheckinUI);
    updateCheckinUI();

    $("checkin-next-btn")?.addEventListener("click", () => {
      bootAudioOnce();
      audioCall("playChoice");
      goToStep("1c");
    });

    const step1c = $("step-1c");
    const holdBtn = $("settle-hold-btn");

    const startSettle = (e) => {
      if (state.step !== "1c" || state.settleCompleted) return;
      if (e.target.closest(".top-hud")) return;
      e.preventDefault();
      bootAudioOnce();
      state.settleHolding = true;
      state.settleLastTs = 0;
      holdBtn?.classList.add("is-holding");
      cancelAnimationFrame(state.settleRaf);
      state.settleRaf = requestAnimationFrame(tickSettle);
    };

    const endSettle = () => {
      if (!state.settleHolding) return;
      state.settleHolding = false;
      holdBtn?.classList.remove("is-holding");
    };

    step1c?.addEventListener("pointerdown", startSettle);
    window.addEventListener("pointerup", endSettle);
    window.addEventListener("pointercancel", endSettle);
  }

  /* -------------------- ACT II-Q & ACT III-Q: QUESTIONS -------------------- */

  function renderCurrentQuestion() {
    const isWarmup = state.qGroup === "warmup";
    const list = isWarmup ? getWarmupQs() : getDeepQs();
    const q = list[state.qLocalIdx];
    if (!q) {
      goToStep(isWarmup ? "2rub" : "3hold");
      return;
    }

    const answerSlot = isWarmup ? state.qLocalIdx : getWarmupQs().length + state.qLocalIdx;
    const warmthTable = isWarmup ? [0.22, 0.38] : [0.52, 0.64, 0.74, 0.82];
    setWarmth(warmthTable[state.qLocalIdx] ?? 0.6);

    const u = ensureUniverse();
    u?.setMode?.("ambient");
    if (typeof q.targetIndex === "number") u?.setTarget?.(q.targetIndex, 1400);

    if ($("q-eyebrow")) {
      $("q-eyebrow").textContent = q.eyebrow || (isWarmup ? "อุ่นเครื่องด้วยความทรงจำ" : "ห้องคุยกับตัวเอง");
    }

    if ($("q-progress")) {
      const total = getWarmupQs().length + getDeepQs().length;
      $("q-progress").innerHTML = Array.from({ length: total }, (_, i) => {
        const cls = i < answerSlot ? "is-done" : i === answerSlot ? "is-current" : "";
        return `<span class="q-pip ${cls}"></span>`;
      }).join("");
    }

    if ($("q-prompt")) $("q-prompt").textContent = q.prompt || "";

    const choicesEl = $("q-choices");
    if (choicesEl) {
      choicesEl.innerHTML = "";
      (q.choices || []).forEach((choice, ci) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-pill";
        btn.style.animationDelay = `${ci * 75}ms`;
        btn.textContent = choice.label || "";
        btn.addEventListener("click", (e) => {
          bootAudioOnce();
          audioCall("playChoice");
          btn.classList.add("is-picked");
          spawnSparkles(e.clientX, e.clientY, 12);

          if (performance.now() - state.questionShownAt > 3500) {
            state.hesitated = true;
          }

          state.answers[answerSlot] = choice;
          const whisperText = choice.partnerWhisper || q.defaultPartnerWhisper || "";
          advanceAfterQuestion(isWarmup, list.length, whisperText);
        });
        choicesEl.appendChild(btn);
      });
    }

    const extraEl = $("q-extra");
    const textInput = $("q-text-input");
    const skipBtn = $("q-skip-btn");
    if (extraEl) {
      const showExtra = !isWarmup && q.allowText !== false;
      extraEl.hidden = !showExtra;
      if (textInput) {
        textInput.value = "";
        textInput.placeholder = q.textPlaceholder || "หรือพิมพ์คำตอบในใจของเธอเอง...";
      }
      if (skipBtn) skipBtn.textContent = q.skipLabel || "ข้ามข้อนี้ได้นะ";
    }

    state.questionShownAt = performance.now();
  }

  function advanceAfterQuestion(isWarmup, listLen, whisperText) {
    const goNext = () => {
      if (state.qLocalIdx + 1 < listLen) {
        state.qLocalIdx += 1;
        renderCurrentQuestion();
      } else {
        goToStep(isWarmup ? "2rub" : "3hold");
      }
    };

    if (whisperText) {
      showPartnerWhisper(whisperText, goNext, 2700);
    } else {
      window.setTimeout(goNext, 280);
    }
  }

  function setupQuestionExtras() {
    $("q-text-send-btn")?.addEventListener("click", () => {
      const input = $("q-text-input");
      const val = input?.value.trim();
      if (!val) return;
      bootAudioOnce();
      audioCall("playChoice");
      const q = getDeepQs()[state.qLocalIdx];
      const slot = getWarmupQs().length + state.qLocalIdx;
      state.answers[slot] = {
        id: "custom",
        label: val,
        mirrorPhrase: val,
        customText: val,
      };
      if (input) input.blur();
      advanceAfterQuestion(false, getDeepQs().length, q?.defaultPartnerWhisper || "ขอบคุณที่เล่าให้ฟังนะ... เค้าจะจำคำนี้ไว้เลย");
    });

    $("q-text-input")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        $("q-text-send-btn")?.click();
      }
    });

    $("q-skip-btn")?.addEventListener("click", () => {
      bootAudioOnce();
      const q = getDeepQs()[state.qLocalIdx];
      const slot = getWarmupQs().length + state.qLocalIdx;
      state.answers[slot] = { id: "skipped", skipped: true, label: "", mirrorPhrase: "" };
      advanceAfterQuestion(false, getDeepQs().length, q?.defaultPartnerWhisper || "ไม่เป็นไรเลยนะ ข้ามได้เสมอเลย");
    });

    // Mobile virtual keyboard adjustment via visualViewport
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", () => {
        const diff = Math.max(0, window.innerHeight - window.visualViewport.height);
        document.documentElement.style.setProperty("--kb-offset", diff > 80 ? `${Math.round(diff * 0.85)}px` : "0px");
      });
    }
  }

  /* -------------------- ACT II-RUB: FLORENCE FROSTED POLAROID -------------------- */

  function setupRubBoard() {
    const rub = CFG.rubMemory || {};
    state.rubCleared = false;
    state.rubDown = false;
    state.rubMoveCount = 0;

    if ($("rub-eyebrow") && rub.eyebrow) $("rub-eyebrow").textContent = rub.eyebrow;
    if ($("rub-instruction") && rub.instruction) $("rub-instruction").textContent = rub.instruction;
    if ($("rub-date")) $("rub-date").textContent = rub.date || "";
    if ($("rub-caption")) $("rub-caption").textContent = rub.caption || "";
    if ($("rub-whisper")) {
      $("rub-whisper").textContent = rub.whisper || "";
      $("rub-whisper").hidden = true;
    }
    if ($("rub-peek-all-btn")) $("rub-peek-all-btn").hidden = false;
    if ($("rub-next-btn")) $("rub-next-btn").hidden = true;

    const media = $("rub-media");
    const canvas = $("frost-canvas");
    if (!media || !canvas) return;

    // Remove previous image/svg while keeping frost canvas
    Array.from(media.children).forEach((child) => {
      if (child !== canvas) child.remove();
    });
    delete media.dataset.fellBack;

    if (rub.src) {
      const img = document.createElement("img");
      img.className = "warm-film";
      img.alt = rub.caption || "ความทรงจำของเรา";
      img.src = rub.src;
      media.insertBefore(img, canvas);
      attachPhotoFallback(img, media, rub.fallbackArt || "starry-walk");
    } else {
      const wrap = document.createElement("div");
      wrap.style.width = "100%";
      wrap.style.height = "100%";
      wrap.innerHTML = safeArt(rub.fallbackArt || "starry-walk");
      media.insertBefore(wrap, canvas);
    }

    canvas.classList.remove("is-cleared");
    const rect = media.getBoundingClientRect();
    const cw = Math.max(200, Math.round(rect.width || 272));
    const ch = Math.max(160, Math.round(rect.height || 224));
    canvas.width = cw;
    canvas.height = ch;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "source-over";
    const grad = ctx.createLinearGradient(0, 0, cw, ch);
    grad.addColorStop(0, "rgba(218, 232, 248, 0.94)");
    grad.addColorStop(0.5, "rgba(232, 241, 252, 0.92)");
    grad.addColorStop(1, "rgba(208, 224, 244, 0.95)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle frost crystals
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    for (let i = 0; i < 65; i++) {
      const x = Math.random() * cw;
      const y = Math.random() * ch;
      const r = 1 + Math.random() * 2.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '600 15px "Mali", "Noto Sans Thai", sans-serif';
    ctx.fillStyle = "rgba(80, 102, 138, 0.72)";
    ctx.textAlign = "center";
    ctx.fillText("ถูเบา ๆ เพื่อเช็ดเกล็ดหิมะ ❄️", cw / 2, ch / 2);
  }

  function completeRub() {
    if (state.rubCleared) return;
    state.rubCleared = true;
    const canvas = $("frost-canvas");
    canvas?.classList.add("is-cleared");
    if ($("rub-whisper")) $("rub-whisper").hidden = false;
    if ($("rub-peek-all-btn")) $("rub-peek-all-btn").hidden = true;
    if ($("rub-next-btn")) $("rub-next-btn").hidden = false;
    audioCall("playTouchWarmth");
    const media = $("rub-media");
    if (media) {
      const r = media.getBoundingClientRect();
      spawnSparkles(r.left + r.width / 2, r.top + r.height / 2, 18);
    }
  }

  function checkFrostClearedPct(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return 0;
    const { width, height } = canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let cleared = 0;
    let total = 0;
    for (let y = 0; y < height; y += 8) {
      for (let x = 0; x < width; x += 8) {
        total += 1;
        if (data[(y * width + x) * 4 + 3] < 40) cleared += 1;
      }
    }
    return total ? cleared / total : 0;
  }

  function setupRubEvents() {
    const canvas = $("frost-canvas");
    if (!canvas) return;

    const eraseAt = (clientX, clientY) => {
      if (state.rubCleared) return;
      const r = canvas.getBoundingClientRect();
      const x = ((clientX - r.left) / Math.max(1, r.width)) * canvas.width;
      const y = ((clientY - r.top) / Math.max(1, r.height)) * canvas.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.globalCompositeOperation = "destination-out";
      const rad = 28;
      const g = ctx.createRadialGradient(x, y, rad * 0.3, x, y, rad);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();

      audioCall("playRub");
      state.rubMoveCount += 1;
      if (state.rubMoveCount % 6 === 0 && checkFrostClearedPct(canvas) > 0.45) {
        completeRub();
      }
    };

    canvas.addEventListener("pointerdown", (e) => {
      bootAudioOnce();
      state.rubDown = true;
      canvas.setPointerCapture?.(e.pointerId);
      eraseAt(e.clientX, e.clientY);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!state.rubDown) return;
      eraseAt(e.clientX, e.clientY);
    });
    canvas.addEventListener("pointerup", () => { state.rubDown = false; });
    canvas.addEventListener("pointercancel", () => { state.rubDown = false; });

    $("rub-peek-all-btn")?.addEventListener("click", () => {
      bootAudioOnce();
      completeRub();
    });

    $("rub-next-btn")?.addEventListener("click", () => {
      audioCall("playChoice");
      goToStep("3q", 0);
    });
  }

  /* -------------------- ACT III-HOLD: KEEP THE HEART ALIVE -------------------- */

  function handleHeartHoldProgress(p) {
    state.holdProgress = Math.max(0, Math.min(1, Number(p) || 0));
    setRingStroke("hold-progress-circle", state.holdProgress);
    audioCall("setHoldIntensity", state.holdProgress);

    const h = CFG.act3Hold || {};
    const lines = h.holdingLines || ["อุ่นขึ้นแล้ว...", "อีกนิดเดียวนะ อย่าเพิ่งปล่อยมือ...", "ความอุ่นของเธอดึงมันกลับมาแล้ว ♡"];
    const msgEl = $("act3-message");
    if (msgEl && !state.holdHeartDone) {
      if (state.holdProgress <= 0.03) msgEl.textContent = h.intro || "บางสิ่งที่สำคัญที่สุด มักจะเปราะบางกว่าที่เราคิด...";
      else if (state.holdProgress < 0.38) msgEl.textContent = lines[0];
      else if (state.holdProgress < 0.78) msgEl.textContent = lines[1] || lines[0];
      else msgEl.textContent = lines[2] || lines[1];
    }
  }

  function handleHeartHoldComplete() {
    if (state.holdHeartDone) return;
    state.holdHeartDone = true;
    state.isHoldingHeart = false;
    setRingStroke("hold-progress-circle", 1);
    setWarmth(0.95);
    audioCall("playClimaxBurst");

    const btn = $("hold-heart-btn");
    btn?.classList.remove("is-holding");
    if (btn) {
      const r = btn.getBoundingClientRect();
      spawnSparkles(r.left + r.width / 2, r.top + r.height / 2, 28);
    }
    const msgEl = $("act3-message");
    if (msgEl) msgEl.textContent = CFG.act3Hold?.completeLine || "ขอบคุณที่ไม่ปล่อยมือนะ";
    window.setTimeout(() => {
      if (state.step === "3hold") goToStep("4");
    }, 1250);
  }

  function enterAct3Hold() {
    showCanvas("universe");
    state.holdHeartDone = false;
    state.isHoldingHeart = false;
    state.holdProgress = 0;
    setRingStroke("hold-progress-circle", 0);
    setWarmth(0.76);
    audioCall("setMood", "heartbeat");
    audioCall("setHoldIntensity", 0);

    const h = CFG.act3Hold || {};
    if ($("act3-eyebrow") && h.eyebrow) $("act3-eyebrow").textContent = h.eyebrow;
    if ($("act3-message") && h.intro) $("act3-message").textContent = h.intro;
    if ($("act3-instruction") && h.instruction) $("act3-instruction").textContent = h.instruction;

    setVisibleSection("step-3hold");
    const u = ensureUniverse();
    u?.setTarget?.(4, 1500);
    u?.setMode?.("hold-heart");
    u?.setHoldActive?.(false);
  }

  function setupAct3Hold() {
    const el = $("step-3hold");
    const btn = $("hold-heart-btn");

    const start = (e) => {
      if (state.step !== "3hold" || state.holdHeartDone) return;
      if (e.target.closest(".top-hud")) return;
      e.preventDefault();
      bootAudioOnce();
      state.isHoldingHeart = true;
      btn?.classList.add("is-holding");
      state.universe?.setHoldActive?.(true);
    };

    const stop = () => {
      if (!state.isHoldingHeart) return;
      state.isHoldingHeart = false;
      btn?.classList.remove("is-holding");
      if (!state.holdHeartDone) state.universe?.setHoldActive?.(false);
    };

    el?.addEventListener("pointerdown", start);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  }

  /* -------------------- ACT IV: DELIBERATE SILENCE -> MIRROR REVEAL -------------------- */

  function buildMirrorLinesList() {
    const builder = CFG.act4?.buildMirrorLines;
    if (typeof builder === "function") {
      try {
        const res = builder({
          playerName: state.playerName,
          checkinLevel: state.checkinLevel,
          answers: state.answers,
          hesitated: state.hesitated,
        });
        if (Array.isArray(res) && res.length > 0) return res;
      } catch {
        /* fallback */
      }
    }
    return [
      `คืนนี้ไม่ต้องเข้มแข็งคนเดียวอีกแล้วนะ ${state.playerName}...`,
      "สุขสันต์วันครบรอบวันที่ 24 และคริสต์มาสวันที่ 25 นะ ♡",
    ];
  }

  function showMirrorLine(idx) {
    const el = $("mirror-line");
    const dots = $("mirror-dots");
    const lines = state.mirrorLines;
    if (!el) return;

    el.classList.remove("is-shown");
    window.setTimeout(() => {
      el.textContent = lines[idx] || "";
      el.classList.add("is-shown");
    }, 180);

    if (dots) {
      dots.innerHTML = lines
        .map((_, i) => `<span class="mirror-dot${i === idx ? " is-active" : ""}"></span>`)
        .join("");
    }

    window.clearTimeout(state.mirrorTimer);
    if (idx < lines.length - 1) {
      state.mirrorTimer = window.setTimeout(() => {
        if (state.step === "4") advanceMirror();
      }, 3800);
    } else {
      if ($("mirror-hint")) $("mirror-hint").textContent = "แตะเพื่อเข้าไปยังของขวัญคืนนี้ ✨";
      state.mirrorTimer = window.setTimeout(() => {
        if (state.step === "4") goToStep("5crystal");
      }, 3800);
    }
  }

  function advanceMirror() {
    window.clearTimeout(state.mirrorTimer);
    if (state.mirrorIdx + 1 < state.mirrorLines.length) {
      state.mirrorIdx += 1;
      audioCall("playTouchWarmth");
      showMirrorLine(state.mirrorIdx);
    } else {
      goToStep("5crystal");
    }
  }

  function enterAct4Mirror(skipSilence = false) {
    showCanvas("universe");
    setWarmth(1);
    const u = ensureUniverse();
    u?.setMode?.("vortex");
    u?.setTarget?.(5, 1400);

    // Pre-warm tree paused so Act V opens instantaneously
    const pre = ensureTreeViewer();
    pre?.setPaused?.(true);

    setVisibleSection("step-4");
    state.mirrorLines = buildMirrorLinesList();
    state.mirrorIdx = 0;

    const lineEl = $("mirror-line");
    if (lineEl) {
      lineEl.classList.remove("is-shown");
      lineEl.textContent = "";
    }
    if ($("mirror-hint")) $("mirror-hint").textContent = "แตะเพื่ออ่านต่อ";

    if (skipSilence) {
      audioCall("setMood", "climax");
      showMirrorLine(0);
    } else {
      audioCall("enterSilence", 1800);
      state.silenceTimer = window.setTimeout(() => {
        audioCall("setMood", "climax");
        if (state.step === "4") showMirrorLine(0);
      }, 1500);
    }
  }

  function setupAct4() {
    $("step-4")?.addEventListener("click", (e) => {
      if (state.step !== "4") return;
      if (e.target.closest(".top-hud")) return;
      advanceMirror();
    });
  }

  /* -------------------- ACT V: CRYSTALLIZE + SANCTUARY + PNG KEEPSAKE -------------------- */

  function enterAct5Crystal() {
    state.act5Form = "tree";
    showCanvas("tree");
    const t = ensureTreeViewer();
    if (t?.ready) t.triggerLightUp?.();

    const c = CFG.crystallize || {};
    if ($("crystal-eyebrow") && c.eyebrow) $("crystal-eyebrow").textContent = c.eyebrow;
    if ($("crystal-prompt") && c.prompt) $("crystal-prompt").textContent = c.prompt;
    if ($("crystal-input")) {
      $("crystal-input").placeholder = c.placeholder || "พิมพ์ 1 คำของเธอ หรือเลือกด้านล่าง...";
      $("crystal-input").value = state.nextYearWord || "";
    }
    if ($("crystal-confirm-btn") && c.confirmBtn) $("crystal-confirm-btn").textContent = c.confirmBtn;

    const chipsEl = $("crystal-chips");
    if (chipsEl) {
      const chips = Array.isArray(c.chips) ? c.chips : ["ความสบายใจ", "อยู่ข้างกันไปนาน ๆ"];
      chipsEl.innerHTML = "";
      chips.forEach((word) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "crystal-chip" + (state.nextYearWord === word ? " is-active" : "");
        b.textContent = word;
        b.addEventListener("click", () => {
          state.nextYearWord = word;
          if ($("crystal-input")) $("crystal-input").value = word;
          chipsEl.querySelectorAll(".crystal-chip").forEach((el) => el.classList.toggle("is-active", el === b));
          audioCall("playSpark");
        });
        chipsEl.appendChild(b);
      });
    }

    setVisibleSection("step-5crystal");
  }

  function hideAct5Whisper() {
    if (state.whisperHidden) return;
    state.whisperHidden = true;
    window.clearTimeout(state.act5WhisperTimer);
    $("act5-whisper")?.classList.add("is-faded");
  }

  function setAct5Mode(form) {
    const mode = ["tree", "rose", "heart"].includes(form) ? form : "tree";
    state.act5Form = mode;
    document.querySelectorAll(".switch-pill").forEach((p) => {
      const active = p.dataset.form === mode;
      p.classList.toggle("is-active", active);
      p.setAttribute("aria-selected", active ? "true" : "false");
    });

    if (mode === "tree") {
      showCanvas("tree");
      const t = ensureTreeViewer();
      if (t?.ready) t.triggerLightUp?.();
    } else {
      showCanvas("universe");
      const u = ensureUniverse();
      u?.setMode?.("showcase");
      u?.setWarmth?.(mode === "rose" ? 0.92 : 1.0);
      u?.setTarget?.(mode === "rose" ? 1 : 4, 950);
    }
  }

  function enterAct5Sanctuary() {
    setWarmth(1);
    audioCall("setMood", "climax");
    if ($("act5-badge") && CFG.act5?.badge) $("act5-badge").textContent = CFG.act5.badge;
    if ($("act5-whisper") && CFG.act5?.subtitle) $("act5-whisper").textContent = CFG.act5.subtitle;

    state.whisperHidden = false;
    $("act5-whisper")?.classList.remove("is-faded");
    window.clearTimeout(state.act5WhisperTimer);
    state.act5WhisperTimer = window.setTimeout(hideAct5Whisper, 4500);

    setVisibleSection("step-5sanctuary");
    setAct5Mode(state.act5Form || "tree");
  }

  function renderMemoryOrbs() {
    const layer = $("memory-orbs-layer");
    if (!layer) return;
    const orbs = Array.isArray(CFG.act5?.memoryOrbs) ? CFG.act5.memoryOrbs.slice(0, 4) : [];
    const tints = [
      ["rgba(108,204,248,0.45)", "rgba(108,204,248,0.65)", "✦"],
      ["rgba(249,168,201,0.45)", "rgba(249,168,201,0.65)", "✿"],
      ["rgba(255,228,112,0.42)", "rgba(255,216,138,0.65)", "☾"],
      ["rgba(255,173,84,0.42)", "rgba(255,180,104,0.65)", "♡"],
    ];

    layer.innerHTML = "";
    orbs.forEach((orb, idx) => {
      const [tint, glow, sym] = tints[idx % tints.length];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `memory-orb pos-${idx}`;
      btn.style.setProperty("--orb-tint", tint);
      btn.style.setProperty("--orb-glow", glow);
      btn.innerHTML =
        `<span class="orb-sphere" aria-hidden="true">${sym}</span>` +
        `<span class="orb-label">${escapeHtml(orb.label || orb.date || "ความทรงจำ")}</span>`;
      btn.addEventListener("click", () => openMemoryOrb(idx));
      layer.appendChild(btn);
    });
  }

  function openMemoryOrb(idx) {
    const orbs = Array.isArray(CFG.act5?.memoryOrbs) ? CFG.act5.memoryOrbs : [];
    const mem = orbs[idx];
    if (!mem) return;
    audioCall("playOrb");
    closeModal();

    const modal = $("orb-modal");
    const mount = $("orb-polaroid-mount");
    if (!modal || !mount) return;
    state.activeOrbFlipped = false;

    const flipper = document.createElement("div");
    flipper.className = "polaroid-flipper";

    const front = document.createElement("div");
    front.className = "polaroid-face";

    const media = document.createElement("div");
    media.className = "polaroid-media";

    if (mem.mode === "illustrated") {
      media.innerHTML = safeArt(mem.art || mem.fallbackArt, "starry-walk");
    } else if (mem.mode === "photo" || mem.mode === "peek") {
      const img = document.createElement("img");
      img.className = "warm-film";
      img.alt = mem.caption || "ความทรงจำของเรา";
      img.src = mem.src || "";
      media.appendChild(img);
      attachPhotoFallback(img, media, mem.fallbackArt || (mem.mode === "peek" ? "shy-usahana" : "snowglobe"));

      if (mem.mode === "peek") {
        const overlay = document.createElement("div");
        overlay.className = "peek-overlay";
        overlay.innerHTML =
          `<div class="peek-badge-art" aria-hidden="true">${safeArt("mini-usahana")}</div>` +
          `<p class="peek-text">${escapeHtml(mem.stickerText || "ห้ามแอบดูนะ 🙈 (แตะเพื่อแง้ม)")}</p>`;
        const reclose = document.createElement("button");
        reclose.type = "button";
        reclose.className = "peek-reclose-chip";
        reclose.textContent = "ปิดรูป 🙈";

        let locked = false;
        let t = 0;
        let held = false;
        const setPeek = (open) => {
          overlay.classList.toggle("is-peeking", open);
          media.classList.toggle("is-peeked", open);
        };
        overlay.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          held = false;
          t = window.setTimeout(() => { held = true; setPeek(true); audioCall("playSpark"); }, 180);
        });
        overlay.addEventListener("pointerup", (e) => {
          e.stopPropagation();
          window.clearTimeout(t);
          if (held) { setPeek(locked); held = false; }
          else { locked = !locked; setPeek(locked); if (locked) audioCall("playSpark"); }
        });
        reclose.addEventListener("click", (e) => { e.stopPropagation(); locked = false; setPeek(false); });
        media.appendChild(overlay);
        media.appendChild(reclose);
      }
    } else {
      media.innerHTML = safeArt(mem.art || mem.fallbackArt, "snowglobe");
    }

    const cap = document.createElement("div");
    cap.className = "polaroid-caption-area";
    cap.innerHTML =
      `<div><p class="polaroid-date">${escapeHtml(mem.date || mem.label || "")}</p><p class="polaroid-caption">${escapeHtml(mem.caption || "")}</p></div>` +
      `<button type="button" class="flip-pill-btn">พลิกการ์ด ↻</button>`;

    const toggleFlip = (e) => {
      e.stopPropagation();
      state.activeOrbFlipped = !state.activeOrbFlipped;
      flipper.classList.toggle("is-flipped", state.activeOrbFlipped);
      audioCall("playSpark");
    };
    cap.addEventListener("click", toggleFlip);

    front.appendChild(media);
    front.appendChild(cap);

    const back = document.createElement("div");
    back.className = "polaroid-face polaroid-back";
    back.innerHTML =
      `<div class="back-top-ornament"><span>${escapeHtml(mem.date || mem.label || "ความทรงจำ")}</span><span>♡</span></div>` +
      `<p class="back-note-body">${escapeHtml(mem.backNote || "")}</p>` +
      `<div class="back-footer"><span class="letter-divider"><i class="dot-blue"></i><i class="dot-pink"></i><i class="dot-yellow"></i><i class="dot-orange"></i></span><button type="button" class="flip-pill-btn">← พลิกกลับ</button></div>`;
    back.addEventListener("click", toggleFlip);

    flipper.appendChild(front);
    flipper.appendChild(back);
    mount.innerHTML = "";
    mount.appendChild(flipper);
    modal.hidden = false;
  }

  /* -------------------- DIRECT-CANVAS 900x1320 PNG KEEPSAKE -------------------- */

  function drawWrappedText(ctx, text, cx, startY, maxWidth, lineHeight) {
    const raw = String(text || "");
    // Segment Thai cleanly using Intl.Segmenter when available
    let tokens;
    if (typeof Intl !== "undefined" && Intl.Segmenter) {
      const seg = new Intl.Segmenter("th", { granularity: "word" });
      tokens = Array.from(seg.segment(raw), (s) => s.segment);
    } else {
      tokens = raw.split(/(\s+)/);
    }

    const lines = [];
    let current = "";
    for (const tok of tokens) {
      const test = current + tok;
      if (ctx.measureText(test).width > maxWidth && current.trim().length > 0) {
        lines.push(current.trim());
        current = tok.trimStart();
      } else {
        current = test;
      }
    }
    if (current.trim()) lines.push(current.trim());

    let y = startY;
    for (const line of lines) {
      ctx.fillText(line, cx, y);
      y += lineHeight;
    }
    return y;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  async function generateKeepsakeDataUrl() {
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    } catch {
      /* ignore font wait errors */
    }

    const W = 900;
    const H = 1320;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    // 1. Rich midnight-to-rose twilight gradient sky
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b122b");
    bg.addColorStop(0.42, "#1f1838");
    bg.addColorStop(0.76, "#3a1e3c");
    bg.addColorStop(1, "#1b1428");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Soft glowing halos
    const glow1 = ctx.createRadialGradient(W * 0.5, 290, 20, W * 0.5, 290, 390);
    glow1.addColorStop(0, "rgba(255, 212, 138, 0.28)");
    glow1.addColorStop(0.55, "rgba(249, 168, 201, 0.14)");
    glow1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    const glow2 = ctx.createRadialGradient(W * 0.5, 920, 10, W * 0.5, 920, 360);
    glow2.addColorStop(0, "rgba(249, 150, 192, 0.22)");
    glow2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // Twinkling stars
    for (let i = 0; i < 88; i++) {
      const sx = ((i * 197 + 53) % (W - 80)) + 40;
      const sy = ((i * 313 + 71) % (H - 120)) + 60;
      const sr = (i % 5 === 0) ? 2.8 : (i % 2 === 0 ? 1.8 : 1.1);
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,232,175,0.75)" : "rgba(255,250,244,0.52)";
      ctx.fill();
    }

    // 2. Delicate double gold frame
    roundRectPath(ctx, 42, 42, W - 84, H - 84, 34);
    ctx.strokeStyle = "rgba(255, 224, 164, 0.45)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    roundRectPath(ctx, 56, 56, W - 112, H - 112, 26);
    ctx.strokeStyle = "rgba(255, 224, 164, 0.2)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 3. Usahana 5-petal orange flower with yellow heart emblem
    ctx.save();
    ctx.translate(W / 2, 165);
    const flowerGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 74);
    flowerGlow.addColorStop(0, "rgba(255, 228, 112, 0.42)");
    flowerGlow.addColorStop(1, "rgba(255, 228, 112, 0)");
    ctx.fillStyle = flowerGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.fillStyle = "#FA900C";
      ctx.beginPath();
      ctx.ellipse(0, -28, 16, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#FFE430";
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Date badge & partner nickname
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd88a";
    ctx.font = '600 28px "Noto Sans Thai", sans-serif';
    ctx.fillText("24 • 25 ธันวาคม", W / 2, 278);

    ctx.fillStyle = "rgba(255, 240, 224, 0.78)";
    ctx.font = '500 24px "Noto Sans Thai", sans-serif';
    ctx.fillText(`บันทึกหัวใจของ ${state.playerName}`, W / 2, 330);

    // Subtle divider line
    ctx.strokeStyle = "rgba(255, 216, 138, 0.36)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 120, 368);
    ctx.lineTo(W / 2 + 120, 368);
    ctx.stroke();

    // 5. Personalized Heart Archetype
    let summary = {
      archetypeTitle: "หัวใจที่อบอุ่นในคืนฤดูหนาว",
      archetypeDesc: "ขอบคุณที่อ่อนโยนและเดินข้าง ๆ กันมาตลอดนะ",
    };
    if (typeof CFG.act5?.buildResultSummary === "function") {
      try {
        const s = CFG.act5.buildResultSummary(state.answers);
        if (s?.archetypeTitle) summary = s;
      } catch {
        /* fallback */
      }
    }

    ctx.fillStyle = "#fff8eb";
    ctx.font = '700 42px "Mali", "Noto Sans Thai", sans-serif';
    let curY = drawWrappedText(ctx, summary.archetypeTitle, W / 2, 462, W - 160, 62);

    ctx.fillStyle = "rgba(255, 238, 222, 0.88)";
    ctx.font = '400 26px "Mali", "Noto Sans Thai", sans-serif';
    curY = drawWrappedText(ctx, summary.archetypeDesc, W / 2, curY + 26, W - 170, 46);

    // 6. Highlighted pill for 1-Word Next Year Crystallization
    const chosenWord = state.nextYearWord || (CFG.crystallize?.chips?.[0] ?? "อยู่ข้างกันไปนาน ๆ");
    const boxY = Math.max(curY + 42, 770);
    roundRectPath(ctx, 110, boxY, W - 220, 168, 28);
    ctx.fillStyle = "rgba(255, 248, 232, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 216, 138, 0.56)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 224, 164, 0.9)";
    ctx.font = '500 22px "Noto Sans Thai", sans-serif';
    ctx.fillText("1 คำที่อยากพาไปด้วยกันในปีหน้า", W / 2, boxY + 58);

    ctx.fillStyle = "#ffefca";
    ctx.font = '700 38px "Mali", "Noto Sans Thai", sans-serif';
    drawWrappedText(ctx, `“${chosenWord}”`, W / 2, boxY + 120, W - 270, 48);

    // 7. Live anniversary days counter
    const days = getDaysTogether();
    const dayLine = days === null
      ? "ทุกวันที่มีเธอคือวันที่ดีที่สุด ♡"
      : days < 0
        ? `นับถอยหลังอีก ${Math.abs(days)} วันสู่วันครบรอบ`
        : `เดินทางด้วยกันมา ${days} วันแล้วนะ`;
    ctx.fillStyle = "rgba(249, 188, 214, 0.95)";
    ctx.font = '600 25px "Noto Sans Thai", sans-serif';
    ctx.fillText(dayLine, W / 2, boxY + 238);

    // 8. Closing line & pastel Usahana dots
    const dotColors = ["#6cccf8", "#f9a8c9", "#ffe470", "#ffad54"];
    dotColors.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(W / 2 - 42 + i * 28, H - 182, 7, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });

    const closing = CFG.act5?.keepsakeClosing || "ปิดหน้าจอแล้วหันมากอดกันในชีวิตจริงนะ ♡";
    ctx.fillStyle = "rgba(255, 244, 228, 0.9)";
    ctx.font = '500 23px "Mali", "Noto Sans Thai", sans-serif';
    drawWrappedText(ctx, closing, W / 2, H - 128, W - 150, 36);

    const url = c.toDataURL("image/png");
    state.keepsakeDataUrl = url;
    return url;
  }

  async function openResultLetter() {
    audioCall("playOrb");
    closeModal();

    const modal = $("result-modal");
    if (!modal) return;

    if ($("result-card-eyebrow")) {
      $("result-card-eyebrow").textContent = CFG.act5?.resultCardTitle || "ผลลัพธ์หัวใจของเธอในคืนนี้";
    }
    if ($("letter-title")) $("letter-title").textContent = CFG.act5?.letterTitle || "ถึงคนเก่งในคืนครบรอบและคริสต์มาส";
    if ($("letter-body")) {
      const paras = Array.isArray(CFG.act5?.letterParagraphs) ? CFG.act5.letterParagraphs : [];
      $("letter-body").innerHTML = paras.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    }
    if ($("letter-signoff")) $("letter-signoff").textContent = CFG.act5?.letterSignoff || "รักเธอเสมอในทุกฤดูหนาว ❄️♡";
    if ($("letter-sender")) $("letter-sender").textContent = CFG.senderName ? `— ${CFG.senderName}` : "";
    if ($("keepsake-closing")) {
      $("keepsake-closing").textContent = CFG.act5?.keepsakeClosing || "ปิดหน้าจอแล้วหันมากอดกันในชีวิตจริงนะ ♡";
    }

    modal.hidden = false;

    const url = await generateKeepsakeDataUrl();
    const imgEl = $("keepsake-img");
    if (imgEl && url) imgEl.src = url;
  }

  function closeModal() {
    if ($("orb-modal")) $("orb-modal").hidden = true;
    if ($("result-modal")) $("result-modal").hidden = true;
  }

  function setupAct5() {
    renderMemoryOrbs();

    $("crystal-confirm-btn")?.addEventListener("click", () => {
      const val = $("crystal-input")?.value.trim();
      if (val) state.nextYearWord = val;
      else if (!state.nextYearWord) state.nextYearWord = CFG.crystallize?.chips?.[0] || "อยู่ข้างกันไปนาน ๆ";
      audioCall("playClimaxBurst");
      goToStep("5sanctuary");
    });

    document.querySelectorAll(".switch-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        audioCall("playSpark");
        setAct5Mode(pill.dataset.form);
      });
    });

    $("open-letter-btn")?.addEventListener("click", () => {
      openResultLetter();
    });

    $("share-keepsake-btn")?.addEventListener("click", async () => {
      const url = state.keepsakeDataUrl || (await generateKeepsakeDataUrl());
      try {
        const res = await fetch(url);
        const blob = await res.blob();
        const file = new File([blob], "usahana-24-25-dec.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: "24 • 25 ธันวาคม" });
          return;
        }
      } catch {
        /* fallback to download */
      }
      try {
        const a = document.createElement("a");
        a.href = url;
        a.download = "usahana-24-25-dec.png";
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch {
        /* user can long-press image */
      }
    });

    // Sky wishing sparks in Rose / Heart showcase mode
    const uCanvas = $("universe-canvas");
    if (uCanvas) {
      let px = 0, py = 0, moved = false;
      uCanvas.addEventListener("pointerdown", (e) => { px = e.clientX; py = e.clientY; moved = false; });
      uCanvas.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - px, e.clientY - py) > 10) moved = true; });
      uCanvas.addEventListener("pointerup", (e) => {
        if (state.step === "5sanctuary" && state.act5Form !== "tree" && !moved) {
          state.universe?.spawnSpark?.(e.clientX / Math.max(1, window.innerWidth), e.clientY / Math.max(1, window.innerHeight));
          spawnSparkles(e.clientX, e.clientY, 10);
          audioCall("playSpark");
        }
      });
    }

    document.querySelectorAll("[data-close-modal]").forEach((btn) => btn.addEventListener("click", closeModal));
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      bd.addEventListener("click", (e) => { if (e.target === bd) closeModal(); });
    });

    $("replay-btn")?.addEventListener("click", () => {
      closeModal();
      state.answers = [];
      state.hesitated = false;
      state.nextYearWord = "";
      state.act5Form = "tree";
      goToStep("1a");
    });

    window.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
  }

  /* -------------------- QA DEBUG HOOK -------------------- */

  window.__STORY_DEBUG__ = {
    goToStep: (stepName, extra) => {
      if (stepName === "4") {
        enterAct4Mirror(true);
        state.act = 4;
        state.step = "4";
        state.maxVisitedAct = Math.max(state.maxVisitedAct, 4);
        updateActDots();
        return;
      }
      goToStep(stepName, extra);
    },
    setAct5Mode: (mode) => {
      if (state.step !== "5sanctuary") goToStep("5sanctuary");
      setAct5Mode(mode);
    },
    openMemoryOrb: (i) => openMemoryOrb(Number(i) || 0),
    openResultLetter: () => openResultLetter(),
    completeRub: () => completeRub(),
    answerAllAndMirror: () => {
      state.playerName = state.playerName || "คนเก่งของเค้า";
      state.checkinLevel = 3;
      state.hesitated = true;
      const wqs = getWarmupQs();
      const dqs = getDeepQs();
      state.answers = [
        wqs[0]?.choices?.[0],
        wqs[1]?.choices?.[1] || wqs[1]?.choices?.[0],
        dqs[0]?.choices?.[0],
        dqs[1]?.choices?.[1] || dqs[1]?.choices?.[0],
        dqs[2]?.choices?.[0],
        { id: "custom", label: "อยากพักผ่อนแบบไม่รู้สึกผิด", mirrorPhrase: "อยากพักผ่อนแบบไม่รู้สึกผิด", customText: "อยากพักผ่อนแบบไม่รู้สึกผิด" },
      ];
      state.nextYearWord = "ความสบายใจ";
      enterAct4Mirror(true);
      state.act = 4;
      state.step = "4";
      state.maxVisitedAct = Math.max(state.maxVisitedAct, 4);
      updateActDots();
    },
    getUniverse: () => ensureUniverse(),
    getTreeViewer: () => ensureTreeViewer(),
  };

  /* -------------------- BOOT -------------------- */

  function init() {
    skyFX.start();
    setupHUD();
    setupPartnerWhisper();
    setupAct1();
    setupQuestionExtras();
    setupRubEvents();
    setupAct3Hold();
    setupAct4();
    setupAct5();

    window.addEventListener("resize", () => {
      state.universe?.resize?.();
      state.treeViewer?.resize?.();
    });

    ensureUniverse();
    goToStep("1a");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
