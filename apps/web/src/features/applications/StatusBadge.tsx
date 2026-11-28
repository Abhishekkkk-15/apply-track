import { Badge } from "@/components/ui/badge";

const STATUS_STYLES: Record<string, string> = {
  interested: "bg-slate-100 text-slate-700",
  saved: "bg-slate-100 text-slate-700",
  applied: "bg-blue-100 text-blue-800",
  assessment: "bg-amber-100 text-amber-800",
  interview: "bg-purple-100 text-purple-800",
  offer: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  withdrawn: "bg-slate-200 text-slate-700",
  no_response: "bg-slate-200 text-slate-600",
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
  const cls = STATUS_STYLES[status] ?? "bg-slate-100 text-slate-700";
  return <Badge className={cls}>{status.replace("_", " ")}</Badge>;
}
