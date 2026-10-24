/**
 * Canvas engine for the ambient golden particle-wave background.
 * Framework-free: the React wrapper only mounts it and passes options.
 *
 * Layers (back to front): mesh ribbons → light trails → particles → letters.
 * Letters ride the wave curves and dissolve into particles.
 */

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

interface Glyph {
  ch: string;
  img: HTMLCanvasElement | null;
  ox: number;
  oy: number;
  du: number; // offset along x in fraction of width
  dissolved: boolean;
}

interface Word {
  ribbon: number;
  u: number;
  vu: number;
  off: number;
  size: number;
  age: number;
  life: number;
  font: string;
  glyphs: Glyph[];
}

interface Comet {
  ribbon: number;
  u: number;
  speed: number;
  len: number;
}

const WORDS: { text: string; latin: boolean }[] = [
  { text: "Caption", latin: true },
  { text: "Subtitle", latin: true },
  { text: "Voice", latin: true },
  { text: "Story", latin: true },
  { text: "Translate", latin: true },
  { text: "Every word", latin: true },
  { text: "తెలుగు", latin: false },
  { text: "हिन्दी", latin: false },
  { text: "தமிழ்", latin: false },
  { text: "मराठी", latin: false },
  { text: "శీర్షిక", latin: false },
  { text: "शब्द", latin: false },
];

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const rgba = ([r, g, b]: RGB, a: number) => `rgba(${r},${g},${b},${a})`;

function splitGraphemes(text: string): string[] {
  const Seg = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (Seg) return Array.from(new Seg(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  return Array.from(text);
}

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
  let spawnIn = 1.2;
  let running = false;

  let ribbons: Ribbon[] = [];
  let particles: Particle[] = [];
  let sparks: Spark[] = [];
  let words: Word[] = [];
  let comets: Comet[] = [];
  let sprite: HTMLCanvasElement | null = null;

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
    const count = Math.round(Math.min(small ? 70 : 190, (w * h) / 7000) * (0.5 + opts.intensity * 0.5));
    particles = Array.from({ length: count }, () => ({
      ribbon: Math.floor(Math.random() * ribbons.length),
      u: Math.random(),
      vu: rand(0.004, 0.02) * (Math.random() < 0.5 ? 1 : -1),
      off: rand(-1.8, 1.8),
      size: rand(2, 9),
      tw: Math.random() * TAU,
    }));
    comets = ribbons.map((_, i) => ({ ribbon: i, u: Math.random(), speed: rand(0.05, 0.09), len: rand(0.12, 0.22) }));
    words = [];
    sparks = [];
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
      // luminous core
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
      for (let x = tail; x <= head; x += 8) c.lineTo(x, curveY(r, x, 0));
      c.stroke();
      const hy = curveY(r, head, 0);
      const s = 34;
      c.drawImage(sprite, head - s / 2, hy - s / 2, s, s);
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

  function spawnWord() {
    const pick = WORDS[Math.floor(Math.random() * WORDS.length)];
    if (!pick) return;
    const size = Math.round(rand(isSmall() ? 16 : 20, isSmall() ? 24 : 34));
    const family = `"Instrument Serif", "Noto Sans Telugu", "Noto Sans Devanagari", "Noto Sans Tamil", serif`;
    const font = `${pick.latin ? "italic " : ""}${pick.latin ? 400 : 500} ${size}px ${family}`;
    c.font = font;
    let acc = 0;
    const glyphs: Glyph[] = splitGraphemes(pick.text).map((ch) => {
      const width = c.measureText(ch).width;
      const g: Glyph = { ch, du: acc / w, dissolved: false, ...renderGlyph(ch, font, size, width) };
      acc += width + size * 0.04;
      return g;
    });
    words.push({
      ribbon: Math.floor(Math.random() * 2),
      u: rand(isSmall() ? 0.15 : 0.42, isSmall() ? 0.55 : 0.78),
      vu: rand(0.018, 0.03),
      off: rand(-1.4, 1.4),
      size,
      age: 0,
      life: rand(5, 7),
      font,
      glyphs,
    });
  }

  /** Pre-renders one glowing glyph so per-frame drawing is a cheap drawImage. */
  function renderGlyph(ch: string, font: string, size: number, width: number) {
    const pad = Math.ceil(size * 0.8);
    const cw = Math.ceil(width + pad * 2);
    const chh = Math.ceil(size * 1.6 + pad * 2);
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(cw * dpr);
    cv.height = Math.ceil(chh * dpr);
    const g = cv.getContext("2d");
    if (!g) return { img: null, ox: 0, oy: 0 };
    g.scale(dpr, dpr);
    g.font = font;
    g.textBaseline = "middle";
    g.shadowColor = rgba(opts.palette.gold, 0.9);
    g.shadowBlur = size * 0.6;
    g.fillStyle = rgba(opts.palette.glow, 1);
    g.fillText(ch, pad, chh / 2);
    return { img: cv, ox: pad, oy: chh / 2 };
  }

  function emitSparks(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const v = rand(8, 38);
      sparks.push({ x, y, vx: Math.cos(a) * v + 12, vy: Math.sin(a) * v - 10, life: 0, max: rand(0.8, 1.8), size: rand(3, 8) });
    }
  }

  function drawWords() {
    const k = opts.intensity;
    for (const word of words) {
      const r = ribbons[word.ribbon];
      if (!r) continue;
      const dissolveStart = word.life - 1.4;
      word.glyphs.forEach((g, i) => {
        if (g.dissolved) return;
        const x = (word.u + g.du) * w;
        const y = curveY(r, x, word.off);
        const dy = curveY(r, x + 2, word.off) - y;
        const angle = Math.atan2(dy, 2);
        const appear = smooth(i * 0.09, i * 0.09 + 0.7, word.age);
        const tDis = dissolveStart + i * 0.1;
        const fade = 1 - smooth(tDis - 0.35, tDis, word.age);
        if (word.age >= tDis) {
          g.dissolved = true;
          emitSparks(x, y, isSmall() ? 4 : 7);
          return;
        }
        const alpha = appear * fade * k * 0.75;
        if (alpha <= 0.01) return;
        c.save();
        c.translate(x, y - (1 - appear) * 10);
        c.rotate(angle);
        c.globalAlpha = alpha;
        if (g.img) c.drawImage(g.img, -g.ox, -g.oy, g.img.width / dpr, g.img.height / dpr);
        c.restore();
      });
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
    for (const word of words) {
      word.age += dt;
      word.u += word.vu * dt;
    }
    words = words.filter((wd) => wd.glyphs.some((g) => !g.dissolved));
    spawnIn -= dt;
    const max = isSmall() ? 2 : 4;
    if (spawnIn <= 0 && words.length < max && opts.intensity > 0.2) {
      spawnWord();
      spawnIn = rand(1.6, 3) / Math.max(0.4, opts.intensity);
    }
  }

  function draw(dt: number) {
    if (dt > 0) step(dt);
    c.clearRect(0, 0, w, h);
    c.globalCompositeOperation = "lighter";
    drawRibbons();
    drawComets();
    drawParticles();
    if (!opts.reducedMotion) drawWords();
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
      if (next.palette) sprite = buildSprite();
      if (opts.reducedMotion) {
        stop();
        words = [];
        sparks = [];
        draw(0);
      } else if (prevReduced) {
        start();
      } else if (!running) {
        draw(0);
      }
    },
    destroy() {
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
