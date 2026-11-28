import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "#architecture", label: "Architecture" },
  { href: "#features", label: "Command Grid" },
  { href: "#comparison", label: "Comparison" },
  { href: "#reviews", label: "Reviews" },
];

export function LandingNav({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled ? "px-4 pt-3" : "px-0 pt-0",
        )}
      >
        <nav
          aria-label="Primary navigation"
          className={cn(
            "mx-auto flex items-center justify-between transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            scrolled
              ? "h-12 max-w-4xl rounded-full border border-border/70 bg-card/75 px-4 shadow-[0_8px_30px_rgba(21,28,39,0.08)] ring-1 ring-white/50 backdrop-blur-xl dark:bg-card/70 dark:ring-white/10"
              : "h-14 max-w-6xl border-b border-border/60 bg-background/90 px-4 backdrop-blur-md sm:px-6",
          )}
        >
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <span className="flex size-7 items-center justify-center rounded bg-primary text-primary-foreground">
                <Activity className="size-4" />
              </span>
              <span className="tracking-tight">ApplyTrack</span>
            </Link>

            <div className="hidden items-center gap-6 md:flex">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              to={isAuthenticated ? "/dashboard" : "/login"}
              className="hidden px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-block"
            >
              {isAuthenticated ? "Dashboard" : "Sign In"}
            </Link>
            <Link to={isAuthenticated ? "/dashboard" : "/login"} className="hidden sm:block">
              <Button
                size="sm"
                className={cn(
                  "h-8 gap-1.5 px-3 text-xs font-medium transition-all",
                  scrolled ? "rounded-full" : "rounded",
                )}
              >
                <span>{isAuthenticated ? "Open Workspace" : "Start Tracking"}</span>
                <ArrowRight className="size-3.5" />
              </Button>
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="md:hidden"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
            >
              {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </Button>
          </div>
        </nav>
      </header>

      {menuOpen && (
        <div
          className={cn(
            "fixed inset-0 top-14 z-30 flex flex-col justify-between bg-background/95 p-6 backdrop-blur-lg md:hidden",
          )}
        >
          <div className="flex flex-col gap-5">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="text-xl font-semibold tracking-tight text-foreground"
              >
                {item.label}
              </a>
            ))}
          </div>
          <Link to={isAuthenticated ? "/dashboard" : "/login"} onClick={() => setMenuOpen(false)}>
            <Button className="h-10 w-full gap-2 text-sm">
              {isAuthenticated ? "Open Workspace" : "Continue with Google"}
              <ArrowRight className="size-4" />
            </Button>
          </Link>
        </div>
      )}
    </>
  );
}
