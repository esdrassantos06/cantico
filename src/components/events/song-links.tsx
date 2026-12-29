import {
  Check,
  CirclePlay,
  Disc3,
  ExternalLink,
  FileMusic,
  Music2,
} from "lucide-react";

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
          icon: <CirclePlay className="size-3.5" aria-hidden="true" />,
        }
      : null,
    youtubeMusicUrl
      ? {
          key: "youtube-music",
          label: "YouTube Music",
          shortLabel: "YT Music",
          url: youtubeMusicUrl,
          icon: <Music2 className="size-3.5" aria-hidden="true" />,
        }
      : null,
    spotifyUrl
      ? {
          key: "spotify",
          label: "Spotify",
          shortLabel: "Spotify",
          url: spotifyUrl,
          icon: <Disc3 className="size-3.5" aria-hidden="true" />,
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
