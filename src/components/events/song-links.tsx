import { Check, ExternalLink, FileMusic } from "lucide-react";

function YouTubeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      aria-hidden="true"
      data-media-icon="youtube"
    >
      <rect x="1" y="4" width="22" height="16" rx="4.5" fill="#FF0033" />
      <path d="M10 8.5v7l6-3.5-6-3.5z" fill="#fff" />
    </svg>
  );
}

function YouTubeMusicIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      aria-hidden="true"
      data-media-icon="youtube-music"
    >
      <circle cx="12" cy="12" r="11.5" fill="#FF0033" />
      <circle
        cx="12"
        cy="12"
        r="7.5"
        fill="none"
        stroke="#fff"
        strokeWidth="1.5"
      />
      <path d="M10 8.5v7l6-3.5-6-3.5z" fill="#fff" />
    </svg>
  );
}

function SpotifyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      aria-hidden="true"
      data-media-icon="spotify"
    >
      <circle cx="12" cy="12" r="11.5" fill="#1DB954" />
      <path
        d="M6.4 9.4c3.8-1.1 8.5-.8 11.8 1.1M7.1 12.3c3.1-.9 6.9-.6 9.5 1M7.8 15.1c2.4-.7 5.2-.4 7.2.8"
        fill="none"
        stroke="#fff"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SongMediaLinks({
  title,
  versionUrl,
  youtubeUrl,
  youtubeMusicUrl,
  spotifyUrl,
}: {
  title: string;
  versionUrl: string;
  youtubeUrl?: string | null;
  youtubeMusicUrl?: string | null;
  spotifyUrl?: string | null;
}) {
  const mediaLinks = [
    youtubeUrl
      ? {
          key: "youtube",
          label: "YouTube",
          shortLabel: "YouTube",
          url: youtubeUrl,
          icon: <YouTubeIcon />,
        }
      : null,
    youtubeMusicUrl
      ? {
          key: "youtube-music",
          label: "YouTube Music",
          shortLabel: "YT Music",
          url: youtubeMusicUrl,
          icon: <YouTubeMusicIcon />,
        }
      : null,
    spotifyUrl
      ? {
          key: "spotify",
          label: "Spotify",
          shortLabel: "Spotify",
          url: spotifyUrl,
          icon: <SpotifyIcon />,
        }
      : null,
  ].filter((link): link is NonNullable<typeof link> => link !== null);
  const links =
    mediaLinks.length > 0
      ? mediaLinks
      : versionUrl
        ? [
            {
              key: "primary",
              label: "Ouvir",
              shortLabel: "Ouvir",
              url: versionUrl,
              icon: <ExternalLink className="size-3.5" aria-hidden="true" />,
            },
          ]
        : [];

  return (
    <>
      {links.map((link) => (
        <a
          key={link.key}
          href={link.url}
          target="_blank"
          rel="noreferrer"
          aria-label={
            link.key === "primary"
              ? `Ouvir ${title}`
              : `Ouvir ${title} no ${link.label}`
          }
          title={link.label}
          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          {link.icon}
          {link.shortLabel}
        </a>
      ))}
    </>
  );
}

export function SongChordLink({
  title,
  chordsUrl,
  chordsVerified,
}: {
  title: string;
  chordsUrl?: string | null;
  chordsVerified?: boolean;
}) {
  if (!chordsUrl) return null;
  return (
    <a
      href={chordsUrl}
      target="_blank"
      rel="noreferrer"
      aria-label={
        chordsVerified
          ? `Abrir cifra verificada de ${title}`
          : `Abrir cifra de ${title}`
      }
      title={chordsVerified ? "Cifra verificada" : "Cifra"}
      className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-primary transition-colors hover:bg-secondary"
    >
      <FileMusic className="size-3.5" aria-hidden="true" />
      Cifra
      {chordsVerified ? <Check className="size-3" aria-hidden="true" /> : null}
    </a>
  );
}
