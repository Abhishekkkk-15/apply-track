import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Card } from "@/components/ui/card";
import { cn, formatDate } from "@/lib/utils";
import type { ApplicationListItem } from "./api";

const KANBAN_COLUMNS: Array<{ id: string; accent: string }> = [
  { id: "saved", accent: "border-t-slate-400" },
  { id: "applied", accent: "border-t-sky-500" },
  { id: "assessment", accent: "border-t-amber-500" },
  { id: "interview", accent: "border-t-violet-500" },
  { id: "offer", accent: "border-t-emerald-500" },
  { id: "rejected", accent: "border-t-rose-500" },
];

export function ApplicationsKanban({ items }: { items: ApplicationListItem[] }) {
  return (
    <div className="grid gap-4 overflow-x-auto md:grid-cols-3 lg:grid-cols-6">
      {KANBAN_COLUMNS.map(({ id: col, accent }) => {
        const colItems = items.filter((i) => i.status === col);
        return (
          <div
            key={col}
            className={cn(
              "rounded-xl border border-t-2 border-border bg-muted/40 p-3",
              accent,
            )}
          >
            <div className="mb-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span>{col.replace("_", " ")}</span>
              <span className="rounded-md bg-background px-1.5 py-0.5 tabular-nums text-foreground">
                {colItems.length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {colItems.map((item) => (
                <motion.div key={item.id} whileHover={{ y: -2 }} transition={{ duration: 0.15 }}>
                  <Card className="p-3 transition-colors hover:border-primary/40 hover:shadow-sm">
                    <Link
                      to={`/applications/${item.id}`}
                      className="block text-sm font-medium text-foreground hover:text-primary hover:underline"
                    >
                      {item.job.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.company?.name ?? "Unknown"}
                    </p>
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      {formatDate(item.last_activity_at)}
                    </p>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
