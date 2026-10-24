import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { NAV_ITEMS } from "./nav-items";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/60">
      <div className="gold-hairline" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-sm text-sm text-muted-foreground">
            Captions, transcripts and subtitles for creators — built first for Indian languages.
          </p>
        </div>
        <nav className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3" aria-label="Footer">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="text-muted-foreground transition-colors hover:text-gold"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-border/60 py-5 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        © {new Date().getFullYear()} Auto Caption Writer AI · Preview build
      </div>
    </footer>
  );
}
