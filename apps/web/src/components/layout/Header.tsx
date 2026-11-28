import { LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCurrentUser, useLogout } from "@/lib/auth";
import { ThemeToggle } from "@/lib/theme";

interface HeaderProps {
  title: string;
  onOpenMobileNav: () => void;
}

export function Header({ title, onOpenMobileNav }: HeaderProps) {
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-2.5">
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
        <h1 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        {user && (
          <>
            <span className="hidden rounded-md border border-border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground sm:inline">
              {user.email}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
            >
              <LogOut data-icon="inline-start" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
