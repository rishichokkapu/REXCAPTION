import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import previewFrame from "@/assets/preview-frame.jpg";
import { CaptionText } from "@/components/editor/CaptionText";
import type { CaptionStyle } from "@/lib/caption-style";
import {
  activeWordIndex,
  clampCenter,
  clampFontSize,
  resolveStyle,
  scaledFontSize,
  snapToCenter,
  type EditorCue,
} from "@/lib/editor-doc";
import { fontStack } from "@/lib/fonts/catalog";
import { cn } from "@/lib/utils";

/** `key` groups continuous edits (a whole drag) into one undo step. */
export type CanvasPatch = (cueId: number, patch: Partial<CaptionStyle>, key: string) => void;

interface EditorCanvasProps {
  base: CaptionStyle;
  /** Lines visible now, lowest layer first. */
  cues: EditorCue[];
  time: number;
  selectedId: number | null;
  aspect: "16/9" | "9/16";
  onSelect: (id: number | null) => void;
  onPatch: CanvasPatch;
  /** Called when the user grabs a caption, e.g. to pause playback. */
  onInteract: () => void;
}

const round1 = (v: number) => Math.round(v * 10) / 10;
/** Each drag/resize gets its own history key so it undoes as exactly one step. */
let gestureCount = 0;
const nextGesture = (kind: string) => `${kind}-${++gestureCount}`;

export function EditorCanvas({ base, cues, time, selectedId, aspect, onSelect, onPatch, onInteract }: EditorCanvasProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [guides, setGuides] = useState({ v: false, h: false });

  return (
    <div
      ref={frameRef}
      onPointerDown={(e) => e.target === e.currentTarget && onSelect(null)}
      className={cn(
        "relative w-full touch-none select-none overflow-hidden rounded-xl border border-border bg-background [container-type:size]",
        aspect === "16/9" ? "aspect-video" : "mx-auto aspect-[9/16] max-h-[620px]",
      )}
    >
      <img
        src={previewFrame}
        alt="Sample video frame"
        width={1280}
        height={720}
        draggable={false}
        className="pointer-events-none absolute inset-0 size-full object-cover"
      />
      {guides.v && <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-gold/80" aria-hidden="true" />}
      {guides.h && <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-gold/80" aria-hidden="true" />}
      {cues.map((cue) => (
        <CaptionBox
          key={cue.id}
          cue={cue}
          style={resolveStyle(base, cue)}
          activeWord={activeWordIndex(cue, time)}
          selected={cue.id === selectedId}
          frameRef={frameRef}
          onSelect={() => onSelect(cue.id)}
          onPatch={(p, key) => onPatch(cue.id, p, key)}
          onGuides={setGuides}
          onInteract={onInteract}
        />
      ))}
    </div>
  );
}

interface CaptionBoxProps {
  cue: EditorCue;
  style: CaptionStyle;
  activeWord: number;
  selected: boolean;
  frameRef: React.RefObject<HTMLDivElement | null>;
  onSelect: () => void;
  onPatch: (patch: Partial<CaptionStyle>, key: string) => void;
  onGuides: (g: { v: boolean; h: boolean }) => void;
  onInteract: () => void;
}

const HANDLES = [
  { id: "nw", className: "-left-2.5 -top-2.5 cursor-nwse-resize" },
  { id: "ne", className: "-right-2.5 -top-2.5 cursor-nesw-resize" },
  { id: "sw", className: "-bottom-2.5 -left-2.5 cursor-nesw-resize" },
  { id: "se", className: "-bottom-2.5 -right-2.5 cursor-nwse-resize" },
] as const;

function CaptionBox({ cue, style, activeWord, selected, frameRef, onSelect, onPatch, onGuides, onInteract }: CaptionBoxProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const latest = useRef({ style, onPatch });
  latest.current = { style, onPatch };
  const drag = useRef<{ px: number; py: number; x: number; y: number; key: string } | null>(null);
  const resize = useRef<{ cx: number; cy: number; dist: number; size: number; key: string } | null>(null);

  /** Box size as % of the frame, measured live. */
  const measure = () => {
    const frame = frameRef.current?.getBoundingClientRect();
    const box = boxRef.current?.getBoundingClientRect();
    if (!frame || !box || frame.width === 0) return null;
    return { frame, box, w: (box.width / frame.width) * 100, h: (box.height / frame.height) * 100 };
  };

  const keepInside = (key: string) => {
    const m = measure();
    if (!m) return;
    const { x, y } = latest.current.style;
    const c = clampCenter(x, y, m.w, m.h);
    if (c.x !== x || c.y !== y) latest.current.onPatch({ x: round1(c.x), y: round1(c.y) }, key);
  };

  // Ctrl + wheel (and trackpad pinch, which browsers report the same way) zooms the selected caption.
  useEffect(() => {
    const el = boxRef.current;
    if (!el || !selected) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const s = latest.current.style.fontSize;
      latest.current.onPatch({ fontSize: clampFontSize(s * (1 - e.deltaY * 0.004)) }, "size");
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [selected]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    onSelect();
    onInteract();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: style.x, y: style.y, key: nextGesture("move") };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const m = d && measure();
    if (!d || !m) return;
    const sx = snapToCenter(d.x + ((e.clientX - d.px) / m.frame.width) * 100);
    const sy = snapToCenter(d.y + ((e.clientY - d.py) / m.frame.height) * 100);
    const c = clampCenter(sx.value, sy.value, m.w, m.h);
    onGuides({ v: sx.snapped && c.x === 50, h: sy.snapped && c.y === 50 });
    onPatch({ x: round1(c.x), y: round1(c.y) }, d.key);
  };

  const endDrag = () => {
    if (!drag.current) return;
    drag.current = null;
    onGuides({ v: false, h: false });
  };

  const onHandleDown = (e: PointerEvent<HTMLSpanElement>) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    onInteract();
    const box = boxRef.current?.getBoundingClientRect();
    if (!box) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    resize.current = { cx, cy, dist: Math.hypot(e.clientX - cx, e.clientY - cy), size: style.fontSize, key: nextGesture("size") };
  };

  const onHandleMove = (e: PointerEvent<HTMLSpanElement>) => {
    const r = resize.current;
    if (!r) return;
    onPatch({ fontSize: scaledFontSize(r.size, r.dist, Math.hypot(e.clientX - r.cx, e.clientY - r.cy)) }, r.key);
  };

  const onHandleUp = () => {
    const r = resize.current;
    if (!r) return;
    resize.current = null;
    // A bigger caption may now poke out of the frame; nudge it back in (same undo step).
    requestAnimationFrame(() => keepInside(r.key));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 5 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const mv = moves[e.key];
    if (mv) {
      e.preventDefault();
      const m = measure();
      const c = clampCenter(style.x + mv[0], style.y + mv[1], m?.w ?? 0, m?.h ?? 0);
      onPatch({ x: round1(c.x), y: round1(c.y) }, "move");
    } else if (e.key === "+" || e.key === "=" || e.key === "-") {
      e.preventDefault();
      onPatch({ fontSize: clampFontSize(style.fontSize + (e.key === "-" ? -2 : 2)) }, "size");
    }
  };

  return (
    <div
      ref={boxRef}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`Caption: ${cue.text}. Drag or use arrow keys to move; plus and minus resize.`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
      onFocus={onSelect}
      className={cn(
        "absolute -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-md outline-none active:cursor-grabbing",
        selected ? "ring-2 ring-gold/80 ring-offset-0" : "hover:ring-1 hover:ring-gold/40",
        "focus-visible:ring-2 focus-visible:ring-gold",
      )}
      style={{
        left: `${style.x}%`,
        top: `${style.y}%`,
        width: "max-content",
        maxWidth: `${style.boxWidth}%`,
        zIndex: 10 + (cue.layer ?? 0),
      }}
    >
      <CaptionText
        style={style}
        text={cue.text}
        activeWord={activeWord}
        cueKey={cue.id}
        fontStack={fontStack(style.fontFamily)}
        className="px-1"
      />
      {selected &&
        HANDLES.map((h) => (
          <span
            key={h.id}
            aria-hidden="true"
            onPointerDown={onHandleDown}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={onHandleUp}
            className={cn("absolute grid size-5 touch-none place-items-center", h.className)}
          >
            <span className="size-2.5 rounded-sm border border-background bg-gold shadow-gold" />
          </span>
        ))}
    </div>
  );
}
