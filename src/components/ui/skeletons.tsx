import { cn } from "@/lib/utils";

function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("rounded-md bg-secondary motion-safe:animate-pulse", className)}
    />
  );
}

function FieldSkeleton() {
  return (
    <div className="space-y-1.5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-11 w-full rounded-lg" />
    </div>
  );
}

function ListRowSkeleton() {
  return (
    <div className="flex items-center justify-between gap-3 py-3.5 min-h-14">
      <div className="flex-1 min-w-0 space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="size-8 rounded-full" />
    </div>
  );
}

export function RepertoirePageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando repertório"
      className="space-y-6"
    >
      <div className="flex items-end justify-between gap-3 pb-4 border-b border-border">
        <div className="space-y-2">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <Skeleton className="h-11 flex-1 rounded-full" />
        <Skeleton className="h-11 w-44 rounded-full" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: 6 }).map((_, index) => (
          <ListRowSkeleton key={index} />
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
      aria-label="Carregando formulário"
      className="space-y-6"
    >
      <div className="pb-4 border-b border-border space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="space-y-4">
        <FieldSkeleton />
        <FieldSkeleton />
        <FieldSkeleton />
        <div className="pt-2 border-t border-border space-y-4">
          <Skeleton className="h-4 w-32" />
          <FieldSkeleton />
          <FieldSkeleton />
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
      aria-label="Carregando música"
      className="space-y-8"
    >
      <div className="pb-4 border-b border-border space-y-2">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-40" />
      </div>
      <div className="space-y-4">
        <FieldSkeleton />
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-48 rounded-full" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-4 w-24" />
        <div className="divide-y divide-border">
          <ListRowSkeleton />
          <ListRowSkeleton />
        </div>
        <div className="pt-2 space-y-4">
          <FieldSkeleton />
          <FieldSkeleton />
          <FieldSkeleton />
          <Skeleton className="h-11 w-44 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function InvitePageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando convite"
      className="space-y-6"
    >
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-14" />
          <Skeleton className="h-5 w-44" />
        </div>
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    </div>
  );
}

export function AdminInvitesPageSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Carregando convites"
      className="space-y-8"
    >
      <div className="pb-4 border-b border-border space-y-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-4 w-28" />
        <FieldSkeleton />
        <FieldSkeleton />
        <Skeleton className="h-11 w-40 rounded-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-36" />
        <div className="divide-y divide-border">
          <ListRowSkeleton />
          <ListRowSkeleton />
          <ListRowSkeleton />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-24" />
        <div className="divide-y divide-border">
          <ListRowSkeleton />
          <ListRowSkeleton />
        </div>
      </div>
    </div>
  );
}
