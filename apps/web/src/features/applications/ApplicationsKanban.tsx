import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Card } from "@/components/ui/card";
import { cn, formatDate } from "@/lib/utils";
import type { ApplicationListItem } from "./api";

const KANBAN_COLUMNS: Array<{ id: string; accent: string }> = [
  { id: "saved", accent: "border-t-muted-foreground/50" },
  { id: "applied", accent: "border-t-foreground" },
  { id: "assessment", accent: "border-t-stitch-blue" },
  { id: "interview", accent: "border-t-stitch-blue" },
  { id: "offer", accent: "border-t-stitch-emerald-dot" },
  { id: "rejected", accent: "border-t-destructive" },
];

export function ApplicationsKanban({ items }: { items: ApplicationListItem[] }) {
  return (
    <div className="grid gap-3.5 overflow-x-auto md:grid-cols-3 lg:grid-cols-6">
      {KANBAN_COLUMNS.map(({ id: col, accent }) => {
        const colItems = items.filter((i) => i.status === col);
        return (
          <div
            key={col}
            className={cn(
              "rounded border border-t-2 border-border/80 bg-surface-subtle p-3",
              accent,
            )}
          >
            <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span>{col.replace("_", " ")}</span>
              <span className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-foreground">
                {colItems.length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {colItems.length === 0 ? (
                <div className="rounded border border-dashed border-border/70 py-6 text-center text-[11px] text-muted-foreground">
                  Empty
                </div>
              ) : (
                colItems.map((item) => (
                  <motion.div key={item.id} whileHover={{ y: -2 }} transition={{ duration: 0.15 }}>
                    <Card className="border-border/70 p-3 shadow-none transition-colors hover:border-foreground/30">
                      <Link
                        to={`/applications/${item.id}`}
                        className="block text-xs font-semibold text-foreground hover:text-stitch-blue hover:underline"
                      >
                        {item.job.title}
                      </Link>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {item.company?.name ?? "Unknown"}
                      </p>
                      <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                        {formatDate(item.last_activity_at)}
                      </p>
                    </Card>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
