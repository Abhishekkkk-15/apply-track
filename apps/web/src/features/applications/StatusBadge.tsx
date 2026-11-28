import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, { pill: string; dot: string }> = {
  interested: {
    pill: "border-transparent bg-surface-container text-muted-foreground",
    dot: "bg-muted-foreground/60",
  },
  saved: {
    pill: "border-transparent bg-surface-low text-muted-foreground",
    dot: "bg-muted-foreground/70",
  },
  applied: {
    pill: "border-transparent bg-surface-container text-foreground",
    dot: "bg-muted-foreground",
  },
  assessment: {
    pill: "border-transparent bg-stitch-blue-bg/70 text-stitch-blue",
    dot: "bg-stitch-blue",
  },
  interview: {
    pill: "border-transparent bg-stitch-blue-bg text-stitch-blue",
    dot: "bg-stitch-blue",
  },
  offer: {
    pill: "border-transparent bg-stitch-emerald-bg text-stitch-emerald",
    dot: "bg-stitch-emerald",
  },
  rejected: {
    pill: "border-transparent bg-stitch-red-bg text-stitch-red",
    dot: "bg-stitch-red",
  },
  withdrawn: {
    pill: "border-transparent bg-surface-low text-muted-foreground",
    dot: "bg-muted-foreground/60",
  },
  no_response: {
    pill: "border-transparent bg-surface-low text-muted-foreground",
    dot: "bg-muted-foreground/60",
  },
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

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.saved;
  return (
    <Badge
      variant="secondary"
      className={cn(
        "gap-1.5 rounded px-2 py-0.5 text-[11px] font-medium capitalize",
        style.pill,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", style.dot)} />
      {status.replace("_", " ")}
    </Badge>
  );
}
