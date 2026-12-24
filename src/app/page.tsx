import Link from "next/link";
import { ChevronRight, ExternalLink } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";

const NEXT_SETLIST = [
  {
    pos: "1",
    title: "A Casa É Sua",
    version: "Casa Worship",
    key: "G",
    source: "Oficial",
  },
  {
    pos: "2",
    title: "Bondade de Deus",
    version: "Isaías Saad",
    key: "Ab",
    source: "Oficial",
  },
  {
    pos: "3",
    title: "Ruja o Leão",
    version: "Fhop Music",
    key: "F#",
    source: "Externa",
  },
  {
    pos: "Of",
    title: "Tudo Entregarei",
    version: "Arranjo Local",
    key: "D",
    source: "Oficial",
  },
] as const;

const UPCOMING_EVENTS = [
  {
    id: "ev-2",
    name: "Culto de Quarta — Oração",
    date: "27/12",
    time: "20:00",
    role: null,
  },
  {
    id: "ev-3",
    name: "Culto da Virada",
    date: "31/12",
    time: "22:00",
    role: "Teclado",
  },
] as const;

export default function HomePage() {
  return (
    <AppShell>
      <div className="space-y-8">
        <section
          aria-label="Próxima escala confirmada"
          className="pb-6 border-b border-border space-y-2"
        >
          <p className="text-xs font-medium text-primary">
            Escalado · Violão &amp; Ministro
          </p>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-[-0.03em] leading-tight text-balance">
            Culto de Domingo — Manhã
          </h1>
          <p className="text-sm text-muted-foreground font-mono tabular-nums">
            Dom, 28 Dez · 10:00 · Resp. Mariana Costa
          </p>
        </section>

        <section aria-label="Setlist da próxima escala" className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-muted-foreground">
              Setlist
            </h2>
            <Link
              href="/eventos"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline py-2"
            >
              Abrir evento
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="divide-y divide-border">
            {NEXT_SETLIST.map((song) => (
              <div
                key={`${song.pos}-${song.title}`}
                className="flex items-center justify-between gap-3 py-3.5 min-h-14"
              >
                <div className="flex items-baseline gap-3.5 min-w-0">
                  <span className="font-mono text-xs text-muted-foreground w-5 shrink-0 tabular-nums">
                    {song.pos}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium truncate">
                      {song.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {song.version}
                      {song.source === "Externa" ? " · Externa" : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center justify-center rounded-full bg-secondary px-2.5 py-1 text-xs font-mono font-semibold tabular-nums">
                    {song.key}
                  </span>
                  <button
                    type="button"
                    aria-label={`Ouvir ${song.title}`}
                    className="inline-flex items-center justify-center size-10 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                  >
                    <ExternalLink className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Próximos eventos" className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Próximos eventos
          </h2>
          <div className="divide-y divide-border">
            {UPCOMING_EVENTS.map((ev) => (
              <Link
                key={ev.id}
                href="/eventos"
                className="flex items-center justify-between gap-3 py-3.5 min-h-12 hover:opacity-80 transition-opacity"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{ev.name}</p>
                  <p className="text-xs text-muted-foreground font-mono tabular-nums mt-0.5">
                    {ev.date} · {ev.time}
                  </p>
                </div>
                {ev.role ? (
                  <span className="text-xs font-medium text-primary shrink-0">
                    {ev.role}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground shrink-0">
                    Publicado
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>

        <section
          aria-label="Lembretes no celular"
          className="rounded-xl bg-secondary p-4 flex items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium">Lembretes no celular</p>
            <p className="text-xs text-muted-foreground truncate mt-0.5">
              Instale o app e ative avisos 24h antes da escala.
            </p>
          </div>
          <Link
            href="/notificacoes"
            className="text-xs font-semibold text-primary hover:underline shrink-0 py-2 px-1"
          >
            Ativar
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
