import { cn } from "@/lib/utils";

interface BadgeProps {
  className?: string;
}

export function MinisterBadge({ className }: BadgeProps) {
  return (
    <span
      data-role-badge="minister"
      className={cn(
        "inline-flex shrink-0 items-center rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground",
        className,
      )}
    >
      Ministro
    </span>
  );
}

interface EscaladoBadgeProps extends BadgeProps {
  assignment: string;
}

export function EscaladoBadge({ assignment, className }: EscaladoBadgeProps) {
  return (
    <span
      data-role-badge="escalado"
      title={`Escalado · ${assignment}`}
      className={cn(
        "inline-flex max-w-48 min-w-0 shrink-0 items-center rounded-full border-2 border-primary bg-background px-2.5 py-0.5 text-xs font-semibold text-primary",
        className,
      )}
    >
      <span className="truncate">Escalado · {assignment}</span>
    </span>
  );
}
