import { Link } from "@tanstack/react-router";

export function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5" aria-label="Auto Caption Writer AI home">
      <span className="grid size-9 place-items-center rounded-lg bg-gold-gradient shadow-gold">
        <span className="font-display text-xl leading-none text-primary-foreground">A</span>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl tracking-tight text-foreground">
          Auto Caption <span className="text-gold-gradient">Writer</span>
        </span>
        <span className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          AI Studio
        </span>
      </span>
    </Link>
  );
}
