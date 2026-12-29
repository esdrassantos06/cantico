import type { ReactNode } from "react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { PageTransition } from "@/components/motion/page-transition";

interface AuthShellProps {
  children: ReactNode;
}

export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="min-h-dvh min-w-0 max-w-full bg-background text-foreground lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <section className="page-enter relative hidden overflow-hidden border-r border-border bg-sidebar p-10 lg:flex lg:flex-col lg:justify-between xl:p-14">
        <Logo size={34} wordmarkClassName="text-xl" />
        <div className="relative z-10 max-w-md space-y-4">
          <p className="text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-balance xl:text-4xl">
            Repertório, escalas e tons no mesmo lugar.
          </p>
          <p className="text-sm leading-relaxed text-foreground/80">
            O Cântico ajuda a equipa de louvor a preparar cada culto com
            clareza: setlists com versões e tons, escalas confirmadas e
            lembretes no telemóvel.
          </p>
        </div>
        <div
          className="pointer-events-none absolute -right-16 -bottom-20 text-primary opacity-[0.08]"
          aria-hidden="true"
        >
          <LogoMark size={360} mono />
        </div>
        <p className="relative z-10 text-xs text-foreground/80">
          Acesso apenas por convite enviado por um administrador.
        </p>
      </section>

      <section className="flex min-h-dvh flex-col px-5 py-7 sm:px-8">
        <div className="mb-10 flex items-center justify-between lg:hidden">
          <Logo size={30} />
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm space-y-7">
            <PageTransition>{children}</PageTransition>
          </div>
        </div>
      </section>
    </main>
  );
}
