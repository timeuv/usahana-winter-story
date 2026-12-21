/**
 * Usahana 3D Winter Christmas Tree — 2-Pass WebGL1 GPU Renderer
 *
 * Loads binary vertex buffer `tree.bin` (magic 0x54524545 "TREE", 16B/vertex),
 * renders into an offscreen 320x368 FBO with packed depth + no-AO mask in alpha,
 * then runs a full-screen GPU Contact AO, depth outline, and warm golden bloom
 * pass with fully transparent alpha outside the sculpture.
 *
 * When zoomed in (zoom > 1.3), smoothly cross-fades glowing multilingual
 * Anniversary & Christmas words masked onto the live 3D sculpture via 2D
 * canvas `source-in` compositing.
 */
(function (global) {
  "use strict";

  const FBO_W = 320;
  const FBO_H = 368;
  const FBO_ASPECT = FBO_W / FBO_H;
  const TREE_MAGIC = 0x54524545;
  const CAM_Z = 7.20;
  const CENTER_Y = 0.06;
  const BASE_FOV = 540.0; // tuned for symmetrical unclipped fit inside 320x368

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

  const PASS1_VERT = `
    precision highp float;

    attribute vec3 aPos;
    attribute vec3 aNrm;
    attribute vec3 aCol;
    attribute vec2 aMeta;   // x = grow [0..1], y = sparklePhase [0..2PI]
    attribute vec2 aMatGrp; // x = mat [0..8], y = grp [0..3]

    uniform float uTime;
    uniform float uYaw;
    uniform float uPitch;
    uniform float uZoom;
    uniform vec2 uPan;
    uniform float uLightWave; // < 0 idle, 0..1.45 active sweep
    uniform vec2 uFboSize;
    uniform float uFov;
    uniform mediump float uCamZ;
    uniform float uCenterY;

    varying vec3 vColor;
    varying float vDepth;
    varying float vMat;
    varying float vGlowAmt;
    varying float vRound;

    void main() {
      float mat = floor(aMatGrp.x + 0.5);
      float grp = floor(aMatGrp.y + 0.5);
      float grow = aMeta.x;
      float spk = aMeta.y;

      vec3 p = aPos;
      vec3 n = normalize(aNrm + vec3(0.0, 0.0001, 0.0));

      // Gentle falling snow (grp == 2) & rising golden stardust (grp == 3)
      if (grp > 1.5 && grp < 2.5) {
        float cyc = fract(grow - uTime * 0.085);
        p.y = -1.35 + cyc * 3.10;
        p.x += sin(uTime * 0.9 + spk) * 0.06;
        p.z += cos(uTime * 0.75 + spk) * 0.06;
      } else if (grp > 2.5) {
        float cyc = fract(grow + uTime * 0.075);
        p.y = -1.15 + cyc * 2.80;
        p.x += sin(uTime * 1.15 + spk) * 0.05;
        p.z += cos(uTime * 1.0 + spk) * 0.05;
      }

      // Subtle living bob for Usahana? Keep her grounded solidly on snow!
      // Rotate around Y (yaw)
      float cy = cos(uYaw);
      float sy = sin(uYaw);
      vec3 p1 = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
      vec3 n1 = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy);

      // Tilt around X (pitch)
      float cp = cos(uPitch);
      float sp = sin(uPitch);
      vec3 p2 = vec3(p1.x, p1.y * cp - p1.z * sp, p1.y * sp + p1.z * cp);
      vec3 n2 = vec3(n1.x, n1.y * cp - n1.z * sp, n1.y * sp + n1.z * cp);

      float depth = uCamZ - p2.z;
      float invZ = 1.0 / max(depth, 0.8);
      float effFov = uFov * uZoom;

      float sx = (p2.x + uPan.x) * effFov * invZ;
      float syScr = (p2.y - uCenterY + uPan.y) * effFov * invZ;

      gl_Position = vec4(sx / (uFboSize.x * 0.5), syScr / (uFboSize.y * 0.5), clamp((depth - 2.0) / 10.0, 0.0, 1.0) * 2.0 - 1.0, 1.0);

      // Lighting
      vec3 L = normalize(vec3(-0.42, 0.58, 0.70));
      vec3 Lwarm = normalize(vec3(0.32, 0.18, 0.45));
      vec3 V = vec3(0.0, 0.0, 1.0);
      vec3 H = normalize(L + V);

      float ndl = max(dot(n2, L), 0.0);
      float ndl2 = max(dot(n2, Lwarm), 0.0);
      float rim = pow(clamp(1.0 - max(n2.z, 0.0), 0.0, 1.0), 2.4);

      vec3 col = aCol;
      float glowAmt = 0.0;

      // Bottom-to-top golden spiral light-up wave (~2.2s)
      float waveFlash = 0.0;
      float waveLit = 1.0;
      if (uLightWave >= 0.0 && uLightWave < 1.55) {
        float front = uLightWave;
        float dist = grow - front;
        float ang = atan(p.z + 0.26, p.x - 0.05);
        float spiral = 0.5 + 0.5 * cos(ang * 2.0 - front * 16.0);
        // Smooth wave ring passing across tree & star
        waveFlash = exp(-dist * dist * 58.0) * (0.75 + 0.45 * spiral);
        waveLit = smoothstep(0.06, -0.04, dist);
        // Celebrate top star when wave arrives
        if (grow > 0.90) {
          float starPeak = exp(-pow(front - 0.98, 2.0) * 24.0);
          waveFlash += starPeak * 0.95;
        }
      }

      if (mat > 0.5 && mat < 1.5) {
        // PINE_M: rich emerald needles + frosted snow tips + warm tree light bounce
        float shade = 0.44 + 0.56 * ndl + 0.14 * ndl2 + 0.10 * rim;
        col = col * shade + vec3(0.16, 0.10, 0.02) * waveFlash * 0.55;
      } else if (mat > 1.5 && mat < 2.5) {
        // SNOW_M: soft luminous snow mound & fluffy Santa hat cuff/pom-pom
        float shade = 0.62 + 0.42 * ndl + 0.09 * rim;
        vec3 warmBounce = vec3(0.10, 0.07, 0.03) * smoothstep(0.0, 0.8, 1.0 - abs(p.y + 1.15));
        col = col * shade + warmBounce * (0.35 + 0.65 * waveLit) + vec3(0.18, 0.13, 0.04) * waveFlash * 0.35;
      } else if (mat > 2.5 && mat < 3.5) {
        // WOOD_M: warm tree trunk
        col = col * (0.38 + 0.58 * ndl);
      } else if (mat > 3.5 && mat < 4.5) {
        // ORNAMENT_M: glossy glass baubles & silk ribbon sheen
        float spec = pow(max(dot(n2, H), 0.0), 38.0);
        float spec2 = pow(max(dot(n2, normalize(vec3(0.55, 0.45, 0.70))), 0.0), 18.0);
        col = col * (0.52 + 0.54 * ndl + 0.12 * rim) + vec3(1.0, 0.96, 0.86) * (spec * 0.78 + spec2 * 0.24);
        col += vec3(0.28, 0.20, 0.06) * waveFlash;
      } else if (mat > 4.5 && mat < 5.5) {
        // GLOW_M: warm golden fairy lights & top star
        float twinkle = 0.88 + 0.16 * sin(uTime * 2.6 + spk * 2.0);
        float bright = mix(0.42, 1.16 * twinkle, waveLit) + waveFlash * 0.85;
        vec3 warmTint = mix(vec3(1.0, 0.72, 0.30), col * 1.15, 0.78);
        col = warmTint * bright;
        glowAmt = clamp(mix(0.15, 0.85, waveLit) + waveFlash * 0.65, 0.0, 1.0);
      } else if (mat > 5.5 && mat < 6.5) {
        // USAHANA_M: soft plush velvet wrap shading
        float wrap = 0.52 + 0.48 * clamp(ndl * 0.82 + 0.18, 0.0, 1.0) + 0.09 * rim;
        col = col * wrap + vec3(0.14, 0.09, 0.03) * waveFlash * 0.35;
      } else if (mat > 6.5 && mat < 7.5) {
        // FACE_M: crisp adorable Usahana face features & flower heart (no dark AO)
        col = col * (0.98 + 0.08 * ndl);
      } else if (mat > 7.5) {
        // SPARKLE_M: drifting snowflakes & golden/pastel stardust
        float tw = 0.55 + 0.55 * sin(uTime * 3.1 + spk * 3.0);
        col = col * (0.90 + 0.38 * tw);
        glowAmt = 0.65 * tw;
      }

      // Soft warm golden light wash traveling across non-glow surfaces during wave
      if (waveFlash > 0.02 && mat < 4.5) {
        col += vec3(0.24, 0.17, 0.05) * waveFlash * 0.55;
      }

      vColor = clamp(col, 0.0, 1.35);
      vDepth = depth;
      vMat = mat;
      vGlowAmt = glowAmt;

      // Smoothly transition splat corner cutoff from soft rounded-square (solid at 1x)
      // to smooth circle when zoomed close
      vRound = mix(0.66, 0.50, smoothstep(1.3, 3.0, uZoom));

      // Perspective + zoom-aware point size so surfaces stay 100% solid at 1x..10x
      if (mat > 7.5) {
        float baseSpk = (grp > 2.5) ? 2.4 : 2.1;
        gl_PointSize = clamp(baseSpk * pow(uZoom, 0.42), 1.8, 5.2);
      } else {
        float basePt = 2.05 * (uFov / 540.0) * (6.9 / max(depth, 1.2));
        float scaled = basePt * (0.95 + 0.88 * (uZoom - 1.0));
        // Slight boost on snow mound base so it's velvety solid from steep angles
        if (mat > 1.5 && mat < 2.5 && grp < 0.5) scaled *= 1.24;
        gl_PointSize = clamp(scaled, 1.75, 22.0);
      }
    }
  `;

  const PASS1_FRAG = `
    precision mediump float;

    varying vec3 vColor;
    varying float vDepth;
    varying float vMat;
    varying float vGlowAmt;
    varying float vRound;

    uniform mediump float uCamZ;

    void main() {
      vec2 pc = gl_PointCoord - 0.5;
      float r = length(pc);
      if (r > vRound) discard;

      vec3 col = vColor;
      // Soft spherical highlight on fairy-light bulbs & sparkles
      if (vMat > 4.5 && vMat < 5.5) {
        col += vec3(0.28, 0.22, 0.08) * smoothstep(0.45, 0.0, r);
      } else if (vMat > 7.5) {
        if (r > 0.48) discard;
        col *= (0.75 + 0.45 * smoothstep(0.48, 0.0, r));
      }

      // Pack normalized depth into Alpha [0.04..0.48] for AO-eligible surfaces,
      // and [0.54..0.98] for no-AO/emissive surfaces (GLOW=5, FACE=7, SPARKLE=8).
      // Exact 0.0 is strictly reserved for transparent background!
      float dNorm = clamp((vDepth - (uCamZ - 2.3)) / 4.6, 0.0, 1.0);
      bool noAO = (vMat > 4.5 && vMat < 5.5) || (vMat > 6.5);
      float packedA = noAO ? (0.54 + 0.44 * dNorm) : (0.04 + 0.44 * dNorm);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), packedA);
    }
  `;

  const PASS2_VERT = `
    precision mediump float;

    attribute vec2 aQuad;
    varying vec2 vUv;

    uniform vec2 uScale; // contain-fit quad scale in NDC [-1..1]

    void main() {
      vUv = aQuad * 0.5 + 0.5;
      gl_Position = vec4(aQuad * uScale, 0.0, 1.0);
    }
  `;

  const PASS2_FRAG = `
    precision mediump float;

    varying vec2 vUv;

    uniform sampler2D uTex;
    uniform vec2 uTexel;
    uniform float uZoom;

    float decodeDepth(float a) {
      return (a >= 0.51) ? ((a - 0.54) / 0.44) : ((a - 0.04) / 0.44);
    }

    bool isGlowPixel(vec4 s) {
      if (s.a < 0.51) return false;
      // Distinguish warm golden fairy lights & star from blue eyes / pink nose
      float warmth = s.r * 0.55 + s.g * 0.45 - s.b * 0.25;
      return (warmth > 0.62 && s.r > 0.72 && s.g > 0.58);
    }

    void main() {
      vec4 c = texture2D(uTex, vUv);
      bool isBg = (c.a < 0.02);

      // Soft warm golden bloom sampling around fairy lights & top star
      // (can radiate cleanly onto the transparent sky around the star!)
      vec3 bloom = vec3(0.0);
      float bloomW = 0.0;
      float haloSpan = mix(1.0, 0.72, smoothstep(1.5, 6.0, uZoom));

      for (int i = 0; i < 8; i++) {
        float ang = float(i) * 0.78539816;
        vec2 dir = vec2(cos(ang), sin(ang));

        vec2 uv1 = vUv + dir * uTexel * 2.2 * haloSpan;
        vec4 s1 = texture2D(uTex, uv1);
        if (isGlowPixel(s1)) {
          bloom += s1.rgb * vec3(1.0, 0.88, 0.55) * 0.14;
          bloomW += 0.14;
        }

        vec2 uv2 = vUv + dir * uTexel * 5.2 * haloSpan;
        vec4 s2 = texture2D(uTex, uv2);
        if (isGlowPixel(s2)) {
          bloom += s2.rgb * vec3(1.0, 0.82, 0.42) * 0.075;
          bloomW += 0.075;
        }
      }

      if (isBg) {
        // Transparent background outside sculpture, keeping soft golden halo!
        float bAlpha = clamp(bloomW * 0.52, 0.0, 0.72);
        if (bAlpha < 0.008) {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 0.0);
        } else {
          // Premultiplied-safe soft golden glow alpha
          gl_FragColor = vec4(clamp(bloom * 1.15, 0.0, 1.0), bAlpha);
        }
        return;
      }

      bool noAO = (c.a >= 0.51);
      float depth = decodeDepth(c.a);
      vec3 col = c.rgb;

      if (!noAO) {
        // GPU Contact AO & subtle depth silhouette outline
        float occl = 0.0;
        float edge = 0.0;
        float outEdge = 0.0;

        for (int i = 0; i < 8; i++) {
          float ang = float(i) * 0.78539816;
          vec2 dir = vec2(cos(ang), sin(ang));

          vec4 n1 = texture2D(uTex, vUv + dir * uTexel * 1.15);
          if (n1.a < 0.02) {
            outEdge += 1.0;
          } else {
            float nd = decodeDepth(n1.a);
            float diff = depth - nd;
            if (diff > 0.012 && diff < 0.24) {
              occl += smoothstep(0.012, 0.095, diff);
            }
            if (abs(diff) > 0.068) {
              edge += 1.0;
            }
          }

          vec4 n2 = texture2D(uTex, vUv + dir * uTexel * 2.5);
          if (n2.a >= 0.02) {
            float nd2 = decodeDepth(n2.a);
            float diff2 = depth - nd2;
            if (diff2 > 0.020 && diff2 < 0.30) {
              occl += smoothstep(0.020, 0.14, diff2) * 0.55;
            }
          }
        }

        float ao = clamp(1.0 - occl * 0.045, 0.70, 1.0);
        // Gentle cool-warm ambient tint in creases so snow & Usahana stay cozy
        col = mix(col * vec3(0.76, 0.78, 0.88), col, ao);

        // Delicate depth outline on outer edges & overlapping layers
        float ink = clamp((outEdge * 0.06 + edge * 0.032), 0.0, 0.30);
        col = mix(col, vec3(0.07, 0.09, 0.16), ink);
      }

      // Add warm fairy-light halo bleed softly over nearby pine needles & snow
      col += bloom * (noAO ? 0.55 : 0.38);

      // Gentle highlight lift for dreamy storybook warmth
      col = pow(clamp(col, 0.0, 1.0), vec3(0.96));

      gl_FragColor = vec4(col, 1.0);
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
      throw new Error("Shader compile error: " + log);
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
      throw new Error("Program link error: " + log);
    }
    return prog;
  }

  class UsahanaTreeViewer {
    constructor(canvasEl, options) {
      if (!canvasEl) throw new Error("UsahanaTreeViewer requires a canvas element");
      this.canvas = canvasEl;
      this.options = options || {};
      this.binUrl = this.options.binUrl || "./tree.bin";
      this.words = Array.isArray(this.options.words) && this.options.words.length > 0
        ? this.options.words.slice()
        : DEFAULT_WORDS.slice();
      this.onFirstZoom = typeof this.options.onFirstZoom === "function"
        ? this.options.onFirstZoom
        : null;

      this.ready = false;
      this.destroyed = false;
      this.paused = false;
      this.count = 0;

      // Camera & interaction state
      this.yaw = 0.0;
      this.targetYaw = 0.0;
      this.velYaw = 0.0;
      this.pitch = 0.18;
      this.targetPitch = 0.18;
      this.zoom = 1.0;
      this.targetZoom = 1.0;
      this.panX = 0.0;
      this.panY = 0.0;
      this.targetPanX = 0.0;
      this.targetPanY = 0.0;
      this.didFirstZoom = false;

      // Timing & light-up wave
      this._time = 0.0;
      this._lastFrameMs = 0;
      this._lastInteractMs = performance.now();
      this._lightWaveStart = -1; // inactive until triggerLightUp()
      this._lightWaveProgress = -1;
      this._rafId = 0;
      this._previewMode = false;

      // Multi-touch / mouse gesture state
      this._pointers = new Map();
      this._isDragging = false;
      this._lastX = 0;
      this._lastY = 0;
      this._pinchDist = 0;
      this._pinchZoom = 1.0;
      this._lastTapMs = 0;

      // Ensure touch gestures stay inside canvas on mobile
      this.canvas.style.touchAction = "none";
      this.canvas.style.userSelect = "none";
      this.canvas.style.webkitUserSelect = "none";

      this._initOverlayCanvas();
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
          console.error("[UsahanaTreeViewer] Failed to load tree.bin:", err);
        });
    }

    _initOverlayCanvas() {
      const parent = this.canvas.parentElement;
      this._overlayCanvas = document.createElement("canvas");
      this._overlayCanvas.className = "tree-whisper-layer";
      this._overlayCanvas.setAttribute("aria-hidden", "true");
      const st = this._overlayCanvas.style;
      st.position = "absolute";
      st.inset = "0";
      st.width = "100%";
      st.height = "100%";
      st.pointerEvents = "none";
      st.opacity = "0";
      st.display = "block";
      st.zIndex = "2";

      this._maskCanvas = document.createElement("canvas");
      this._maskCtx = this._maskCanvas.getContext("2d");
      this._overlayCtx = this._overlayCanvas.getContext("2d");

      if (parent) {
        const computed = global.getComputedStyle(parent);
        if (computed.position === "static") {
          parent.style.position = "relative";
        }
        parent.appendChild(this._overlayCanvas);
      }

      // Pre-compute spacious, non-overlapping staggered word layout seeds
      this._wordItems = [];
      const rows = 11;
      const cols = 2;
      const spanX = 1.44;
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        const rowShift = (r % 2) * (spanX / (cols * 2));
        for (let c = 0; c < cols; c++) {
          const text = this.words[idx % this.words.length];
          const jitterX = ((idx * 37) % 11 - 5) * 0.005;
          const jitterY = ((idx * 53) % 9 - 4) * 0.004;
          const isThai = /[\u0E00-\u0E7F]/.test(text);
          const isCJK = /[\u3040-\u9FFF\uAC00-\uD7AF]/.test(text);
          const sizeFactor = isThai ? 0.90 : isCJK ? 0.98 : 0.90;
          const palette = [
            "#fff4cf",
            "#ffe3ee",
            "#d8f1ff",
            "#ffe89c",
            "#e9ddff",
            "#ffffff",
          ];
          this._wordItems.push({
            text,
            nx: ((c + 0.5) / cols) * spanX + rowShift + jitterX,
            ny: (r + 0.5) / rows + jitterY,
            sizeFactor,
            color: palette[idx % palette.length],
            speed: (r % 2 === 0 ? 0.009 : -0.007),
            rot: ((idx % 5) - 2) * 0.028,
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

      if (!gl) {
        throw new Error("WebGL1 is not available");
      }
      this.gl = gl;

      // Pass 1 program (3D facets -> FBO)
      this.prog1 = createProgram(gl, PASS1_VERT, PASS1_FRAG);
      this.p1Loc = {
        aPos: gl.getAttribLocation(this.prog1, "aPos"),
        aNrm: gl.getAttribLocation(this.prog1, "aNrm"),
        aCol: gl.getAttribLocation(this.prog1, "aCol"),
        aMeta: gl.getAttribLocation(this.prog1, "aMeta"),
        aMatGrp: gl.getAttribLocation(this.prog1, "aMatGrp"),
        uTime: gl.getUniformLocation(this.prog1, "uTime"),
        uYaw: gl.getUniformLocation(this.prog1, "uYaw"),
        uPitch: gl.getUniformLocation(this.prog1, "uPitch"),
        uZoom: gl.getUniformLocation(this.prog1, "uZoom"),
        uPan: gl.getUniformLocation(this.prog1, "uPan"),
        uLightWave: gl.getUniformLocation(this.prog1, "uLightWave"),
        uFboSize: gl.getUniformLocation(this.prog1, "uFboSize"),
        uFov: gl.getUniformLocation(this.prog1, "uFov"),
        uCamZ: gl.getUniformLocation(this.prog1, "uCamZ"),
        uCenterY: gl.getUniformLocation(this.prog1, "uCenterY"),
      };

      // Pass 2 program (GPU Contact AO, depth outline & warm golden bloom -> screen)
      this.prog2 = createProgram(gl, PASS2_VERT, PASS2_FRAG);
      this.p2Loc = {
        aQuad: gl.getAttribLocation(this.prog2, "aQuad"),
        uTex: gl.getUniformLocation(this.prog2, "uTex"),
        uTexel: gl.getUniformLocation(this.prog2, "uTexel"),
        uScale: gl.getUniformLocation(this.prog2, "uScale"),
        uZoom: gl.getUniformLocation(this.prog2, "uZoom"),
      };

      // Full-screen quad VBO
      this.quadVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW
      );

      // Offscreen 320x368 FBO + RGBA texture + depth renderbuffer
      this.fboTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        FBO_W,
        FBO_H,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null
      );

      this.depthRb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.depthRb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, FBO_W, FBO_H);

      this.fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        this.fboTex,
        0
      );
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.DEPTH_ATTACHMENT,
        gl.RENDERBUFFER,
        this.depthRb
      );
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      this.vboPos = gl.createBuffer();
      this.vboNrm = gl.createBuffer();
      this.vboCol = gl.createBuffer();
      this.vboMeta = gl.createBuffer();
      this.vboMatGrp = gl.createBuffer();

      this._quadScale = [1, 1];
    }

    async _loadBinary(url) {
      const resp = await fetch(url);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} loading ${url}`);
      }
      const buf = await resp.arrayBuffer();
      if (this.destroyed) return;

      const dv = new DataView(buf);
      const magic = dv.getUint32(0, true);
      if (magic !== TREE_MAGIC) {
        throw new Error(`Invalid tree.bin magic: 0x${magic.toString(16)}`);
      }
      const count = dv.getUint32(4, true);
      const posScale = dv.getFloat32(8, true);
      const expectedBytes = 16 + count * 16;
      if (buf.byteLength < expectedBytes) {
        throw new Error(`Truncated tree.bin: got ${buf.byteLength}, expected ${expectedBytes}`);
      }

      const posArr = new Float32Array(count * 3);
      const nrmArr = new Float32Array(count * 3);
      const colArr = new Float32Array(count * 3);
      const metaArr = new Float32Array(count * 2);
      const mgArr = new Float32Array(count * 2);

      const invPos = posScale / 32767.0;
      const invNrm = 1.0 / 127.0;
      const inv255 = 1.0 / 255.0;
      const TWO_PI = Math.PI * 2.0;

      const u8 = new Uint8Array(buf, 16);
      const i8 = new Int8Array(buf, 16);
      const i16 = new Int16Array(buf, 16);

      for (let i = 0; i < count; i++) {
        const b = i * 16;
        const pIdx = i * 3;
        const i16Off = i * 8;
        posArr[pIdx] = i16[i16Off] * invPos;
        posArr[pIdx + 1] = i16[i16Off + 1] * invPos;
        posArr[pIdx + 2] = i16[i16Off + 2] * invPos;

        const mIdx = i * 2;
        metaArr[mIdx] = u8[b + 6] * inv255;
        metaArr[mIdx + 1] = u8[b + 7] * inv255 * TWO_PI;

        nrmArr[pIdx] = i8[b + 8] * invNrm;
        nrmArr[pIdx + 1] = i8[b + 9] * invNrm;
        nrmArr[pIdx + 2] = i8[b + 10] * invNrm;

        const mg = u8[b + 11];
        mgArr[mIdx] = mg & 0x0f;
        mgArr[mIdx + 1] = (mg >> 4) & 0x0f;

        colArr[pIdx] = u8[b + 12] * inv255;
        colArr[pIdx + 1] = u8[b + 13] * inv255;
        colArr[pIdx + 2] = u8[b + 14] * inv255;
      }

      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboPos);
      gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboNrm);
      gl.bufferData(gl.ARRAY_BUFFER, nrmArr, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboCol);
      gl.bufferData(gl.ARRAY_BUFFER, colArr, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboMeta);
      gl.bufferData(gl.ARRAY_BUFFER, metaArr, gl.STATIC_DRAW);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboMatGrp);
      gl.bufferData(gl.ARRAY_BUFFER, mgArr, gl.STATIC_DRAW);

      this.count = count;
    }

    _bindEvents() {
      const el = this.canvas;
      this._onPointerDown = (e) => {
        if (this.destroyed) return;
        e.preventDefault();
        el.setPointerCapture?.(e.pointerId);
        this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this._previewMode = false;
        this._lastInteractMs = performance.now();

        if (this._pointers.size === 1) {
          this._isDragging = true;
          this._lastX = e.clientX;
          this._lastY = e.clientY;
          this.velYaw = 0.0;

          // Double-tap / double-click zoom toggle
          const now = performance.now();
          if (now - this._lastTapMs < 290) {
            this._lastTapMs = 0;
            this._setTargetZoom(this.targetZoom > 1.6 ? 1.0 : 2.6);
          } else {
            this._lastTapMs = now;
          }
        } else if (this._pointers.size === 2) {
          this._isDragging = false;
          const pts = Array.from(this._pointers.values());
          this._pinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          this._pinchZoom = this.targetZoom;
        }
      };

      this._onPointerMove = (e) => {
        if (this.destroyed || !this._pointers.has(e.pointerId)) return;
        e.preventDefault();
        this._pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        this._lastInteractMs = performance.now();

        if (this._pointers.size === 2) {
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

        // Full 360-degree horizontal orbit
        const yawStep = dx * (this.zoom > 2.2 ? 0.0065 : 0.0095);
        this.targetYaw += yawStep;
        this.velYaw = clamp(yawStep * 0.85, -0.18, 0.18);

        // Vertical tilt at ~1x, vertical pan when zoomed in
        if (this.zoom > 1.25) {
          const panScale = 0.0046 / Math.max(this.zoom * 0.52, 0.7);
          const maxPanY = 1.45 * (1.0 - 1.0 / this.zoom);
          const maxPanX = 0.90 * (1.0 - 1.0 / this.zoom);
          this.targetPanY = clamp(this.targetPanY - dy * panScale, -maxPanY, maxPanY);
          if (this.zoom > 2.4) {
            this.targetPanX = clamp(this.targetPanX + dx * panScale * 0.25, -maxPanX, maxPanX);
          }
        } else {
          this.targetPitch = clamp(this.targetPitch + dy * 0.0048, -0.10, 0.56);
        }
      };

      this._onPointerUp = (e) => {
        this._pointers.delete(e.pointerId);
        if (this._pointers.size < 2) {
          this._pinchDist = 0;
        }
        if (this._pointers.size === 0) {
          this._isDragging = false;
        } else {
          const rem = Array.from(this._pointers.values())[0];
          this._lastX = rem.x;
          this._lastY = rem.y;
          this._isDragging = true;
        }
      };

      this._onWheel = (e) => {
        if (this.destroyed) return;
        e.preventDefault();
        this._previewMode = false;
        this._lastInteractMs = performance.now();
        const factor = Math.exp(-e.deltaY * 0.0014);
        this._setTargetZoom(this.targetZoom * factor);
      };

      this._onResize = () => this.resize();

      el.addEventListener("pointerdown", this._onPointerDown);
      el.addEventListener("pointermove", this._onPointerMove);
      el.addEventListener("pointerup", this._onPointerUp);
      el.addEventListener("pointercancel", this._onPointerUp);
      el.addEventListener("wheel", this._onWheel, { passive: false });
      global.addEventListener("resize", this._onResize);
    }

    _setTargetZoom(z) {
      this.targetZoom = clamp(z, 1.0, 10.0);
      if (this.targetZoom <= 1.15) {
        this.targetPanX = 0.0;
        this.targetPanY = 0.0;
      } else {
        const maxPanY = 1.45 * (1.0 - 1.0 / this.targetZoom);
        const maxPanX = 0.90 * (1.0 - 1.0 / this.targetZoom);
        this.targetPanY = clamp(this.targetPanY, -maxPanY, maxPanY);
        this.targetPanX = clamp(this.targetPanX, -maxPanX, maxPanX);
      }
      if (!this.didFirstZoom && this.targetZoom > 1.3) {
        this.didFirstZoom = true;
        if (this.onFirstZoom) {
          try {
            this.onFirstZoom();
          } catch (_) {
            /* ignore user callback errors */
          }
        }
      }
    }

    triggerLightUp() {
      this._lightWaveStart = performance.now();
      this._lightWaveProgress = 0.0;
      if (this.ready && !this.paused && !this._rafId) {
        this._scheduleLoop();
      } else if (this.ready) {
        this._renderFrame();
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

    setPreviewState(t, zoom, yaw) {
      this._previewMode = true;
      this._time = Number(t) || 0.0;
      if (typeof zoom === "number") {
        const z = clamp(zoom, 1.0, 10.0);
        this.zoom = z;
        this.targetZoom = z;
        if (z <= 1.15) {
          this.panX = 0.0;
          this.panY = 0.0;
          this.targetPanX = 0.0;
          this.targetPanY = 0.0;
        }
      }
      if (typeof yaw === "number") {
        this.yaw = yaw;
        this.targetYaw = yaw;
        this.velYaw = 0.0;
      }
      this._lightWaveStart = -1;
      this._lightWaveProgress = -1;
      if (this.ready) {
        this._renderFrame();
      }
    }

    resize() {
      if (this.destroyed) return;
      const rect = this.canvas.getBoundingClientRect();
      const cssW = Math.max(1, Math.round(rect.width || this.canvas.clientWidth || 320));
      const cssH = Math.max(1, Math.round(rect.height || this.canvas.clientHeight || 368));
      const dpr = Math.min(global.devicePixelRatio || 1, 2);

      const pxW = Math.round(cssW * dpr);
      const pxH = Math.round(cssH * dpr);
      if (this.canvas.width !== pxW || this.canvas.height !== pxH) {
        this.canvas.width = pxW;
        this.canvas.height = pxH;
      }

      // Compute symmetrical contain-fit quad scale for Pass 2 so nothing ever clips!
      const canvasAspect = pxW / pxH;
      if (canvasAspect > FBO_ASPECT) {
        this._quadScale = [FBO_ASPECT / canvasAspect, 1.0];
      } else {
        this._quadScale = [1.0, canvasAspect / FBO_ASPECT];
      }

      // Size whisper 2D overlay canvas (capped for smooth mobile performance)
      const oDpr = Math.min(dpr, 1.5);
      const ow = Math.round(cssW * oDpr);
      const oh = Math.round(cssH * oDpr);
      if (this._overlayCanvas.width !== ow || this._overlayCanvas.height !== oh) {
        this._overlayCanvas.width = ow;
        this._overlayCanvas.height = oh;
      }

      // Mask canvas matches the sculpture aspect cleanly for crisp source-in edges
      const mw = Math.min(540, Math.max(320, ow));
      const mh = Math.round(mw / FBO_ASPECT);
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

          // Smooth golden spiral light-up wave (~2.2s duration)
          if (this._lightWaveStart >= 0) {
            const prog = (now - this._lightWaveStart) / 2200.0;
            if (prog > 1.55) {
              this._lightWaveStart = -1;
              this._lightWaveProgress = -1;
            } else {
              this._lightWaveProgress = prog;
            }
          }

          // Inertia & gentle idle orbit when unzoomed
          if (!this._isDragging && this._pointers.size === 0) {
            if (Math.abs(this.velYaw) > 0.00025) {
              this.targetYaw += this.velYaw * (dt * 60.0);
              this.velYaw *= Math.pow(0.91, dt * 60.0);
            } else {
              this.velYaw = 0.0;
              if (this.zoom < 1.15 && now - this._lastInteractMs > 3200) {
                this.targetYaw += dt * 0.095;
              }
            }
          }

          const k = 1.0 - Math.pow(0.0018, dt);
          this.yaw += (this.targetYaw - this.yaw) * k;
          this.pitch += (this.targetPitch - this.pitch) * k;
          this.zoom += (this.targetZoom - this.zoom) * k;
          this.panX += (this.targetPanX - this.panX) * k;
          this.panY += (this.targetPanY - this.panY) * k;
        }

        this._renderFrame();
        this._rafId = requestAnimationFrame(tick);
      };
      this._rafId = requestAnimationFrame(tick);
    }

    _renderFrame() {
      if (this.destroyed || !this.ready || this.count === 0) return;
      const gl = this.gl;

      // === PASS 1: 3D Geometry -> 320x368 offscreen FBO ===
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.viewport(0, 0, FBO_W, FBO_H);
      gl.clearColor(0.0, 0.0, 0.0, 0.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.disable(gl.BLEND);

      gl.useProgram(this.prog1);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboPos);
      gl.enableVertexAttribArray(this.p1Loc.aPos);
      gl.vertexAttribPointer(this.p1Loc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboNrm);
      gl.enableVertexAttribArray(this.p1Loc.aNrm);
      gl.vertexAttribPointer(this.p1Loc.aNrm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboCol);
      gl.enableVertexAttribArray(this.p1Loc.aCol);
      gl.vertexAttribPointer(this.p1Loc.aCol, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboMeta);
      gl.enableVertexAttribArray(this.p1Loc.aMeta);
      gl.vertexAttribPointer(this.p1Loc.aMeta, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.vboMatGrp);
      gl.enableVertexAttribArray(this.p1Loc.aMatGrp);
      gl.vertexAttribPointer(this.p1Loc.aMatGrp, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1f(this.p1Loc.uTime, this._time);
      gl.uniform1f(this.p1Loc.uYaw, this.yaw);
      gl.uniform1f(this.p1Loc.uPitch, this.pitch);
      gl.uniform1f(this.p1Loc.uZoom, this.zoom);
      gl.uniform2f(this.p1Loc.uPan, this.panX, this.panY);
      gl.uniform1f(this.p1Loc.uLightWave, this._lightWaveProgress);
      gl.uniform2f(this.p1Loc.uFboSize, FBO_W, FBO_H);
      gl.uniform1f(this.p1Loc.uFov, BASE_FOV);
      gl.uniform1f(this.p1Loc.uCamZ, CAM_Z);
      gl.uniform1f(this.p1Loc.uCenterY, CENTER_Y);

      gl.drawArrays(gl.POINTS, 0, this.count);

      // Disable pass-1 attribs cleanly before pass-2 binds aQuad
      gl.disableVertexAttribArray(this.p1Loc.aPos);
      gl.disableVertexAttribArray(this.p1Loc.aNrm);
      gl.disableVertexAttribArray(this.p1Loc.aCol);
      gl.disableVertexAttribArray(this.p1Loc.aMeta);
      gl.disableVertexAttribArray(this.p1Loc.aMatGrp);

      // === PASS 2: Contact AO, Depth Outline & Golden Bloom -> Screen Canvas ===
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0.0, 0.0, 0.0, 0.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);

      gl.useProgram(this.prog2);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.fboTex);
      gl.uniform1i(this.p2Loc.uTex, 0);
      gl.uniform2f(this.p2Loc.uTexel, 1.0 / FBO_W, 1.0 / FBO_H);
      gl.uniform2f(this.p2Loc.uScale, this._quadScale[0], this._quadScale[1]);
      gl.uniform1f(this.p2Loc.uZoom, this.zoom);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
      gl.enableVertexAttribArray(this.p2Loc.aQuad);
      gl.vertexAttribPointer(this.p2Loc.aQuad, 2, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disableVertexAttribArray(this.p2Loc.aQuad);

      // === Zoom-in Multilingual Whisper Overlay (`source-in` Composite) ===
      this._renderWhisperOverlay();
    }

    _renderWhisperOverlay() {
      const overlay = this._overlayCanvas;
      const oCtx = this._overlayCtx;
      const mCtx = this._maskCtx;
      if (!overlay || !oCtx || !mCtx) return;

      const blend = smoothstep(1.3, 2.35, this.zoom);
      if (blend <= 0.005) {
        if (overlay.style.opacity !== "0") {
          overlay.style.opacity = "0";
          oCtx.clearRect(0, 0, overlay.width, overlay.height);
        }
        if (this.canvas.style.opacity !== "1") {
          this.canvas.style.opacity = "1";
        }
        return;
      }

      // Cross-fade underlying 3D tree slightly so the masked glowing words shine clearly
      this.canvas.style.opacity = String(1.0 - 0.56 * blend);
      overlay.style.opacity = String(clamp(blend * 0.96, 0.0, 1.0));

      const mw = this._maskCanvas.width;
      const mh = this._maskCanvas.height;
      mCtx.save();
      mCtx.globalCompositeOperation = "source-over";
      mCtx.clearRect(0, 0, mw, mh);

      // Draw drifting glowing multilingual Anniversary & Christmas words
      const basePx = Math.max(13, Math.round(mw * 0.039));
      mCtx.textAlign = "center";
      mCtx.textBaseline = "middle";
      mCtx.shadowColor = "rgba(255, 224, 150, 0.85)";
      mCtx.shadowBlur = Math.max(4, mw * 0.013);

      const driftY = this._time * 0.014;
      const driftX = this.yaw * 0.12;
      const wrapX = 1.44;

      for (let i = 0; i < this._wordItems.length; i++) {
        const it = this._wordItems[i];
        const x = ((it.nx + driftX + this._time * it.speed) % wrapX + wrapX) % wrapX - 0.22;
        const y = ((it.ny - driftY) % 1.08 + 1.08) % 1.08 - 0.04;

        mCtx.save();
        mCtx.translate(x * mw, y * mh);
        mCtx.rotate(it.rot);
        mCtx.font = `600 ${Math.round(basePx * it.sizeFactor)}px "Mali", "Noto Sans Thai", "Inter", sans-serif`;
        mCtx.fillStyle = it.color;
        mCtx.fillText(it.text, 0, 0);
        mCtx.restore();
      }

      // Compute exact source sub-rect matching contain-fit WebGL sculpture inside canvas
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      const sw = cw * this._quadScale[0];
      const sh = ch * this._quadScale[1];
      const sx = (cw - sw) * 0.5;
      const sy = (ch - sh) * 0.5;

      // Mask words strictly onto the live 3D tree & Usahana silhouette/color!
      mCtx.shadowBlur = 0;
      mCtx.globalCompositeOperation = "source-in";
      mCtx.drawImage(this.canvas, sx, sy, sw, sh, 0, 0, mw, mh);

      // Gently warm-tint the masked letters so they glow like fairy-light poetry
      mCtx.globalCompositeOperation = "source-atop";
      mCtx.fillStyle = "rgba(255, 240, 206, 0.24)";
      mCtx.fillRect(0, 0, mw, mh);
      mCtx.restore();

      // Blit masked word-sculpture back into the exact contain-fit rect on overlay canvas
      const ow = overlay.width;
      const oh = overlay.height;
      const dw = ow * this._quadScale[0];
      const dh = oh * this._quadScale[1];
      const dx = (ow - dw) * 0.5;
      const dy = (oh - dh) * 0.5;

      oCtx.clearRect(0, 0, ow, oh);
      oCtx.save();
      oCtx.globalAlpha = 0.92;
      oCtx.drawImage(this._maskCanvas, 0, 0, mw, mh, dx, dy, dw, dh);
      // Crisp luminous glow pass
      oCtx.globalCompositeOperation = "lighter";
      oCtx.globalAlpha = 0.36 * blend;
      oCtx.drawImage(this._maskCanvas, 0, 0, mw, mh, dx, dy, dw, dh);
      oCtx.restore();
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
        [this.vboPos, this.vboNrm, this.vboCol, this.vboMeta, this.vboMatGrp, this.quadVbo].forEach(
          (b) => b && gl.deleteBuffer(b)
        );
        if (this.fboTex) gl.deleteTexture(this.fboTex);
        if (this.depthRb) gl.deleteRenderbuffer(this.depthRb);
        if (this.fbo) gl.deleteFramebuffer(this.fbo);
        if (this.prog1) gl.deleteProgram(this.prog1);
        if (this.prog2) gl.deleteProgram(this.prog2);
      }
      this.canvas.style.opacity = "";
    }
  }

  global.UsahanaTreeViewer = UsahanaTreeViewer;
})(window);
