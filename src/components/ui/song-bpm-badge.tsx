import { formatBpm } from "@/lib/repertoire/policy";
import { cn } from "@/lib/utils";

interface SongBpmBadgeProps {
  bpm: number | null;
  className?: string;
}

export function SongBpmBadge({ bpm, className }: SongBpmBadgeProps) {
  return (
    <span
      data-song-bpm={bpm ?? "none"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-accent px-2.5 py-1 font-mono text-xs font-semibold text-accent-foreground tabular-nums",
        className,
      )}
    >
      {formatBpm(bpm) ?? "-"}
    </span>
  );
}
