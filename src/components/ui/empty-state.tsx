import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  titleAs?: "p" | "h1" | "h2" | "h3";
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  titleAs = "p",
}: EmptyStateProps) {
  const TitleTag = titleAs;
  return (
    <div
      className={cn(
        "motion-rise flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 px-6 py-10 text-center",
        className,
      )}
    >
      {Icon ? (
        <span className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-secondary text-muted-foreground">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      ) : null}
      <TitleTag
        className={
          titleAs === "p"
            ? "text-sm font-medium text-foreground"
            : "text-2xl font-semibold tracking-[-0.03em] text-foreground"
        }
      >
        {title}
      </TitleTag>
      {description ? (
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
