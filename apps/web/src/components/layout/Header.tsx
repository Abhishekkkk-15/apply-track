import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, Menu, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIntegrations } from "@/features/integrations/api";
import { useCurrentUser, useLogout } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface HeaderProps {
  onOpenMobileNav: () => void;
  onAddApplication: () => void;
}

export function Header({ onOpenMobileNav, onAddApplication }: HeaderProps) {
  const { data: user } = useCurrentUser();
  const { data: integrations } = useIntegrations();
  const logout = useLogout();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const gmailConnected = integrations?.some((i) => i.provider === "gmail" && i.status === "connected");
  const sheetsConnected = integrations?.some(
    (i) => i.provider === "google_sheets" && i.status === "connected",
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/applications?search=${encodeURIComponent(trimmed)}` : "/applications");
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border/70 bg-background/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="md:hidden"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
        >
          <Menu />
        </Button>

        <form
          onSubmit={handleSearchSubmit}
          className="flex w-full max-w-md items-center gap-2 rounded border border-input/70 bg-background px-2.5 py-1.5 text-muted-foreground focus-within:border-primary"
        >
          <Search className="size-3.5 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search companies or roles..."
            className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
          />
          <kbd className="hidden rounded border border-border bg-surface-high px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
            ⌘K
          </kbd>
        </form>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="hidden items-center gap-1.5 border-r border-border/60 pr-2.5 lg:flex">
          <Link
            to="/integrations"
            className="flex items-center gap-1.5 rounded border border-border/50 bg-surface-container px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:bg-surface-high"
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                gmailConnected ? "bg-stitch-emerald-dot" : "bg-muted-foreground/50",
              )}
            />
            <span>Gmail</span>
          </Link>
          <Link
            to="/integrations"
            className="flex items-center gap-1.5 rounded border border-border/50 bg-surface-container px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:bg-surface-high"
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                sheetsConnected ? "bg-stitch-emerald-dot" : "bg-muted-foreground/50",
              )}
            />
            <span>Sheets</span>
          </Link>
        </div>

        <Button size="sm" onClick={onAddApplication} className="h-8 gap-1.5 rounded px-3 text-xs">
          <Plus className="size-3.5" />
          <span className="hidden sm:inline">Add Application</span>
        </Button>

        <ThemeToggle />

        {user && (
          <div className="flex items-center gap-1.5 border-l border-border/70 pl-2.5">
            <div
              title={`${user.name} (${user.email})`}
              className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
            >
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="size-3.5" />
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
