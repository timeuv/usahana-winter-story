/* ==========================================================================
   Usahana Winter Storybook V2 — 5-Act Cinematic 3D Psychological Story
   Dual WebGL Stage: ParticleUniverse (morphs.bin) + UsahanaTreeViewer (tree.bin)
   ========================================================================== */

(function () {
  "use strict";

  const CFG = window.STORY_CONFIG || {};
  const ART = window.USAHANA_ART || {};
  const AUDIO = window.StoryAudio || null;

  const HOLD_RING_CIRCUMFERENCE = 2 * Math.PI * 48; // 301.59

  const state = {
    act: 1,
    maxVisitedAct: 1,
    warmth: 0,
    audioBooted: false,

    // Act II psychological state
    qIndex: 0,
    answers: [],
    questionShownAt: 0,
    hesitated: false,
    isSwappingQ: false,

    // Act III hold state
    holdProgress: 0,
    isHolding: false,
    holdCompleted: false,

    // Act IV mirror state
    mirrorLines: [],
    mirrorIdx: 0,
    mirrorTimer: null,

    // Act V state
    act5Form: "tree", // "tree" | "rose" | "heart"
    whisperHidden: false,
    whisperTimer: null,
    counterTimer: null,
    activeOrbFlipped: false,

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

  let svgInstanceSeq = 0;

  function scopeSvgIds(svgMarkup) {
    if (!svgMarkup || typeof svgMarkup !== "string") return "";
    const ids = new Set();
    svgMarkup.replace(/\bid=(["'])([^"']+)\1/g, (_, _q, id) => {
      ids.add(id);
      return _;
    });
    if (ids.size === 0) return svgMarkup;

    svgInstanceSeq += 1;
    const prefix = `u${svgInstanceSeq}_`;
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
      if (AUDIO && typeof AUDIO[method] === "function") {
        return AUDIO[method](...args);
      }
    } catch {
      /* never block visual flow on audio */
    }
    return undefined;
  }

  function setWarmth(w) {
    const clamped = Math.max(0, Math.min(1, Number(w) || 0));
    state.warmth = clamped;
    document.documentElement.style.setProperty("--warmth", clamped.toFixed(3));
    state.universe?.setWarmth?.(clamped);
  }

  function spawnSparkles(x, y, count = 18) {
    const layer = $("sparkle-layer");
    if (!layer) return;
    const colors = ["#ffd88a", "#fff2c2", "#f9a8c9", "#9fd8ff", "#ffe470"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "burst-sparkle";
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 34 + Math.random() * 96;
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

  /* -------------------- SUBTLE AMBIENT STAR/SNOW CANVAS -------------------- */

  const skyFX = (function createSkyFX() {
    const canvas = $("sky-canvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let last = 0;
    let stars = [];
    let flakes = [];
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function seed() {
      const sCount = Math.min(54, Math.max(28, Math.round((width * height) / 17000)));
      stars = Array.from({ length: sCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.85,
        r: 0.6 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.55 + Math.random() * 1.1,
      }));
      const fCount = Math.min(28, Math.max(16, Math.round((width * height) / 30000)));
      flakes = Array.from({ length: fCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.9 + Math.random() * 1.7,
        vy: 10 + Math.random() * 18,
        sway: Math.random() * Math.PI * 2,
        alpha: 0.14 + Math.random() * 0.28,
      }));
    }

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function frame(ts) {
      if (!ctx) return;
      const dt = last ? Math.min((ts - last) / 1000, 0.05) : 0.016;
      last = ts;
      const sec = ts * 0.001;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const a = 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(sec * s.speed + s.phase));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 240, 210, ${a.toFixed(3)})`;
        ctx.fill();
      }

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!reduced) {
          f.y += f.vy * dt;
          f.x += Math.sin(sec * 0.65 + f.sway) * 8 * dt;
          if (f.y > height + 6) {
            f.y = -6;
            f.x = Math.random() * width;
          }
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 252, 246, ${f.alpha.toFixed(3)})`;
        ctx.fill();
      }

      if (!reduced) rafId = window.requestAnimationFrame(frame);
    }

    function start() {
      if (!canvas || !ctx) return;
      resize();
      window.addEventListener("resize", resize);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        } else if (!reduced && !rafId) {
          last = 0;
          rafId = window.requestAnimationFrame(frame);
        }
      });
      if (reduced) frame(1000);
      else rafId = window.requestAnimationFrame(frame);
    }

    return { start };
  })();

  /* -------------------- DUAL WEBGL ENGINE LIFECYCLE -------------------- */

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
        onHoldProgress: (p) => handleHoldProgress(p),
        onHoldComplete: () => handleHoldComplete(),
        onFirstTouch: () => hideAct5Whisper(),
      });
      state.universe = u;

      Promise.resolve(u.readyPromise)
        .then(() => {
          hideLoader();
          u.resize?.();
          u.setWarmth?.(state.warmth);
          if (state.act === 1) {
            u.setTarget?.(0, 0);
            u.setMode?.("ambient");
          } else if (state.act === 2) {
            const q = getQuestions()[state.qIndex];
            if (q) u.setTarget?.(q.targetIndex, 900);
            u.setMode?.("ambient");
          } else if (state.act === 3) {
            u.setTarget?.(4, 900);
            u.setMode?.("hold-heart");
          } else if (state.act === 4) {
            u.setTarget?.(5, 900);
            u.setMode?.("vortex");
          } else if (state.act === 5 && state.act5Form !== "tree") {
            u.setMode?.("showcase");
            u.setTarget?.(state.act5Form === "rose" ? 1 : 4, 800);
          }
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
    if (!canvas || typeof window.UsahanaTreeViewer !== "function") {
      return null;
    }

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

  /* -------------------- TOP HUD & AUDIO -------------------- */

  function updateActDots() {
    document.querySelectorAll(".act-dot").forEach((dot) => {
      const n = Number(dot.dataset.act);
      dot.classList.toggle("is-active", n === state.act);
      dot.classList.toggle("is-visited", n <= state.maxVisitedAct && n !== state.act);
      dot.setAttribute("aria-current", n === state.act ? "step" : "false");
    });
  }

  function updateMuteButton() {
    const btn = $("mute-btn");
    if (!btn) return;
    const muted = Boolean(audioCall("isMuted"));
    btn.classList.toggle("is-muted", muted);
    btn.setAttribute("aria-pressed", muted ? "true" : "false");
  }

  function bootAudioOnce() {
    if (state.audioBooted) return;
    state.audioBooted = true;
    audioCall("start");
    updateMuteButton();
  }

  function setupHUD() {
    document.querySelectorAll(".act-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        const n = Number(dot.dataset.act);
        if (n >= 1 && n <= 5 && n <= state.maxVisitedAct) {
          goToAct(n);
        }
      });
    });

    $("mute-btn")?.addEventListener("click", () => {
      if (!state.audioBooted) {
        bootAudioOnce();
        return;
      }
      audioCall("toggleMute");
      updateMuteButton();
    });

    updateMuteButton();
  }

  /* -------------------- ACT NAVIGATION -------------------- */

  function goToAct(n) {
    const target = Math.max(1, Math.min(5, Number(n) || 1));
    window.clearTimeout(state.mirrorTimer);
    window.clearTimeout(state.whisperTimer);
    closeModal();

    state.act = target;
    if (target > state.maxVisitedAct) state.maxVisitedAct = target;

    document.querySelectorAll(".act").forEach((sec) => {
      sec.classList.toggle("is-active", Number(sec.dataset.act) === target);
    });
    updateActDots();

    if (target === 1) enterAct1();
    else if (target === 2) enterAct2();
    else if (target === 3) enterAct3();
    else if (target === 4) enterAct4();
    else if (target === 5) enterAct5();
  }

  /* -------------------- ACT I: COLD WINTER OPENING -------------------- */

  function enterAct1() {
    showCanvas("universe");
    setWarmth(0);
    const u = ensureUniverse();
    u?.setMode?.("ambient");
    u?.setTarget?.(0, 1200);
    audioCall("setMood", "winter");

    const linesEl = $("act1-lines");
    const lines = Array.isArray(CFG.act1?.lines) && CFG.act1.lines.length
      ? CFG.act1.lines
      : ["คืนนี้ลมข้างนอกหนาวกว่าทุกวันเลยนะ...", "ลองวางนิ้วลงบนความมืดเบา ๆ สิ"];

    if (linesEl) {
      linesEl.innerHTML = lines
        .map((line) => `<p class="act1-line">${escapeHtml(line)}</p>`)
        .join("");
      const pEls = linesEl.querySelectorAll(".act1-line");
      pEls.forEach((p, idx) => {
        window.setTimeout(() => p.classList.add("is-shown"), 220 + idx * 780);
      });
    }
  }

  function setupAct1() {
    const eyebrow = $("act1-eyebrow");
    const hint = $("act1-touch-hint");
    if (eyebrow && CFG.act1?.eyebrow) eyebrow.textContent = CFG.act1.eyebrow;
    if (hint && CFG.act1?.touchHint) hint.textContent = CFG.act1.touchHint;

    const act1El = $("act-1");
    let leaving = false;
    act1El?.addEventListener("click", (e) => {
      if (state.act !== 1 || leaving) return;
      leaving = true;
      bootAudioOnce();
      audioCall("setMood", "winter");
      audioCall("playTouchWarmth");
      spawnSparkles(e.clientX, e.clientY, 18);
      setWarmth(0.14);
      window.setTimeout(() => {
        leaving = false;
        state.qIndex = 0;
        state.answers = [];
        state.hesitated = false;
        goToAct(2);
      }, 420);
    });
  }

  /* -------------------- ACT II: 4 PSYCHOLOGICAL QUESTIONS -------------------- */

  function getQuestions() {
    return Array.isArray(CFG.questions) ? CFG.questions : [];
  }

  function renderQuestion(idx) {
    const questions = getQuestions();
    const q = questions[idx];
    if (!q) {
      goToAct(3);
      return;
    }

    const content = document.querySelector(".act2-content");
    content?.classList.remove("is-swapping");

    const eyebrowEl = $("q-eyebrow");
    const progEl = $("q-progress");
    const promptEl = $("q-prompt");
    const choicesEl = $("q-choices");

    if (eyebrowEl) eyebrowEl.textContent = q.eyebrow || `คำถามที่ ${idx + 1}`;
    if (progEl) {
      progEl.innerHTML = questions
        .map((_, i) => {
          const cls = i < idx ? "is-done" : i === idx ? "is-current" : "";
          return `<span class="q-pip ${cls}"></span>`;
        })
        .join("");
    }
    if (promptEl) promptEl.textContent = q.prompt || "";

    if (choicesEl) {
      choicesEl.innerHTML = "";
      (q.choices || []).forEach((choice, ci) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice-pill";
        btn.style.animationDelay = `${ci * 85}ms`;
        btn.textContent = choice.label || "";
        btn.addEventListener("click", (e) => {
          if (state.isSwappingQ || state.act !== 2) return;
          state.isSwappingQ = true;
          bootAudioOnce();
          audioCall("playChoice");
          btn.classList.add("is-picked");
          spawnSparkles(e.clientX, e.clientY, 12);

          const elapsed = performance.now() - state.questionShownAt;
          if (elapsed > 5000) state.hesitated = true;

          state.answers[idx] = choice;

          content?.classList.add("is-swapping");
          window.setTimeout(() => {
            state.isSwappingQ = false;
            if (idx + 1 < questions.length) {
              state.qIndex = idx + 1;
              showQuestionStep(state.qIndex);
            } else {
              goToAct(3);
            }
          }, 420);
        });
        choicesEl.appendChild(btn);
      });
    }

    state.questionShownAt = performance.now();
  }

  function showQuestionStep(idx) {
    const questions = getQuestions();
    const q = questions[idx];
    const warmthSteps = [0.16, 0.36, 0.56, 0.74];
    setWarmth(warmthSteps[idx] ?? 0.6);

    const u = ensureUniverse();
    u?.setMode?.("ambient");
    if (q && typeof q.targetIndex === "number") {
      u?.setTarget?.(q.targetIndex, 1500);
    }

    renderQuestion(idx);
  }

  function enterAct2() {
    showCanvas("universe");
    audioCall("setMood", "winter");
    state.isSwappingQ = false;
    if (state.qIndex >= getQuestions().length) state.qIndex = 0;
    showQuestionStep(state.qIndex);
  }

  /* -------------------- ACT III: HOLD TO KEEP HEART ALIVE -------------------- */

  function setHoldRingVisual(p) {
    const circle = $("hold-progress-circle");
    if (circle) {
      const offset = HOLD_RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, p)));
      circle.style.strokeDashoffset = offset.toFixed(2);
    }
  }

  function handleHoldProgress(p) {
    state.holdProgress = Math.max(0, Math.min(1, Number(p) || 0));
    setHoldRingVisual(state.holdProgress);
    audioCall("setHoldIntensity", state.holdProgress);

    const msgEl = $("act3-message");
    const lines = CFG.act3?.holdingLines || [
      "อุ่นขึ้นแล้ว...",
      "อีกนิดเดียวนะ อย่าเพิ่งปล่อยมือ...",
      "ความอุ่นของเธอดึงมันกลับมาแล้ว ♡",
    ];
    if (msgEl && !state.holdCompleted) {
      if (state.holdProgress <= 0.03) {
        msgEl.textContent = CFG.act3?.intro || "บางสิ่งที่สำคัญที่สุด มักจะเปราะบางกว่าที่เราคิด...";
      } else if (state.holdProgress < 0.38) {
        msgEl.textContent = lines[0] || "";
      } else if (state.holdProgress < 0.78) {
        msgEl.textContent = lines[1] || lines[0] || "";
      } else {
        msgEl.textContent = lines[2] || lines[1] || "";
      }
    }
  }

  function handleHoldComplete() {
    if (state.holdCompleted) return;
    state.holdCompleted = true;
    state.isHolding = false;
    setHoldRingVisual(1);
    setWarmth(0.95);
    audioCall("playClimaxBurst");

    const btn = $("hold-heart-btn");
    btn?.classList.remove("is-holding");
    if (btn) {
      const r = btn.getBoundingClientRect();
      spawnSparkles(r.left + r.width / 2, r.top + r.height / 2, 28);
    }

    const msgEl = $("act3-message");
    const instEl = $("act3-instruction");
    if (msgEl) msgEl.textContent = CFG.act3?.completeLine || "ขอบคุณที่ไม่ปล่อยมือนะ";
    if (instEl) instEl.textContent = "✦";

    window.setTimeout(() => {
      if (state.act === 3) goToAct(4);
    }, 1250);
  }

  function enterAct3() {
    showCanvas("universe");
    state.holdCompleted = false;
    state.isHolding = false;
    state.holdProgress = 0;
    setHoldRingVisual(0);
    setWarmth(0.68);
    audioCall("setMood", "heartbeat");
    audioCall("setHoldIntensity", 0);

    const u = ensureUniverse();
    u?.setTarget?.(4, 1500);
    u?.setMode?.("hold-heart");
    u?.setHoldActive?.(false);

    const ey = $("act3-eyebrow");
    const msg = $("act3-message");
    const inst = $("act3-instruction");
    if (ey) ey.textContent = CFG.act3?.eyebrow || "บททดสอบเล็ก ๆ ของความอบอุ่น";
    if (msg) msg.textContent = CFG.act3?.intro || "บางสิ่งที่สำคัญที่สุด มักจะเปราะบางกว่าที่เราคิด...";
    if (inst) inst.textContent = CFG.act3?.instruction || "กดค้างไว้กลางหัวใจ เพื่อกอดแสงนี้ไม่ให้ปลิวหายไปนะ";
  }

  function setupAct3() {
    const act3El = $("act-3");
    const ringBtn = $("hold-heart-btn");

    const startHold = (e) => {
      if (state.act !== 3 || state.holdCompleted) return;
      if (e.target.closest(".top-hud")) return;
      e.preventDefault();
      bootAudioOnce();
      state.isHolding = true;
      ringBtn?.classList.add("is-holding");
      state.universe?.setHoldActive?.(true);
    };

    const stopHold = () => {
      if (!state.isHolding) return;
      state.isHolding = false;
      ringBtn?.classList.remove("is-holding");
      if (!state.holdCompleted) {
        state.universe?.setHoldActive?.(false);
      }
    };

    act3El?.addEventListener("pointerdown", startHold);
    window.addEventListener("pointerup", stopHold);
    window.addEventListener("pointercancel", stopHold);
    ringBtn?.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") startHold(e);
    });
    ringBtn?.addEventListener("keyup", stopHold);
  }

  /* -------------------- ACT IV: EMOTIONAL MIRROR REVEAL -------------------- */

  function getMirrorLines() {
    const builder = CFG.act4?.buildMirrorLines;
    if (typeof builder === "function") {
      try {
        const res = builder(state.answers, state.hesitated);
        if (Array.isArray(res) && res.length > 0) return res;
      } catch {
        /* fall through to safe default */
      }
    }
    return [
      "ขอบคุณที่ตอบคำถามคืนนี้อย่างตรงไปตรงมานะ...",
      "คืนนี้ไม่ต้องเข้มแข็งคนเดียวอีกแล้วนะ",
      "สุขสันต์วันครบรอบวันที่ 24 และคริสต์มาสวันที่ 25 นะ ♡",
    ];
  }

  function showMirrorLine(idx) {
    const lineEl = $("mirror-line");
    const dotsEl = $("mirror-dots");
    const lines = state.mirrorLines;
    if (!lineEl) return;

    lineEl.classList.remove("is-shown");
    window.setTimeout(() => {
      lineEl.textContent = lines[idx] || "";
      lineEl.classList.add("is-shown");
    }, 180);

    if (dotsEl) {
      dotsEl.innerHTML = lines
        .map((_, i) => `<span class="mirror-dot${i === idx ? " is-active" : ""}"></span>`)
        .join("");
    }

    window.clearTimeout(state.mirrorTimer);
    if (idx < lines.length - 1) {
      state.mirrorTimer = window.setTimeout(() => {
        if (state.act === 4) advanceMirror();
      }, 3400);
    } else {
      const hint = $("mirror-hint");
      if (hint) hint.textContent = "แตะเพื่อเข้าไปยังของขวัญคืนนี้ ✨";
      state.mirrorTimer = window.setTimeout(() => {
        if (state.act === 4) goToAct(5);
      }, 3600);
    }
  }

  function advanceMirror() {
    window.clearTimeout(state.mirrorTimer);
    if (state.mirrorIdx + 1 < state.mirrorLines.length) {
      state.mirrorIdx += 1;
      audioCall("playTouchWarmth");
      showMirrorLine(state.mirrorIdx);
    } else {
      goToAct(5);
    }
  }

  function enterAct4() {
    showCanvas("universe");
    setWarmth(1);
    audioCall("setMood", "climax");

    const u = ensureUniverse();
    u?.setMode?.("vortex");
    u?.setTarget?.(5, 1400);

    // Pre-warm tree viewer quietly (paused) so transition to Act V is instant!
    const preTree = ensureTreeViewer();
    preTree?.setPaused?.(true);

    state.mirrorLines = getMirrorLines();
    state.mirrorIdx = 0;
    const hint = $("mirror-hint");
    if (hint) hint.textContent = "แตะเพื่ออ่านต่อ";
    showMirrorLine(0);
  }

  function setupAct4() {
    $("act-4")?.addEventListener("click", (e) => {
      if (state.act !== 4) return;
      if (e.target.closest(".top-hud")) return;
      advanceMirror();
    });
  }

  /* -------------------- ACT V: 3D SANCTUARY FINALE -------------------- */

  function hideAct5Whisper() {
    if (state.whisperHidden) return;
    state.whisperHidden = true;
    window.clearTimeout(state.whisperTimer);
    $("act5-whisper")?.classList.add("is-faded");
  }

  function setAct5Mode(form) {
    const mode = ["tree", "rose", "heart"].includes(form) ? form : "tree";
    state.act5Form = mode;

    document.querySelectorAll(".switch-pill").forEach((pill) => {
      const active = pill.dataset.form === mode;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-selected", active ? "true" : "false");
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
      const [tint, glow, symbol] = tints[idx % tints.length];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `memory-orb pos-${idx}`;
      btn.style.setProperty("--orb-tint", tint);
      btn.style.setProperty("--orb-glow", glow);
      btn.setAttribute("aria-label", `เปิดความทรงจำ: ${orb.label || orb.date || ""}`);
      btn.innerHTML =
        `<span class="orb-sphere" aria-hidden="true">${symbol}</span>` +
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
        overlay.setAttribute("role", "button");
        overlay.setAttribute("tabindex", "0");
        overlay.innerHTML =
          `<div class="peek-badge-art" aria-hidden="true">${safeArt("mini-usahana")}</div>` +
          `<p class="peek-text">${escapeHtml(mem.stickerText || "ห้ามแอบดูนะ 🙈 (แตะเพื่อแง้ม)")}</p>`;

        const reclose = document.createElement("button");
        reclose.type = "button";
        reclose.className = "peek-reclose-chip";
        reclose.textContent = "ปิดรูป 🙈";

        let lockedOpen = false;
        let holdTimer = 0;
        let held = false;

        const setPeek = (open) => {
          overlay.classList.toggle("is-peeking", open);
          media.classList.toggle("is-peeked", open);
        };

        overlay.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          held = false;
          holdTimer = window.setTimeout(() => {
            held = true;
            setPeek(true);
            audioCall("playSpark");
          }, 180);
        });
        overlay.addEventListener("pointerup", (e) => {
          e.stopPropagation();
          window.clearTimeout(holdTimer);
          if (held) {
            setPeek(lockedOpen);
            held = false;
          } else {
            lockedOpen = !lockedOpen;
            setPeek(lockedOpen);
            if (lockedOpen) audioCall("playSpark");
          }
        });
        overlay.addEventListener("pointercancel", () => {
          window.clearTimeout(holdTimer);
          if (held) setPeek(lockedOpen);
        });
        reclose.addEventListener("click", (e) => {
          e.stopPropagation();
          lockedOpen = false;
          setPeek(false);
        });

        media.appendChild(overlay);
        media.appendChild(reclose);
      }
    } else {
      media.innerHTML = safeArt(mem.art || mem.fallbackArt, "snowglobe");
    }

    const cap = document.createElement("div");
    cap.className = "polaroid-caption-area";
    cap.innerHTML =
      `<div>` +
      `<p class="polaroid-date">${escapeHtml(mem.date || mem.label || "")}</p>` +
      `<p class="polaroid-caption">${escapeHtml(mem.caption || "")}</p>` +
      `</div>` +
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
      `<div class="back-footer">` +
      `<span class="letter-divider"><i class="dot-blue"></i><i class="dot-pink"></i><i class="dot-yellow"></i><i class="dot-orange"></i></span>` +
      `<button type="button" class="flip-pill-btn">← พลิกกลับ</button>` +
      `</div>`;
    back.addEventListener("click", toggleFlip);

    flipper.appendChild(front);
    flipper.appendChild(back);
    mount.innerHTML = "";
    mount.appendChild(flipper);

    modal.hidden = false;
  }

  function updateCounter() {
    const el = $("anniversary-counter");
    if (!el) return;
    const raw = CFG.anniversaryStart;
    if (!raw || typeof raw !== "string") {
      el.textContent = "ทุกวันที่มีเธออยู่ข้าง ๆ คือวันที่ดีที่สุด ♡";
      return;
    }
    const m = raw.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const start = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(raw);
    if (Number.isNaN(start.getTime())) {
      el.textContent = "ทุกวันที่มีเธออยู่ข้าง ๆ คือวันที่ดีที่สุด ♡";
      return;
    }

    const now = new Date();
    if (now < start) {
      const mins = Math.floor((start - now) / 60000);
      const d = Math.floor(mins / 1440);
      const h = Math.floor((mins % 1440) / 60);
      const mm = mins % 60;
      el.innerHTML = `อีก <span class="counter-num">${d}</span> วัน <span class="counter-sep">·</span> <span class="counter-num">${String(h).padStart(2, "0")}</span> ชม. <span class="counter-sep">·</span> <span class="counter-num">${String(mm).padStart(2, "0")}</span> นาที`;
      return;
    }

    let y = now.getFullYear() - start.getFullYear();
    let mo = now.getMonth() - start.getMonth();
    let d = now.getDate() - start.getDate();
    if (d < 0) {
      d += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
      mo -= 1;
    }
    if (mo < 0) {
      mo += 12;
      y -= 1;
    }
    const parts = [];
    if (y > 0) parts.push(`<span class="counter-num">${y}</span> ปี`);
    if (mo > 0 || y > 0) parts.push(`<span class="counter-num">${mo}</span> เดือน`);
    parts.push(`<span class="counter-num">${d}</span> วัน`);
    parts.push(`<span class="counter-num">${String(now.getHours()).padStart(2, "0")}</span> ชม.`);
    parts.push(`<span class="counter-num">${String(now.getMinutes()).padStart(2, "0")}</span> นาที`);
    el.innerHTML = parts.join(` <span class="counter-sep">·</span> `);
  }

  function openResultLetter() {
    audioCall("playOrb");
    closeModal();

    const modal = $("result-modal");
    if (!modal) return;

    const crest = $("result-crest");
    const ey = $("result-card-eyebrow");
    const archTitle = $("archetype-title");
    const archDesc = $("archetype-desc");
    const letterTitle = $("letter-title");
    const letterBody = $("letter-body");
    const signoff = $("letter-signoff");
    const sender = $("letter-sender");

    if (crest) crest.innerHTML = safeArt("wax-seal", "mini-usahana");
    if (ey) ey.textContent = CFG.act5?.resultCardTitle || "ผลลัพธ์หัวใจของเธอในคืนนี้";

    let summary = { archetypeTitle: "หัวใจที่อบอุ่นในคืนฤดูหนาว", archetypeDesc: "ขอบคุณที่อ่อนโยนและเดินข้าง ๆ กันมาตลอดนะ ♡" };
    if (typeof CFG.act5?.buildResultSummary === "function") {
      try {
        const res = CFG.act5.buildResultSummary(state.answers);
        if (res && res.archetypeTitle) summary = res;
      } catch {
        /* use fallback */
      }
    }
    if (archTitle) archTitle.textContent = summary.archetypeTitle;
    if (archDesc) archDesc.textContent = summary.archetypeDesc;

    updateCounter();

    if (letterTitle) letterTitle.textContent = CFG.act5?.letterTitle || "ถึงคนเก่งในคืนครบรอบและคริสต์มาส";
    if (letterBody) {
      const paras = Array.isArray(CFG.act5?.letterParagraphs) ? CFG.act5.letterParagraphs : [];
      letterBody.innerHTML = paras.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    }
    if (signoff) signoff.textContent = CFG.act5?.letterSignoff || "รักเธอเสมอในทุกฤดูหนาว ❄️♡";
    if (sender) sender.textContent = CFG.senderName ? `— ${CFG.senderName}` : "";

    modal.hidden = false;
  }

  function closeModal() {
    const orb = $("orb-modal");
    const res = $("result-modal");
    if (orb) orb.hidden = true;
    if (res) res.hidden = true;
  }

  function enterAct5() {
    setWarmth(1);
    audioCall("setMood", "climax");

    const badge = $("act5-badge");
    const whisper = $("act5-whisper");
    if (badge && CFG.act5?.badge) badge.textContent = CFG.act5.badge;
    if (whisper && CFG.act5?.subtitle) whisper.textContent = CFG.act5.subtitle;

    state.whisperHidden = false;
    whisper?.classList.remove("is-faded");
    window.clearTimeout(state.whisperTimer);
    state.whisperTimer = window.setTimeout(hideAct5Whisper, 4500);

    setAct5Mode(state.act5Form || "tree");
  }

  function setupAct5() {
    renderMemoryOrbs();
    updateCounter();
    state.counterTimer = window.setInterval(updateCounter, 15000);

    document.querySelectorAll(".switch-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        audioCall("playSpark");
        setAct5Mode(pill.dataset.form);
      });
    });

    $("open-letter-btn")?.addEventListener("click", openResultLetter);

    // Sky wishing sparks on quick tap in Rose / Heart showcase mode
    const uCanvas = $("universe-canvas");
    if (uCanvas) {
      let px = 0;
      let py = 0;
      let moved = false;
      uCanvas.addEventListener("pointerdown", (e) => {
        px = e.clientX;
        py = e.clientY;
        moved = false;
      });
      uCanvas.addEventListener("pointermove", (e) => {
        if (Math.hypot(e.clientX - px, e.clientY - py) > 10) moved = true;
      });
      uCanvas.addEventListener("pointerup", (e) => {
        if (state.act === 5 && state.act5Form !== "tree" && !moved) {
          const nx = e.clientX / Math.max(1, window.innerWidth);
          const ny = e.clientY / Math.max(1, window.innerHeight);
          state.universe?.spawnSpark?.(nx, ny);
          spawnSparkles(e.clientX, e.clientY, 10);
          audioCall("playSpark");
        }
      });
    }

    // Modal close handlers
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", closeModal);
    });
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      bd.addEventListener("click", (e) => {
        if (e.target === bd) closeModal();
      });
    });

    $("replay-btn")?.addEventListener("click", () => {
      closeModal();
      state.qIndex = 0;
      state.answers = [];
      state.hesitated = false;
      state.holdCompleted = false;
      state.act5Form = "tree";
      goToAct(1);
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });
  }

  /* -------------------- QA DEBUG HOOK -------------------- */

  window.__STORY_DEBUG__ = {
    goToAct: (n) => goToAct(n),
    answerAll: (indices = []) => {
      const questions = getQuestions();
      state.answers = questions.map((q, qi) => {
        const ci = Number.isInteger(indices[qi]) ? indices[qi] : 0;
        const choices = q.choices || [];
        return choices[Math.max(0, Math.min(choices.length - 1, ci))];
      });
    },
    setAct5Mode: (mode) => {
      if (state.act !== 5) goToAct(5);
      setAct5Mode(mode);
    },
    openMemoryOrb: (i) => openMemoryOrb(Number(i) || 0),
    openResultLetter: () => openResultLetter(),
    closeModal: () => closeModal(),
    getUniverse: () => ensureUniverse(),
    getTreeViewer: () => ensureTreeViewer(),
  };

  /* -------------------- BOOT -------------------- */

  function init() {
    skyFX.start();
    setupHUD();
    setupAct1();
    setupAct3();
    setupAct4();
    setupAct5();

    window.addEventListener("resize", () => {
      state.universe?.resize?.();
      state.treeViewer?.resize?.();
    });

    ensureUniverse();
    enterAct1();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
