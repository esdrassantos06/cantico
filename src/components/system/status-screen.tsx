import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

interface StatusScreenProps {
  mark: ReactNode;
  title: string;
  description: string;
  actions: ReactNode;
  reference?: string;
  standalone?: boolean;
}

export function StatusScreen({
  mark,
  title,
  description,
  actions,
  reference,
  standalone = false,
}: StatusScreenProps) {
  const brand = <Logo size={30} wordmarkClassName="text-lg" />;

  return (
    <main className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between px-5 sm:px-8">
        {standalone ? (
          // eslint-disable-next-line @next/next/no-html-link-for-pages -- full navigation when the root layout cannot render
          <a
            href="/"
            className="rounded-lg py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {brand}
          </a>
        ) : (
          <Link
            href="/"
            className="rounded-lg py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {brand}
          </Link>
        )}
        <ThemeToggle />
      </header>

      <div className="flex flex-1 items-center px-5 pt-4 pb-20 sm:px-8">
        <div className="page-enter mx-auto w-full max-w-md">
          <div role="alert">
            <div className="mb-7">{mark}</div>
            <h1 className="text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-foreground/80">
              {description}
            </p>
            {reference ? (
              <p className="mt-4 font-mono text-[11px] text-muted-foreground">
                Referência{" "}
                <span className="break-all text-foreground/80">
                  {reference}
                </span>
              </p>
            ) : null}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-2.5">
            {actions}
          </div>
        </div>
      </div>
    </main>
  );
}

export function StatusCode({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="block font-mono text-6xl leading-none font-semibold tracking-[-0.04em] text-primary tabular-nums sm:text-7xl"
    >
      {children}
    </span>
  );
}
