import { Copy, GripVertical, Plus, Share2 } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";

const SETLIST_ITEMS = [
  { pos: 1, title: "A Casa É Sua", version: "Casa Worship", key: "G", source: "Oficial" },
  { pos: 2, title: "Bondade de Deus", version: "Isaías Saad", key: "Ab", source: "Oficial" },
  { pos: 3, title: "Ruja o Leão", version: "Fhop Music", key: "F#", source: "Externa" },
] as const;

const SPECIAL_CATEGORIES = [
  { category: "Oferta", title: "Tudo Entregarei", version: "Arranjo Local", key: "D", source: "Oficial" },
  { category: "Ceia", title: "Nenhuma música", version: "Slot disponível", key: "—", source: "" },
  { category: "Pós Palavra", title: "Me Atraiu", version: "Gabriela Rocha", key: "C", source: "Externa" },
] as const;

const ASSIGNED_TEAM = [
  { name: "Ana Paula", role: "Violão & Ministro" },
  { name: "Lucas Ferreira", role: "Bateria" },
  { name: "Mariana Costa", role: "Teclado" },
  { name: "Pedro Silva", role: "Baixo" },
] as const;

export default function EventsPage() {
  return (
    <AppShell>
      <div className="space-y-8">
        <div className="pb-5 border-b border-border space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-primary">Publicado</p>
            <h1 className="text-2xl font-semibold tracking-[-0.03em]">
              Culto de Domingo — Manhã
            </h1>
            <p className="text-sm text-muted-foreground font-mono tabular-nums">
              28/12/2026 · 10:00 · Resp. Mariana Costa
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 text-xs font-medium min-h-11 hover:opacity-80 transition-opacity"
            >
              <Copy className="size-3.5" aria-hidden="true" />
              Duplicar sem data
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-full bg-foreground text-background px-3.5 text-xs font-medium min-h-11 hover:opacity-90 transition-opacity"
            >
              <Share2 className="size-3.5" aria-hidden="true" />
              Link público
            </button>
          </div>
        </div>

        <section aria-label="Equipe escalada" className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">
            Equipe e atribuições
          </h2>
          <div className="flex flex-wrap gap-2">
            {ASSIGNED_TEAM.map((member) => (
              <span
                key={member.name}
                className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs"
              >
                <span className="font-medium">{member.name}</span>
                <span className="text-muted-foreground">· {member.role}</span>
              </span>
            ))}
          </div>
        </section>

        <section aria-label="Setlist numerado" className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Setlist numerado (3/10)
            </h2>
            <span className="text-xs font-mono text-muted-foreground tabular-nums">
              Externas (Num + Oferta): 1/1
            </span>
          </div>

          <div className="divide-y divide-border">
            {SETLIST_ITEMS.map((item) => (
              <div
                key={item.pos}
                className="flex items-center justify-between gap-3 py-3.5 min-h-14"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GripVertical
                    className="size-4 text-muted-foreground shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs text-muted-foreground w-4 tabular-nums">
                    {item.pos}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium truncate">
                      {item.title}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {item.version} · {item.source}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-mono font-semibold tabular-nums shrink-0">
                  {item.key}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-border py-3 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors min-h-11 mt-2"
          >
            <Plus className="size-4" aria-hidden="true" />
            Adicionar música (Oficial, Externa ou Nova Externa)
          </button>
        </section>

        <section aria-label="Categorias especiais" className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Categorias especiais
          </h2>
          <div className="divide-y divide-border">
            {SPECIAL_CATEGORIES.map((slot) => (
              <div
                key={slot.category}
                className="flex items-center justify-between gap-3 py-3.5 min-h-14"
              >
                <div className="flex items-baseline gap-3.5 min-w-0">
                  <span className="text-xs font-medium text-primary w-20 shrink-0">
                    {slot.category}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{slot.title}</p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {slot.version}
                      {slot.source ? ` · ${slot.source}` : ""}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-mono font-semibold tabular-nums shrink-0">
                  {slot.key}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
