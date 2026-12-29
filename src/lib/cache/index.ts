import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "./tags";

/**
 * Limpa a cache de cliente das ecrãs que mostram eventos e escalas.
 */
export function revalidateEventViews(eventId?: string): void {
  revalidatePath("/");
  revalidatePath("/eventos");
  revalidatePath("/agenda");
  revalidatePath("/historico");
  if (eventId) {
    revalidatePath(`/eventos/${eventId}`);
    revalidatePath(`/eventos/${eventId}/editar`);
    revalidatePath(`/historico/${eventId}`);
  }
}

/**
 * Invalida o cache de músicas do repertório oficial após criação, edição ou remoção.
 * Em Next.js 16+, revalidateTag recebe o perfil de expiração ("max" ou { expire: 0 }).
 */
export function invalidateOfficialSongsCache(songId?: string): void {
  revalidateTag(CACHE_TAGS.officialSongs, { expire: 0 });
  if (songId) {
    revalidateTag(CACHE_TAGS.officialSong(songId), { expire: 0 });
    revalidateTag(CACHE_TAGS.publicSongPage(songId), { expire: 0 });
  }
}

/**
 * Invalida o cache do banco de músicas externas após alterações.
 */
export function invalidateExternalSongsCache(songId?: string): void {
  revalidateTag(CACHE_TAGS.externalSongs, { expire: 0 });
  if (songId) {
    revalidateTag(CACHE_TAGS.externalSong(songId), { expire: 0 });
  }
}

/**
 * Invalida o cache de configurações globais da instalação.
 */
export function invalidateInstallationSettingsCache(): void {
  revalidateTag(CACHE_TAGS.installationSettings, { expire: 0 });
}

export { CACHE_TAGS, NON_CACHEABLE_DOMAINS } from "./tags";
