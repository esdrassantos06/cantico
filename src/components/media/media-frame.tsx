import { parseMediaUrl } from "@/lib/repertoire/media";
import { cn } from "@/lib/utils";

export function MediaFrame({
  url,
  title,
  className,
}: {
  url: string;
  title: string;
  className?: string;
}) {
  const preview = parseMediaUrl(url);
  if (!preview) return null;
  if (preview.provider === "youtube") {
    return (
      <iframe
        src={preview.embedUrl}
        title={`Preview YouTube de ${title}`}
        className={cn(
          "aspect-video w-full rounded-xl border border-border bg-black",
          className,
        )}
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    );
  }
  return (
    <div className="mx-auto w-full max-w-2xl">
      <iframe
        src={preview.embedUrl}
        title={`Preview Spotify de ${title}`}
        className={cn(
          "h-[352px] w-full rounded-xl border border-border",
          className,
        )}
        allow="encrypted-media; clipboard-write; fullscreen; picture-in-picture"
        loading="lazy"
      />
    </div>
  );
}
