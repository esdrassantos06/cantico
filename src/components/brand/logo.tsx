import { cn } from "@/lib/utils";

interface LogoMarkProps {
  size?: number;
  className?: string;
  mono?: boolean;
}

export function LogoMark({
  size = 32,
  className,
  mono = false,
}: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      <g fill="none" strokeLinecap="round">
        <path
          d="M50 18A23 23 0 1 0 50 46"
          strokeWidth="5.5"
          stroke="currentColor"
          className={mono ? "text-current" : "text-foreground"}
        />
        <path
          d="M23 27v10M31.5 21v22M40 26v12"
          strokeWidth="4"
          stroke="currentColor"
          className={mono ? "text-current" : "text-primary"}
        />
      </g>
    </svg>
  );
}

interface LogoProps {
  variant?: "full" | "mark";
  tone?: "brand" | "mono" | "inverse";
  size?: number;
  className?: string;
  wordmarkClassName?: string;
}

export function Logo({
  variant = "full",
  tone = "brand",
  size = 30,
  className,
  wordmarkClassName,
}: LogoProps) {
  return (
    <span
      className={cn("inline-flex select-none items-center gap-2.5", className)}
    >
      <LogoMark size={size} mono={tone !== "brand"} />
      {variant === "full" ? (
        <span
          className={cn(
            "font-semibold leading-none tracking-[-0.03em]",
            tone === "brand" && "text-foreground",
            wordmarkClassName ?? "text-lg",
          )}
        >
          Cântico
        </span>
      ) : null}
    </span>
  );
}
