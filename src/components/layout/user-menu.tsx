"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {ChevronUp, LogOut, Mail, Settings, UserCircle2, Users} from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { signOutWithCleanup } from "@/lib/auth/sign-out-client";
import { cn } from "@/lib/utils";

interface UserMenuProps {
  variant: "sidebar" | "mobile";
}

export function UserMenu({ variant }: UserMenuProps) {
  const router = useRouter();
  const { data } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const displayName = data?.user?.name ?? "Conta";
  const email = data?.user?.email;
  const role = (data?.user as { role?: string } | undefined)?.role;
  const isAdmin = role === "admin";

  useEffect(() => {
    if (!open) return;
    function handlePointer(event: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("touchstart", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("touchstart", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  async function handleSignOut() {
    setPending(true);
    await signOutWithCleanup();
    router.replace("/login");
    router.refresh();
  }

  const menu = open ? (
    <div
      role="menu"
      className={cn(
        "absolute z-50 rounded-lg border border-border bg-background shadow-md p-1",
        variant === "sidebar"
          ? "left-3 right-3 bottom-full mb-1"
          : "bottom-full right-0 mb-2 w-48",
      )}
    >
      <Link
        href="/perfil"
        role="menuitem"
        onClick={() => setOpen(false)}
        className="flex items-center gap-2.5 rounded-md px-3 text-sm min-h-11 hover:bg-secondary transition-colors"
      >
        <Settings className="size-4 text-muted-foreground" aria-hidden="true" />
        Configurações
      </Link>
      {isAdmin ? (
        <>
          <Link
            href="/admin/membros"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-md px-3 text-sm min-h-11 hover:bg-secondary transition-colors"
          >
            <Users className="size-4 text-muted-foreground" aria-hidden="true" />
            Membros
          </Link>
          <Link
            href="/admin/convites"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-md px-3 text-sm min-h-11 hover:bg-secondary transition-colors"
          >
            <Mail className="size-4 text-muted-foreground" aria-hidden="true" />
            Convites
          </Link>
        </>
      ) : null}
      <button
        type="button"
        role="menuitem"
        onClick={() => void handleSignOut()}
        disabled={pending}
        className="w-full flex items-center gap-2.5 rounded-md px-3 text-sm min-h-11 text-destructive hover:bg-destructive/10 transition-colors disabled:cursor-not-allowed disabled:opacity-50"
      >
        <LogOut className="size-4" aria-hidden="true" />
        {pending ? "A sair..." : "Sair"}
      </button>
    </div>
  ) : null;

  if (variant === "sidebar") {
    return (
      <div
        ref={containerRef}
        className="relative px-3 py-3 border-t border-border"
      >
        {menu}
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left min-h-11 hover:bg-secondary/60 transition-colors"
        >
          <UserCircle2
            className="size-5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium truncate">
              {displayName}
            </span>
            {email ? (
              <span className="block text-xs text-muted-foreground truncate">
                {email}
              </span>
            ) : null}
          </span>
          <ChevronUp
            className={cn(
              "size-4 shrink-0 text-muted-foreground transition-transform",
              !open && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col items-center justify-center h-full px-1"
    >
      {menu}
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "flex flex-col items-center justify-center gap-1 text-[11px] min-h-11 w-full transition-colors",
          open
            ? "text-foreground font-semibold"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <UserCircle2 className="size-5" aria-hidden="true" />
        <span className="truncate max-w-full px-0.5">{displayName}</span>
      </button>
    </div>
  );
}
