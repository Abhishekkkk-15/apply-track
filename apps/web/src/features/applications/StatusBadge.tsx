import { Badge } from "@/components/ui/badge";

const STATUS_STYLES: Record<string, string> = {
  interested: "bg-muted text-muted-foreground",
  saved: "bg-muted text-muted-foreground",
  applied: "bg-blue-500/12 text-blue-700 dark:text-blue-300",
  assessment: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  interview: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
  offer: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  rejected: "bg-red-500/12 text-red-700 dark:text-red-300",
  withdrawn: "bg-muted text-muted-foreground",
  no_response: "bg-muted text-muted-foreground",
};

export const APPLICATION_STATUSES = [
  "interested",
  "saved",
  "applied",
  "assessment",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
  "no_response",
] as const;

export function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_STYLES[status] ?? "bg-muted text-muted-foreground";
  return <Badge className={cls}>{status.replace("_", " ")}</Badge>;
}
