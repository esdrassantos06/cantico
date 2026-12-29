"use client";

import { useEffect } from "react";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { RotateCw, TriangleAlert } from "lucide-react";
import { ThemeProvider } from "@/components/theme-provider";
import { StatusScreen } from "@/components/system/status-screen";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          enableColorScheme={false}
          disableTransitionOnChange
        >
          <StatusScreen
            standalone
            mark={
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <TriangleAlert className="size-5" aria-hidden="true" />
              </span>
            }
            title="Não foi possível abrir a aplicação"
            description="A interface não conseguiu iniciar. Tente novamente; se o erro continuar, recarregue a página ou volte mais tarde."
            reference={error.digest}
            actions={
              <>
                <button
                  type="button"
                  onClick={reset}
                  className="btn btn-primary"
                >
                  <RotateCw className="size-4" aria-hidden="true" />
                  Tentar novamente
                </button>
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full navigation when the root layout cannot render */}
                <a href="/" className="btn btn-outline">
                  Ir para o início
                </a>
              </>
            }
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
