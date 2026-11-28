import { LogOut } from "lucide-react";
import { useCurrentUser, useLogout } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export function Header({ title }: { title: string }) {
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  return (
    <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-6">
      <h1 className="text-base font-semibold text-slate-900">{title}</h1>
      {user && (
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-slate-600 sm:inline">{user.email}</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>
      )}
    </header>
  );
}
