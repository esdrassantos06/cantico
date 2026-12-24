"use client";

import { useState } from "react";
import Link from "next/link";
import {Trash2} from "lucide-react";
import {
  importSongsAction,
  previewPlaylistAction,
  verifyImportItemsAction,
  type PreviewImportItem,
} from "@/app/repertorio/import-actions";
import { FormMessage, fieldClassName } from "@/components/ui/form-field";
import { MUSICAL_KEYS, SONG_BANKS } from "@/lib/repertoire/policy";
import { cn } from "@/lib/utils";

function parseManualLines(text: string) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 100)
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
  const [mode, setMode] = useState<"playlist" | "manual">("playlist");
  const [bank, setBank] = useState<"official" | "external">("official");
  const [url, setUrl] = useState("");
  const [manualText, setManualText] = useState("");
  const [items, setItems] = useState<PreviewImportItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function analyzePlaylist() {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const result = await previewPlaylistAction({ url });
      if ("error" in result) {
        setError(result.error);
        setItems([]);
      } else {
        setItems(result.items);
      }
    } finally {
      setLoading(false);
    }
  }

  async function verifyManual() {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const parsed = parseManualLines(manualText);
      if (parsed.length === 0) {
        setError("Cole pelo menos uma linha no formato Título | Artista | URL | Tom.");
        return;
      }
      const result = await verifyImportItemsAction({ items: parsed });
      if ("error" in result) setError(result.error);
      else setItems(result.items);
    } finally {
      setLoading(false);
    }
  }

  function updateItem(
    index: number,
    field: keyof PreviewImportItem,
    value: string,
  ) {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value, issues: [] }
          : item,
      ),
    );
  }

  function removeItem(index: number) {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  async function handleImport() {
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const result = await importSongsAction({ bank, items });
      if ("error" in result) {
        setError(result.error);
        if (result.items) setItems(result.items);
      } else {
        setMessage(result.success);
        setItems([]);
        setManualText("");
        setUrl("");
      }
    } finally {
      setLoading(false);
    }
  }

  const hasIssues = items.some((item) => item.issues.length > 0);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <label htmlFor="import-bank" className="text-sm font-medium">
          Banco de destino
        </label>
        <div className="relative max-w-xs">
          <select
            id="import-bank"
            value={bank}
            onChange={(event) =>
              setBank(event.target.value as "official" | "external")
            }
            className={cn(fieldClassName, "appearance-none pr-9")}
          >
            {SONG_BANKS.map((option) => (
              <option key={option} value={option}>
                {option === "official" ? "Oficial" : "Externas"}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Modo de importação"
        className="inline-flex rounded-full bg-secondary p-1 h-11"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "playlist"}
          onClick={() => setMode("playlist")}
          className={cn(
            "px-4 rounded-full text-xs font-medium transition-colors",
            mode === "playlist"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Playlist YouTube/Spotify
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "manual"}
          onClick={() => setMode("manual")}
          className={cn(
            "px-4 rounded-full text-xs font-medium transition-colors",
            mode === "manual"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          Colar lista
        </button>
      </div>

      {mode === "playlist" ? (
        <div className="space-y-2">
          <label htmlFor="playlist-url" className="text-sm font-medium">
            Link da playlist
          </label>
          <input
            id="playlist-url"
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            maxLength={2048}
            placeholder="https://www.youtube.com/playlist?list=... ou https://open.spotify.com/playlist/..."
            className="w-full h-11 rounded-lg border border-input bg-background px-3.5 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="button"
            onClick={() => void analyzePlaylist()}
            disabled={loading || !url.trim()}
            className="inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "A analisar..." : "Analisar playlist"}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <label htmlFor="manual-list" className="text-sm font-medium">
            Linhas: Título | Artista | URL | Tom original | Cifra (opcional)
          </label>
          <textarea
            id="manual-list"
            value={manualText}
            onChange={(event) => setManualText(event.target.value)}
            rows={6}
            maxLength={20000}
            placeholder={"A Casa É Sua | Casa Worship | https://youtu.be/... | G | https://www.cifraclub.com.br/..."}
            className="w-full rounded-lg border border-input bg-background px-3.5 py-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="button"
            onClick={() => void verifyManual()}
            disabled={loading || !manualText.trim()}
            className="inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "A validar..." : "Validar lista"}
          </button>
        </div>
      )}

      <FormMessage message={error ?? undefined} />
      {message ? (
        <FormMessage message={message} tone="success" />
      ) : null}

      {items.length > 0 ? (
        <section aria-label="Pré-visualização" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">
              Verificação ({items.length} músicas)
            </h2>
            {hasIssues ? (
              <p className="text-xs text-destructive">
                Corrija os itens com problemas.
              </p>
            ) : (
              <p className="text-xs text-primary">Tudo válido.</p>
            )}
          </div>
          <div className="space-y-4">
            {items.map((item, index) => (
              <div
                key={index}
                className="rounded-xl border border-border p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    #{index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    aria-label={`Remover música ${index + 1}`}
                    className="inline-flex items-center justify-center size-9 rounded-full text-destructive hover:bg-destructive/10 transition-colors"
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
                    className={cn(fieldClassName, "appearance-none text-sm")}
                  >
                    <option value="">Tom original</option>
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
                    placeholder="CifraClub (opcional)"
                    maxLength={2048}
                    className={cn(fieldClassName, "text-sm")}
                  />
                </div>
                {item.issues.length > 0 ? (
                  <ul className="text-xs text-destructive space-y-1">
                    {item.issues.map((issue) => (
                      <li key={issue}>• {issue}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void handleImport()}
            disabled={loading || hasIssues || items.length === 0}
            className="inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "A importar..." : `Importar ${items.length} música(s)`}
          </button>
          <p className="text-xs text-muted-foreground">
            Depois de importar podes continuar a editar versões em{" "}
            <Link href="/repertorio" className="text-primary hover:underline">
              Repertório
            </Link>
            .
          </p>
        </section>
      ) : null}
    </div>
  );
}
