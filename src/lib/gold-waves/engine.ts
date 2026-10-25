/**
 * Canvas engine for the ambient golden particle-wave background.
 * Framework-free: the React wrapper only mounts it and passes options.
 *
 * Layers (back to front): mesh ribbons → light trails → particles → characters.
 * Single characters from many scripts drift along the wave curves, shimmer,
 * and dissolve into particles.
 */
import { SCRIPT_GLYPHS, type ScriptGlyphs } from "./glyphs";

type RGB = [number, number, number];

export interface GoldWavePalette {
  gold: RGB;
  glow: RGB;
  deep: RGB;
}

export interface GoldWaveOptions {
  palette: GoldWavePalette;
  /** 0..1 overall brightness / density. */
  intensity: number;
  /** Render one still frame and never animate. */
  reducedMotion: boolean;
}

interface Ribbon {
  base: number;
  slope: number;
  amp: number;
  freq: number;
  speed: number;
  phase: number;
  strands: number;
  spread: number;
  alpha: number;
}

interface Particle {
  ribbon: number;
  u: number;
  vu: number;
  off: number;
  size: number;
  tw: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
}

interface GlyphSprite {
  img: HTMLCanvasElement;
  w: number;
  h: number;
}

interface FloatingChar {
  sprite: GlyphSprite;
  ribbon: number;
  u: number;
  vu: number;
  off: number;
  age: number;
  life: number;
  phase: number;
  spin: number;
  x: number;
  y: number;
}

interface Comet {
  ribbon: number;
  u: number;
  speed: number;
  len: number;
}

const TAU = Math.PI * 2;
const DISSOLVE = 0.9; // seconds
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]): T | undefined => arr[Math.floor(Math.random() * arr.length)];
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const rgba = ([r, g, b]: RGB, a: number) => `rgba(${r},${g},${b},${a})`;
const fontFor = (s: ScriptGlyphs, size: number) =>
  `${s.italic ? "italic 400" : "500"} ${size}px ${s.family}, serif`;

export function createGoldWaves(canvas: HTMLCanvasElement, initial: GoldWaveOptions) {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return { update() {}, destroy() {} };
  const c = ctx;

  let opts = initial;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let raf = 0;
  let last = 0;
  let time = 8;
  let spawnIn = 0.6;
  let running = false;
  let destroyed = false;

  let ribbons: Ribbon[] = [];
  let particles: Particle[] = [];
  let sparks: Spark[] = [];
  let chars: FloatingChar[] = [];
  let comets: Comet[] = [];
  let sprite: HTMLCanvasElement | null = null;
  const glyphCache = new Map<string, GlyphSprite>();

  /** Scripts whose font has finished loading (prevents baking fallback boxes). */
  const readyScripts: ScriptGlyphs[] = [];
  if (typeof document !== "undefined" && document.fonts?.load) {
    for (const s of SCRIPT_GLYPHS) {
      document.fonts
        .load(fontFor(s, 32), s.chars.join(""))
        .catch(() => undefined)
        .then(() => {
          if (!destroyed) readyScripts.push(s);
        });
    }
  } else {
    readyScripts.push(...SCRIPT_GLYPHS);
  }

  const isSmall = () => w < 768;

  function buildSprite() {
    const s = document.createElement("canvas");
    s.width = s.height = 64;
    const g = s.getContext("2d");
    if (!g) return null;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, rgba(opts.palette.glow, 1));
    grad.addColorStop(0.18, rgba(opts.palette.glow, 0.85));
    grad.addColorStop(0.45, rgba(opts.palette.gold, 0.25));
    grad.addColorStop(1, rgba(opts.palette.deep, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return s;
  }

  function build() {
    const small = isSmall();
    ribbons = [
      { base: 0.86, slope: 0.34, amp: 0.07, freq: 1.1, speed: 0.22, phase: 0, strands: small ? 7 : 12, spread: 0.07, alpha: 0.5 },
      { base: 0.8, slope: 0.3, amp: 0.05, freq: 1.6, speed: -0.17, phase: 2.1, strands: small ? 5 : 8, spread: 0.045, alpha: 0.35 },
      { base: 0.95, slope: 0.4, amp: 0.06, freq: 0.8, speed: 0.13, phase: 4.2, strands: small ? 4 : 6, spread: 0.05, alpha: 0.25 },
    ];
    const count = Math.round(Math.min(small ? 70 : 170, (w * h) / 7500) * (0.5 + opts.intensity * 0.5));
    particles = Array.from({ length: count }, () => ({
      ribbon: Math.floor(Math.random() * ribbons.length),
      u: Math.random(),
      vu: rand(0.004, 0.02) * (Math.random() < 0.5 ? 1 : -1),
      off: rand(-1.8, 1.8),
      size: rand(2, 9),
      tw: Math.random() * TAU,
    }));
    comets = ribbons.map((_, i) => ({ ribbon: i, u: Math.random(), speed: rand(0.05, 0.09), len: rand(0.12, 0.22) }));
    chars = [];
    sparks = [];
    glyphCache.clear();
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    if (!running) draw(0);
  }

  /** y on ribbon r at pixel x, strand offset s (-1..1 inside the mesh). */
  function curveY(r: Ribbon, x: number, s: number) {
    const nx = x / w;
    const base = h * (r.base - r.slope * nx);
    const wave =
      Math.sin(nx * r.freq * TAU + time * r.speed + r.phase) * 0.6 +
      Math.sin(nx * r.freq * 1.7 * TAU - time * r.speed * 0.7 + r.phase * 1.3) * 0.4;
    const fan = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(nx * 5 + time * 0.35 + r.phase));
    return base + r.amp * h * wave + s * r.spread * h * fan * (0.4 + nx);
  }

  /** Brighter toward the right, like the reference artwork. */
  const envelope = (x: number) => 0.12 + 0.88 * smooth(0.05, 0.75, x / w);

  function drawRibbons() {
    const step = isSmall() ? 18 : 16;
    const k = opts.intensity;
    c.lineCap = "round";
    for (const r of ribbons) {
      const grad = c.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, rgba(opts.palette.deep, 0));
      grad.addColorStop(0.45, rgba(opts.palette.gold, 0.6));
      grad.addColorStop(1, rgba(opts.palette.glow, 1));
      c.strokeStyle = grad;
      for (let i = 0; i < r.strands; i++) {
        const s = r.strands === 1 ? 0 : (i / (r.strands - 1)) * 2 - 1;
        c.globalAlpha = r.alpha * k * (1 - Math.abs(s) * 0.7) * 0.55;
        c.lineWidth = 0.7;
        c.beginPath();
        for (let x = -step; x <= w + step; x += step) {
          const y = curveY(r, x, s);
          if (x < 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();
      }
      c.globalAlpha = r.alpha * k * 0.35;
      c.lineWidth = 5;
      c.beginPath();
      for (let x = -step; x <= w + step; x += step) c.lineTo(x, curveY(r, x, 0));
      c.stroke();
      c.globalAlpha = r.alpha * k * 0.9;
      c.lineWidth = 1.2;
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  function drawComets() {
    if (!sprite) return;
    for (const cm of comets) {
      const r = ribbons[cm.ribbon];
      if (!r) continue;
      const head = cm.u * (w * 1.3) - w * 0.15;
      const tail = head - cm.len * w;
      const grad = c.createLinearGradient(tail, 0, head, 0);
      grad.addColorStop(0, rgba(opts.palette.gold, 0));
      grad.addColorStop(1, rgba(opts.palette.glow, 0.95));
      c.strokeStyle = grad;
      c.lineWidth = 2;
      c.globalAlpha = opts.intensity * envelope(Math.max(0, head));
      c.beginPath();
      for (let x = tail; x <= head; x += 10) c.lineTo(x, curveY(r, x, 0));
      c.stroke();
      const hy = curveY(r, head, 0);
      c.drawImage(sprite, head - 17, hy - 17, 34, 34);
    }
    c.globalAlpha = 1;
  }

  function drawParticles() {
    if (!sprite) return;
    const k = opts.intensity;
    for (const p of particles) {
      const r = ribbons[p.ribbon];
      if (!r) continue;
      const x = p.u * w;
      const y = curveY(r, x, p.off);
      const tw = 0.45 + 0.55 * Math.sin(time * 1.6 + p.tw);
      c.globalAlpha = Math.max(0, tw) * envelope(x) * k * 0.9;
      c.drawImage(sprite, x - p.size / 2, y - p.size / 2, p.size, p.size);
    }
    for (const sp of sparks) {
      const a = 1 - sp.life / sp.max;
      c.globalAlpha = a * k;
      const s = sp.size * (0.6 + a * 0.6);
      c.drawImage(sprite, sp.x - s / 2, sp.y - s / 2, s, s);
    }
    c.globalAlpha = 1;
  }

  /** Pre-renders one glowing character so per-frame drawing is a cheap drawImage. */
  function glyphSprite(s: ScriptGlyphs, ch: string, size: number): GlyphSprite | null {
    const key = `${s.script}|${ch}|${size}`;
    const hit = glyphCache.get(key);
    if (hit) return hit;
    const font = fontFor(s, size);
    c.font = font;
    const tw = c.measureText(ch).width;
    const pad = Math.ceil(size * 0.7);
    const cw = Math.ceil(tw + pad * 2);
    const chh = Math.ceil(size * 1.8 + pad);
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(cw * dpr);
    cv.height = Math.ceil(chh * dpr);
    const g = cv.getContext("2d");
    if (!g) return null;
    g.scale(dpr, dpr);
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = rgba(opts.palette.gold, 0.85);
    g.shadowBlur = size * 0.55;
    const grad = g.createLinearGradient(0, chh * 0.25, 0, chh * 0.75);
    grad.addColorStop(0, rgba(opts.palette.glow, 1));
    grad.addColorStop(1, rgba(opts.palette.gold, 1));
    g.fillStyle = grad;
    g.fillText(ch, cw / 2, chh / 2);
    const out = { img: cv, w: cw, h: chh };
    glyphCache.set(key, out);
    return out;
  }

  function spawnChar() {
    if (readyScripts.length === 0) return;
    // Indian scripts appear roughly twice as often as international ones.
    const indian = readyScripts.filter((s) => s.indian);
    const intl = readyScripts.filter((s) => !s.indian);
    const pool = indian.length && (Math.random() < 0.62 || !intl.length) ? indian : intl;
    const script = pick(pool);
    const ch = script && pick(script.chars);
    if (!script || !ch) return;
    const sizes = isSmall() ? [18, 22, 28] : [22, 30, 40];
    const size = pick(sizes) ?? 24;
    const sp = glyphSprite(script, ch, size);
    if (!sp) return;
    const fromEdge = Math.random() < 0.35;
    chars.push({
      sprite: sp,
      ribbon: Math.floor(Math.random() * ribbons.length),
      u: fromEdge ? -0.04 : rand(isSmall() ? 0.05 : 0.3, 0.85),
      vu: rand(0.03, 0.065) * (size / 28),
      off: rand(-3.2, 3.2),
      age: 0,
      life: fromEdge ? rand(11, 16) : rand(6, 10),
      phase: Math.random() * TAU,
      spin: rand(-0.35, 0.35),
      x: 0,
      y: 0,
    });
  }

  function emitSparks(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const v = rand(6, 30);
      sparks.push({ x: x + rand(-6, 6), y: y + rand(-6, 6), vx: Math.cos(a) * v + 10, vy: Math.sin(a) * v - 12, life: 0, max: rand(0.7, 1.6), size: rand(2.5, 7) });
    }
  }

  function drawChars() {
    const k = opts.intensity;
    for (const ch of chars) {
      const r = ribbons[ch.ribbon];
      if (!r) continue;
      const x = ch.u * w;
      const bob = Math.sin(ch.age * 0.9 + ch.phase) * 10;
      const y = curveY(r, x, ch.off) + bob;
      ch.x = x;
      ch.y = y;
      const tangent = Math.atan2(curveY(r, x + 4, ch.off) - curveY(r, x, ch.off), 4);
      const angle = tangent * 0.6 + Math.sin(ch.age * 0.5 + ch.phase) * 0.22 + ch.spin * ch.age * 0.1;
      const appear = smooth(0, 1.1, ch.age);
      const dissolve = smooth(ch.life - DISSOLVE, ch.life, ch.age);
      const shimmer = 0.72 + 0.28 * Math.sin(ch.age * 2.6 + ch.phase);
      const alpha = appear * (1 - dissolve) * shimmer * k * (0.55 + 0.45 * envelope(x));
      if (alpha <= 0.01) continue;
      const scale = 0.75 + 0.25 * appear + dissolve * 0.25;
      const { img, w: sw, h: sh } = ch.sprite;
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.globalAlpha = alpha;
      c.drawImage(img, (-sw / 2) * scale, (-sh / 2) * scale, sw * scale, sh * scale);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  function step(dt: number) {
    time += dt;
    for (const p of particles) {
      p.u += p.vu * dt;
      if (p.u > 1.02) p.u = -0.02;
      else if (p.u < -0.02) p.u = 1.02;
    }
    for (const cm of comets) {
      cm.u += cm.speed * dt * 0.5;
      if (cm.u > 1.2) {
        cm.u = -0.1;
        cm.speed = rand(0.05, 0.09);
      }
    }
    for (const sp of sparks) {
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.97;
      sp.vy *= 0.97;
    }
    sparks = sparks.filter((s) => s.life < s.max);
    for (const ch of chars) {
      ch.age += dt;
      ch.u += ch.vu * dt;
      // Dissolve into gold dust over the last moments of life.
      if (ch.age > ch.life - DISSOLVE && ch.age < ch.life && Math.random() < dt * 14) {
        emitSparks(ch.x, ch.y, isSmall() ? 1 : 2);
      }
    }
    chars = chars.filter((ch) => ch.age < ch.life && ch.u < 1.08);
    spawnIn -= dt;
    const max = Math.round((isSmall() ? 8 : 20) * opts.intensity);
    if (spawnIn <= 0 && chars.length < max) {
      spawnChar();
      spawnIn = rand(0.25, 0.6) / Math.max(0.4, opts.intensity);
    }
  }

  function draw(dt: number) {
    if (dt > 0) step(dt);
    c.clearRect(0, 0, w, h);
    c.globalCompositeOperation = "lighter";
    drawRibbons();
    drawComets();
    drawParticles();
    if (!opts.reducedMotion) drawChars();
    c.globalCompositeOperation = "source-over";
  }

  function frame(now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    draw(dt);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (running || opts.reducedMotion || document.hidden) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  const onVisibility = () => (document.hidden ? stop() : start());
  let resizeTimer = 0;
  const onResize = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 150);
  };

  sprite = buildSprite();
  resize();
  if (opts.reducedMotion) draw(0);
  else start();
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("resize", onResize);

  return {
    update(next: Partial<GoldWaveOptions>) {
      const prevReduced = opts.reducedMotion;
      opts = { ...opts, ...next };
      if (next.palette) {
        sprite = buildSprite();
        glyphCache.clear();
      }
      if (opts.reducedMotion) {
        stop();
        chars = [];
        sparks = [];
        draw(0);
      } else if (prevReduced) {
        start();
      } else if (!running) {
        draw(0);
      }
    },
    destroy() {
      destroyed = true;
      stop();
      window.clearTimeout(resizeTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
    },
  };
}

/** Resolves any CSS colour (incl. oklch tokens) to RGB by painting one pixel. */
export function resolveCssColor(value: string, fallback: RGB): RGB {
  try {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1;
    const g = cv.getContext("2d", { willReadFrequently: true });
    if (!g || !value) return fallback;
    g.fillStyle = `rgb(${fallback.join(",")})`;
    g.fillStyle = value;
    g.fillRect(0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    return [d[0] ?? fallback[0], d[1] ?? fallback[1], d[2] ?? fallback[2]];
  } catch {
    return fallback;
  }
}
