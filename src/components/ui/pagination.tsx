"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  itemLabel?: string;
  previousHref?: string;
  nextHref?: string;
  onPrevious?: () => void;
  onNext?: () => void;
}

function PaginationAction({
  href,
  onClick,
  disabled,
  children,
}: {
  href?: string;
  onClick?: () => void;
  disabled: boolean;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <button type="button" disabled className="btn btn-secondary btn-sm">
        {children}
      </button>
    );
  }
  if (href) {
    return (
      <Link href={href} prefetch className="btn btn-secondary btn-sm">
        {children}
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn btn-secondary btn-sm"
    >
      {children}
    </button>
  );
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  itemLabel = "itens",
  previousHref,
  nextHref,
  onPrevious,
  onNext,
}: PaginationProps) {
  if (totalPages <= 1) return null;
  const hasPrevious = page > 1;
  const hasNext = page < totalPages;

  return (
    <nav
      aria-label="Paginação"
      className="flex flex-wrap items-center justify-between gap-3 pt-1"
    >
      <p className="font-mono text-xs text-muted-foreground tabular-nums">
        Página {page} de {totalPages} · {totalItems} {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <PaginationAction
          href={hasPrevious ? previousHref : undefined}
          onClick={hasPrevious ? onPrevious : undefined}
          disabled={!hasPrevious}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Anterior
        </PaginationAction>
        <PaginationAction
          href={hasNext ? nextHref : undefined}
          onClick={hasNext ? onNext : undefined}
          disabled={!hasNext}
        >
          Próxima
          <ChevronRight className="size-4" aria-hidden="true" />
        </PaginationAction>
      </div>
    </nav>
  );
}
