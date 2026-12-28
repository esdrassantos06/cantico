"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  upsertEventMinisterAction,
  type EventFormState,
} from "@/app/eventos/actions";
import { FormField, FormMessage } from "@/components/ui/form-field";
import {
  eventMinisterSchema,
  type EventMinisterInput,
} from "@/lib/events/policy";
import type { UserOption } from "@/lib/events/types";
import { createUsersSearchIndex, searchUserIds } from "@/lib/search";
import { useDebouncedValue } from "@/lib/search/use-debounced-value";
import { cn } from "@/lib/utils";
import { Check, Search } from "lucide-react";

interface EventMinisterFormProps {
  eventId: string;
  users: UserOption[];
}

export function EventMinisterForm({ eventId, users }: EventMinisterFormProps) {
  const [result, setResult] = useState<EventFormState | null>(null);
  const [memberQuery, setMemberQuery] = useState("");
  const debouncedQuery = useDebouncedValue(memberQuery);
  const normalizedQuery = debouncedQuery.trim();
  const userSearchIndex = useMemo(
    () => (normalizedQuery ? createUsersSearchIndex(users) : null),
    [users, normalizedQuery],
  );
  const {
    register,
    handleSubmit,
    control,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<EventMinisterInput>({
    mode: "onTouched",
    resolver: zodResolver(eventMinisterSchema),
    defaultValues: {
      eventId,
      userId: "",
      assignment: "",
      isMinister: false,
    },
  });

  const selectedUserId = useWatch({ control, name: "userId" });
  const filteredUsers = useMemo(() => {
    if (!normalizedQuery || !userSearchIndex) return users;
    const ids = searchUserIds(userSearchIndex, normalizedQuery);
    const byId = new Map(users.map((userOption) => [userOption.id, userOption]));
    return ids
      .map((id) => byId.get(id))
      .filter((userOption): userOption is UserOption => userOption !== undefined);
  }, [users, userSearchIndex, normalizedQuery]);

  async function onSubmit(values: EventMinisterInput) {
    setResult(null);
    const response = await upsertEventMinisterAction(values);
    if (response?.error || response?.success) setResult(response);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <input type="hidden" {...register("eventId")} />

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="minister-search" className="text-sm font-medium text-foreground">
            Membro
          </label>
          {errors.userId ? (
            <p
              id="userId-error"
              role="alert"
              className="text-right text-[11px] leading-4 font-medium text-destructive"
            >
              {errors.userId.message}
            </p>
          ) : null}
        </div>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="minister-search"
            type="search"
            value={memberQuery}
            onChange={(event) => setMemberQuery(event.target.value)}
            maxLength={120}
            aria-invalid={errors.userId ? true : undefined}
            aria-describedby={errors.userId ? "userId-error" : undefined}
            aria-controls="minister-results"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Buscar por nome ou email..."
            className="h-11 w-full rounded-lg border border-input bg-background pr-4 pl-10 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>
        <input type="hidden" {...register("userId")} />
        <p role="status" aria-live="polite" className="sr-only">
          {filteredUsers.length === 0
            ? "Nenhum membro encontrado."
            : `${filteredUsers.length} ${
                filteredUsers.length === 1
                  ? "membro disponível"
                  : "membros disponíveis"
              }.`}
        </p>
        {filteredUsers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted-foreground">
            Nenhum membro encontrado.
          </p>
        ) : (
          <div
            id="minister-results"
            role="group"
            aria-label="Membros disponíveis"
            className="max-h-56 divide-y divide-border overflow-y-auto rounded-xl border border-border bg-background"
          >
            {filteredUsers.map((userOption) => {
              const active = userOption.id === selectedUserId;
              return (
                <button
                  key={userOption.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setValue("userId", active ? "" : userOption.id, {
                      shouldValidate: true,
                    });
                    if (active) clearErrors("userId");
                  }}
                  className={cn(
                    "flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors",
                    active ? "bg-accent" : "hover:bg-secondary/60",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {userOption.name}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {userOption.email}
                    </span>
                  </span>
                  {active ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent-foreground">
                      <Check className="size-3.5" aria-hidden="true" />
                      Selecionado
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <FormField
        id="assignment"
        label="Atribuição"
        required
        maxLength={80}
        placeholder="Ex.: Violão e vocal"
        error={errors.assignment?.message}
        {...register("assignment")}
      />

      <div className="flex min-h-11 items-center gap-2.5">
        <input
          id="isMinister"
          type="checkbox"
          className="size-4 rounded border-input accent-primary"
          {...register("isMinister")}
        />
        <label htmlFor="isMinister" className="cursor-pointer text-sm">
          Autorizar como ministro neste evento
        </label>
      </div>

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary w-full sm:w-auto"
        >
          {isSubmitting ? "Salvando..." : "Adicionar ou atualizar membro"}
        </button>
      </div>
    </form>
  );
}
