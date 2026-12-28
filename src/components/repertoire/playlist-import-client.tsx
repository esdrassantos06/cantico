"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ClipboardPaste, ListMusic, LoaderCircle, Trash2, Upload } from "lucide-react";
import {
  importSongsAction,
  previewImportAction,
  verifyImportItemsAction,
  type PreviewImportItem,
} from "@/app/repertorio/import-actions";
import { FormMessage, fieldClassName } from "@/components/ui/form-field";
import { SPRING_SNAPPY, TRANSITION_BASE } from "@/lib/motion";
import { MUSICAL_KEYS, SONG_BANKS } from "@/lib/repertoire/policy";
import { cn } from "@/lib/utils";

const IMPORT_BATCH_SIZE = 50;

function formatSongCount(count: number) {
  return count === 1 ? "1 música" : `${count} músicas`;
}

function formatImportedCount(count: number) {
  return count === 1 ? "1 música importada" : `${count} músicas importadas`;
}

function parseManualLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split("|").map((part) => part.trim());
      return {
        title: parts[0] ?? "",
        mainArtist: parts[1] ?? "",
        versionUrl: parts[2] ?? "",
        originalKey: parts[3] ?? "",
        chordsUrl: parts[4] ?? "",
      };
    });
}

export function PlaylistImportClient() {
  const [mode, setMode] = useState<"link" | "manual">("link");
  const [bank, setBank] = useState<"official" | "external">("official");
  const [url, setUrl] = useState("");
  const [manualText, setManualText] = useState("");
  const [items, setItems] = useState<PreviewImportItem[]>([]);
  const [visibleCount, setVisibleCount] = useState(20);
  const [action, setAction] = useState<
    "analyzing" | "verifying" | "importing" | null
  >(null);
  const [importProgress, setImportProgress] = useState<{
    imported: number;
    total: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const loading = action !== null;

  async function analyzeLink() {
    setError(null);
    setMessage(null);
    setAction("analyzing");
    try {
      const result = await previewImportAction({ url });
      if ("error" in result) {
        setError(result.error);
        setItems([]);
      } else {
        setItems(result.items);
        setVisibleCount(20);
      }
    } finally {
      setAction(null);
    }
  }

  async function verifyManual() {
    setError(null);
    setMessage(null);
    setAction("verifying");
    try {
      const parsed = parseManualLines(manualText);
      if (parsed.length === 0) {
        setError(
          "Cole pelo menos uma linha no formato Título | Artista | URL | Tom (opcional) | Cifra (opcional).",
        );
        return;
      }
      const result = await verifyImportItemsAction({ items: parsed });
      if ("error" in result) setError(result.error);
      else {
        setItems(result.items);
        setVisibleCount(20);
      }
    } finally {
      setAction(null);
    }
  }

  function updateItem(
    index: number,
    field: keyof PreviewImportItem,
    value: string,
  ) {
    if (loading) return;
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value, issues: [] } : item,
      ),
    );
  }

  function removeItem(index: number) {
    if (loading) return;
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  async function handleImport() {
    if (loading || items.length === 0) return;
    const total = items.length;
    setError(null);
    setMessage(null);
    setAction("importing");
    setImportProgress({ imported: 0, total });
    try {
      let imported = 0;
      for (let start = 0; start < total; start += IMPORT_BATCH_SIZE) {
        const batch = items.slice(start, start + IMPORT_BATCH_SIZE);
        const result = await importSongsAction({ bank, items: batch });
        if ("error" in result) {
          setError(
            imported > 0
              ? `${result.error} (${formatImportedCount(imported)}.)`
              : result.error,
          );
          const failedItems = result.items;
          if (failedItems) {
            setItems((current) => [
              ...current.slice(0, start),
              ...failedItems,
              ...current.slice(start + batch.length),
            ]);
            setVisibleCount(Math.max(20, start + failedItems.length));
          }
          return;
        }
        imported += batch.length;
        setImportProgress({ imported, total });
      }
      setMessage(`Importação concluída: ${formatImportedCount(imported)}.`);
      setItems([]);
      setManualText("");
      setUrl("");
      setVisibleCount(20);
    } finally {
      setAction(null);
      setImportProgress(null);
    }
  }

  const hasIssues = items.some((item) => item.issues.length > 0);
  const visibleItems = items.slice(0, visibleCount);

  return (
    <div className="space-y-6">
      <div className="surface space-y-5 p-4 sm:p-5">
        <div className="space-y-1.5 sm:max-w-xs">
          <label htmlFor="import-bank" className="text-sm font-medium text-foreground">
            Banco de destino
          </label>
          <select
            id="import-bank"
            value={bank}
            onChange={(event) =>
              setBank(event.target.value as "official" | "external")
            }
            disabled={loading}
            className={cn(fieldClassName)}
          >
            {SONG_BANKS.map((option) => (
              <option key={option} value={option}>
                {option === "official" ? "Oficial" : "Externas"}
              </option>
            ))}
          </select>
        </div>

        <div
          role="tablist"
          aria-label="Modo de importação"
          className="grid w-full grid-cols-2 gap-1 rounded-xl bg-secondary p-1 sm:inline-grid sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "link"}
            disabled={loading}
            onClick={() => setMode("link")}
            className={cn(
              "relative isolate inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-medium transition-colors",
              mode === "link"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {mode === "link" ? (
              <motion.span
                layoutId="import-mode-pill"
                className="absolute inset-0 -z-10 rounded-lg bg-background shadow-sm"
                transition={SPRING_SNAPPY}
              />
            ) : null}
            <ListMusic className="relative z-10 size-3.5" aria-hidden="true" />
            <span className="relative z-10">Link YouTube/Spotify</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "manual"}
            disabled={loading}
            onClick={() => setMode("manual")}
            className={cn(
              "relative isolate inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-medium transition-colors",
              mode === "manual"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {mode === "manual" ? (
              <motion.span
                layoutId="import-mode-pill"
                className="absolute inset-0 -z-10 rounded-lg bg-background shadow-sm"
                transition={SPRING_SNAPPY}
              />
            ) : null}
            <ClipboardPaste className="relative z-10 size-3.5" aria-hidden="true" />
            <span className="relative z-10">Colar lista</span>
          </button>
        </div>

        {mode === "link" ? (
          <div key="link" className="tab-panel-enter space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="import-url" className="text-sm font-medium text-foreground">
                Link da música ou playlist
              </label>
              <input
                id="import-url"
                type="url"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                disabled={loading}
                maxLength={2048}
                placeholder="https://www.youtube.com/watch?v=... ou https://open.spotify.com/track/..."
                className={fieldClassName}
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Aceita músicas únicas ou playlists do YouTube e Spotify.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void analyzeLink()}
              disabled={loading || !url.trim()}
              className="btn btn-primary w-full sm:w-auto"
            >
              {action === "analyzing" ? (
                <>
                  <LoaderCircle
                    className="size-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  A ler link...
                </>
              ) : (
                "Analisar link"
              )}
            </button>
          </div>
        ) : (
          <div key="manual" className="tab-panel-enter space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="manual-list" className="text-sm font-medium text-foreground">
                Linhas: Título | Artista | URL | Tom original (opcional) | Cifra (opcional)
              </label>
              <textarea
                id="manual-list"
                value={manualText}
                onChange={(event) => setManualText(event.target.value)}
                disabled={loading}
                rows={6}
                maxLength={20000}
                placeholder={
                  "A Casa É Sua | Casa Worship | https://youtu.be/... | G (opcional) | https://www.cifraclub.com.br/..."
                }
                className="w-full rounded-lg border border-input bg-background px-3.5 py-3 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              />
            </div>
            <button
              type="button"
              onClick={() => void verifyManual()}
              disabled={loading || !manualText.trim()}
              className="btn btn-primary w-full sm:w-auto"
            >
              {action === "verifying" ? (
                <>
                  <LoaderCircle
                    className="size-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  A validar lista...
                </>
              ) : (
                "Validar lista"
              )}
            </button>
          </div>
        )}

        <FormMessage message={error ?? undefined} />
        {message ? <FormMessage message={message} tone="success" /> : null}
      </div>

      {items.length > 0 ? (
        <section aria-label="Pré-visualização" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="section-title">Pré-visualização</h2>
              <span className="chip font-mono tabular-nums">
                {items.length}
              </span>
            </div>
            {hasIssues ? (
              <p className="text-xs font-medium text-destructive">
                Corrija os itens com problemas.
              </p>
            ) : (
              <p className="chip bg-accent text-accent-foreground">Tudo válido</p>
            )}
          </div>

          <div className="space-y-3">
            {visibleItems.map((item, index) => (
              <div
                key={index}
                className="surface space-y-4 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2">
                    <span className="inline-flex size-8 items-center justify-center rounded-lg bg-secondary font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                      {index + 1}
                    </span>
                    <span className="text-sm font-medium">
                      {item.title.trim() || "Sem título"}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    disabled={loading}
                    aria-label={`Remover música ${index + 1}`}
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    aria-label="Título"
                    value={item.title}
                    onChange={(event) =>
                      updateItem(index, "title", event.target.value)
                    }
                    disabled={loading}
                    placeholder="Título"
                    maxLength={160}
                    className={cn(fieldClassName, "text-sm")}
                  />
                  <input
                    aria-label="Artista"
                    value={item.mainArtist}
                    onChange={(event) =>
                      updateItem(index, "mainArtist", event.target.value)
                    }
                    disabled={loading}
                    placeholder="Artista principal"
                    maxLength={160}
                    className={cn(fieldClassName, "text-sm")}
                  />
                  <input
                    aria-label="URL da gravação"
                    value={item.versionUrl}
                    onChange={(event) =>
                      updateItem(index, "versionUrl", event.target.value)
                    }
                    disabled={loading}
                    placeholder="https://..."
                    maxLength={2048}
                    className={cn(fieldClassName, "text-sm sm:col-span-2")}
                  />
                  <select
                    aria-label="Tom original"
                    value={item.originalKey}
                    onChange={(event) =>
                      updateItem(index, "originalKey", event.target.value)
                    }
                    disabled={loading}
                    className={cn(fieldClassName, "text-sm")}
                  >
                    <option value="">Tom original (opcional)</option>
                    {MUSICAL_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {key}
                      </option>
                    ))}
                  </select>
                  <input
                    aria-label="URL da cifra (opcional)"
                    value={item.chordsUrl}
                    onChange={(event) =>
                      updateItem(index, "chordsUrl", event.target.value)
                    }
                    disabled={loading}
                    placeholder="CifraClub (opcional)"
                    maxLength={2048}
                    className={cn(fieldClassName, "text-sm")}
                  />
                </div>
                {item.issues.length > 0 ? (
                  <ul className="space-y-1 rounded-lg bg-destructive/8 px-3 py-2 text-xs leading-relaxed text-destructive">
                    {item.issues.map((issue) => (
                      <li key={issue}>• {issue}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>

          {items.length > visibleCount ? (
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                setVisibleCount((current) =>
                  Math.min(items.length, current + 20),
                )
              }
              className="btn btn-secondary w-full sm:w-auto"
            >
              Mostrar mais ({items.length - visibleCount}{" "}
              {items.length - visibleCount === 1 ? "restante" : "restantes"})
            </button>
          ) : null}

          {action === "importing" && importProgress ? (
            <div
              role="status"
              aria-live="polite"
              aria-busy="true"
              className="surface space-y-3 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm font-medium">
                  <LoaderCircle
                    className="size-4 animate-spin text-primary motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  A importar músicas
                </p>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {importProgress.imported} / {importProgress.total}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Progresso da importação"
                aria-valuemin={0}
                aria-valuemax={importProgress.total}
                aria-valuenow={importProgress.imported}
                aria-valuetext={`${formatImportedCount(importProgress.imported)} de ${formatSongCount(importProgress.total)}`}
                className="h-1.5 overflow-hidden rounded-full bg-secondary"
              >
                <motion.div
                  className="h-full rounded-full bg-primary"
                  animate={{
                    width: `${(importProgress.imported / importProgress.total) * 100}%`,
                  }}
                  initial={false}
                  transition={TRANSITION_BASE}
                />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Mantém esta página aberta. Se fechares agora, as músicas já
                importadas ficam guardadas.
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleImport()}
              disabled={loading || hasIssues || items.length === 0}
              className="btn btn-primary w-full sm:w-auto"
            >
              <Upload className="size-4" aria-hidden="true" />
              Importar {formatSongCount(items.length)}
            </button>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">
            Depois de importar podes continuar a editar versões em{" "}
            <Link href="/repertorio" className="font-medium text-primary hover:underline">
              Repertório
            </Link>
            .
          </p>
        </section>
      ) : null}
    </div>
  );
}
