"use client";

import { MinistryIcon } from "@/components/organizations/ministry-icon";
import {
  MINISTRY_ICON_KEYS,
  MINISTRY_ICON_LABELS,
  parseMinistryIconKey,
} from "@/lib/organizations/ministry-icons";

export function MinistryIconPicker({
  defaultValue = "users",
  disabled = false,
}: {
  defaultValue?: string;
  disabled?: boolean;
}) {
  const selected = parseMinistryIconKey(defaultValue);
  return (
    <div className="flex flex-wrap gap-2">
      {MINISTRY_ICON_KEYS.map((icon) => (
        <label
          key={icon}
          title={MINISTRY_ICON_LABELS[icon]}
          className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-input hover:text-foreground has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-2 has-focus-visible:ring-ring"
        >
          <input
            type="radio"
            name="ministryIcon"
            value={icon}
            defaultChecked={icon === selected}
            disabled={disabled}
            aria-label={MINISTRY_ICON_LABELS[icon]}
            className="sr-only"
          />
          <MinistryIcon icon={icon} />
        </label>
      ))}
    </div>
  );
}
