import { cn } from "@/lib/utils";

function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("rounded-lg skeleton-shimmer", className)}
    />
  );
}

function FieldSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}

function PageHeaderSkeleton({
  titleWidth = "w-40",
  withBack = false,
  withAction = true,
}: {
  titleWidth?: string;
  withBack?: boolean;
  withAction?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2.5">
        {withBack ? <Skeleton className="h-3.5 w-20" /> : null}
        <Skeleton className={cn("h-7", titleWidth)} />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      {withAction ? <Skeleton className="h-11 w-32 rounded-full" /> : null}
    </div>
  );
}

function ListRowSkeleton() {
  return (
    <div className="flex min-h-16 items-center justify-between gap-3 py-3.5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <Skeleton className="h-6 w-16 shrink-0 rounded-full" />
    </div>
  );
}

function SongRowSkeleton() {
  return (
    <div className="flex min-h-16 items-center justify-between gap-3 py-3.5">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Skeleton className="h-4 w-5 shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>
      <Skeleton className="size-6 shrink-0 rounded-full" />
    </div>
  );
}

export function RepertoirePageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar repertório"
      className="space-y-6"
    >
      <PageHeaderSkeleton titleWidth="w-36" />
      <div className="flex flex-col gap-3 sm:flex-row">
        <Skeleton className="h-11 flex-1 rounded-full" />
        <Skeleton className="h-13 w-56 rounded-2xl" />
      </div>
      <div className="surface divide-y divide-border px-4 sm:px-5">
        {Array.from({ length: 6 }).map((_, index) => (
          <SongRowSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

export function SongFormPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar formulário"
      className="space-y-6"
    >
      <PageHeaderSkeleton titleWidth="w-48" withBack withAction={false} />
      <div className="surface space-y-5 p-5 sm:p-6">
        <FieldSkeleton />
        <FieldSkeleton />
        <div className="grid gap-5 sm:grid-cols-2">
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
        <FieldSkeleton />
        <div className="space-y-5 border-t border-border pt-5">
          <Skeleton className="h-4 w-32" />
          <FieldSkeleton />
        </div>
        <Skeleton className="h-11 w-40 rounded-full" />
      </div>
    </div>
  );
}

export function EditSongPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar música"
      className="space-y-8"
    >
      <PageHeaderSkeleton titleWidth="w-52" withBack />
      <div className="surface space-y-5 p-5 sm:p-6">
        <Skeleton className="h-5 w-40" />
        <FieldSkeleton />
        <FieldSkeleton />
        <div className="grid gap-5 sm:grid-cols-2">
          <FieldSkeleton />
          <FieldSkeleton />
        </div>
        <Skeleton className="h-11 w-40 rounded-full" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-24" />
        <div className="surface divide-y divide-border px-4 sm:px-5">
          <ListRowSkeleton />
          <ListRowSkeleton />
        </div>
      </div>
      <div className="surface space-y-5 p-5 sm:p-6">
        <Skeleton className="h-5 w-36" />
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-44 rounded-full" />
      </div>
    </div>
  );
}

export function InvitePageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar convite"
      className="space-y-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="surface space-y-5 p-5 sm:p-6">
        <Skeleton className="h-14 w-full rounded-xl" />
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    </div>
  );
}

export function ResetPasswordPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar redefinição de palavra-passe"
      className="space-y-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="surface space-y-5 p-5 sm:p-6">
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    </div>
  );
}

export function HomePageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar início"
      className="space-y-8"
    >
      <div className="surface space-y-4 p-5 sm:p-6">
        <Skeleton className="h-6 w-32 rounded-full" />
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-11 w-32 rounded-full" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-24" />
        <div className="surface divide-y divide-border px-4 sm:px-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <SongRowSkeleton key={index} />
          ))}
        </div>
      </div>
      <Skeleton className="h-20 w-full rounded-2xl" />
    </div>
  );
}

export function EventsPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar eventos"
      className="space-y-6"
    >
      <PageHeaderSkeleton titleWidth="w-32" />
      <div className="surface divide-y divide-border px-4 sm:px-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <ListRowSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

export function EventDetailPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar evento"
      className="space-y-8"
    >
      <div className="space-y-4 border-b border-border pb-5">
        <div className="space-y-2.5">
          <Skeleton className="h-3.5 w-16" />
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-7 w-56 max-w-full" />
          </div>
          <Skeleton className="h-4 w-52" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-11 w-28 rounded-full" />
          <Skeleton className="h-11 w-36 rounded-full" />
          <Skeleton className="h-11 w-28 rounded-full" />
        </div>
      </div>
      <div className="surface space-y-4 p-5">
        <Skeleton className="h-5 w-36" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-40 rounded-full" />
          <Skeleton className="h-8 w-36 rounded-full" />
        </div>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-44" />
        <div className="surface divide-y divide-border px-4 sm:px-5">
          {Array.from({ length: 4 }).map((_, index) => (
            <SongRowSkeleton key={index} />
          ))}
        </div>
      </div>
      <div className="surface space-y-5 p-5">
        <Skeleton className="h-5 w-32" />
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-44 rounded-full" />
      </div>
    </div>
  );
}

export function PublicPageSkeleton() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="A carregar página pública"
      className="min-h-dvh bg-background px-5 py-7 sm:px-8 sm:py-10"
    >
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex justify-between border-b border-border pb-5">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
        <div className="space-y-2.5">
          <Skeleton className="h-6 w-32 rounded-full" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="surface divide-y divide-border px-4 sm:px-5">
          <SongRowSkeleton />
          <SongRowSkeleton />
          <SongRowSkeleton />
          <SongRowSkeleton />
        </div>
      </div>
    </main>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar perfil"
      className="space-y-8"
    >
      <div className="space-y-4 border-b border-border pb-5">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-60" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-24 rounded-full" />
          <Skeleton className="h-11 w-20 rounded-full" />
        </div>
      </div>
      <div className="surface space-y-5 p-5 sm:p-6">
        <Skeleton className="h-5 w-32" />
        <FieldSkeleton />
        <Skeleton className="h-11 w-36 rounded-full" />
      </div>
      <div className="surface space-y-4 p-5 sm:p-6">
        <Skeleton className="h-5 w-44" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-24 rounded-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function LoginPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar início de sessão"
      className="space-y-7"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-full max-w-xs" />
      </div>
      <div className="surface space-y-5 p-5 sm:p-6">
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-full rounded-full" />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    </div>
  );
}

export function PrivacyPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar privacidade"
      className="space-y-8"
    >
      <PageHeaderSkeleton titleWidth="w-72" withAction={false} />
      <div className="surface divide-y divide-border">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-3 p-5 sm:p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function StatusPageSkeleton() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="A carregar página"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-5 py-10"
    >
      <Skeleton className="h-24 w-40 rounded-2xl" />
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="h-4 w-80 max-w-full" />
      <Skeleton className="h-4 w-64 max-w-full" />
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Skeleton className="h-11 w-36 rounded-full" />
        <Skeleton className="h-11 w-32 rounded-full" />
      </div>
    </main>
  );
}

export function OfflineEventsPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar eventos offline"
      className="space-y-6"
    >
      <PageHeaderSkeleton titleWidth="w-52" withBack withAction={false} />
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="surface space-y-3 p-4 sm:p-5">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
            <div className="space-y-2 border-t border-border pt-3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function OfflineRepertoirePageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar repertório offline"
      className="space-y-8"
    >
      <PageHeaderSkeleton titleWidth="w-56" withBack withAction={false} />
      {Array.from({ length: 2 }).map((_, section) => (
        <div key={section} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-6 w-10 rounded-full" />
          </div>
          <div className="surface divide-y divide-border px-4 sm:px-5">
            {Array.from({ length: 3 }).map((_, row) => (
              <SongRowSkeleton key={row} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminInvitesPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="A carregar convites"
      className="space-y-8"
    >
      <PageHeaderSkeleton titleWidth="w-64" withAction={false} />
      <div className="surface space-y-5 p-5 sm:p-6">
        <Skeleton className="h-5 w-28" />
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-40 rounded-full" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-5 w-36" />
        <div className="surface divide-y divide-border px-4 sm:px-5">
          <ListRowSkeleton />
          <ListRowSkeleton />
          <ListRowSkeleton />
        </div>
      </div>
    </div>
  );
}
