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
          <div key={col} className="rounded-lg border border-slate-200 bg-slate-100/70 p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase text-slate-600">
              <span>{col.replace("_", " ")}</span>
              <span>{colItems.length}</span>
            </div>
            <div className="space-y-2">
              {colItems.map((item) => (
                <Card key={item.id} className="p-3">
                  <Link
                    to={`/applications/${item.id}`}
                    className="block text-sm font-medium text-slate-900 hover:underline"
                  >
                    {item.job.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.company?.name ?? "Unknown"}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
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
