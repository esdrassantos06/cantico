"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronUp,
  LogOut,
  Mail,
  Settings,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { signOutWithCleanup } from "@/lib/auth/sign-out-client";
import { cn } from "@/lib/utils";

interface UserMenuProps {
  variant: "sidebar" | "mobile";
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

export function UserMenu({ variant }: UserMenuProps) {
  const router = useRouter();
  const { data } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const displayName = data?.user?.name ?? "Conta";
  const email = data?.user?.email;
  const role = (data?.user as { role?: string } | undefined)?.role;
  const isAdmin = role === "admin";
  const initials = getInitials(displayName);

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
      id={menuId}
      role="menu"
      aria-label="Menu da conta"
      className={cn(
        "menu-enter absolute z-50 rounded-xl border border-border bg-popover p-1.5 text-popover-foreground shadow-lg",
        variant === "sidebar"
          ? "left-3 right-3 bottom-full mb-2"
          : "bottom-full right-0 mb-2 w-56",
      )}
    >
      {variant === "mobile" ? (
        <div className="border-b border-border px-3 pt-1.5 pb-2">
          <p className="truncate text-sm font-medium">{displayName}</p>
          {email ? (
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          ) : null}
        </div>
      ) : null}
      <Link
        href="/perfil"
        role="menuitem"
        onClick={() => setOpen(false)}
        className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors hover:bg-secondary"
      >
        <Settings className="size-4 text-muted-foreground" aria-hidden="true" />
        Configurações
      </Link>
      {isAdmin ? (
        <>
          <p className="px-3 pt-2 pb-1 text-[10px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
            Administração
          </p>
          <Link
            href="/admin/membros"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors hover:bg-secondary"
          >
            <Users className="size-4 text-muted-foreground" aria-hidden="true" />
            Membros
          </Link>
          <Link
            href="/admin/convites"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors hover:bg-secondary"
          >
            <Mail className="size-4 text-muted-foreground" aria-hidden="true" />
            Convites
          </Link>
        </>
      ) : null}
      <div className="my-1 border-t border-border" />
      <button
        type="button"
        role="menuitem"
        onClick={() => void handleSignOut()}
        disabled={pending}
        className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-sm text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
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
        className="relative border-t border-sidebar-border px-3 py-3"
      >
        {menu}
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          className="w-full flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-sidebar-accent/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary"
            aria-hidden="true"
          >
            {initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">
              {displayName}
            </span>
            {email ? (
              <span className="block truncate text-xs text-muted-foreground">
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
      className="relative flex h-full flex-col items-center justify-center px-1"
    >
      {menu}
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Conta de ${displayName}`}
        className={cn(
          "flex h-full w-full flex-col items-center justify-center gap-1 text-[10px] transition-colors",
          open
            ? "font-semibold text-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "inline-flex size-6 items-center justify-center rounded-full text-[9px] font-semibold transition-colors",
            open ? "bg-accent text-accent-foreground" : "bg-secondary",
          )}
          aria-hidden="true"
        >
          {initials}
        </span>
        <span className="max-w-full truncate px-0.5 leading-none">
          {displayName}
        </span>
      </button>
    </div>
  );
}
