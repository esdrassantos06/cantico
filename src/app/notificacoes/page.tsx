"use client";

import { useState } from "react";
import { Bell, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { cn } from "@/lib/utils";

type PlatformDemo = "android" | "ios" | "desktop";

const STEPS_BY_PLATFORM: Record<PlatformDemo, readonly string[]> = {
  android: [
    "Abrir o site no Google Chrome ou Samsung Internet.",
    "Tocar no menu dos três pontos e escolher Instalar aplicativo.",
    "Abrir o aplicativo pelo ícone criado no celular e entrar na sua conta.",
    "Tocar em Ativar notificações abaixo e confirmar a permissão.",
  ],
  ios: [
    "Abrir o endereço no Safari (favoritos não ativam Web Push).",
    "Tocar em Compartilhar e escolher Adicionar à Tela de Início.",
    "Manter ativado Abrir como aplicativo web (iOS 16.4+) e tocar em Adicionar.",
    "Abrir o app pelo novo ícone e só então tocar em Ativar notificações.",
  ],
  desktop: [
    "Você pode usar todos os recursos normalmente pelo navegador.",
    "Para receber lembretes em qualquer lugar, recomendamos instalar no celular.",
    "Se desejar, ative notificações diretamente neste navegador.",
  ],
};

export default function NotificationsPage() {
  const [platform, setPlatform] = useState<PlatformDemo>("ios");

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="pb-4 border-b border-border space-y-1">
          <h1 className="text-2xl font-semibold tracking-[-0.03em]">
            Instalar aplicativo e ativar notificações
          </h1>
          <p className="text-sm text-muted-foreground">
            Detecção automática de dispositivo e navegador.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Simular plataforma"
          className="inline-flex rounded-full bg-secondary p-1 h-11"
        >
          {(
            [
              { id: "ios", label: "iPhone (Safari)" },
              { id: "android", label: "Android" },
              { id: "desktop", label: "Desktop" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={platform === tab.id}
              onClick={() => setPlatform(tab.id)}
              className={cn(
                "px-3.5 rounded-full text-xs font-medium transition-colors",
                platform === tab.id
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <section aria-label="Tutorial passo a passo" className="space-y-4">
          <ol className="divide-y divide-border">
            {STEPS_BY_PLATFORM[platform].map((step, index) => (
              <li key={step} className="flex items-baseline gap-3.5 py-3.5 text-sm">
                <span className="font-mono text-xs font-semibold text-primary w-4 shrink-0 tabular-nums">
                  {index + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>

          <button
            type="button"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity"
          >
            <Bell className="size-4" aria-hidden="true" />
            Ativar notificações neste dispositivo
          </button>
        </section>

        <section aria-label="Dispositivos inscritos" className="space-y-2 pt-2 border-t border-border">
          <h2 className="text-sm font-medium text-muted-foreground">
            Dispositivos inscritos
          </h2>
          <div className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">
                iPhone de Ana · PWA Instalada
              </p>
              <p className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5">
                Ativo · Último uso: hoje
              </p>
            </div>
            <button
              type="button"
              aria-label="Remover inscrição deste dispositivo"
              className="inline-flex items-center justify-center size-11 rounded-full text-destructive hover:bg-destructive/10 transition-colors shrink-0"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
