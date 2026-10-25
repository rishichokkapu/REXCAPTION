import { useEffect, useRef, type CSSProperties } from "react";
import { resolveCssColor } from "@/lib/gold-waves/engine";

const LINE_ONE = "Captions that speak";
const LINE_GOLD = "your language.";

/** Milliseconds between letters — keep in sync with headline-char in styles.css. */
const STAGGER_MS = 45;
const START_MS = 150;
const REPEAT_MS = 11_000;

type Part = { word: string; start: number };

function words(text: string, offset: number): Part[] {
  let i = offset;
  return text.split(" ").map((word) => {
    const part = { word, start: i };
    i += Array.from(word).length;
    return part;
  });
}

/**
 * Home headline whose letters flow in along a wave, then drift gently.
 * The gold line shimmers and a small particle trail follows it.
 * Screen readers get the plain sentence; visuals are aria-hidden.
 */
export function FlowingHeadline({ className }: { className?: string }) {
  const goldRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const firstWords = words(LINE_ONE, 0);
  const goldStart = Array.from(LINE_ONE.replace(/ /g, "")).length;
  const goldWords = words(LINE_GOLD, goldStart);
  const goldCount = Array.from(LINE_GOLD.replace(/ /g, "")).length;

  useEffect(() => {
    const canvas = canvasRef.current;
    const gold = goldRef.current;
    if (!canvas || !gold) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const css = getComputedStyle(document.documentElement);
    const glow = resolveCssColor(css.getPropertyValue("--gold-glow").trim(), [250, 222, 140]);
    const base = resolveCssColor(css.getPropertyValue("--gold").trim(), [227, 190, 100]);

    // Soft round sprite reused for every particle.
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const sg = sprite.getContext("2d");
    if (sg) {
      const grad = sg.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, `rgba(${glow.join(",")},1)`);
      grad.addColorStop(0.3, `rgba(${glow.join(",")},0.7)`);
      grad.addColorStop(1, `rgba(${base.join(",")},0)`);
      sg.fillStyle = grad;
      sg.fillRect(0, 0, 32, 32);
    }

    type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number };
    let sparks: Spark[] = [];
    let raf = 0;
    let timer = 0;
    let sweepStart = 0;
    let last = 0;
    let box = { left: 0, top: 0, width: 0, height: 0 };
    const pad = 40;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const sweepMs = goldCount * STAGGER_MS + 700;

    const measure = () => {
      const host = canvas.parentElement;
      if (!host) return;
      const hr = host.getBoundingClientRect();
      const gr = gold.getBoundingClientRect();
      const cw = hr.width + pad * 2;
      const ch = hr.height + pad * 2;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      box = { left: gr.left - hr.left + pad, top: gr.top - hr.top + pad, width: gr.width, height: gr.height };
    };

    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const t = (now - sweepStart) / sweepMs;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "lighter";

      if (t >= 0 && t <= 1) {
        // Head glides along a gentle wave under the gold letters.
        const e = 1 - Math.pow(1 - t, 2);
        const x = box.left + e * box.width;
        const y = box.top + box.height * (0.55 + 0.12 * Math.sin(e * Math.PI * 3));
        const fade = Math.min(1, t * 6) * Math.min(1, (1 - t) * 5);
        for (let i = 0; i < 2; i++) {
          sparks.push({
            x: x + (Math.random() - 0.5) * 6,
            y: y + (Math.random() - 0.5) * 10,
            vx: -20 - Math.random() * 30,
            vy: (Math.random() - 0.5) * 24 - 6,
            life: 0,
            max: 0.6 + Math.random() * 0.8,
            size: 2 + Math.random() * 5,
          });
        }
        ctx.globalAlpha = 0.9 * fade;
        ctx.drawImage(sprite, x - 14, y - 14, 28, 28);
      }

      for (const s of sparks) {
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.96;
        const a = 1 - s.life / s.max;
        if (a <= 0) continue;
        ctx.globalAlpha = a * 0.8;
        ctx.drawImage(sprite, s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
      }
      sparks = sparks.filter((s) => s.life < s.max);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      if (t <= 1 || sparks.length > 0) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const sweep = () => {
      if (document.hidden) return;
      measure();
      cancelAnimationFrame(raf);
      sweepStart = performance.now();
      last = 0;
      raf = requestAnimationFrame(frame);
    };

    // First sweep follows the gold letters as they arrive, then repeats with the shimmer.
    const firstDelay = START_MS + goldStart * STAGGER_MS;
    const first = window.setTimeout(() => {
      sweep();
      timer = window.setInterval(sweep, REPEAT_MS);
    }, firstDelay);
    window.addEventListener("resize", measure);

    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
    };
  }, [goldCount, goldStart]);

  const renderWord = ({ word, start }: Part, gold: boolean) => (
    <span key={start} className="inline-block whitespace-nowrap">
      {Array.from(word).map((ch, j) => {
        const style = { "--i": start + j } as CSSProperties;
        return (
          <span key={j} className="headline-float" style={style}>
            <span className={gold ? "headline-gold-char" : "headline-char"} style={style}>
              {ch}
            </span>
          </span>
        );
      })}
    </span>
  );

  const join = (parts: Part[], gold: boolean) =>
    parts.flatMap((p, i) => (i === 0 ? [renderWord(p, gold)] : [" ", renderWord(p, gold)]));

  return (
    <h1 className={`relative ${className ?? ""}`}>
      <span className="sr-only">
        {LINE_ONE} {LINE_GOLD}
      </span>
      <span aria-hidden="true">
        {join(firstWords, false)}{" "}
        <em ref={goldRef}>{join(goldWords, true)}</em>
      </span>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 -top-10"
      />
    </h1>
  );
}
