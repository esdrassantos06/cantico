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
import {
  createUsersSearchIndex,
  searchUserIds,
} from "@/lib/search";
import { useDebouncedValue } from "@/lib/search/use-debounced-value";
import { cn } from "@/lib/utils";

interface EventMinisterFormProps {
  eventId: string;
  users: UserOption[];
}

export function EventMinisterForm({ eventId, users }: EventMinisterFormProps) {
  const [result, setResult] = useState<EventFormState | null>(null);
  const [memberQuery, setMemberQuery] = useState("");
  const debouncedQuery = useDebouncedValue(memberQuery);
  const userSearchIndex = useMemo(
    () => createUsersSearchIndex(users),
    [users],
  );
  const {
    register,
    handleSubmit,
    control,
    setValue,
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
    if (!debouncedQuery.trim()) return users;
    const ids = searchUserIds(userSearchIndex, debouncedQuery);
    const byId = new Map(
      users.map((userOption) => [userOption.id, userOption]),
    );
    return ids
      .map((id) => byId.get(id))
      .filter((userOption): userOption is UserOption => userOption !== undefined);
  }, [users, userSearchIndex, debouncedQuery]);

  async function onSubmit(values: EventMinisterInput) {
    setResult(null);
    const response = await upsertEventMinisterAction(values);
    if (response?.error || response?.success) setResult(response);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-4"
    >
      <input type="hidden" {...register("eventId")} />

      <div className="space-y-1.5">
        <label htmlFor="minister-search" className="text-sm font-medium">
          Membro
        </label>
        <input
          id="minister-search"
          type="search"
          value={memberQuery}
          onChange={(event) => setMemberQuery(event.target.value)}
          maxLength={120}
          placeholder="Buscar por nome ou email..."
          className="w-full h-11 rounded-lg border border-input bg-background px-3.5 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <input type="hidden" {...register("userId")} />
        {filteredUsers.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            Nenhum membro encontrado.
          </p>
        ) : (
          <div className="max-h-56 overflow-y-auto divide-y divide-border rounded-lg border border-border">
            {filteredUsers.map((userOption) => {
              const active = userOption.id === selectedUserId;
              return (
                <button
                  key={userOption.id}
                  type="button"
                  onClick={() =>
                    setValue("userId", userOption.id, {
                      shouldValidate: true,
                    })
                  }
                  className={cn(
                    "w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left min-h-11 transition-colors",
                    active ? "bg-secondary" : "hover:bg-secondary/60",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium truncate">
                      {userOption.name}
                    </span>
                    <span className="block text-xs text-muted-foreground truncate">
                      {userOption.email}
                    </span>
                  </span>
                  {active ? (
                    <span className="text-xs font-medium text-primary shrink-0">
                      Selecionado
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
        {errors.userId ? (
        <p role="alert" className="text-xs text-destructive">
          {errors.userId?.message}
        </p>
      ) : null}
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

      <label className="inline-flex items-center gap-2 text-sm min-h-11">
        <input
          type="checkbox"
          className="size-4 rounded border-input accent-foreground"
          {...register("isMinister")}
        />
        Autorizar como ministro neste evento
      </label>

      <FormMessage
        message={result?.error ?? result?.success}
        tone={result?.error ? "error" : "success"}
      />

      <div className="pt-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-foreground text-background px-5 text-sm font-medium min-h-11 hover:opacity-90 transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? "Salvando..." : "Adicionar ou atualizar membro"}
        </button>
      </div>
    </form>
  );
}
