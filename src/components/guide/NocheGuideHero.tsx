import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  FRAME_FPS,
  INTRO_DONE_SEC,
  INTRO_HOLD_SEC,
  LEDGE_TOP_TABLE,
  NIGHT_TABLE,
  PAN_TABLE,
  PIECE_P_TABLE,
  FACADE_S_TABLE,
  SPRING_OMEGA,
  WINDOW_MARGIN_RATIO,
  computeHeroLayout,
  computePieceRuntimes,
  computeRise,
  sampleLUT,
  type HeroLayout,
  type PieceRuntime,
} from './nocheGuideMotion';

const GUIDE_ASSETS = {
  day: '/assets/guide/day-campus.jpg',
  night: '/assets/guide/night-campus.jpg',
  facade: '/assets/guide/facade-gate.jpg',
  ledge: '/assets/guide/ledge-band.jpg',
};

const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;
in vec2 aUv;
uniform float uPx;
uniform float uPw;
uniform float uPh;
uniform float uW;
uniform float uH;
uniform float uOffset;
uniform float uPan;
out vec2 vUv;

void main() {
  float xf = uPx + aUv.x * uPw;
  float d = (xf - uW * 0.5) / uW;
  float rise = min(0.32, 0.022 + 1.02 * pow(abs(d), 1.5));
  float x = xf + uOffset;
  float y = aUv.y * uPh - uPan * rise * uH;
  float ndcX = (x / uW) * 2.0 - 1.0;
  float ndcY = 1.0 - (y / uH) * 2.0;
  gl_Position = vec4(ndcX, ndcY, 0.0, 1.0);
  vUv = aUv;
}`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uDay;
uniform sampler2D uNight;
uniform float uNightAmount;
out vec4 fragColor;

float mirrorUnit(float t) {
  if (t < 0.0) return -t;
  if (t > 1.0) return 2.0 - t;
  return t;
}

void main() {
  float mu = clamp(mirrorUnit(vUv.x), 0.0, 1.0);
  float mv = clamp(vUv.y, 0.0, 1.0);
  vec4 dayCol = texture(uDay, vec2(mu, mv));
  vec4 nightCol = texture(uNight, vec2(mu, mv));
  fragColor = mix(dayCol, nightCol, uNightAmount);
}`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve(img)).catch(() => resolve(img));
      } else {
        resolve(img);
      }
    };
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function createStripGeometry(
  gl: WebGL2RenderingContext,
  uStart: number,
  uEnd: number,
  columns = 48
): { vao: WebGLVertexArrayObject; count: number; buf: WebGLBuffer } | null {
  const vao = gl.createVertexArray();
  const buf = gl.createBuffer();
  if (!vao || !buf) return null;

  const verts = new Float32Array((columns + 1) * 2 * 2);
  let ptr = 0;
  for (let i = 0; i <= columns; i++) {
    const u = uStart + ((uEnd - uStart) * i) / columns;
    verts[ptr++] = u;
    verts[ptr++] = 0;
    verts[ptr++] = u;
    verts[ptr++] = 1;
  }

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  return { vao, count: (columns + 1) * 2, buf };
}

function uploadTexture(
  gl: WebGL2RenderingContext,
  img: HTMLImageElement
): WebGLTexture | null {
  const tex = gl.createTexture();
  if (!tex) return null;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}

interface GLState {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  dayTex: WebGLTexture;
  nightTex: WebGLTexture;
  uniforms: {
    uPx: WebGLUniformLocation | null;
    uPw: WebGLUniformLocation | null;
    uPh: WebGLUniformLocation | null;
    uW: WebGLUniformLocation | null;
    uH: WebGLUniformLocation | null;
    uOffset: WebGLUniformLocation | null;
    uPan: WebGLUniformLocation | null;
    uNightAmount: WebGLUniformLocation | null;
    uDay: WebGLUniformLocation | null;
    uNight: WebGLUniformLocation | null;
  };
  pieces: Array<{
    runtime: PieceRuntime;
    vao: WebGLVertexArrayObject;
    buf: WebGLBuffer;
    count: number;
  }>;
}

export const NocheGuideHero = () => {
  const { isAuthenticated } = useAuth();
  const trackRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const leftHalfRef = useRef<HTMLDivElement>(null);
  const rightHalfRef = useRef<HTMLDivElement>(null);
  const leftImgRef = useRef<HTMLImageElement>(null);
  const rightImgRef = useRef<HTMLImageElement>(null);
  const bandRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const fallbackNightRef = useRef<HTMLImageElement>(null);
  const fallbackDayRef = useRef<HTMLImageElement>(null);
  const scrollHintRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<'webgl' | 'fallback'>('webgl');
  const [ready, setReady] = useState(false);
  const [facadeParted, setFacadeParted] = useState(false);

  useEffect(() => {
    const prevScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    if (!window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let disposed = false;
    let rafId = 0;
    let glState: GLState | null = null;
    let useFallback = false;
    let imagesReady = false;
    let introStartMs = 0;
    let introDone = reducedMotion || Boolean(window.location.hash);
    let partedMarked = introDone;
    if (introDone) {
      setFacadeParted(true);
    }
    let sCur = 0;
    let sVel = 0;
    let lastTickMs = 0;
    let resizeTimer = 0;

    let layout: HeroLayout = computeHeroLayout(
      window.innerWidth,
      window.innerHeight
    );
    let runtimes: PieceRuntime[] = computePieceRuntimes(layout);

    const applyLayoutDOM = () => {
      const hero = heroRef.current;
      if (!hero) return;
      const rect = hero.getBoundingClientRect();
      const w = Math.max(1, rect.width || window.innerWidth);
      const h = Math.max(1, rect.height || window.innerHeight);
      layout = computeHeroLayout(w, h);
      runtimes = computePieceRuntimes(layout);

      if (glState) {
        glState.pieces.forEach((p) => {
          const match = runtimes.find((r) => r.def.id === p.runtime.def.id);
          if (match) p.runtime = match;
        });
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const canvas = canvasRef.current;
      if (canvas) {
        const bw = Math.round(w * dpr);
        const bh = Math.round(h * dpr);
        if (canvas.width !== bw || canvas.height !== bh) {
          canvas.width = bw;
          canvas.height = bh;
        }
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }

      const halfWidth = Math.max(0, w / 2 - layout.gap);
      const imgTop = (h - layout.fh) / 2;

      if (leftHalfRef.current) {
        leftHalfRef.current.style.width = `${halfWidth}px`;
      }
      if (rightHalfRef.current) {
        rightHalfRef.current.style.width = `${halfWidth}px`;
      }
      if (leftImgRef.current) {
        leftImgRef.current.style.width = `${layout.fw}px`;
        leftImgRef.current.style.height = `${layout.fh}px`;
        leftImgRef.current.style.left = `${halfWidth - layout.fw / 2}px`;
        leftImgRef.current.style.top = `${imgTop}px`;
      }
      if (rightImgRef.current) {
        rightImgRef.current.style.width = `${layout.fw}px`;
        rightImgRef.current.style.height = `${layout.fh}px`;
        rightImgRef.current.style.left = `${-layout.fw / 2}px`;
        rightImgRef.current.style.top = `${imgTop}px`;
      }

      if (bandRef.current) {
        bandRef.current.style.height = `${layout.ledgeHeight}px`;
      }
      if (titleRef.current) {
        titleRef.current.style.fontSize = `${layout.titleFontSize}px`;
        titleRef.current.style.top = `${layout.titleTop}px`;
      }

      for (const el of [fallbackDayRef.current, fallbackNightRef.current]) {
        if (el) {
          el.style.width = `${layout.pw}px`;
          el.style.height = `${layout.ph}px`;
          el.style.left = `${layout.px}px`;
          el.style.top = '0px';
        }
      }
    };

    const getScrollProgress = (): number => {
      const track = trackRef.current;
      if (!track) return 0;
      const trackHeight = track.offsetHeight;
      const heroHeight = heroRef.current?.offsetHeight || window.innerHeight;
      const scrollRange = Math.max(1, trackHeight - heroHeight);
      return Math.max(0, Math.min(1, window.scrollY / scrollRange));
    };

    const renderFrame = (nowMs: number) => {
      if (disposed) return;

      if (!lastTickMs) lastTickMs = nowMs;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTickMs) / 1000));
      lastTickMs = nowMs;

      const elapsed = introStartMs > 0 ? (nowMs - introStartMs) / 1000 : 0;
      const T = introDone ? INTRO_DONE_SEC + 1 : Math.max(0, elapsed - INTRO_HOLD_SEC);

      if (!introDone && imagesReady && T >= INTRO_DONE_SEC) {
        introDone = true;
      }

      // Facade slide-out (frame 0..28 at 30 fps)
      const facadeFrame = introDone ? FACADE_S_TABLE.length : T * FRAME_FPS;
      const sVal = introDone ? 1 : sampleLUT(FACADE_S_TABLE, facadeFrame);
      const facadeShift = sVal * layout.w;
      const facadeGone = introDone || facadeShift > layout.w / 2 + 2;
      if (!partedMarked && (facadeGone || sVal > 0.14)) {
        partedMarked = true;
        setFacadeParted(true);
      }

      if (leftHalfRef.current && rightHalfRef.current) {
        if (facadeGone) {
          leftHalfRef.current.style.visibility = 'hidden';
          rightHalfRef.current.style.visibility = 'hidden';
        } else {
          leftHalfRef.current.style.visibility = 'visible';
          rightHalfRef.current.style.visibility = 'visible';
          leftHalfRef.current.style.transform = `translate3d(${-facadeShift}px, 0, 0)`;
          rightHalfRef.current.style.transform = `translate3d(${facadeShift}px, 0, 0)`;
        }
      }

      // Street reveal clip-path window between parting facade blocks
      const layersEl = layersRef.current;
      if (layersEl) {
        if (facadeGone) {
          layersEl.style.clipPath = 'none';
        } else {
          const halfWin =
            (layout.gap / Math.max(1, layout.w) + sVal - WINDOW_MARGIN_RATIO) *
            layout.w;
          const xInset = Math.max(0, layout.w / 2 - halfWin);
          layersEl.style.clipPath = `inset(0 ${xInset}px 0 ${xInset}px)`;
        }
      }

      // Scroll-driven spring (ω = 9)
      const sp = introDone ? getScrollProgress() : 0;
      let springSettled = true;
      if (reducedMotion) {
        sCur = sp;
        sVel = 0;
      } else {
        const err = sp - sCur;
        const accel = SPRING_OMEGA * SPRING_OMEGA * err - 2 * SPRING_OMEGA * sVel;
        sVel += accel * dt;
        sCur += sVel * dt;
        if (Math.abs(sp - sCur) < 1e-4 && Math.abs(sVel) < 1e-4) {
          sCur = sp;
          sVel = 0;
        } else {
          springSettled = false;
        }
      }
      sCur = Math.max(0, Math.min(1, sCur));

      const k = 113 + sCur * 35;
      const nightAmount = sampleLUT(NIGHT_TABLE, k, 113);
      const pan = sampleLUT(PAN_TABLE, k, 116);
      const ledgeTopFrac = sampleLUT(LEDGE_TOP_TABLE, k, 137);

      if (bandRef.current) {
        bandRef.current.style.transform = `translate3d(0, ${ledgeTopFrac * layout.h}px, 0)`;
      }

      if (scrollHintRef.current) {
        const hintOpacity = introDone ? Math.max(0, 1 - sCur * 5.5) : 0;
        scrollHintRef.current.style.opacity = `${hintOpacity}`;
      }

      if (glState && !useFallback) {
        const { gl, program, uniforms, pieces, dayTex, nightTex } = glState;
        const canvas = canvasRef.current;
        if (canvas) {
          gl.viewport(0, 0, canvas.width, canvas.height);
        }
        gl.clearColor(0.921, 0.882, 0.843, 1); // #EBE1D7
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, dayTex);
        gl.uniform1i(uniforms.uDay, 0);

        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, nightTex);
        gl.uniform1i(uniforms.uNight, 1);

        gl.uniform1f(uniforms.uPx, layout.px);
        gl.uniform1f(uniforms.uPw, layout.pw);
        gl.uniform1f(uniforms.uPh, layout.ph);
        gl.uniform1f(uniforms.uW, layout.w);
        gl.uniform1f(uniforms.uH, layout.h);
        gl.uniform1f(uniforms.uPan, pan);
        gl.uniform1f(uniforms.uNightAmount, nightAmount);

        for (const piece of pieces) {
          const pProgress = introDone
            ? 1
            : sampleLUT(PIECE_P_TABLE, (T + piece.runtime.leadSec) * FRAME_FPS);
          const offset = (1 - pProgress) * piece.runtime.travelSigned;
          gl.uniform1f(uniforms.uOffset, offset);
          gl.bindVertexArray(piece.vao);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, piece.count);
        }
        gl.bindVertexArray(null);
      } else {
        // Fallback plate animation
        const risePx = pan * computeRise(0.25) * layout.h;
        if (fallbackDayRef.current) {
          fallbackDayRef.current.style.transform = `translate3d(0, ${-risePx}px, 0)`;
        }
        if (fallbackNightRef.current) {
          fallbackNightRef.current.style.transform = `translate3d(0, ${-risePx}px, 0)`;
          fallbackNightRef.current.style.opacity = `${nightAmount}`;
        }
      }

      const keepRunning = !introDone || !springSettled || (!imagesReady && !useFallback);
      if (keepRunning && !disposed) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const scheduleFrame = () => {
      if (disposed || rafId) return;
      lastTickMs = 0;
      rafId = requestAnimationFrame(renderFrame);
    };

    const initWebGL = (dayImg: HTMLImageElement, nightImg: HTMLImageElement): boolean => {
      const canvas = canvasRef.current;
      if (!canvas) return false;
      const gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      });
      if (!gl) return false;

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
      if (!vs || !fs) return false;

      const program = gl.createProgram();
      if (!program) return false;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.bindAttribLocation(program, 0, 'aUv');
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return false;
      }

      const dayTex = uploadTexture(gl, dayImg);
      const nightTex = uploadTexture(gl, nightImg);
      if (!dayTex || !nightTex) return false;

      const sorted = [...runtimes].sort((a, b) => a.def.z - b.def.z);
      const pieces: GLState['pieces'] = [];
      for (const runtime of sorted) {
        const uStart = runtime.def.u0 - (runtime.def.mirrorLeft ?? 0);
        const uEnd = runtime.def.u1 + (runtime.def.mirrorRight ?? 0);
        const geom = createStripGeometry(gl, uStart, uEnd, 48);
        if (!geom) continue;
        pieces.push({ runtime, vao: geom.vao, buf: geom.buf, count: geom.count });
      }

      glState = {
        gl,
        program,
        dayTex,
        nightTex,
        uniforms: {
          uPx: gl.getUniformLocation(program, 'uPx'),
          uPw: gl.getUniformLocation(program, 'uPw'),
          uPh: gl.getUniformLocation(program, 'uPh'),
          uW: gl.getUniformLocation(program, 'uW'),
          uH: gl.getUniformLocation(program, 'uH'),
          uOffset: gl.getUniformLocation(program, 'uOffset'),
          uPan: gl.getUniformLocation(program, 'uPan'),
          uNightAmount: gl.getUniformLocation(program, 'uNightAmount'),
          uDay: gl.getUniformLocation(program, 'uDay'),
          uNight: gl.getUniformLocation(program, 'uNight'),
        },
        pieces,
      };
      return true;
    };

    applyLayoutDOM();

    const fallbackTimer = window.setTimeout(() => {
      if (!imagesReady && !disposed) {
        useFallback = true;
        introDone = true;
        setMode('fallback');
        setReady(true);
        scheduleFrame();
      }
    }, 9000);

    Promise.all([
      loadImage(GUIDE_ASSETS.day),
      loadImage(GUIDE_ASSETS.night),
      loadImage(GUIDE_ASSETS.facade),
      loadImage(GUIDE_ASSETS.ledge),
      document.fonts?.ready ?? Promise.resolve(),
    ])
      .then(([dayImg, nightImg]) => {
        if (disposed) return;
        window.clearTimeout(fallbackTimer);
        imagesReady = true;
        applyLayoutDOM();
        const ok = initWebGL(dayImg, nightImg);
        if (!ok) {
          useFallback = true;
          setMode('fallback');
        }
        introStartMs = performance.now();
        setReady(true);
        scheduleFrame();
      })
      .catch(() => {
        if (disposed) return;
        window.clearTimeout(fallbackTimer);
        useFallback = true;
        introDone = true;
        setMode('fallback');
        setReady(true);
        scheduleFrame();
      });

    const onScroll = () => {
      scheduleFrame();
    };

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        applyLayoutDOM();
        scheduleFrame();
      }, 120);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    // If URL has hash, jump to settled end state cleanly
    if (window.location.hash) {
      sCur = 1;
      introDone = true;
    }

    scheduleFrame();

    return () => {
      disposed = true;
      window.history.scrollRestoration = prevScrollRestoration;
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(resizeTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (rafId) cancelAnimationFrame(rafId);
      if (glState) {
        const { gl, program, dayTex, nightTex, pieces } = glState;
        pieces.forEach((p) => {
          gl.deleteBuffer(p.buf);
          gl.deleteVertexArray(p.vao);
        });
        gl.deleteTexture(dayTex);
        gl.deleteTexture(nightTex);
        gl.deleteProgram(program);
      }
    };
  }, []);

  const scrollToSection = (id: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      ref={trackRef}
      className="relative w-full bg-[#0b0b0c]"
      style={{ height: '260svh' }}
    >
      <section
        ref={heroRef}
        aria-label="CampusHub Hướng dẫn sử dụng"
        className="sticky top-0 w-full overflow-hidden bg-[#ebe1d7]"
        style={{ height: '100svh' }}
      >
        {/* Hidden fallback / preload plates */}
        <div
          ref={layersRef}
          className="absolute inset-0 z-[1] bg-[#ebe1d7]"
          style={{ willChange: 'clip-path' }}
        >
          <canvas
            ref={canvasRef}
            className={`block w-full h-full ${mode === 'webgl' ? 'opacity-100' : 'opacity-0'}`}
          />

          {mode === 'fallback' && (
            <div className="absolute inset-0 overflow-hidden bg-[#ebe1d7]">
              <img
                ref={fallbackDayRef}
                src={GUIDE_ASSETS.day}
                alt=""
                aria-hidden="true"
                className="absolute max-w-none select-none pointer-events-none"
                style={{ willChange: 'transform' }}
              />
              <img
                ref={fallbackNightRef}
                src={GUIDE_ASSETS.night}
                alt=""
                aria-hidden="true"
                className="absolute max-w-none select-none pointer-events-none"
                style={{ opacity: 0, willChange: 'transform, opacity' }}
              />
            </div>
          )}
        </div>

        {/* Dark Ledge Band & Title rising from bottom */}
        <div
          ref={bandRef}
          className="absolute top-0 left-0 w-full z-[2] bg-[#0b0b0c]"
          style={{
            backgroundImage: `url(${GUIDE_ASSETS.ledge})`,
            backgroundSize: 'cover',
            backgroundPosition: '50% 0',
            transform: 'translate3d(0, 102%, 0)',
            willChange: 'transform',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0b0b0c]/25 to-[#0b0b0c]" />
          <h1
            ref={titleRef}
            className="absolute right-[3vw] m-0 font-bold uppercase text-[#f4f2ee] whitespace-nowrap leading-none tracking-[0.02em] select-none"
            style={{
              fontFamily: "'Big Shoulders Display', 'Oswald', Impact, sans-serif",
              textShadow:
                '0 0 18px rgba(255,255,255,0.22), 0 0 2px rgba(255,255,255,0.5)',
            }}
          >
            CAMPUS GUIDE
          </h1>
        </div>

        {/* Split Cream Facade Halves */}
        <div
          ref={leftHalfRef}
          aria-hidden="true"
          className="absolute top-0 left-0 h-full overflow-hidden bg-[#ebe1d7] z-[3] pointer-events-none"
          style={{ willChange: 'transform' }}
        >
          <img
            ref={leftImgRef}
            src={GUIDE_ASSETS.facade}
            alt=""
            className="absolute max-w-none select-none pointer-events-none"
          />
        </div>
        <div
          ref={rightHalfRef}
          aria-hidden="true"
          className="absolute top-0 right-0 h-full overflow-hidden bg-[#ebe1d7] z-[3] pointer-events-none"
          style={{ willChange: 'transform' }}
        >
          <img
            ref={rightImgRef}
            src={GUIDE_ASSETS.facade}
            alt=""
            className="absolute max-w-none select-none pointer-events-none"
          />
        </div>

        {/* Minimal Floating Overlay Navigation (Noche Viva style) */}
        <nav
          aria-label="Điều hướng trang hướng dẫn"
          className={`noche-guide-nav absolute top-0 left-0 right-0 z-[5] flex items-center justify-between transition-colors duration-500 ${
            facadeParted ? 'text-white' : 'noche-guide-nav--light text-[#2c241b]'
          }`}
        >
          <div className="noche-guide-nav-group flex items-center">
            <a
              href="#overview"
              onClick={scrollToSection('overview')}
              className="noche-guide-link"
            >
              tổng quan
            </a>
            <a
              href="#how-it-works"
              onClick={scrollToSection('how-it-works')}
              className="noche-guide-link"
            >
              smart locker
            </a>
            <a
              href="#ekyc"
              onClick={scrollToSection('ekyc')}
              className="noche-guide-link"
            >
              ekyc
            </a>
          </div>

          <Link
            to="/"
            aria-label="CampusHub trang chủ"
            className="noche-guide-logo inline-flex items-center justify-center shrink-0"
          >
            <svg
              viewBox="0 0 44 50"
              fill="currentColor"
              className="w-full h-full"
              aria-hidden="true"
            >
              <path d="M4 50V20C4 9 12 2 22 2s18 7 18 18v30h-7V20c0-6.6-4.9-11-11-11S11 13.4 11 20v30z" />
              <circle cx="22" cy="24" r="5.5" />
              <path d="M16 50V36h12v14h-4.5v-9.5h-3V50z" />
            </svg>
          </Link>

          <div className="noche-guide-nav-group flex items-center">
            <a
              href="#faq"
              onClick={scrollToSection('faq')}
              className="noche-guide-link"
            >
              hỏi đáp
            </a>
            <Link to="/marketplace" className="noche-guide-link">
              chợ
            </Link>
            <Link
              to={isAuthenticated ? '/marketplace/new' : '/login'}
              className="noche-guide-link"
            >
              {isAuthenticated ? 'đăng tin' : 'đăng nhập'}
            </Link>
          </div>
        </nav>

        {/* Scroll cue before diving into night */}
        <div
          ref={scrollHintRef}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[4] pointer-events-none flex flex-col items-center gap-1.5 text-white/90 transition-opacity duration-300"
          style={{
            opacity: ready ? 0.9 : 0,
            textShadow: '0 1px 10px rgba(0,0,0,0.45)',
          }}
        >
          <span className="text-[11px] uppercase tracking-[0.2em] font-medium">
            Cuộn xuống để khám phá
          </span>
          <span className="block w-px h-6 bg-white/70 animate-pulse" />
        </div>
      </section>
    </div>
  );
};
