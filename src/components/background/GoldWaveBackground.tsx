import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { createGoldWaves, resolveCssColor, type GoldWavePalette } from "@/lib/gold-waves/engine";

function readPalette(): GoldWavePalette {
  const css = getComputedStyle(document.documentElement);
  return {
    gold: resolveCssColor(css.getPropertyValue("--gold").trim(), [227, 190, 100]),
    glow: resolveCssColor(css.getPropertyValue("--gold-glow").trim(), [250, 222, 140]),
    deep: resolveCssColor(css.getPropertyValue("--gold-deep").trim(), [160, 115, 45]),
  };
}

/**
 * Fixed, decorative golden particle-wave layer behind all pages.
 * Brighter on the home page, softer on tool pages so controls stay calm.
 * Honours prefers-reduced-motion by drawing a single still frame.
 */
export function GoldWaveBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<ReturnType<typeof createGoldWaves> | null>(null);
  const [ready, setReady] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const intensity = pathname === "/" ? 1 : 0.55;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const engine = createGoldWaves(canvas, {
      palette: readPalette(),
      intensity,
      reducedMotion: mq.matches,
    });
    engineRef.current = engine;
    setReady(true);
    const onMotion = () => engine.update({ reducedMotion: mq.matches });
    mq.addEventListener("change", onMotion);
    return () => {
      mq.removeEventListener("change", onMotion);
      engine.destroy();
      engineRef.current = null;
    };
    // Engine is created once; intensity changes flow through update().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.update({ intensity });
  }, [intensity]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <canvas
        ref={canvasRef}
        data-ready={ready}
        className="size-full opacity-0 transition-opacity duration-[1600ms] ease-out data-[ready=true]:opacity-100"
      />
      <div className="absolute inset-0 bg-ambient-veil" />
    </div>
  );
}
