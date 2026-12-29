import type { ReactNode } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";
import { PageTransition } from "@/components/motion/page-transition";
import { logoInvertClass, type LogoInvertTheme } from "@/lib/brand/logo-invert";
import { cn } from "@/lib/utils";

export function PublicShell({
  children,
  brandName,
  brandLogoSmallUrl,
  brandLogoLargeUrl,
  brandLogoSmallInvertTheme = "none",
  brandLogoLargeInvertTheme = "none",
  brandHideName = false,
}: {
  children: ReactNode;
  brandName?: string;
  brandLogoSmallUrl?: string | null;
  brandLogoLargeUrl?: string | null;
  brandLogoSmallInvertTheme?: LogoInvertTheme;
  brandLogoLargeInvertTheme?: LogoInvertTheme;
  brandHideName?: boolean;
}) {
  const name = brandName?.trim() || "Cântico";
  const smallLogo = brandLogoSmallUrl ?? brandLogoLargeUrl ?? null;
  const largeLogo = brandLogoLargeUrl ?? brandLogoSmallUrl ?? null;
  return (
    <div className="flex min-h-dvh min-w-0 max-w-full flex-col overflow-x-clip bg-background text-foreground">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-background"
      >
        Saltar para o conteúdo
      </a>
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-5 sm:px-8">
          <Link
            href="/"
            prefetch
            aria-label={`${name}, página inicial`}
            className="flex min-w-0 items-center gap-2 rounded-lg py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {smallLogo && largeLogo ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={smallLogo}
                  alt=""
                  className={cn(
                    "hidden h-7 w-auto max-w-28 object-contain md:block",
                    logoInvertClass(brandLogoSmallInvertTheme),
                  )}
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={largeLogo}
                  alt=""
                  className={cn(
                    "h-10 w-auto max-w-32 object-contain sm:max-w-48 md:hidden",
                    logoInvertClass(brandLogoLargeInvertTheme),
                  )}
                />
              </>
            ) : (
              <LogoMark size={28} />
            )}
            {brandHideName ? null : (
              <span className="min-w-0 truncate text-base font-semibold leading-none tracking-[-0.03em]">
                {name}
              </span>
            )}
          </Link>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground">
            <span
              className="size-1.5 rounded-full bg-primary"
              aria-hidden="true"
            />
            Somente leitura
          </span>
        </div>
      </header>

      <main
        id="conteudo"
        className="mx-auto w-full min-w-0 max-w-3xl flex-1 px-5 py-7 sm:px-8 sm:py-10"
      >
        <PageTransition>{children}</PageTransition>
      </main>

      <footer className="mx-auto w-full max-w-3xl px-5 pb-10 sm:px-8">
        <p className="border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
          Página pública de {name}, apenas para consulta durante a preparação e
          o culto.
        </p>
      </footer>
    </div>
  );
}
