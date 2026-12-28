"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Imprimir" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn btn-secondary btn-sm no-print"
    >
      <Printer className="size-3.5" aria-hidden="true" />
      {label}
    </button>
  );
}
