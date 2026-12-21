/* ==========================================================================
   Usahana Winter Storybook — 24 • 25 Dec
   5-Chapter Interactive Controller
   ========================================================================== */

(function () {
  "use strict";

  const CFG = window.STORY_CONFIG || {};
  const ART = window.USAHANA_ART || {};
  const AUDIO = window.StoryAudio || null;

  const COUPON_STORAGE_KEY = "usahana_claimed_coupons_v1";

  const state = {
    currentChapter: 1,
    maxVisitedChapter: 1,
    memoryIndex: 0,
    isCardFlipped: false,
    isEnvelopeOpening: false,
    openedGifts: new Set(),
    activeGiftIndex: null,
    claimedCoupons: loadClaimedCoupons(),
    treeViewer: null,
    treeInitialized: false,
    treeHintTimer: null,
    treeHintHidden: false,
    counterTimer: null,
    typingTimer: null,
    typingDone: false,
    typingParagraphIdx: 0,
    typingCharIdx: 0,
    lanternWishIdx: 0,
  };

  /* -------------------- HELPERS -------------------- */

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value ?? "")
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
    const prefix = `s${svgInstanceSeq}_`;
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

  function loadClaimedCoupons() {
    try {
      const raw = localStorage.getItem(COUPON_STORAGE_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveClaimedCoupons() {
    try {
      localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify([...state.claimedCoupons]));
    } catch {
      /* ignore storage errors in private browsing */
    }
  }

  function audioCall(method) {
    try {
      if (AUDIO && typeof AUDIO[method] === "function") {
        return AUDIO[method]();
      }
    } catch {
      /* audio must never break UI flow */
    }
    return undefined;
  }

  function spawnSparkles(x, y, count = 18) {
    const layer = $("sparkle-layer");
    if (!layer) return;
    const colors = ["#ffd88a", "#fff2c2", "#f9a8c9", "#6cccf8", "#ffe470", "#ffad54"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "burst-sparkle" + (i % 3 === 0 ? " is-star" : "");
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 36 + Math.random() * 88;
      const size = 5 + Math.random() * 6;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.color = colors[i % colors.length];
      el.style.background = colors[i % colors.length];
      el.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
      el.style.setProperty("--dy", `${Math.sin(angle) * dist - 18}px`);
      layer.appendChild(el);
      window.setTimeout(() => el.remove(), 900);
    }
  }

  function spawnSparklesFromEl(el, count = 18) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    spawnSparkles(r.left + r.width / 2, r.top + r.height / 2, count);
  }

  /* -------------------- PERSISTENT SNOW & STARS CANVAS -------------------- */

  const bgFX = (function createBgFX() {
    const canvas = $("bg-canvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastTime = 0;
    let stars = [];
    let flakes = [];
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function seed() {
      const starCount = Math.min(82, Math.max(40, Math.round((width * height) / 11500)));
      stars = Array.from({ length: starCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.88,
        r: 0.7 + Math.random() * 1.9,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.35,
        tint: Math.random() < 0.72 ? "255,232,175" : Math.random() < 0.5 ? "249,190,218" : "180,228,255",
      }));

      const flakeCount = Math.min(54, Math.max(26, Math.round((width * height) / 17000)));
      flakes = Array.from({ length: flakeCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.1 + Math.random() * 2.5,
        vy: 14 + Math.random() * 26,
        vx: (Math.random() - 0.5) * 10,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.45 + Math.random() * 0.85,
        alpha: 0.2 + Math.random() * 0.46,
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
      const dt = lastTime ? Math.min((ts - lastTime) / 1000, 0.05) : 0.016;
      lastTime = ts;
      const sec = ts * 0.001;

      ctx.clearRect(0, 0, width, height);

      // Twinkling stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(sec * s.speed + s.phase));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.tint}, ${(tw * 0.85).toFixed(3)})`;
        ctx.fill();

        if (s.r > 1.8 && tw > 0.72) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 3.1, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${s.tint}, ${((tw - 0.65) * 0.24).toFixed(3)})`;
          ctx.fill();
        }
      }

      // Gently drifting snow
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!reduced) {
          f.y += f.vy * dt;
          f.x += (f.vx + Math.sin(sec * f.swaySpeed + f.sway) * 11) * dt;
          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x < -10) f.x = width + 10;
          if (f.x > width + 10) f.x = -10;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 250, 244, ${f.alpha.toFixed(3)})`;
        ctx.fill();
      }

      if (!reduced) {
        rafId = window.requestAnimationFrame(frame);
      }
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
          lastTime = 0;
          rafId = window.requestAnimationFrame(frame);
        }
      });
      if (reduced) {
        frame(1000);
      } else {
        rafId = window.requestAnimationFrame(frame);
      }
    }

    return { start };
  })();

  /* -------------------- TOP HUD & AUDIO -------------------- */

  function updateProgressDots() {
    document.querySelectorAll(".fairy-dot").forEach((dot) => {
      const n = Number(dot.dataset.goto);
      dot.classList.toggle("is-active", n === state.currentChapter);
      dot.classList.toggle("is-visited", n <= state.maxVisitedChapter && n !== state.currentChapter);
      dot.setAttribute("aria-current", n === state.currentChapter ? "step" : "false");
    });
  }

  function updateMuteButton() {
    const btn = $("mute-btn");
    const label = $("mute-label");
    if (!btn) return;
    const muted = Boolean(audioCall("isMuted"));
    btn.classList.toggle("is-muted", muted);
    btn.setAttribute("aria-pressed", muted ? "true" : "false");
    if (label) label.textContent = muted ? "ปิดเสียง" : "เสียงเพลง";
  }

  function setupHUD() {
    document.querySelectorAll(".fairy-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        const target = Number(dot.dataset.goto);
        if (target >= 1 && target <= 5 && target <= state.maxVisitedChapter) {
          goToChapter(target);
        }
      });
    });

    const muteBtn = $("mute-btn");
    if (muteBtn) {
      let audioBooted = false;
      muteBtn.addEventListener("click", () => {
        if (!audioBooted) {
          audioCall("start");
          audioBooted = true;
          updateMuteButton();
          return;
        }
        audioCall("toggleMute");
        updateMuteButton();
      });
    }
    updateMuteButton();
  }

  /* -------------------- CHAPTER NAVIGATION -------------------- */

  function goToChapter(n) {
    const target = Math.max(1, Math.min(5, Number(n) || 1));
    const prev = state.currentChapter;

    if (prev === 3 && target !== 3 && state.treeViewer) {
      state.treeViewer.setPaused?.(true);
    }

    if (prev === 5 && target !== 5) {
      lanternFX.setActive(false);
    }

    state.currentChapter = target;
    if (target > state.maxVisitedChapter) {
      state.maxVisitedChapter = target;
    }

    document.querySelectorAll(".chapter").forEach((sec) => {
      const ch = Number(sec.dataset.chapter);
      sec.classList.toggle("is-active", ch === target);
    });

    updateProgressDots();

    if (target === 1) {
      resetEnvelopeVisual();
    } else if (target === 2) {
      updateCounter();
      requestAnimationFrame(positionMiniUsahana);
    } else if (target === 3) {
      enterChapter3();
    } else if (target === 4) {
      updateGiftProgress();
    } else if (target === 5) {
      enterChapter5();
    }
  }

  /* -------------------- CHAPTER 1: WINTER ENVELOPE -------------------- */

  function resetEnvelopeVisual() {
    state.isEnvelopeOpening = false;
    const env = $("winter-envelope");
    const layout = document.querySelector(".ch1-layout");
    env?.classList.remove("is-opening");
    layout?.classList.remove("is-opening");
  }

  function setupChapter1() {
    const titleEl = $("ch1-title");
    const subtitleEl = $("ch1-subtitle");
    const hintEl = $("ch1-hint");
    const previewEl = $("ch1-partner-preview");
    const lanternArt = $("ch1-lantern-art");
    const sealArt = $("wax-seal-art");
    const sealBtn = $("wax-seal-btn");
    const env = $("winter-envelope");
    const layout = document.querySelector(".ch1-layout");

    if (titleEl && CFG.chapter1Title) titleEl.textContent = CFG.chapter1Title;
    if (subtitleEl && CFG.chapter1Subtitle) subtitleEl.textContent = CFG.chapter1Subtitle;
    if (hintEl && CFG.envelopeSealHint) hintEl.textContent = CFG.envelopeSealHint;
    if (previewEl && CFG.partnerName) previewEl.textContent = CFG.partnerName;
    if (lanternArt) lanternArt.innerHTML = safeArt("usahana-lantern", "snowglobe");
    if (sealArt) sealArt.innerHTML = safeArt("wax-seal", "mini-usahana");

    if (sealBtn && env) {
      sealBtn.addEventListener("click", () => {
        if (state.isEnvelopeOpening) return;
        state.isEnvelopeOpening = true;

        audioCall("start");
        audioCall("playChime");
        updateMuteButton();

        spawnSparklesFromEl(sealBtn, 22);
        env.classList.add("is-opening");
        layout?.classList.add("is-opening");

        window.setTimeout(() => {
          goToChapter(2);
        }, 1050);
      });
    }
  }

  /* -------------------- CHAPTER 2: TIME & POLAROID MEMORIES -------------------- */

  function computeCalendarDiff(startStr) {
    if (!startStr || typeof startStr !== "string") return null;
    const match = startStr.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    let start;
    if (match) {
      start = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 0, 0, 0);
    } else {
      start = new Date(startStr);
    }
    if (Number.isNaN(start.getTime())) return null;

    const now = new Date();
    const isFuture = now < start;
    const isAnniversaryDay =
      now.getDate() === start.getDate() && now.getMonth() === start.getMonth();

    if (isFuture) {
      const diffMs = start.getTime() - now.getTime();
      const totalMins = Math.floor(diffMs / 60000);
      const days = Math.floor(totalMins / (60 * 24));
      const hours = Math.floor((totalMins % (60 * 24)) / 60);
      const mins = totalMins % 60;
      return { isFuture: true, isAnniversaryDay, days, hours, mins };
    }

    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    let days = now.getDate() - start.getDate();

    if (days < 0) {
      const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      days += prevMonthEnd.getDate();
      months -= 1;
    }
    if (months < 0) {
      months += 12;
      years -= 1;
    }

    const hours = now.getHours();
    const mins = now.getMinutes();
    const totalDays = Math.floor((now.getTime() - start.getTime()) / 86400000);

    return { isFuture: false, isAnniversaryDay, years, months, days, hours, mins, totalDays };
  }

  function updateCounter() {
    const el = $("anniversary-counter");
    if (!el) return;
    const diff = computeCalendarDiff(CFG.anniversaryStart);
    if (!diff) {
      el.innerHTML = `<span class="counter-lbl">ทุกวันที่มีเธออยู่ข้าง ๆ คือวันที่ดีที่สุด ♡</span>`;
      return;
    }

    if (diff.isFuture) {
      el.innerHTML =
        `<span class="counter-lbl">อีก</span>` +
        `<span class="counter-unit"><span class="counter-num">${diff.days}</span><span class="counter-lbl">วัน</span></span>` +
        `<span class="counter-sep">•</span>` +
        `<span class="counter-unit"><span class="counter-num">${String(diff.hours).padStart(2, "0")}</span><span class="counter-lbl">ชม.</span></span>` +
        `<span class="counter-sep">•</span>` +
        `<span class="counter-unit"><span class="counter-num">${String(diff.mins).padStart(2, "0")}</span><span class="counter-lbl">นาที</span></span>`;
      return;
    }

    const parts = [];
    if (diff.years > 0) {
      parts.push(`<span class="counter-unit"><span class="counter-num">${diff.years}</span><span class="counter-lbl">ปี</span></span>`);
    }
    if (diff.months > 0 || diff.years > 0) {
      parts.push(`<span class="counter-unit"><span class="counter-num">${diff.months}</span><span class="counter-lbl">เดือน</span></span>`);
    }
    parts.push(`<span class="counter-unit"><span class="counter-num">${diff.days}</span><span class="counter-lbl">วัน</span></span>`);
    parts.push(`<span class="counter-unit"><span class="counter-num">${String(diff.hours).padStart(2, "0")}</span><span class="counter-lbl">ชม.</span></span>`);
    parts.push(`<span class="counter-unit"><span class="counter-num">${String(diff.mins).padStart(2, "0")}</span><span class="counter-lbl">นาที</span></span>`);

    const badge = diff.isAnniversaryDay
      ? ` <span class="counter-badge">สุขสันต์วันครบรอบ ✨</span>`
      : "";
    el.innerHTML = parts.join(`<span class="counter-sep">·</span>`) + badge;
  }

  function getMemories() {
    if (Array.isArray(CFG.memories) && CFG.memories.length > 0) return CFG.memories;
    return [
      {
        mode: "illustrated",
        art: "starry-walk",
        date: "24 ธันวาคม",
        caption: "คืนแรกที่มีเธออยู่ข้าง ๆ",
        backNote: "ขอบคุณที่เข้ามาทำให้ฤดูหนาวนี้อุ่นขึ้นนะ ♡",
      },
    ];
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
    if (img.complete && img.naturalWidth === 0) {
      swap();
    }
  }

  function renderMemoryCard(direction) {
    const stage = $("polaroid-stage");
    if (!stage) return;
    const memories = getMemories();
    const mem = memories[state.memoryIndex];
    state.isCardFlipped = false;

    const animClass = direction === "next" ? "entering-next" : direction === "prev" ? "entering-prev" : "";
    const slide = document.createElement("div");
    slide.className = `polaroid-slide ${animClass}`;

    const flipper = document.createElement("div");
    flipper.className = "polaroid-flipper";
    flipper.id = "active-polaroid-flipper";

    // FRONT FACE
    const front = document.createElement("div");
    front.className = "polaroid-face polaroid-front";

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
        overlay.setAttribute("aria-label", mem.stickerText || "แตะเพื่อแง้มดูรูป");
        overlay.innerHTML =
          `<div class="peek-badge-art" aria-hidden="true">${safeArt("mini-usahana")}</div>` +
          `<p class="peek-text">${escapeHtml(mem.stickerText || "ห้ามแอบดูนะ 🙈 (แตะเพื่อแง้ม)")}</p>`;

        const recloseChip = document.createElement("button");
        recloseChip.type = "button";
        recloseChip.className = "peek-reclose-chip";
        recloseChip.textContent = "ปิดรูป 🙈";

        let lockedOpen = false;
        let holdTimer = 0;
        let heldOpen = false;

        const setPeek = (open) => {
          overlay.classList.toggle("is-peeking", open);
          media.classList.toggle("is-peeked", open);
        };

        overlay.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          heldOpen = false;
          holdTimer = window.setTimeout(() => {
            heldOpen = true;
            setPeek(true);
            audioCall("playFlip");
          }, 180);
        });

        overlay.addEventListener("pointerup", (e) => {
          e.stopPropagation();
          window.clearTimeout(holdTimer);
          if (heldOpen) {
            setPeek(lockedOpen);
            heldOpen = false;
          } else {
            lockedOpen = !lockedOpen;
            setPeek(lockedOpen);
            if (lockedOpen) audioCall("playFlip");
          }
        });

        overlay.addEventListener("pointercancel", () => {
          window.clearTimeout(holdTimer);
          if (heldOpen) {
            setPeek(lockedOpen);
            heldOpen = false;
          }
        });

        overlay.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            lockedOpen = !lockedOpen;
            setPeek(lockedOpen);
            if (lockedOpen) audioCall("playFlip");
          }
        });

        recloseChip.addEventListener("click", (e) => {
          e.stopPropagation();
          lockedOpen = false;
          setPeek(false);
        });

        media.appendChild(overlay);
        media.appendChild(recloseChip);
      }
    } else {
      media.innerHTML = safeArt(mem.art || mem.fallbackArt, "snowglobe");
    }

    const capArea = document.createElement("div");
    capArea.className = "polaroid-caption-area";
    capArea.innerHTML =
      `<div>` +
      `<p class="polaroid-date">${escapeHtml(mem.date || "")}</p>` +
      `<p class="polaroid-caption">${escapeHtml(mem.caption || "")}</p>` +
      `</div>` +
      `<button type="button" class="flip-pill-btn" aria-label="พลิกการ์ดเพื่ออ่านข้อความด้านหลัง">พลิกการ์ด ↻</button>`;

    capArea.addEventListener("click", (e) => {
      e.stopPropagation();
      flipCard();
    });

    front.appendChild(media);
    front.appendChild(capArea);

    // BACK FACE
    const back = document.createElement("div");
    back.className = "polaroid-face polaroid-back";
    back.innerHTML =
      `<div class="back-top-ornament">` +
      `<span>${escapeHtml(mem.date || "ความทรงจำ")}</span>` +
      `<span>♡</span>` +
      `</div>` +
      `<p class="back-note-body">${escapeHtml(mem.backNote || "ขอบคุณที่อยู่ข้าง ๆ กันเสมอนะ")}</p>` +
      `<div class="back-footer">` +
      `<span class="pastel-dots" aria-hidden="true"><i class="dot-blue"></i><i class="dot-pink"></i><i class="dot-yellow"></i><i class="dot-orange"></i></span>` +
      `<button type="button" class="flip-pill-btn" aria-label="พลิกกลับด้านหน้า">← พลิกกลับ</button>` +
      `</div>`;

    back.addEventListener("click", (e) => {
      e.stopPropagation();
      flipCard();
    });

    flipper.appendChild(front);
    flipper.appendChild(back);
    slide.appendChild(flipper);

    stage.innerHTML = "";
    stage.appendChild(slide);

    updateMemoryDots(direction !== undefined);
  }

  function flipCard() {
    const flipper = $("active-polaroid-flipper");
    if (!flipper) return;
    state.isCardFlipped = !state.isCardFlipped;
    flipper.classList.toggle("is-flipped", state.isCardFlipped);
    audioCall("playFlip");
  }

  function goMemory(nextIdx, direction) {
    const memories = getMemories();
    const len = memories.length;
    const target = ((nextIdx % len) + len) % len;
    if (target === state.memoryIndex && direction !== undefined) return;
    const dir = direction || (nextIdx >= state.memoryIndex ? "next" : "prev");
    state.memoryIndex = target;
    renderMemoryCard(dir);
    audioCall("playFlip");
  }

  function positionMiniUsahana(shouldHop) {
    const dotsWrap = $("mem-dots");
    const hopper = $("mini-usahana-hopper");
    if (!dotsWrap || !hopper) return;
    const activeDot = dotsWrap.querySelector(".mem-dot.is-active");
    if (!activeDot) return;
    const wrapRect = dotsWrap.parentElement.getBoundingClientRect();
    const dotRect = activeDot.getBoundingClientRect();
    const x = dotRect.left - wrapRect.left + dotRect.width / 2 - hopper.offsetWidth / 2;
    hopper.style.transform = `translateX(${x}px)`;
    if (shouldHop) {
      hopper.classList.remove("is-hopping");
      void hopper.offsetWidth;
      hopper.classList.add("is-hopping");
    }
  }

  function updateMemoryDots(shouldHop) {
    const dotsWrap = $("mem-dots");
    if (!dotsWrap) return;
    const dots = dotsWrap.querySelectorAll(".mem-dot");
    dots.forEach((dot, idx) => {
      const active = idx === state.memoryIndex;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-selected", active ? "true" : "false");
    });
    positionMiniUsahana(shouldHop);
  }

  function setupChapter2() {
    updateCounter();
    state.counterTimer = window.setInterval(updateCounter, 15000);

    const hopper = $("mini-usahana-hopper");
    if (hopper) hopper.innerHTML = safeArt("mini-usahana");

    const dotsWrap = $("mem-dots");
    const memories = getMemories();
    if (dotsWrap) {
      dotsWrap.innerHTML = "";
      memories.forEach((mem, idx) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "mem-dot";
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-label", `ความทรงจำที่ ${idx + 1}: ${mem.date || ""}`);
        dot.addEventListener("click", () => goMemory(idx));
        dotsWrap.appendChild(dot);
      });
    }

    renderMemoryCard();

    $("mem-prev-btn")?.addEventListener("click", () => goMemory(state.memoryIndex - 1, "prev"));
    $("mem-next-btn")?.addEventListener("click", () => goMemory(state.memoryIndex + 1, "next"));
    $("to-ch3-btn")?.addEventListener("click", () => goToChapter(3));

    // Touch / Mouse swipe on polaroid viewport
    const viewport = $("polaroid-viewport");
    if (viewport) {
      let startX = 0;
      let startY = 0;
      let tracking = false;

      viewport.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".peek-overlay") || e.target.closest("button")) return;
        tracking = true;
        startX = e.clientX;
        startY = e.clientY;
      });

      viewport.addEventListener("pointerup", (e) => {
        if (!tracking) return;
        tracking = false;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          if (dx < 0) goMemory(state.memoryIndex + 1, "next");
          else goMemory(state.memoryIndex - 1, "prev");
        }
      });

      viewport.addEventListener("pointercancel", () => {
        tracking = false;
      });

      viewport.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") goMemory(state.memoryIndex + 1, "next");
        else if (e.key === "ArrowLeft") goMemory(state.memoryIndex - 1, "prev");
        else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          flipCard();
        }
      });
    }

    window.addEventListener("resize", () => {
      if (state.currentChapter === 2) positionMiniUsahana(false);
    });
  }

  /* -------------------- CHAPTER 3: 3D CHRISTMAS TREE -------------------- */

  function hideTreeHint() {
    if (state.treeHintHidden) return;
    state.treeHintHidden = true;
    window.clearTimeout(state.treeHintTimer);
    $("tree-hint-pill")?.classList.add("is-faded");
  }

  function showTreeFallback() {
    const loading = $("tree-loading");
    const fallback = $("tree-fallback");
    const art = $("tree-fallback-art");
    loading?.classList.add("is-hidden");
    if (art) art.innerHTML = safeArt("snowglobe");
    if (fallback) fallback.hidden = false;
  }

  function ensureTreeViewer() {
    if (state.treeViewer) return state.treeViewer;
    if (state.treeInitialized) return null;
    state.treeInitialized = true;

    const canvas = $("tree-canvas");
    if (!canvas || typeof window.UsahanaTreeViewer !== "function") {
      showTreeFallback();
      return null;
    }

    try {
      const viewer = new window.UsahanaTreeViewer(canvas, {
        binUrl: "./tree.bin",
        words: Array.isArray(CFG.treeWhisperWords) ? CFG.treeWhisperWords : undefined,
        onFirstZoom: hideTreeHint,
      });
      state.treeViewer = viewer;

      const loading = $("tree-loading");
      Promise.resolve(viewer.readyPromise)
        .then(() => {
          loading?.classList.add("is-hidden");
          if (state.currentChapter === 3) {
            viewer.resize?.();
            viewer.triggerLightUp?.();
          }
        })
        .catch(() => {
          showTreeFallback();
        });

      return viewer;
    } catch {
      showTreeFallback();
      return null;
    }
  }

  function enterChapter3() {
    const viewer = ensureTreeViewer();
    if (viewer) {
      viewer.setPaused?.(false);
      viewer.resize?.();
      if (viewer.ready) {
        viewer.triggerLightUp?.();
      }
    }

    state.treeHintHidden = false;
    const hint = $("tree-hint-pill");
    hint?.classList.remove("is-faded");
    window.clearTimeout(state.treeHintTimer);
    state.treeHintTimer = window.setTimeout(hideTreeHint, 4500);
  }

  function setupChapter3() {
    $("lightup-btn")?.addEventListener("click", (e) => {
      const viewer = ensureTreeViewer();
      viewer?.triggerLightUp?.();
      audioCall("playChime");
      spawnSparklesFromEl(e.currentTarget, 16);
    });

    $("to-ch4-btn")?.addEventListener("click", () => goToChapter(4));

    window.addEventListener("resize", () => {
      if (state.currentChapter === 3 && state.treeViewer) {
        state.treeViewer.resize?.();
      }
    });
  }

  /* -------------------- CHAPTER 4: 3 INTERACTIVE GIFT BOXES -------------------- */

  function updateGiftProgress() {
    const pill = $("gift-progress-pill");
    if (pill) {
      const count = state.openedGifts.size;
      pill.textContent = count === 3 ? "เปิดครบทั้ง 3 กล่องแล้ว ♡" : `เปิดแล้ว ${count} / 3 กล่อง`;
    }
    const nextBtn = $("to-ch5-btn");
    if (nextBtn) {
      nextBtn.classList.toggle("is-glowing", state.openedGifts.size === 3);
    }
  }

  function openGift(index) {
    const i = Number(index);
    if (i < 0 || i > 2) return;

    const btn = document.querySelector(`.gift-box[data-gift="${i}"]`);
    const wasOpened = state.openedGifts.has(i);
    state.openedGifts.add(i);
    state.activeGiftIndex = i;

    document.querySelectorAll(".gift-box").forEach((el) => {
      const idx = Number(el.dataset.gift);
      el.classList.toggle("is-opened", state.openedGifts.has(idx));
      el.classList.toggle("is-selected", idx === i);
      el.setAttribute("aria-expanded", idx === i ? "true" : "false");
    });

    if (!wasOpened) {
      audioCall("playGift");
      spawnSparklesFromEl(btn, 22);
    } else {
      audioCall("playFlip");
    }

    renderGiftPanel(i);
    updateGiftProgress();
  }

  function renderGiftPanel(i) {
    const panel = $("gift-panel");
    if (!panel) return;

    panel.classList.remove("is-animating");
    void panel.offsetWidth;
    panel.classList.add("is-animating");

    if (i === 0) {
      const reasons = Array.isArray(CFG.reasonsILoveYou) ? CFG.reasonsILoveYou : [];
      const dotColors = ["#ffe0ec", "#d8f2ff", "#fff0bd", "#ffe3c2", "#e7ddff"];
      panel.innerHTML =
        `<h3 class="gift-panel-title">สิ่งที่ชอบในตัวเธอ ✿</h3>` +
        `<ul class="reasons-list">` +
        reasons
          .map(
            (r, idx) =>
              `<li class="reason-item" style="animation-delay:${idx * 70}ms">` +
              `<span class="reason-num" style="background:${dotColors[idx % dotColors.length]}">${idx + 1}</span>` +
              `<span>${escapeHtml(r)}</span>` +
              `</li>`
          )
          .join("") +
        `</ul>`;
      return;
    }

    if (i === 1) {
      const coupons = Array.isArray(CFG.coupons) ? CFG.coupons : [];
      panel.innerHTML =
        `<h3 class="gift-panel-title">คูปองตามใจแฟน 🎟️</h3>` +
        `<div class="coupons-list">` +
        coupons
          .map((c) => {
            const id = c.id || c.title;
            const claimed = state.claimedCoupons.has(id);
            const accent = ["pink", "blue", "yellow"].includes(c.accent) ? c.accent : "pink";
            return (
              `<button type="button" class="coupon-card accent-${accent}${claimed ? " is-claimed" : ""}" data-coupon-id="${escapeHtml(id)}">` +
              `<span class="coupon-icon" aria-hidden="true">${escapeHtml(c.icon || "♡")}</span>` +
              `<span class="coupon-info">` +
              `<span class="coupon-head">` +
              `<span class="coupon-title">${escapeHtml(c.title || "")}</span>` +
              `<span class="coupon-stamp">เก็บไว้ใช้แล้ว ♡</span>` +
              `</span>` +
              `<span class="coupon-note">${escapeHtml(c.note || "")}</span>` +
              `</span>` +
              `</button>`
            );
          })
          .join("") +
        `</div>`;

      panel.querySelectorAll(".coupon-card").forEach((card) => {
        card.addEventListener("click", () => {
          const id = card.dataset.couponId;
          if (!id) return;
          if (state.claimedCoupons.has(id)) {
            state.claimedCoupons.delete(id);
            card.classList.remove("is-claimed", "just-stamped");
          } else {
            state.claimedCoupons.add(id);
            card.classList.add("is-claimed", "just-stamped");
            audioCall("playChime");
            spawnSparklesFromEl(card, 14);
          }
          saveClaimedCoupons();
        });
      });
      return;
    }

    // Box 3: Snowglobe Memory
    const box3 = CFG.box3Memory || {};
    panel.innerHTML =
      `<div class="snowglobe-showcase">` +
      `<h3 class="gift-panel-title">${escapeHtml(box3.title || "ลูกแก้วหิมะความทรงจำ")}</h3>` +
      `<div id="box3-media-frame" class="snowglobe-frame"></div>` +
      `<p class="snowglobe-caption">${escapeHtml(box3.caption || "")}</p>` +
      `</div>`;

    const frame = $("box3-media-frame");
    if (frame) {
      if (box3.mode === "photo" && box3.src) {
        const img = document.createElement("img");
        img.className = "warm-film";
        img.alt = box3.title || "ลูกแก้วหิมะของเรา";
        img.src = box3.src;
        frame.appendChild(img);
        attachPhotoFallback(img, frame, box3.fallbackArt || "snowglobe");
      } else {
        frame.innerHTML = safeArt(box3.fallbackArt || "snowglobe");
      }
    }
  }

  function setupChapter4() {
    document.querySelectorAll(".gift-box").forEach((btn) => {
      btn.addEventListener("click", () => {
        openGift(Number(btn.dataset.gift));
      });
    });
    $("to-ch5-btn")?.addEventListener("click", () => goToChapter(5));
  }

  /* -------------------- CHAPTER 5: TYPEWRITER LETTER & LANTERNS -------------------- */

  const lanternFX = (function createLanternFX() {
    const canvas = $("lantern-canvas");
    const ctx = canvas ? canvas.getContext("2d") : null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let active = false;
    let rafId = 0;
    let lastTime = 0;
    const lanterns = [];
    const stars = [];

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function launchLantern(x, y, wishText, scaleOverride) {
      const wishes = Array.isArray(CFG.lanternWishes) && CFG.lanternWishes.length > 0
        ? CFG.lanternWishes
        : ["อยู่ด้วยกันไปนาน ๆ นะ", "สุขสันต์วันครบรอบ ♡"];
      const text = wishText !== undefined ? wishText : wishes[state.lanternWishIdx++ % wishes.length];
      const scale = scaleOverride || 0.85 + Math.random() * 0.45;
      lanterns.push({
        x: Math.max(34, Math.min(width - 34, x)),
        y: Math.max(60, Math.min(height - 20, y)),
        vy: 28 + Math.random() * 20,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.7 + Math.random() * 0.6,
        scale,
        alpha: 0,
        life: 0,
        maxLife: 13 + Math.random() * 5,
        text,
      });

      const pastelColors = ["#6cccf8", "#f9a8c9", "#ffe470", "#ffad54", "#c9b6ff"];
      for (let i = 0; i < 6; i++) {
        stars.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 44,
          vy: -15 - Math.random() * 38,
          life: 0,
          maxLife: 1.4 + Math.random() * 0.9,
          r: 2 + Math.random() * 2.5,
          color: pastelColors[i % pastelColors.length],
        });
      }
    }

    function drawLantern(l, sec) {
      const swayX = Math.sin(sec * l.swaySpeed + l.swayPhase) * 14;
      const px = l.x + swayX;
      const py = l.y;
      const w = 26 * l.scale;
      const h = 34 * l.scale;

      ctx.save();
      ctx.globalAlpha = l.alpha;

      // Soft warm halo
      const glow = ctx.createRadialGradient(px, py, 2, px, py, h * 1.65);
      glow.addColorStop(0, "rgba(255, 224, 148, 0.55)");
      glow.addColorStop(0.45, "rgba(255, 174, 92, 0.18)");
      glow.addColorStop(1, "rgba(255, 160, 80, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, h * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // Lantern body (warm rounded paper trapezoid)
      const bodyGrad = ctx.createLinearGradient(px, py - h / 2, px, py + h / 2);
      bodyGrad.addColorStop(0, "#fff5d6");
      bodyGrad.addColorStop(0.55, "#ffd07a");
      bodyGrad.addColorStop(1, "#e88b45");
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(px - w * 0.44, py - h * 0.48);
      ctx.quadraticCurveTo(px, py - h * 0.58, px + w * 0.44, py - h * 0.48);
      ctx.quadraticCurveTo(px + w * 0.56, py, px + w * 0.34, py + h * 0.48);
      ctx.lineTo(px - w * 0.34, py + h * 0.48);
      ctx.quadraticCurveTo(px - w * 0.56, py, px - w * 0.44, py - h * 0.48);
      ctx.closePath();
      ctx.fill();

      // Inner flame core
      ctx.fillStyle = "rgba(255, 250, 225, 0.9)";
      ctx.beginPath();
      ctx.ellipse(px, py + h * 0.24, w * 0.14, h * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Floating wish text
      if (l.text) {
        ctx.font = `600 ${Math.round(13 * Math.max(0.9, Math.min(1.05, l.scale)))}px "Mali", "Noto Sans Thai", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillStyle = "rgba(255, 244, 214, 0.95)";
        ctx.shadowColor = "rgba(18, 12, 24, 0.85)";
        ctx.shadowBlur = 10;
        ctx.fillText(l.text, px, py - h * 0.68);
        ctx.shadowBlur = 0;
      }

      ctx.restore();
    }

    function frame(ts) {
      if (!active || !ctx) return;
      const dt = lastTime ? Math.min((ts - lastTime) / 1000, 0.05) : 0.016;
      lastTime = ts;
      const sec = ts * 0.001;

      ctx.clearRect(0, 0, width, height);

      for (let i = lanterns.length - 1; i >= 0; i--) {
        const l = lanterns[i];
        l.life += dt;
        l.y -= l.vy * dt;
        if (l.life < 0.7) l.alpha = l.life / 0.7;
        else if (l.y < 100) l.alpha = Math.max(0, l.y / 100);
        else if (l.life > l.maxLife - 2.5) l.alpha = Math.max(0, (l.maxLife - l.life) / 2.5);
        else l.alpha = 0.95;

        drawLantern(l, sec);

        if (l.life >= l.maxLife || l.y < -80) {
          lanterns.splice(i, 1);
        }
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const s = stars[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const a = Math.max(0, 1 - s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (s.life >= s.maxLife) stars.splice(i, 1);
      }

      rafId = window.requestAnimationFrame(frame);
    }

    function setActive(on) {
      if (on === active) return;
      active = on;
      if (active) {
        resize();
        lastTime = 0;
        if (lanterns.length === 0) {
          // Ambient opening lanterns so the night sky glows right away
          launchLantern(width * 0.16, height * 0.86, "", 0.76);
          launchLantern(width * 0.84, height * 0.78, "", 0.88);
          window.setTimeout(() => {
            if (active) launchLantern(width * 0.24, height * 0.92, null, 0.92);
          }, 900);
        }
        rafId = window.requestAnimationFrame(frame);
      } else {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function bind() {
      if (!canvas) return;
      resize();
      window.addEventListener("resize", resize);
      canvas.addEventListener("pointerdown", (e) => {
        if (!active) return;
        launchLantern(e.clientX, e.clientY);
        audioCall("playLantern");
      });
    }

    return { bind, setActive, launchLantern };
  })();

  function getLetterParagraphs() {
    if (Array.isArray(CFG.letterParagraphs) && CFG.letterParagraphs.length > 0) {
      return CFG.letterParagraphs;
    }
    return ["สุขสันต์วันครบรอบและเมอร์รี่คริสต์มาสนะ ขอบคุณที่มีเธออยู่ข้าง ๆ กันเสมอ ♡"];
  }

  function updateLetterMask() {
    const card = $("letter-card");
    if (!card) return;
    const atBottom = card.scrollHeight - card.scrollTop - card.clientHeight <= 8;
    card.classList.toggle("is-at-bottom", atBottom);
  }

  function finishLetterReveal() {
    window.clearTimeout(state.typingTimer);
    state.typingDone = true;
    const bodyEl = $("letter-body");
    const paragraphs = getLetterParagraphs();
    if (bodyEl) {
      bodyEl.innerHTML = paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    }
    $("letter-signoff-wrap")?.classList.add("is-visible");
    $("letter-skip-hint")?.classList.add("is-hidden");
    requestAnimationFrame(updateLetterMask);
  }

  function startLetterTypewriter() {
    window.clearTimeout(state.typingTimer);
    state.typingDone = false;
    state.typingParagraphIdx = 0;
    state.typingCharIdx = 0;

    const bodyEl = $("letter-body");
    const signoffWrap = $("letter-signoff-wrap");
    const skipHint = $("letter-skip-hint");
    if (!bodyEl) return;

    const paragraphs = getLetterParagraphs();
    bodyEl.innerHTML = "";
    signoffWrap?.classList.remove("is-visible");
    skipHint?.classList.remove("is-hidden");

    const pEls = paragraphs.map(() => {
      const p = document.createElement("p");
      bodyEl.appendChild(p);
      return p;
    });

    const caret = document.createElement("span");
    caret.className = "typing-caret";

    function step() {
      if (state.typingDone || state.currentChapter !== 5) return;
      const pi = state.typingParagraphIdx;
      if (pi >= paragraphs.length) {
        caret.remove();
        finishLetterReveal();
        return;
      }

      const full = String(paragraphs[pi]);
      const ci = state.typingCharIdx + 1;
      state.typingCharIdx = ci;
      pEls[pi].textContent = full.slice(0, ci);
      pEls[pi].appendChild(caret);

      if (ci >= full.length) {
        state.typingParagraphIdx += 1;
        state.typingCharIdx = 0;
        state.typingTimer = window.setTimeout(step, 340);
      } else {
        const ch = full[ci - 1];
        const delay = ch === " " ? 18 : 26;
        state.typingTimer = window.setTimeout(step, delay);
      }
    }

    step();
  }

  function enterChapter5() {
    lanternFX.setActive(true);
    if (!state.typingDone) {
      startLetterTypewriter();
    }
  }

  function setupChapter5() {
    const crest = $("letter-crest");
    const titleEl = $("letter-title");
    const signoffEl = $("letter-signoff");
    const senderEl = $("letter-sender");
    const card = $("letter-card");

    if (crest) crest.innerHTML = safeArt("wax-seal", "mini-usahana");
    if (titleEl) titleEl.textContent = CFG.letterTitle || "ถึงคนเก่งในคืนครบรอบและคริสต์มาส";
    if (signoffEl) signoffEl.textContent = CFG.letterSignoff || "รักเธอเสมอในทุกฤดูหนาว ❄️♡";
    if (senderEl) senderEl.textContent = CFG.senderName ? `— ${CFG.senderName}` : "";

    lanternFX.bind();

    card?.addEventListener("scroll", updateLetterMask, { passive: true });
    card?.addEventListener("click", () => {
      if (!state.typingDone) {
        finishLetterReveal();
      }
    });
    window.addEventListener("resize", () => {
      if (state.currentChapter === 5) updateLetterMask();
    });

    $("replay-btn")?.addEventListener("click", () => {
      state.typingDone = false;
      goToChapter(1);
    });
  }

  /* -------------------- DEBUG / QA HOOK -------------------- */

  window.__STORY_DEBUG__ = {
    goToChapter: (n) => {
      goToChapter(n);
      if (Number(n) === 5) finishLetterReveal();
    },
    getTreeViewer: () => {
      if (state.currentChapter === 3) return ensureTreeViewer();
      return state.treeViewer;
    },
    openGift: (i) => openGift(i),
    flipCard: () => flipCard(),
  };

  /* -------------------- BOOT -------------------- */

  function init() {
    bgFX.start();
    setupHUD();
    setupChapter1();
    setupChapter2();
    setupChapter3();
    setupChapter4();
    setupChapter5();
    updateProgressDots();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
