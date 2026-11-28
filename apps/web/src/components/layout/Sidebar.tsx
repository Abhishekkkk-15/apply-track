import { NavLink } from "react-router-dom";
import {
  Bookmark,
  Briefcase,
  Building2,
  Layers,
  LayoutDashboard,
  MailCheck,
  Plug,
  Settings,
} from "lucide-react";
import { useCurrentUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/applications", label: "Applications", icon: Briefcase },
  { to: "/jobs", label: "Saved Jobs", icon: Bookmark },
  { to: "/companies", label: "Companies", icon: Building2 },
  { to: "/email-review", label: "Email Review", icon: MailCheck },
  { to: "/integrations", label: "Integrations", icon: Plug },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-1 p-3">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
              isActive
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-2xs ring-1 ring-primary/20"
                : "text-muted-foreground hover:bg-muted/70 hover:text-sidebar-foreground",
            )
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span className="absolute left-0 top-1/2 h-4 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-primary to-chart-2" />
              )}
              <Icon
                className={cn(
                  "size-4 shrink-0 transition-transform duration-150 group-hover:scale-105",
                  isActive && "text-primary",
                )}
              />
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-chart-2 text-white shadow-sm shadow-primary/25">
        <Layers className="size-4" />
      </div>
      <div className="flex flex-col">
        <span className="text-sm font-semibold tracking-tight text-sidebar-foreground">
          ApplyTrack
        </span>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { data: user } = useCurrentUser();

  return (
    <aside className="hidden w-60 shrink-0 border-r border-sidebar-border bg-sidebar md:flex md:flex-col">
      <div className="flex h-14 items-center border-b border-sidebar-border px-4">
        <BrandMark />
      </div>
      <SidebarNav />
      {user && (
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-2.5 rounded-lg bg-muted/50 px-2.5 py-2">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-chart-2/20 text-xs font-semibold text-primary">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-foreground">{user.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
