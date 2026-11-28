import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import type { ApplicationListItem } from "./api";

const KANBAN_COLUMNS = ["saved", "applied", "assessment", "interview", "offer", "rejected"];

export function ApplicationsKanban({ items }: { items: ApplicationListItem[] }) {
  return (
    <div className="grid gap-4 overflow-x-auto md:grid-cols-3 lg:grid-cols-6">
      {KANBAN_COLUMNS.map((col) => {
        const colItems = items.filter((i) => i.status === col);
        return (
          <div key={col} className="rounded-xl border border-border bg-muted/40 p-3">
            <div className="mb-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span>{col.replace("_", " ")}</span>
              <span className="rounded bg-background px-1.5 py-0.5 tabular-nums text-foreground">
                {colItems.length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {colItems.map((item) => (
                <Card key={item.id} className="p-3 transition-colors hover:border-primary/40">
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
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
