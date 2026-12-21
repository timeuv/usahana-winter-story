/**
 * Usahana Winter Story V2 — 60 FPS GPU Particle Morphing Universe
 *
 * Loads `morphs.bin` (magic 0x4D525048 "MRPH", 6 targets x 28,000 particles),
 * interpolates smoothly between targets on the GPU with orbital curl swirl,
 * warm/cool lighting moods, interactive Heart hold-to-heal mode, ascending
 * golden Christmas vortex, and full 360-degree showcase orbit + zoom-in
 * multilingual `source-in` whisper words + sky wishing sparks.
 */
(function (global) {
  "use strict";

  const MRPH_MAGIC = 0x4d525048; // "MRPH"
  const CAM_Z = 5.45;

  const DEFAULT_WORDS = [
    "สุขสันต์วันครบรอบ",
    "Merry Christmas",
    "รักนะ",
    "I love you",
    "24•25 Dec",
    "อยู่ด้วยกันไปนานๆ",
    "ขอบคุณที่มีเธอ",
    "Forever ♡",
    "大好き",
    "사랑해",
    "Joyeux Noël",
    "Feliz Navidad",
  ];

  const VERT_SRC = `
    precision highp float;

    attribute vec3 aPosA;
    attribute vec3 aColA;
    attribute vec3 aPosB;
    attribute vec3 aColB;
    attribute float aSeed; // [0..1]

    uniform float uTime;
    uniform float uMorph;       // [0..1] eased progress from A -> B
    uniform float uYaw;
    uniform float uPitch;
    uniform float uZoom;
    uniform vec2 uPan;
    uniform float uWarmth;      // [0..1] cool winter blue -> warm golden rose
    uniform float uDisperse;    // [0..1] cold wind scatter (Act III hold-heart)
    uniform float uPulse;       // subtle rhythmic heartbeat scale
    uniform float uBurst;       // [0..1] golden radial celebration burst
    uniform float uVortex;      // [0..1] ascending vortex spin boost
    uniform vec3 uTouch;        // xy = NDC [-1..1], z = touch attraction strength
    uniform vec2 uResolution;   // CSS pixel size
    uniform float uDpr;
    uniform float uFov;
    uniform float uOffsetY;     // CSS pixel shift upward (+ = up)
    uniform float uSolidMode;   // 1.0 for thick velvety depth-tested Rose/Usahana/Heart, 0.0 additive
    uniform float uHeartBoost;  // [0..1] richer lush glow on 3D Heart (Act III & showcase)
    uniform float uSettle;      // [0..1] Act I Beat 1C "วางสัมภาระ" calming snow settle

    varying vec3 vColor;
    varying float vAlpha;
    varying float vSoft;

    void main() {
      // Smooth staggered per-particle morph timing for organic ribbon flow
      float stagger = (aSeed - 0.5) * 0.22;
      float m = clamp((uMorph - stagger * 0.65) / 0.85, 0.0, 1.0);
      float ease = m * m * (3.0 - 2.0 * m);

      vec3 p = mix(aPosA, aPosB, ease);
      vec3 c = mix(aColA, aColB, ease);

      // Mid-transition curl / orbital swirl!
      float swirlAmt = sin(ease * 3.14159265);
      if (swirlAmt > 0.001) {
        float sa = swirlAmt * (1.35 + aSeed * 1.45);
        float cs = cos(sa);
        float sn = sin(sa);
        p = vec3(p.x * cs + p.z * sn, p.y + swirlAmt * (aSeed - 0.5) * 0.65, -p.x * sn + p.z * cs);
        p *= (1.0 + swirlAmt * 0.22);
      }

      // Act I "วางสัมภาระ" calming settle ritual: particles drift peacefully downward & calm
      if (uSettle > 0.001) {
        float sEase = uSettle * uSettle * (3.0 - 2.0 * uSettle);
        float drop = sEase * (0.28 + 0.85 * fract(aSeed * 9.17));
        p.y -= drop;
        p.x *= (1.0 + sEase * 0.22);
        p.z *= (1.0 + sEase * 0.22);
        p.x += sin(uTime * 0.65 + aSeed * 18.0) * 0.08 * sEase;
      }

      // Gentle ambient breathing motion (keeps crisp silhouettes intact)
      float breath = sin(uTime * 1.35 + aSeed * 6.2831853);
      p.y += breath * 0.020 * (1.0 - uSolidMode * 0.72);

      // Heartbeat pulse (Act III & Act V Heart)
      p *= (1.0 + uPulse);

      // Act III cold-wind scatter when untouched
      if (uDisperse > 0.001) {
        float ang = aSeed * 6.2831853 + uTime * 0.42;
        float elev = fract(aSeed * 7.31) * 2.0 - 1.0;
        vec3 dir = normalize(p + vec3(cos(ang), elev * 0.85, sin(ang)) * 0.85 + vec3(0.001));
        float push = uDisperse * (0.48 + 0.95 * fract(aSeed * 13.7));
        p += dir * push;
        // Gentle cold side-wind drift
        p.x += sin(uTime * 0.9 + p.y * 1.8) * 0.18 * uDisperse;
        p.y += cos(uTime * 0.7 + aSeed * 12.0) * 0.14 * uDisperse;
      }

      // Golden celebration radial burst when hold completes!
      if (uBurst > 0.001) {
        vec3 bDir = normalize(p + vec3(0.001, 0.08, 0.001));
        float wave = sin(uBurst * 3.14159265);
        p += bDir * wave * (0.28 + 0.62 * fract(aSeed * 19.3));
      }

      // Act IV vortex extra swirling climb shimmer
      if (uVortex > 0.001) {
        float vAng = uVortex * (0.55 + (1.4 - p.y) * 0.25) * uTime * 0.25;
        float cv = cos(vAng);
        float sv = sin(vAng);
        p = vec3(p.x * cv + p.z * sv, p.y, -p.x * sv + p.z * cv);
        p.y += sin(uTime * 2.2 + aSeed * 12.0) * 0.035 * uVortex;
      }

      // Yaw & Pitch orbit
      float cy = cos(uYaw);
      float sy = sin(uYaw);
      vec3 p1 = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);

      float cp = cos(uPitch);
      float sp = sin(uPitch);
      vec3 p2 = vec3(p1.x, p1.y * cp - p1.z * sp, p1.y * sp + p1.z * cp);

      float depth = ${CAM_Z.toFixed(2)} - p2.z;
      float invZ = 1.0 / max(depth, 0.75);
      float effFov = uFov * uZoom;

      float sx = (p2.x + uPan.x) * effFov * invZ;
      float syScr = (p2.y + uPan.y) * effFov * invZ + uOffsetY;

      vec2 ndc = vec2(sx / (uResolution.x * 0.5), syScr / (uResolution.y * 0.5));

      // Gentle magnetic warmth response to touch/pointer in ambient mode
      float touchGlow = 0.0;
      if (uTouch.z > 0.01) {
        vec2 diff = ndc - uTouch.xy;
        float d2 = dot(diff, diff);
        float pull = exp(-d2 * 10.0) * uTouch.z;
        ndc -= diff * pull * 0.14;
        touchGlow = pull;
      }

      gl_Position = vec4(ndc, clamp((depth - 1.5) / 8.0, 0.0, 1.0) * 2.0 - 1.0, 1.0);

      // Emotional temperature grading (cool winter silver-blue -> warm golden-rose)
      vec3 coolTint = vec3(0.76, 0.88, 1.12);
      vec3 warmTint = vec3(1.08, 0.99, 0.90);
      vec3 tint = mix(coolTint, warmTint, uWarmth);
      vec3 col = mix(c, c * tint, 0.55 * (1.0 - uSolidMode * 0.75));
      col += vec3(0.45, 0.30, 0.10) * (touchGlow * 0.6 + uBurst * 0.55);

      // Subtle twinkle + gentle 3D depth shading on solid sculptural targets (Rose/Heart/Usahana)
      float tw = 0.82 + 0.24 * sin(uTime * (2.0 + aSeed * 2.5) + aSeed * 25.13);
      float lumBoost = 1.0 + uHeartBoost * 0.16;
      float depthShade = mix(1.0, clamp(mix(0.84, 1.12, smoothstep(6.9, 4.1, depth)), 0.82, 1.12), uSolidMode);
      vColor = clamp(col * lumBoost * depthShade * (uSolidMode > 0.5 ? 1.0 : tw), 0.0, 1.40);

      // Generous thick velvety disc sizes for solid Rose/Usahana/Heart (~3.8-5.6px @1x)
      float baseSize = uSolidMode > 0.5 ? (3.85 + uHeartBoost * 0.55) : 2.30;
      float zoomScale = mix(1.0, min(uZoom * 0.72 + 0.30, 3.8), clamp((uZoom - 1.0) / 4.0, 0.0, 1.0));
      float pt = baseSize * (5.3 / max(depth, 1.4)) * zoomScale * uDpr;
      // Add subtle larger bokeh sparkle to ~5% of additive stardust particles
      if (aSeed > 0.95 && uSolidMode < 0.5) pt *= 1.55;
      gl_PointSize = clamp(pt, 1.8 * uDpr, 22.0 * uDpr);

      float fadeOut = 1.0 - uDisperse * 0.22 - uSettle * 0.18;
      float baseAlpha = uSolidMode > 0.5 ? 0.98 : ((0.44 + 0.24 * tw) * (1.0 + uHeartBoost * 0.30));
      vAlpha = clamp(baseAlpha * fadeOut, 0.18, 1.0);
      vSoft = uSolidMode > 0.5 ? 0.14 : 0.48;
    }
  `;

  const FRAG_SRC = `
    precision mediump float;

    varying vec3 vColor;
    varying float vAlpha;
    varying float vSoft;

    void main() {
      vec2 pc = gl_PointCoord - 0.5;
      float r = length(pc);
      if (r > 0.49) discard;

      if (vSoft < 0.25) {
        // Thick velvety depth-tested circular disc for Rose, Usahana & Heart!
        float rim = smoothstep(0.49, 0.16, r);
        vec3 solidCol = vColor * (0.90 + 0.14 * rim);
        gl_FragColor = vec4(clamp(solidCol, 0.0, 1.0), 1.0);
        return;
      }

      float core = 1.0 - smoothstep(0.0, 0.49, r);
      float glow = pow(core, 1.55);
      float alpha = glow * vAlpha;

      // Subtle warm center without blowing golden/pink colors out to pure white
      vec3 col = vColor + vec3(0.07, 0.05, 0.03) * smoothstep(0.22, 0.0, r);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(alpha, 0.0, 1.0));
    }
  `;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(lo, hi, x) {
    const t = clamp((x - lo) / (hi - lo), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh);
      gl.deleteShader(sh);
      throw new Error("ParticleUniverse shader error: " + log);
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error("ParticleUniverse link error: " + log);
    }
    return prog;
  }

  class ParticleUniverse {
    constructor(canvasEl, options) {
      if (!canvasEl) throw new Error("ParticleUniverse requires a canvas element");
      this.canvas = canvasEl;
      this.options = options || {};
      this.binUrl = this.options.binUrl || "./morphs.bin";
      this.words = Array.isArray(this.options.words) && this.options.words.length > 0
        ? this.options.words.slice()
        : DEFAULT_WORDS.slice();
      this.onHoldProgress = typeof this.options.onHoldProgress === "function"
        ? this.options.onHoldProgress : null;
      this.onHoldComplete = typeof this.options.onHoldComplete === "function"
        ? this.options.onHoldComplete : null;
      this.onFirstTouch = typeof this.options.onFirstTouch === "function"
        ? this.options.onFirstTouch : null;

      this.ready = false;
      this.destroyed = false;
      this.paused = false;
      this.numTargets = 0;
      this.count = 0;
      this.targets = []; // [{ vboPos, vboCol }]
      this.vboSeed = null;

      // Morph state
      this.targetA = 0;
      this.targetB = 0;
      this.morphProgress = 1.0;
      this.morphDurationMs = 1500;
      this.morphStartMs = 0;

      // Visual & emotional state
      this.mode = "ambient"; // 'ambient' | 'hold-heart' | 'vortex' | 'showcase'
      this.warmth = 0.0;
      this.targetWarmth = 0.0;
      this.solidBlend = 0.0;

      // Camera state
      this.yaw = 0.0;
      this.targetYaw = 0.0;
      this.velYaw = 0.0;
      this.pitch = 0.08;
      this.targetPitch = 0.08;
      this.zoom = 1.0;
      this.targetZoom = 1.0;
      this.panX = 0.0;
      this.panY = 0.0;
      this.targetPanX = 0.0;
      this.targetPanY = 0.0;

      // Act III hold-heart & Act I settle states
      this.holdActive = false;
      this.holdProgress = 0.0;
      this.holdCompleted = false;
      this.settleProgress = 0.0;
      this.disperse = 0.0;
      this.burst = 0.0;

      // Touch warmth & sky sparks
      this._touchNdcX = 0.0;
      this._touchNdcY = 0.0;
      this._touchStrength = 0.0;
      this._didFirstTouch = false;
      this._sparks = []; // { x, y, vx, vy, life, maxLife, size, color }

      // Gestures
      this._pointers = new Map();
      this._isDragging = false;
      this._lastX = 0;
      this._lastY = 0;
      this._pinchDist = 0;
      this._pinchZoom = 1.0;
      this._lastTapMs = 0;

      // Loop state
      this._time = 0.0;
      this._lastFrameMs = 0;
      this._lastInteractMs = performance.now();
      this._rafId = 0;
      this._previewMode = false;

      // Layout metrics
      this._cssW = 393;
      this._cssH = 695;
      this._dpr = 1;
      this._fov = 560;

      this.canvas.style.touchAction = "none";
      this.canvas.style.userSelect = "none";
      this.canvas.style.webkitUserSelect = "none";

      this._initOverlay();
      this._initWebGL();
      this._bindEvents();
      this.resize();

      this.readyPromise = this._loadBinary(this.binUrl)
        .then(() => {
          if (this.destroyed) return;
          this.ready = true;
          this._lastFrameMs = performance.now();
          this._renderFrame();
          this._scheduleLoop();
        })
        .catch((err) => {
          console.error("[ParticleUniverse] Failed to load morphs.bin:", err);
        });
    }

    _initOverlay() {
      const parent = this.canvas.parentElement;
      this._overlayCanvas = document.createElement("canvas");
      this._overlayCanvas.className = "universe-overlay-layer";
      this._overlayCanvas.setAttribute("aria-hidden", "true");
      const st = this._overlayCanvas.style;
      st.position = "absolute";
      st.inset = "0";
      st.width = "100%";
      st.height = "100%";
      st.pointerEvents = "none";
      st.display = "block";
      st.zIndex = "2";

      this._maskCanvas = document.createElement("canvas");
      this._maskCtx = this._maskCanvas.getContext("2d");
      this._overlayCtx = this._overlayCanvas.getContext("2d");

      if (parent) {
        if (global.getComputedStyle(parent).position === "static") {
          parent.style.position = "relative";
        }
        parent.appendChild(this._overlayCanvas);
      }

      // Staggered spacious 2-column multilingual whisper layout (zero overlaps!)
      this._wordItems = [];
      const rows = 11;
      const cols = 2;
      const spanX = 1.44;
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        const shift = (r % 2) * (spanX / (cols * 2));
        for (let c = 0; c < cols; c++) {
          const text = this.words[idx % this.words.length];
          const isThai = /[\u0E00-\u0E7F]/.test(text);
          const isCJK = /[\u3040-\u9FFF\uAC00-\uD7AF]/.test(text);
          const pal = ["#fff4cf", "#ffd9e8", "#d8f1ff", "#ffe89c", "#e9ddff", "#ffffff"];
          this._wordItems.push({
            text,
            nx: ((c + 0.5) / cols) * spanX + shift,
            ny: (r + 0.5) / rows,
            sizeFactor: isThai ? 0.90 : isCJK ? 0.98 : 0.90,
            color: pal[idx % pal.length],
            speed: r % 2 === 0 ? 0.008 : -0.006,
            rot: ((idx % 5) - 2) * 0.026,
          });
          idx++;
        }
      }
    }

    _initWebGL() {
      const gl = this.canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        depth: true,
        premultipliedAlpha: false,
        powerPreference: "high-performance",
      }) || this.canvas.getContext("experimental-webgl", {
        alpha: true,
        antialias: false,
        depth: true,
        premultipliedAlpha: false,
      });
      if (!gl) throw new Error("WebGL1 unavailable");
      this.gl = gl;

      this.prog = createProgram(gl, VERT_SRC, FRAG_SRC);
      this.loc = {
        aPosA: gl.getAttribLocation(this.prog, "aPosA"),
        aColA: gl.getAttribLocation(this.prog, "aColA"),
        aPosB: gl.getAttribLocation(this.prog, "aPosB"),
        aColB: gl.getAttribLocation(this.prog, "aColB"),
        aSeed: gl.getAttribLocation(this.prog, "aSeed"),
        uTime: gl.getUniformLocation(this.prog, "uTime"),
        uMorph: gl.getUniformLocation(this.prog, "uMorph"),
        uYaw: gl.getUniformLocation(this.prog, "uYaw"),
        uPitch: gl.getUniformLocation(this.prog, "uPitch"),
        uZoom: gl.getUniformLocation(this.prog, "uZoom"),
        uPan: gl.getUniformLocation(this.prog, "uPan"),
        uWarmth: gl.getUniformLocation(this.prog, "uWarmth"),
        uDisperse: gl.getUniformLocation(this.prog, "uDisperse"),
        uPulse: gl.getUniformLocation(this.prog, "uPulse"),
        uBurst: gl.getUniformLocation(this.prog, "uBurst"),
        uVortex: gl.getUniformLocation(this.prog, "uVortex"),
        uTouch: gl.getUniformLocation(this.prog, "uTouch"),
        uResolution: gl.getUniformLocation(this.prog, "uResolution"),
        uDpr: gl.getUniformLocation(this.prog, "uDpr"),
        uFov: gl.getUniformLocation(this.prog, "uFov"),
        uOffsetY: gl.getUniformLocation(this.prog, "uOffsetY"),
        uSolidMode: gl.getUniformLocation(this.prog, "uSolidMode"),
        uHeartBoost: gl.getUniformLocation(this.prog, "uHeartBoost"),
        uSettle: gl.getUniformLocation(this.prog, "uSettle"),
      };
    }

    async _loadBinary(url) {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${url}`);
      const buf = await resp.arrayBuffer();
      if (this.destroyed) return;

      const dv = new DataView(buf);
      const magic = dv.getUint32(0, true);
      if (magic !== MRPH_MAGIC) throw new Error(`Invalid morphs.bin magic: 0x${magic.toString(16)}`);
      const numTargets = dv.getUint32(4, true);
      const count = dv.getUint32(8, true);
      const posScale = dv.getFloat32(12, true);
      const expected = 16 + numTargets * count * 10;
      if (buf.byteLength < expected) {
        throw new Error(`Truncated morphs.bin: ${buf.byteLength} < ${expected}`);
      }

      const gl = this.gl;
      const invPos = posScale / 32767.0;
      const inv255 = 1.0 / 255.0;
      const seedArr = new Float32Array(count);

      const u8 = new Uint8Array(buf);
      const blockSize = count * 10;

      for (let t = 0; t < numTargets; t++) {
        const base = 16 + t * blockSize;
        const posArr = new Float32Array(count * 3);
        const colArr = new Float32Array(count * 3);

        for (let i = 0; i < count; i++) {
          const o = base + i * 10;
          const pIdx = i * 3;
          // Read unaligned little-endian int16 safely via DataView
          posArr[pIdx] = dv.getInt16(o, true) * invPos;
          posArr[pIdx + 1] = dv.getInt16(o + 2, true) * invPos;
          posArr[pIdx + 2] = dv.getInt16(o + 4, true) * invPos;

          colArr[pIdx] = u8[o + 6] * inv255;
          colArr[pIdx + 1] = u8[o + 7] * inv255;
          colArr[pIdx + 2] = u8[o + 8] * inv255;

          if (t === 0) seedArr[i] = u8[o + 9] * inv255;
        }

        const vboPos = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vboPos);
        gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.STATIC_DRAW);

        const vboCol = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vboCol);
        gl.bufferData(gl.ARRAY_BUFFER, colArr, gl.STATIC_DRAW);

        this.targets.push({ vboPos, vboCol });
      }

      this.vboSeed = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSeed);
      gl.bufferData(gl.ARRAY_BUFFER, seedArr, gl.STATIC_DRAW);

      this.numTargets = numTargets;
      this.count = count;
    }

    _bindEvents() {
      const el = this.canvas;
      this._onPointerDown = (e) => {
        if (this.destroyed) return;
        this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this._previewMode = false;
        this._lastInteractMs = performance.now();

        if (!this._didFirstTouch) {
          this._didFirstTouch = true;
          if (this.onFirstTouch) {
            try { this.onFirstTouch(); } catch (_) {}
          }
        }

        this._updateTouchNdc(e.clientX, e.clientY);
        this._touchStrength = 1.0;

        if (this._pointers.size === 1) {
          this._isDragging = true;
          this._lastX = e.clientX;
          this._lastY = e.clientY;
          this.velYaw = 0.0;

          if (this.mode === "showcase") {
            const now = performance.now();
            if (now - this._lastTapMs < 280) {
              this._lastTapMs = 0;
              this._setTargetZoom(this.targetZoom > 1.6 ? 1.0 : 2.8);
            } else {
              this._lastTapMs = now;
            }
          }
        } else if (this._pointers.size === 2 && this.mode === "showcase") {
          this._isDragging = false;
          const pts = Array.from(this._pointers.values());
          this._pinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          this._pinchZoom = this.targetZoom;
        }
      };

      this._onPointerMove = (e) => {
        if (this.destroyed) return;
        this._updateTouchNdc(e.clientX, e.clientY);
        if (!this._pointers.has(e.pointerId)) {
          if (this.mode === "ambient") this._touchStrength = Math.max(this._touchStrength, 0.55);
          return;
        }
        this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this._lastInteractMs = performance.now();
        this._touchStrength = 1.0;

        if (this._pointers.size === 2 && this.mode === "showcase") {
          const pts = Array.from(this._pointers.values());
          const d = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (this._pinchDist > 8) {
            this._setTargetZoom(this._pinchZoom * (d / this._pinchDist));
          }
          return;
        }

        if (!this._isDragging) return;
        const dx = e.clientX - this._lastX;
        const dy = e.clientY - this._lastY;
        this._lastX = e.clientX;
        this._lastY = e.clientY;

        if (this.mode === "showcase") {
          const step = dx * (this.zoom > 2.2 ? 0.0062 : 0.0092);
          this.targetYaw += step;
          this.velYaw = clamp(step * 0.85, -0.18, 0.18);
          if (this.zoom > 1.25) {
            const pScale = 0.0044 / Math.max(this.zoom * 0.52, 0.7);
            const maxPanY = 1.35 * (1.0 - 1.0 / this.zoom);
            const maxPanX = 0.90 * (1.0 - 1.0 / this.zoom);
            this.targetPanY = clamp(this.targetPanY - dy * pScale, -maxPanY, maxPanY);
            this.targetPanX = clamp(this.targetPanX + dx * pScale * 0.25, -maxPanX, maxPanX);
          } else {
            this.targetPitch = clamp(this.targetPitch + dy * 0.0045, -0.35, 0.55);
          }
        } else if (this.mode === "ambient") {
          this.targetYaw += dx * 0.0055;
        }
      };

      this._onPointerUp = (e) => {
        this._pointers.delete(e.pointerId);
        if (this._pointers.size < 2) this._pinchDist = 0;
        if (this._pointers.size === 0) this._isDragging = false;
      };

      this._onWheel = (e) => {
        if (this.destroyed || this.mode !== "showcase") return;
        e.preventDefault();
        this._previewMode = false;
        this._lastInteractMs = performance.now();
        this._setTargetZoom(this.targetZoom * Math.exp(-e.deltaY * 0.0014));
      };

      this._onResize = () => this.resize();

      el.addEventListener("pointerdown", this._onPointerDown);
      el.addEventListener("pointermove", this._onPointerMove);
      el.addEventListener("pointerup", this._onPointerUp);
      el.addEventListener("pointercancel", this._onPointerUp);
      el.addEventListener("wheel", this._onWheel, { passive: false });
      global.addEventListener("resize", this._onResize);
    }

    _updateTouchNdc(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      this._touchNdcX = ((clientX - rect.left) / rect.width) * 2.0 - 1.0;
      this._touchNdcY = -(((clientY - rect.top) / rect.height) * 2.0 - 1.0);
    }

    _setTargetZoom(z) {
      this.targetZoom = clamp(z, 1.0, 9.0);
      if (this.targetZoom <= 1.15) {
        this.targetPanX = 0.0;
        this.targetPanY = 0.0;
      } else {
        const maxPanY = 1.35 * (1.0 - 1.0 / this.targetZoom);
        const maxPanX = 0.90 * (1.0 - 1.0 / this.targetZoom);
        this.targetPanY = clamp(this.targetPanY, -maxPanY, maxPanY);
        this.targetPanX = clamp(this.targetPanX, -maxPanX, maxPanX);
      }
    }

    // --- Public API ----------------------------------------------------------
    setTarget(idx, durationMs = 1500) {
      if (this.numTargets > 0) {
        idx = clamp(Math.floor(idx), 0, this.numTargets - 1);
      }
      if (idx === this.targetB && this.morphProgress >= 1.0) return;
      this.targetA = this.morphProgress >= 0.5 ? this.targetB : this.targetA;
      this.targetB = idx;
      this.morphDurationMs = Math.max(200, durationMs);
      this.morphStartMs = performance.now();
      this.morphProgress = 0.0;
      // Gently reset camera yaw to front for Usahana so her face smiles right at viewer!
      if (idx === 3) {
        this.targetYaw = Math.round(this.targetYaw / (Math.PI * 2)) * Math.PI * 2;
        this.targetPitch = 0.04;
      }
      if (this.ready && !this.paused && !this._rafId) {
        this._scheduleLoop();
      }
    }

    setWarmth(w) {
      this.targetWarmth = clamp(Number(w) || 0, 0.0, 1.0);
    }

    setMode(mode) {
      this.mode = mode || "ambient";
      this._previewMode = false;
      if (this.mode === "hold-heart") {
        this.holdActive = false;
        this.holdProgress = 0.0;
        this.holdCompleted = false;
        this.disperse = 0.34;
        this.burst = 0.0;
        this.settleProgress = 0.0;
        this.targetZoom = 1.0;
        this.targetPanX = 0.0;
        this.targetPanY = 0.0;
        this.targetPitch = 0.05;
      } else if (this.mode === "settle") {
        this.disperse = 0.0;
        this.holdActive = false;
        this.settleProgress = 0.0;
        this.targetZoom = 1.0;
        this.targetPanX = 0.0;
        this.targetPanY = 0.0;
        this.targetPitch = 0.06;
      } else if (this.mode === "vortex") {
        this.disperse = 0.0;
        this.holdActive = false;
        this.settleProgress = 0.0;
        this.targetZoom = 1.0;
        this.targetPanX = 0.0;
        this.targetPanY = 0.0;
        this.targetPitch = 0.14;
      } else if (this.mode === "showcase") {
        this.disperse = 0.0;
        this.holdActive = false;
        this.settleProgress = 0.0;
        this.targetPitch = 0.08;
      } else {
        this.disperse = 0.0;
        this.holdActive = false;
        this.settleProgress = 0.0;
        this.targetZoom = 1.0;
        this.targetPanX = 0.0;
        this.targetPanY = 0.0;
      }
      if (this.ready && !this.paused && !this._rafId) {
        this._scheduleLoop();
      }
    }

    setHoldActive(flag) {
      this.holdActive = Boolean(flag);
    }

    getHoldProgress() {
      return this.holdProgress;
    }

    setSettleProgress(p) {
      this.settleProgress = clamp(Number(p) || 0, 0.0, 1.0);
      if (this.ready && !this.paused && !this._rafId) {
        this._scheduleLoop();
      }
    }

    spawnSpark(normX, normY) {
      const w = this._overlayCanvas ? this._overlayCanvas.width : this._cssW;
      const h = this._overlayCanvas ? this._overlayCanvas.height : this._cssH;
      const cx = clamp(normX, 0, 1) * w;
      const cy = clamp(normY, 0, 1) * h;
      const pal = ["#ffe9a8", "#ffd0e3", "#d4f0ff", "#fff9e6", "#f0d9ff"];
      for (let i = 0; i < 12; i++) {
        const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.4;
        const spd = 25 + Math.random() * 75;
        this._sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 36,
          life: 0,
          maxLife: 1.0 + Math.random() * 0.9,
          size: (2.4 + Math.random() * 3.6) * (w / Math.max(this._cssW, 1)),
          color: pal[i % pal.length],
        });
      }
      if (this._sparks.length > 140) {
        this._sparks.splice(0, this._sparks.length - 140);
      }
      if (this.ready && !this.paused && !this._rafId) {
        this._scheduleLoop();
      }
    }

    setPaused(flag) {
      const next = Boolean(flag);
      if (this.paused === next) return;
      this.paused = next;
      if (next) {
        if (this._rafId) {
          cancelAnimationFrame(this._rafId);
          this._rafId = 0;
        }
      } else if (this.ready && !this.destroyed) {
        this._lastFrameMs = performance.now();
        this._scheduleLoop();
      }
    }

    setPreviewState(targetIdx, zoom = 1.0, yaw = 0.0, holdProg = null) {
      this._previewMode = true;
      const idx = clamp(Math.floor(targetIdx || 0), 0, Math.max(0, this.numTargets - 1));
      this.targetA = idx;
      this.targetB = idx;
      this.morphProgress = 1.0;
      this.solidBlend = (idx === 1 || idx === 3 || idx === 4) ? 1.0 : 0.0;
      this.zoom = clamp(Number(zoom) || 1.0, 1.0, 9.0);
      this.targetZoom = this.zoom;
      this.yaw = Number(yaw) || 0.0;
      this.targetYaw = this.yaw;
      this.velYaw = 0.0;
      if (typeof holdProg === "number") {
        this.holdProgress = clamp(holdProg, 0.0, 1.0);
        this.disperse = (1.0 - this.holdProgress) * 0.36;
        this.warmth = clamp(0.28 + this.holdProgress * 0.72, 0.0, 1.0);
        this.targetWarmth = this.warmth;
      } else {
        this.disperse = 0.0;
        this.warmth = idx === 0 ? 0.15 : idx === 5 ? 1.0 : 0.72;
        this.targetWarmth = this.warmth;
      }
      this.burst = 0.0;
      if (this.ready) {
        this._renderFrame();
      }
    }

    resize() {
      if (this.destroyed) return;
      const rect = this.canvas.getBoundingClientRect();
      this._cssW = Math.max(1, Math.round(rect.width || this.canvas.clientWidth || 393));
      this._cssH = Math.max(1, Math.round(rect.height || this.canvas.clientHeight || 695));
      this._dpr = Math.min(global.devicePixelRatio || 1, 2);

      const pxW = Math.round(this._cssW * this._dpr);
      const pxH = Math.round(this._cssH * this._dpr);
      if (this.canvas.width !== pxW || this.canvas.height !== pxH) {
        this.canvas.width = pxW;
        this.canvas.height = pxH;
      }

      const aspect = this._cssW / this._cssH;
      this._fov = aspect < 1.0 ? this._cssW * 1.42 : this._cssH * 1.20;

      const oDpr = Math.min(this._dpr, 1.5);
      const ow = Math.round(this._cssW * oDpr);
      const oh = Math.round(this._cssH * oDpr);
      if (this._overlayCanvas.width !== ow || this._overlayCanvas.height !== oh) {
        this._overlayCanvas.width = ow;
        this._overlayCanvas.height = oh;
      }

      const mw = Math.min(540, Math.max(320, ow));
      const mh = Math.round(mw * (this._cssH / this._cssW));
      if (this._maskCanvas.width !== mw || this._maskCanvas.height !== mh) {
        this._maskCanvas.width = mw;
        this._maskCanvas.height = mh;
      }

      if (this.ready && !this._rafId) {
        this._renderFrame();
      }
    }

    _scheduleLoop() {
      if (this.destroyed || this.paused || this._rafId) return;
      const tick = (now) => {
        this._rafId = 0;
        if (this.destroyed || this.paused) return;

        const dt = Math.min((now - this._lastFrameMs) * 0.001, 0.05);
        this._lastFrameMs = now;

        if (!this._previewMode) {
          this._time += dt;

          // Morph progress
          if (this.morphProgress < 1.0) {
            this.morphProgress = clamp((now - this.morphStartMs) / this.morphDurationMs, 0.0, 1.0);
          }

          // Smooth velvety depth-tested solid blend for Rose (1), Usahana (3), and Heart (4)!
          const isSolidTarget = (this.targetB === 1 || this.targetB === 3 || this.targetB === 4);
          const wantSolid = (isSolidTarget && this.morphProgress > 0.25) ? 1.0 : 0.0;
          this.solidBlend += (wantSolid - this.solidBlend) * (1.0 - Math.pow(0.012, dt));

          // Warmth lerp
          this.warmth += (this.targetWarmth - this.warmth) * (1.0 - Math.pow(0.02, dt));

          // Decay touch warmth glow
          this._touchStrength *= Math.pow(0.18, dt);

          // Act III hold-heart dynamics
          if (this.mode === "hold-heart") {
            if (!this.holdCompleted) {
              if (this.holdActive) {
                this.holdProgress = clamp(this.holdProgress + dt / 3.2, 0.0, 1.0);
                this.targetWarmth = 0.25 + this.holdProgress * 0.75;
                if (this.onHoldProgress) {
                  try { this.onHoldProgress(this.holdProgress); } catch (_) {}
                }
                if (this.holdProgress >= 1.0) {
                  this.holdCompleted = true;
                  this.burst = 0.001;
                  if (this.onHoldComplete) {
                    try { this.onHoldComplete(); } catch (_) {}
                  }
                }
              } else {
                this.holdProgress = clamp(this.holdProgress - dt * 0.22, 0.0, 1.0);
                this.targetWarmth = 0.08 + this.holdProgress * 0.65;
                if (this.onHoldProgress) {
                  try { this.onHoldProgress(this.holdProgress); } catch (_) {}
                }
              }
              const wantDisp = (1.0 - this.holdProgress) * 0.36;
              this.disperse += (wantDisp - this.disperse) * (1.0 - Math.pow(0.02, dt));
            } else {
              this.disperse *= Math.pow(0.05, dt);
              if (this.burst > 0.0) {
                this.burst = Math.min(1.0, this.burst + dt * 0.85);
                if (this.burst >= 1.0) this.burst = 0.0;
              }
            }
          } else {
            this.disperse *= Math.pow(0.02, dt);
            this.burst = 0.0;
          }

          // Camera auto-orbit / inertia
          if (!this._isDragging && this._pointers.size === 0) {
            if (Math.abs(this.velYaw) > 0.00025) {
              this.targetYaw += this.velYaw * (dt * 60.0);
              this.velYaw *= Math.pow(0.91, dt * 60.0);
            } else {
              this.velYaw = 0.0;
              if (this.mode === "vortex") {
                this.targetYaw += dt * 0.58;
              } else if (this.mode === "hold-heart") {
                this.targetYaw = Math.sin(this._time * 0.45) * 0.16;
              } else if (this.targetB === 3 && this.zoom < 1.2) {
                // Keep Usahana gently swaying so her cute face always greets the viewer!
                this.targetYaw = Math.sin(this._time * 0.65) * 0.22;
              } else if (this.zoom < 1.15 && (this.mode === "ambient" || now - this._lastInteractMs > 2800)) {
                this.targetYaw += dt * 0.18;
              }
            }
          }

          const k = 1.0 - Math.pow(0.0022, dt);
          this.yaw += (this.targetYaw - this.yaw) * k;
          this.pitch += (this.targetPitch - this.pitch) * k;
          this.zoom += (this.targetZoom - this.zoom) * k;
          this.panX += (this.targetPanX - this.panX) * k;
          this.panY += (this.targetPanY - this.panY) * k;

          // Update sky wishing sparks
          for (let i = this._sparks.length - 1; i >= 0; i--) {
            const s = this._sparks[i];
            s.life += dt;
            if (s.life >= s.maxLife) {
              this._sparks.splice(i, 1);
            } else {
              s.x += s.vx * dt;
              s.y += s.vy * dt;
              s.vx *= Math.pow(0.35, dt);
              s.vy -= 18 * dt;
            }
          }
        }

        this._renderFrame();
        this._rafId = requestAnimationFrame(tick);
      };
      this._rafId = requestAnimationFrame(tick);
    }

    _renderFrame() {
      if (this.destroyed || !this.ready || this.count === 0) return;
      const gl = this.gl;
      const tA = this.targets[this.targetA];
      const tB = this.targets[this.targetB];
      if (!tA || !tB) return;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0.0, 0.0, 0.0, 0.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const useSolid = this.solidBlend > 0.55;
      gl.enable(gl.BLEND);
      if (useSolid) {
        // Depth-tested crisp plush blending for Usahana so face & pastel colors stay vivid!
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.depthMask(true);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      } else {
        // Luminous additive stardust glow for Moon, Rose, Lantern, Heart & Vortex!
        gl.disable(gl.DEPTH_TEST);
        gl.depthMask(false);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      }

      gl.useProgram(this.prog);

      gl.bindBuffer(gl.ARRAY_BUFFER, tA.vboPos);
      gl.enableVertexAttribArray(this.loc.aPosA);
      gl.vertexAttribPointer(this.loc.aPosA, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, tA.vboCol);
      gl.enableVertexAttribArray(this.loc.aColA);
      gl.vertexAttribPointer(this.loc.aColA, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, tB.vboPos);
      gl.enableVertexAttribArray(this.loc.aPosB);
      gl.vertexAttribPointer(this.loc.aPosB, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, tB.vboCol);
      gl.enableVertexAttribArray(this.loc.aColB);
      gl.vertexAttribPointer(this.loc.aColB, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboSeed);
      gl.enableVertexAttribArray(this.loc.aSeed);
      gl.vertexAttribPointer(this.loc.aSeed, 1, gl.FLOAT, false, 0, 0);

      // Compute graceful vertical offset so shapes shine unobstructed above Act I-III UI
      let offsetY = 0.0;
      if (this.mode === "ambient") {
        offsetY = this._cssH > this._cssW ? this._cssH * 0.145 : this._cssH * 0.08;
      } else if (this.mode === "hold-heart") {
        offsetY = this._cssH > this._cssW ? this._cssH * 0.12 : this._cssH * 0.06;
      } else if (this.mode === "vortex") {
        offsetY = this._cssH * 0.03;
      }

      // Heartbeat pulse scale
      let pulse = 0.0;
      if (this.targetB === 4 || this.mode === "hold-heart") {
        const beatRate = this.mode === "hold-heart" ? (1.1 + this.holdProgress * 1.15) : 1.05;
        const ph = (this._time * beatRate) % 1.0;
        const b1 = Math.exp(-Math.pow((ph - 0.12) / 0.06, 2));
        const b2 = Math.exp(-Math.pow((ph - 0.28) / 0.07, 2)) * 0.65;
        pulse = (b1 + b2) * (0.045 + (this.mode === "hold-heart" ? this.holdProgress * 0.045 : 0.015));
      }

      gl.uniform1f(this.loc.uTime, this._time);
      gl.uniform1f(this.loc.uMorph, this.morphProgress);
      gl.uniform1f(this.loc.uYaw, this.yaw);
      gl.uniform1f(this.loc.uPitch, this.pitch);
      gl.uniform1f(this.loc.uZoom, this.zoom);
      gl.uniform2f(this.loc.uPan, this.panX, this.panY);
      gl.uniform1f(this.loc.uWarmth, this.warmth);
      gl.uniform1f(this.loc.uDisperse, this.disperse);
      gl.uniform1f(this.loc.uPulse, pulse);
      gl.uniform1f(this.loc.uBurst, this.burst);
      gl.uniform1f(this.loc.uVortex, this.mode === "vortex" ? 1.0 : 0.0);
      gl.uniform3f(this.loc.uTouch, this._touchNdcX, this._touchNdcY, this._touchStrength);
      gl.uniform2f(this.loc.uResolution, this._cssW, this._cssH);
      gl.uniform1f(this.loc.uDpr, this._dpr);
      gl.uniform1f(this.loc.uFov, this._fov);
      gl.uniform1f(this.loc.uOffsetY, offsetY);
      gl.uniform1f(this.loc.uSolidMode, this.solidBlend);
      const heartBoost = (this.mode === "hold-heart" || this.targetB === 4) ? (0.65 + 0.35 * this.holdProgress) : 0.0;
      gl.uniform1f(this.loc.uHeartBoost, heartBoost);
      gl.uniform1f(this.loc.uSettle, this.mode === "settle" ? this.settleProgress : 0.0);

      gl.drawArrays(gl.POINTS, 0, this.count);

      gl.disableVertexAttribArray(this.loc.aPosA);
      gl.disableVertexAttribArray(this.loc.aColA);
      gl.disableVertexAttribArray(this.loc.aPosB);
      gl.disableVertexAttribArray(this.loc.aColB);
      gl.disableVertexAttribArray(this.loc.aSeed);
      gl.depthMask(true);

      this._renderOverlay();
    }

    _renderOverlay() {
      const overlay = this._overlayCanvas;
      const oCtx = this._overlayCtx;
      const mCtx = this._maskCtx;
      if (!overlay || !oCtx || !mCtx) return;

      const ow = overlay.width;
      const oh = overlay.height;
      const wordBlend = this.mode === "showcase" ? smoothstep(1.3, 2.35, this.zoom) : 0.0;

      if (wordBlend <= 0.005 && this._sparks.length === 0) {
        if (this.canvas.style.opacity !== "1") this.canvas.style.opacity = "1";
        oCtx.clearRect(0, 0, ow, oh);
        return;
      }

      oCtx.clearRect(0, 0, ow, oh);

      // 1) Zoom-in glowing multilingual words masked onto live 3D particle shape (`source-in`)
      if (wordBlend > 0.005) {
        this.canvas.style.opacity = String(1.0 - 0.46 * wordBlend);
        const mw = this._maskCanvas.width;
        const mh = this._maskCanvas.height;

        mCtx.save();
        mCtx.globalCompositeOperation = "source-over";
        mCtx.clearRect(0, 0, mw, mh);

        const basePx = Math.max(14, Math.round(mw * 0.042));
        mCtx.textAlign = "center";
        mCtx.textBaseline = "middle";
        mCtx.shadowColor = "rgba(255, 214, 150, 0.90)";
        mCtx.shadowBlur = Math.max(6, mw * 0.018);

        const driftY = this._time * 0.014;
        const driftX = this.yaw * 0.12;
        const wrapX = 1.44;

        for (let i = 0; i < this._wordItems.length; i++) {
          const it = this._wordItems[i];
          const x = (((it.nx + driftX + this._time * it.speed) % wrapX) + wrapX) % wrapX - 0.22;
          const y = (((it.ny - driftY) % 1.08) + 1.08) % 1.08 - 0.04;
          mCtx.save();
          mCtx.translate(x * mw, y * mh);
          mCtx.rotate(it.rot);
          mCtx.font = `600 ${Math.round(basePx * it.sizeFactor)}px "Mali", "Noto Sans Thai", "Inter", sans-serif`;
          mCtx.fillStyle = it.color;
          mCtx.fillText(it.text, 0, 0);
          mCtx.restore();
        }
        mCtx.restore();

        // Soft glowing readable base pass masked smoothly by a central vignette
        oCtx.save();
        oCtx.globalAlpha = wordBlend * 0.72;
        oCtx.drawImage(this._maskCanvas, 0, 0, mw, mh, 0, 0, ow, oh);
        // Apply gentle radial edge fade so words dissolve into the dark starry sky edges
        oCtx.globalCompositeOperation = "destination-in";
        const vig = oCtx.createRadialGradient(ow * 0.5, oh * 0.48, Math.min(ow, oh) * 0.12, ow * 0.5, oh * 0.48, Math.max(ow, oh) * 0.56);
        vig.addColorStop(0.0, "rgba(255,255,255,1.0)");
        vig.addColorStop(0.68, "rgba(255,255,255,0.88)");
        vig.addColorStop(1.0, "rgba(255,255,255,0.0)");
        oCtx.fillStyle = vig;
        oCtx.fillRect(0, 0, ow, oh);
        oCtx.restore();

        // Plus live 3D particle color-locked highlight pass via `source-in`!
        mCtx.save();
        mCtx.shadowBlur = 0;
        mCtx.globalCompositeOperation = "source-in";
        mCtx.drawImage(this.canvas, 0, 0, this.canvas.width, this.canvas.height, 0, 0, mw, mh);
        mCtx.restore();

        oCtx.save();
        oCtx.globalCompositeOperation = "lighter";
        oCtx.globalAlpha = wordBlend * 0.78;
        oCtx.drawImage(this._maskCanvas, 0, 0, mw, mh, 0, 0, ow, oh);
        oCtx.restore();
      } else if (this.canvas.style.opacity !== "1") {
        this.canvas.style.opacity = "1";
      }

      // 2) Luminous rising sky wishing sparks
      if (this._sparks.length > 0) {
        oCtx.save();
        oCtx.globalCompositeOperation = "lighter";
        for (let i = 0; i < this._sparks.length; i++) {
          const s = this._sparks[i];
          const a = Math.max(0, 1.0 - s.life / s.maxLife);
          const rad = s.size * (0.65 + 0.55 * a);
          const g = oCtx.createRadialGradient(s.x, s.y, 0, s.x, s.y, rad * 2.4);
          g.addColorStop(0, "rgba(255, 255, 245, " + a + ")");
          g.addColorStop(0.35, s.color);
          g.addColorStop(1, "rgba(0,0,0,0)");
          oCtx.fillStyle = g;
          oCtx.globalAlpha = a * 0.92;
          oCtx.beginPath();
          oCtx.arc(s.x, s.y, rad * 2.4, 0, Math.PI * 2);
          oCtx.fill();
        }
        oCtx.restore();
      }
    }

    destroy() {
      if (this.destroyed) return;
      this.destroyed = true;
      if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = 0;
      }

      const el = this.canvas;
      el.removeEventListener("pointerdown", this._onPointerDown);
      el.removeEventListener("pointermove", this._onPointerMove);
      el.removeEventListener("pointerup", this._onPointerUp);
      el.removeEventListener("pointercancel", this._onPointerUp);
      el.removeEventListener("wheel", this._onWheel);
      global.removeEventListener("resize", this._onResize);

      if (this._overlayCanvas && this._overlayCanvas.parentElement) {
        this._overlayCanvas.parentElement.removeChild(this._overlayCanvas);
      }

      const gl = this.gl;
      if (gl) {
        for (const t of this.targets) {
          if (t.vboPos) gl.deleteBuffer(t.vboPos);
          if (t.vboCol) gl.deleteBuffer(t.vboCol);
        }
        if (this.vboSeed) gl.deleteBuffer(this.vboSeed);
        if (this.prog) gl.deleteProgram(this.prog);
      }
      this.canvas.style.opacity = "";
    }
  }

  global.ParticleUniverse = ParticleUniverse;
})(window);
