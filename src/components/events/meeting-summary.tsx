import { NotebookText, Quote } from "lucide-react";
import type { MeetingSummaryBlock } from "@/lib/events/policy";

function listItems(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function MeetingSummary({
  blocks,
  ariaLabel = "Sumário da reunião",
}: {
  blocks: MeetingSummaryBlock[];
  ariaLabel?: string;
}) {
  if (blocks.length === 0) return null;

  return (
    <section aria-label={ariaLabel} className="space-y-3">
      <h2 className="section-title flex items-center gap-2">
        <NotebookText className="size-4 text-primary" aria-hidden="true" />
        Sumário da reunião
      </h2>
      <article className="surface space-y-4 p-5 sm:p-6">
        {blocks.map((block, index) => {
          if (block.type === "heading") {
            return (
              <h3
                key={index}
                className="text-xl leading-tight font-semibold tracking-[-0.02em] text-balance"
              >
                {block.text}
              </h3>
            );
          }
          if (block.type === "subheading") {
            return (
              <h4
                key={index}
                className="text-base leading-snug font-semibold text-foreground"
              >
                {block.text}
              </h4>
            );
          }
          if (block.type === "quote") {
            return (
              <blockquote
                key={index}
                className="rounded-xl bg-secondary/60 px-4 py-3 text-sm leading-relaxed text-foreground italic"
              >
                <Quote
                  className="mb-1.5 size-4 text-primary"
                  aria-hidden="true"
                />
                <p className="whitespace-pre-wrap">{block.text}</p>
              </blockquote>
            );
          }
          if (block.type === "list") {
            const items = listItems(block.text);
            if (items.length === 0) return null;
            return (
              <ul
                key={index}
                className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground marker:text-primary"
              >
                {items.map((item, itemIndex) => (
                  <li key={itemIndex} className="whitespace-pre-wrap">
                    {item}
                  </li>
                ))}
              </ul>
            );
          }
          return (
            <p
              key={index}
              className="max-w-[70ch] text-sm leading-relaxed whitespace-pre-wrap text-foreground/90"
            >
              {block.text}
            </p>
          );
        })}
      </article>
    </section>
  );
}
