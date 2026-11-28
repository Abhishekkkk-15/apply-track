import { NavLink } from "react-router-dom";
import {
  Activity,
  Bookmark,
  Briefcase,
  Building2,
  LayoutDashboard,
  MailCheck,
  Plug,
  Settings,
} from "lucide-react";
import { useOverviewAnalytics } from "@/features/applications/api";
import { useReviewEmails } from "@/features/email-review/api";
import { useJobs } from "@/features/jobs/api";
import { cn } from "@/lib/utils";

const WORKSPACE_NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true, countKey: null },
  { to: "/applications", label: "Applications", icon: Briefcase, end: false, countKey: "apps" as const },
  { to: "/jobs", label: "Saved Jobs", icon: Bookmark, end: false, countKey: "jobs" as const },
  { to: "/companies", label: "Companies", icon: Building2, end: false, countKey: null },
  { to: "/email-review", label: "Email Review", icon: MailCheck, end: false, countKey: "emails" as const },
];

const SYSTEM_NAV = [
  { to: "/integrations", label: "Integrations", icon: Plug, end: false },
  { to: "/settings", label: "Settings", icon: Settings, end: false },
];

export function BrandMark() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex size-7 items-center justify-center rounded bg-primary text-primary-foreground">
        <Activity className="size-4" />
      </div>
      <span className="text-[15px] font-semibold tracking-tight text-sidebar-foreground">
        ApplyTrack
      </span>
    </div>
  );
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { data: overview } = useOverviewAnalytics();
  const { data: savedJobs } = useJobs("", 1, true);
  const { data: reviewEmails } = useReviewEmails();

  const counts = {
    apps: overview?.total_applications,
    jobs: savedJobs?.total,
    emails: reviewEmails?.length,
  };

  return (
    <nav className="flex flex-1 flex-col gap-5 px-2.5 py-3">
      <div className="flex flex-col gap-0.5">
        <span className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Workspace
        </span>
        {WORKSPACE_NAV.map(({ to, label, icon: Icon, end, countKey }) => {
          const count = countKey ? counts[countKey] : undefined;
          return (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "flex items-center justify-between rounded px-2.5 py-2 text-[13px] transition-colors",
                  isActive
                    ? "bg-primary font-medium text-primary-foreground"
                    : "text-muted-foreground hover:bg-surface-low hover:text-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-2.5">
                    <Icon className="size-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {typeof count === "number" && count > 0 && (
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 font-mono text-[11px] leading-none tabular-nums",
                        countKey === "emails" && !isActive
                          ? "bg-stitch-red-bg font-medium text-stitch-red"
                          : isActive
                            ? "bg-primary-foreground/15 text-primary-foreground"
                            : "bg-surface-high text-muted-foreground",
                      )}
                    >
                      {count}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="px-2.5 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          System
        </span>
        {SYSTEM_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-2.5 rounded px-2.5 py-2 text-[13px] transition-colors",
                isActive
                  ? "bg-primary font-medium text-primary-foreground"
                  : "text-muted-foreground hover:bg-surface-low hover:text-foreground",
              )
            }
          >
            <Icon className="size-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 border-r border-sidebar-border bg-sidebar md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-hidden">
      <div className="flex h-14 shrink-0 items-center border-b border-sidebar-border px-4">
        <BrandMark />
      </div>
      <SidebarNav />
    </aside>
  );
}
