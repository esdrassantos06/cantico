export type EventSongLinkFields = {
  youtubeUrl: string | null;
  youtubeMusicUrl: string | null;
  spotifyUrl: string | null;
  chordsUrl: string | null;
  chordsVerified: boolean;
};

export const EMPTY_EVENT_SONG_LINKS: EventSongLinkFields = {
  youtubeUrl: null,
  youtubeMusicUrl: null,
  spotifyUrl: null,
  chordsUrl: null,
  chordsVerified: false,
};

export function resolveEventSongLinks(input: {
  youtubeUrl?: string | null;
  youtubeMusicUrl?: string | null;
  spotifyUrl?: string | null;
  versionChordsUrl?: string | null;
  versionChordsVerified?: boolean | null;
  songChordsUrl?: string | null;
  songChordsVerified?: boolean | null;
}): EventSongLinkFields {
  const versionChordsUrl = input.versionChordsUrl?.trim() || null;
  return {
    youtubeUrl: input.youtubeUrl?.trim() || null,
    youtubeMusicUrl: input.youtubeMusicUrl?.trim() || null,
    spotifyUrl: input.spotifyUrl?.trim() || null,
    chordsUrl: versionChordsUrl || input.songChordsUrl?.trim() || null,
    chordsVerified: versionChordsUrl
      ? Boolean(input.versionChordsVerified)
      : Boolean(input.songChordsVerified),
  };
}
