import Link from "next/link";
import { Pencil } from "lucide-react";
import { HomeAvatarMotion } from "@/components/home/home-avatar-motion";
import type { AvatarConfig } from "@/lib/avatar/config";

export function HomeAvatarCard({
  name,
  bio,
  avatarConfig,
}: {
  name: string;
  bio: string | null;
  avatarConfig: AvatarConfig;
}) {
  const description = bio?.trim();
  return (
    <section
      aria-label="O teu avatar"
      className="surface flex items-center gap-3 p-4 sm:gap-4 sm:p-5"
    >
      <div className="shrink-0">
        <HomeAvatarMotion config={avatarConfig} name={name} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="meta-label">O teu avatar</p>
        <p className="mt-1 truncate text-base font-semibold tracking-[-0.02em]">
          {name}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {description || "Sem descrição."}
        </p>
      </div>
      <Link
        href="/perfil/avatar"
        prefetch
        aria-label="Editar avatar"
        className="btn btn-secondary btn-sm shrink-0 px-3 sm:px-4"
      >
        <Pencil className="size-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Editar avatar</span>
        <span className="sm:hidden">Editar</span>
      </Link>
    </section>
  );
}
