"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function AuditMetadataDisclosure({ metadata }: { metadata: unknown }) {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  return (
    <div className="text-xs">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={contentId}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Metadados
        <ChevronDown
          className={cn("size-3.5 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <pre
          id={contentId}
          className="mt-2 overflow-x-auto rounded-lg bg-secondary p-3 font-mono text-[11px] whitespace-pre-wrap"
        >
          {JSON.stringify(metadata, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}
