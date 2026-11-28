import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, List, Stack, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "#benefits", label: "Benefits" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#faq", label: "Questions" },
];

export function LandingNav({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);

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
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav
          aria-label="Primary navigation"
          className="flex w-full max-w-4xl items-center justify-between rounded-2xl border border-border bg-background/80 px-4 py-2 backdrop-blur-md"
        >
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Stack weight="bold" className="size-4" />
            </span>
            <span>ApplyTrack</span>
          </Link>

          <div className="hidden items-center gap-6 md:flex">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-muted-foreground transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-foreground"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to={isAuthenticated ? "/dashboard" : "/login"} className="hidden sm:block">
              <Button size="sm" className="px-3 py-2 font-semibold">
                {isAuthenticated ? "Open dashboard" : "Start tracking free"}
                <ArrowRight weight="bold" data-icon="inline-end" />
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
              <span className="relative flex size-4 items-center justify-center">
                <List
                  weight="bold"
                  className={cn(
                    "absolute size-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    menuOpen ? "scale-75 rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100",
                  )}
                />
                <X
                  weight="bold"
                  className={cn(
                    "absolute size-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    menuOpen ? "scale-100 rotate-0 opacity-100" : "scale-75 -rotate-90 opacity-0",
                  )}
                />
              </span>
            </Button>
          </div>
        </nav>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-30 flex flex-col bg-background/95 px-6 pt-24 pb-8 backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-6">
            {NAV_LINKS.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                style={{ transitionDelay: `${Math.min(idx * 60, 400)}ms` }}
                className="translate-y-0 text-2xl font-semibold text-foreground opacity-100 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                {item.label}
              </a>
            ))}
            <Link to={isAuthenticated ? "/dashboard" : "/login"} onClick={() => setMenuOpen(false)}>
              <Button className="mt-4 w-full py-2 font-semibold">
                {isAuthenticated ? "Open dashboard" : "Start tracking free"}
                <ArrowRight weight="bold" data-icon="inline-end" />
              </Button>
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
