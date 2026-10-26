import { Link } from "@tanstack/react-router";
import logoAsset from "@/assets/rexcaption-logo.webp.asset.json";

export function Logo() {
  return (
    <Link to="/" className="group flex min-w-0 items-center gap-2.5" aria-label="REXCAPTION home">
      <img
        src={logoAsset.url}
        alt=""
        width={36}
        height={36}
        className="size-9 shrink-0 rounded-lg shadow-gold"
      />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="truncate font-display text-xl tracking-wide text-foreground">
          REX<span className="text-gold-gradient">CAPTION</span>
        </span>
        <span className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          AI Studio
        </span>
      </span>
    </Link>
  );
}
