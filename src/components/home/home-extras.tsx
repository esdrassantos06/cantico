import Link from "next/link";
import {
  CalendarClock,
  ChevronRight,
  ExternalLink,
  HandCoins,
  Megaphone,
  Music2,
  Plus,
} from "lucide-react";
import { HomeNoticeForm } from "@/components/home/home-notice-form";
import { SongSuggestionForm } from "@/components/home/song-suggestion-form";
import {
  ClearSuggestionsButton,
  DeleteSuggestionButton,
} from "@/components/home/suggestion-admin-actions";
import {
  getHomeCommunityData,
  getOnlineOrganizationMembers,
} from "@/lib/home/queries";
import {
  formatRehearsalDate,
  formatRehearsalWhen,
} from "@/lib/rehearsals/policy";

function formatSuggestionDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function suggestionCountLabel(total: number): string {
  return `${total} ${total === 1 ? "sugestão" : "sugestões"}`;
}

function suggestionSongHref(item: {
  id: string;
  title: string;
  artist: string | null;
  link: string | null;
}): string {
  const params = new URLSearchParams({
    from: "sugestao",
    suggestionId: item.id,
  });
  params.set("title", item.title);
  if (item.artist) params.set("artist", item.artist);
  if (item.link) params.set("link", item.link);
  return `/repertorio/nova?${params.toString()}`;
}

export async function HomeExtras({
  organizationId,
  suborganizationId,
  currentUserId,
  canManage,
  canAddToRepertoire,
  showRehearsals,
  showSuggestions,
}: {
  organizationId: string;
  suborganizationId: string | null;
  currentUserId: string;
  canManage: boolean;
  canAddToRepertoire: boolean;
  showRehearsals: boolean;
  showSuggestions: boolean;
}) {
  const [data, online] = await Promise.all([
    getHomeCommunityData(organizationId, suborganizationId, {
      includeRehearsals: showRehearsals,
      includeSuggestions: showSuggestions,
    }),
    getOnlineOrganizationMembers(organizationId, canManage),
  ]);
  const fixed = data.rehearsals.fixed.slice(0, 4);
  const extraordinary = data.rehearsals.extraordinary.slice(0, 3);
  const hasRehearsals = fixed.length > 0 || extraordinary.length > 0;

  return (
    <>
      <section
        aria-label="Membros online"
        className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="presence-pulse inline-flex size-5 items-center justify-center"
            aria-hidden="true"
          >
            <span className="size-2.5 rounded-full bg-success" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium" aria-live="polite">
              {online.count}{" "}
              {online.count === 1 ? "membro online" : "membros online"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Atividade nos últimos 2 minutos
            </p>
          </div>
        </div>
        {online.members.length > 0 ? (
          <p className="max-w-full truncate text-xs text-muted-foreground sm:max-w-[55%]">
            {online.members.map((member) => member.name).join(", ")}
          </p>
        ) : null}
      </section>

      {data.notice || canManage ? (
        <section aria-label="Aviso" className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <Megaphone className="size-4 text-primary" aria-hidden="true" />
            Aviso
          </h2>
          <div className="surface space-y-4 p-4 sm:p-5">
            {data.notice ? (
              <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
                {data.notice}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Sem aviso ativo para a organização.
              </p>
            )}
            {canManage ? (
              <div className="border-t border-border pt-4">
                <HomeNoticeForm initialNotice={data.notice} />
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {showRehearsals ? (
        <section aria-label="Ensaios" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
              <CalendarClock
                className="size-4 text-primary"
                aria-hidden="true"
              />
              Ensaios
            </h2>
            <Link
              href="/ensaios"
              prefetch
              className="inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-xs font-medium text-primary transition-colors hover:text-primary/80"
            >
              Ver quadro
              <ChevronRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {hasRehearsals ? (
            <div className="surface divide-y divide-border overflow-hidden">
              {fixed.map((item) => (
                <Link
                  key={item.id}
                  href="/ensaios"
                  prefetch
                  className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/50"
                >
                  <div className="min-w-0">
                    <p
                      className={
                        item.replacement
                          ? "truncate text-sm font-medium text-muted-foreground line-through"
                          : "truncate text-sm font-medium"
                      }
                    >
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.replacement
                        ? `Substituído por ${item.replacement.name} em ${formatRehearsalDate(item.replacement.date)} às ${item.replacement.startTime}`
                        : formatRehearsalWhen(item)}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Fixo
                  </span>
                </Link>
              ))}
              {extraordinary.map((item) => (
                <Link
                  key={item.id}
                  href="/ensaios"
                  prefetch
                  className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-secondary/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatRehearsalWhen(item)}
                      {item.replacesName
                        ? ` · substitui ${item.replacesName}`
                        : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold tracking-wide text-primary uppercase">
                    Extraordinário
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="surface px-4 py-4 text-xs leading-relaxed text-muted-foreground">
              Ainda não há ensaios agendados para o Louvor. O quadro de ensaios
              fica disponível em Ensaios.
            </div>
          )}
        </section>
      ) : null}

      {data.givingOptions.length > 0 ? (
        <section aria-label="Dízimos e ofertas" className="space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <HandCoins className="size-4 text-primary" aria-hidden="true" />
            Dízimos e ofertas
          </h2>
          <div className="surface divide-y divide-border overflow-hidden">
            {data.givingOptions.map((option, index) => (
              <div key={`${option.method}-${index}`} className="px-4 py-3">
                <p className="text-sm font-medium">{option.method}</p>
                {option.details ? (
                  <p className="mt-0.5 text-xs leading-relaxed wrap-break-word text-muted-foreground">
                    {option.details}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {showSuggestions ? (
        <section aria-label="Sugestões de louvores" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
              <Music2 className="size-4 text-primary" aria-hidden="true" />
              Sugestões de louvores
            </h2>
            {canManage && data.suggestionsTotal > 0 ? (
              <ClearSuggestionsButton total={data.suggestionsTotal} />
            ) : null}
          </div>
          <div className="surface space-y-4 p-4 sm:p-5">
            <SongSuggestionForm />
            {data.suggestions.length > 0 ? (
              <div className="space-y-2.5 border-t border-border pt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    Recebidas recentemente
                  </p>
                  <p className="text-[11px] text-muted-foreground tabular-nums">
                    {data.suggestionsTotal > data.suggestions.length
                      ? `A mostrar as ${data.suggestions.length} mais recentes de ${suggestionCountLabel(data.suggestionsTotal)}`
                      : suggestionCountLabel(data.suggestionsTotal)}
                  </p>
                </div>
                <div className="max-h-120 divide-y divide-border overflow-y-auto overscroll-contain rounded-xl border border-border">
                  {data.suggestions.map((item) => (
                    <article key={item.id} className="px-3.5 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm leading-snug font-medium wrap-break-word text-foreground">
                            {item.title}
                          </p>
                          {item.artist ? (
                            <p className="mt-0.5 text-xs leading-relaxed wrap-break-word text-muted-foreground">
                              {item.artist}
                            </p>
                          ) : null}
                        </div>
                        <time
                          dateTime={item.createdAt}
                          className="shrink-0 pt-0.5 font-mono text-[10px] text-muted-foreground tabular-nums"
                        >
                          {formatSuggestionDate(item.createdAt)}
                        </time>
                      </div>
                      {item.note ? (
                        <p className="mt-1.5 text-xs leading-relaxed wrap-break-word text-muted-foreground">
                          {item.note}
                        </p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                        <div className="flex min-w-0 flex-col items-start gap-1 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:gap-4">
                          <span className="min-w-0 wrap-break-word">
                            Sugerida por{" "}
                            <span className="font-medium text-foreground/80">
                              {item.userName}
                            </span>
                          </span>
                          {item.link ? (
                            <a
                              href={item.link}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Ouvir ${item.title} numa nova janela`}
                              className="inline-flex min-h-8 shrink-0 items-center gap-1 font-medium text-primary underline underline-offset-4"
                            >
                              <ExternalLink
                                className="size-3"
                                aria-hidden="true"
                              />
                              Ouvir ligação
                            </a>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-1">
                          {canAddToRepertoire ? (
                            <Link
                              href={suggestionSongHref(item)}
                              prefetch
                              aria-label={`Adicionar ${item.title} ao repertório`}
                              className="btn btn-secondary btn-sm"
                            >
                              <Plus className="size-3.5" aria-hidden="true" />
                              Adicionar ao repertório
                            </Link>
                          ) : null}
                          {canManage || item.userId === currentUserId ? (
                            <DeleteSuggestionButton
                              suggestionId={item.id}
                              title={item.title}
                            />
                          ) : null}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : (
              <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
                Ainda não há sugestões de louvores. A primeira que for enviada
                aparece aqui.
              </p>
            )}
          </div>
        </section>
      ) : null}
    </>
  );
}
