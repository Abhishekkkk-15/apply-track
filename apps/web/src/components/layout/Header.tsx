import { Link } from "react-router-dom";
import { LogOut, Menu, Plus } from "lucide-react";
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

  const gmailConnected = integrations?.some((i) => i.provider === "gmail" && i.status === "connected");
  const sheetsConnected = integrations?.some(
    (i) => i.provider === "google_sheets" && i.status === "connected",
  );

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border/70 bg-background/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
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
