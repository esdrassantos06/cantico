/**
 * Tags de cache centralizadas para invalidação seletiva no Next.js 16.
 *
 * REGRA DE SEGURANÇA:
 * Nunca colocar em cache compartilhado: sessões, permissões, preferências pessoais,
 * eventos em rascunho, setlists em edição, escalas ou inscrições push privadas.
 */
export const CACHE_TAGS = {
  officialSongs: "songs:official",
  officialSong: (id: string) => `songs:official:${id}` as const,
  externalSongs: "songs:external",
  externalSong: (id: string) => `songs:external:${id}` as const,
  publicSongPage: (slugOrId: string) => `public:song:${slugOrId}` as const,
  installationSettings: "installation:settings",
} as const;

export const NON_CACHEABLE_DOMAINS = [
  "session",
  "permissions",
  "user_song_preference",
  "user_instrument_tag",
  "draft_event",
  "event_setlist_editing",
  "event_assignment",
  "push_subscription",
  "notification_job",
] as const;
