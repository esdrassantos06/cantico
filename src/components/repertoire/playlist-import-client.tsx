"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import {
  ClipboardPaste,
  FileSpreadsheet,
  Info,
  ListMusic,
  LoaderCircle,
  Trash2,
  Upload,
} from "lucide-react";
import {
  importSongsAction,
  previewCsvAction,
  previewImportAction,
  verifyImportItemsAction,
  type PreviewImportItem,
} from "@/app/repertorio/import-actions";
import { Checkbox, FileField } from "@/components/ui/form-controls";
import { fieldClassName, textareaClassName } from "@/components/ui/form-field";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { FormSelect } from "@/components/ui/form-select";
import { TRANSITION_BASE } from "@/lib/motion";
import {
  MANUAL_IMPORT_EXAMPLE,
  MANUAL_IMPORT_FIELDS,
  parseManualLines,
} from "@/components/repertoire/manual-import-format";
import { MUSICAL_KEYS, SONG_BANKS } from "@/lib/repertoire/policy";
import { cn } from "@/lib/utils";

const IMPORT_BATCH_SIZE = 50;

function formatSongCount(count: number) {
  return count === 1 ? "1 música" : `${count} músicas`;
}

function formatImportedCount(count: number) {
  return count === 1 ? "1 música importada" : `${count} músicas importadas`;
}

export function PlaylistImportClient() {
  const [mode, setMode] = useState<"link" | "manual" | "csv">("link");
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
  const prefersReduced = Boolean(useReducedMotion());
  const loading = action !== null;

  async function analyzeLink() {
    setAction("analyzing");
    try {
      const result = await previewImportAction({ url });
      if ("error" in result) {
        toast.error(result.error);
        setItems([]);
      } else {
        setItems(result.items);
        setVisibleCount(20);
      }
    } finally {
      setAction(null);
    }
  }

  async function analyzeCsvFile(file: File) {
    setAction("verifying");
    try {
      const csv = await file.text();
      const result = await previewCsvAction({ csv });
      if ("error" in result) {
        toast.error(result.error);
        setItems([]);
        return;
      }
      if (result.warnings.length > 0) {
        toast.warning(
          result.warnings[0] ?? "Algumas linhas do CSV têm avisos.",
        );
      }
      setItems(result.items);
      setVisibleCount(20);
    } finally {
      setAction(null);
    }
  }

  async function verifyManual() {
    setAction("verifying");
    try {
      const parsed = parseManualLines(manualText);
      if (parsed.length === 0) {
        toast.error(
          "Cole pelo menos uma linha no formato Título | Artista | URL | Tom (opcional) | Cifra (opcional).",
        );
        return;
      }
      const result = await verifyImportItemsAction({ items: parsed });
      if ("error" in result) toast.error(result.error);
      else {
        setItems(result.items);
        setVisibleCount(20);
      }
    } finally {
      setAction(null);
    }
  }

  type ImportEditableField =
    | "title"
    | "mainArtist"
    | "versionUrl"
    | "originalKey"
    | "chordsUrl"
    | "chordsVerified";

  function updateItem<K extends ImportEditableField>(
    index: number,
    field: K,
    value: PreviewImportItem[K],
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
    setItems((current) =>
      current.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  async function handleImport() {
    if (loading || items.length === 0) return;
    const total = items.length;
    setAction("importing");
    setImportProgress({ imported: 0, total });
    try {
      let imported = 0;
      for (let start = 0; start < total; start += IMPORT_BATCH_SIZE) {
        const batch = items.slice(start, start + IMPORT_BATCH_SIZE);
        const result = await importSongsAction({ bank, items: batch });
        if ("error" in result) {
          toast.error(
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
      toast.success(`Importação concluída: ${formatImportedCount(imported)}.`);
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
        <div className="grid gap-3 sm:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] sm:items-end">
          <div className="space-y-1.5">
            <label
              htmlFor="import-bank"
              className="text-sm font-medium text-foreground"
            >
              Banco de destino
            </label>
            <FormSelect
              id="import-bank"
              value={bank}
              onValueChange={(value) =>
                setBank(value as "official" | "external")
              }
              disabled={loading}
              ariaLabel="Banco de destino"
              options={SONG_BANKS.map((option) => ({
                value: option,
                label: option === "official" ? "Oficial" : "Externas",
              }))}
            />
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {bank === "official"
              ? "Oficial: músicas aprovadas para a organização e usadas nas escalas."
              : "Externas: músicas fora do repertório oficial, usadas pontualmente em eventos."}
          </p>
        </div>

        <SegmentedTabs
          idBase="import-mode"
          ariaLabel="Modo de importação"
          layoutId="import-mode-pill"
          value={mode}
          onValueChange={(nextMode) =>
            setMode(nextMode as "link" | "manual" | "csv")
          }
          items={[
            {
              value: "link",
              label: "Link YouTube/Spotify",
              icon: <ListMusic className="size-3.5" />,
              disabled: loading,
            },
            {
              value: "manual",
              label: "Colar lista",
              icon: <ClipboardPaste className="size-3.5" />,
              disabled: loading,
            },
            {
              value: "csv",
              label: "CSV",
              icon: <FileSpreadsheet className="size-3.5" />,
              disabled: loading,
            },
          ]}
          className="grid w-full grid-cols-3 gap-1 rounded-xl bg-secondary p-1 sm:inline-grid sm:w-auto"
        />

        <div
          id="import-mode-panel"
          role="tabpanel"
          aria-labelledby={`import-mode-tab-${mode}`}
        >
          {mode === "link" ? (
            <div key="link" className="tab-panel-enter space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="import-url"
                  className="text-sm font-medium text-foreground"
                >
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
          ) : mode === "csv" ? (
            <div key="csv" className="tab-panel-enter space-y-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="import-csv"
                  className="text-sm font-medium text-foreground"
                >
                  Ficheiro CSV
                </label>
                <FileField
                  id="import-csv"
                  accept=".csv,text/csv"
                  disabled={loading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void analyzeCsvFile(file);
                    event.target.value = "";
                  }}
                  className="text-sm"
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Use as colunas titulo, artista e versao_url. As colunas
                  tom_original, cifra_url e cifra_verificada são opcionais. Pode
                  exportar o repertório atual em CSV como modelo na página do
                  Repertório.
                </p>
              </div>
              {action === "verifying" ? (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <LoaderCircle
                    className="size-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  A validar CSV...
                </p>
              ) : null}
            </div>
          ) : (
            <div key="manual" className="tab-panel-enter space-y-4">
              <div className="rounded-xl border border-border bg-secondary/30 p-3.5 text-xs leading-relaxed text-muted-foreground">
                <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Info className="size-4 text-primary" aria-hidden="true" />
                  Como preencher a lista
                </p>
                <p className="mt-1.5">
                  Escreva{" "}
                  <span className="font-medium text-foreground">
                    uma música por linha
                  </span>
                  , separando os campos com <span className="font-mono">|</span>
                  . Os três primeiros campos são obrigatórios: título, artista e
                  URL da gravação. Tom e cifra são opcionais.
                </p>
                <div className="mt-3 overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-[11px] text-foreground">
                  {MANUAL_IMPORT_EXAMPLE}
                </div>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="manual-list"
                  className="text-sm font-medium text-foreground"
                >
                  Músicas (uma por linha)
                </label>
                <textarea
                  id="manual-list"
                  value={manualText}
                  onChange={(event) => setManualText(event.target.value)}
                  disabled={loading}
                  rows={7}
                  maxLength={20000}
                  aria-describedby="manual-list-help"
                  placeholder={MANUAL_IMPORT_EXAMPLE}
                  className={cn(
                    textareaClassName,
                    "py-3 font-mono text-xs leading-relaxed",
                  )}
                />
                <p
                  id="manual-list-help"
                  className="text-xs leading-relaxed text-muted-foreground"
                >
                  Ordem dos campos:{" "}
                  {MANUAL_IMPORT_FIELDS.map((field, index) => (
                    <span key={field.key}>
                      {index > 0 ? " | " : ""}
                      <span
                        className={
                          field.required ? "font-medium text-foreground" : ""
                        }
                      >
                        {field.label}
                        {field.required ? " (obrigatório)" : " (opcional)"}
                      </span>
                    </span>
                  ))}
                  .
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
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
                {manualText.trim() ? (
                  <button
                    type="button"
                    onClick={() => setManualText("")}
                    disabled={loading}
                    className="btn btn-outline w-full sm:w-auto"
                  >
                    Limpar lista
                  </button>
                ) : null}
              </div>
            </div>
          )}
        </div>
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
              <p className="chip bg-accent text-accent-foreground">
                Tudo válido
              </p>
            )}
          </div>

          <div className="space-y-3">
            {visibleItems.map((item, index) => (
              <div key={index} className="surface space-y-4 p-4 sm:p-5">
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
                    aria-label={`Título da música ${index + 1}`}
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
                    aria-label={`Artista da música ${index + 1}`}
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
                    aria-label={`URL da gravação ${index + 1}`}
                    value={item.versionUrl}
                    onChange={(event) =>
                      updateItem(index, "versionUrl", event.target.value)
                    }
                    disabled={loading}
                    placeholder="https://..."
                    maxLength={2048}
                    className={cn(fieldClassName, "text-sm sm:col-span-2")}
                  />
                  <FormSelect
                    ariaLabel={`Tom original da música ${index + 1}`}
                    value={item.originalKey}
                    onValueChange={(value) =>
                      updateItem(index, "originalKey", value)
                    }
                    disabled={loading}
                    placeholder="Tom original (opcional)"
                    options={[
                      { value: "", label: "Tom original (opcional)" },
                      ...MUSICAL_KEYS.map((key) => ({
                        value: key,
                        label: key,
                      })),
                    ]}
                  />
                  <input
                    aria-label={`URL da cifra da música ${index + 1} (opcional)`}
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
                <div className="flex min-h-11 items-center gap-2.5">
                  <Checkbox
                    id={`import-chords-verified-${index}`}
                    checked={item.chordsVerified}
                    onChange={(event) =>
                      updateItem(index, "chordsVerified", event.target.checked)
                    }
                    disabled={loading}
                  />
                  <label
                    htmlFor={`import-chords-verified-${index}`}
                    className="cursor-pointer text-sm"
                  >
                    Cifra verificada
                  </label>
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
                  transition={
                    prefersReduced ? { duration: 0 } : TRANSITION_BASE
                  }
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
            <Link
              href="/repertorio"
              prefetch
              className="font-medium text-primary hover:underline"
            >
              Repertório
            </Link>
            .
          </p>
        </section>
      ) : null}
    </div>
  );
}
