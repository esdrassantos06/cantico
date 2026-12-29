"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { upsertEventMinisterAction } from "@/app/eventos/actions";
import { AssignmentField } from "@/components/events/assignment-field";
import { Checkbox } from "@/components/ui/form-controls";
import {
  eventMinisterSchema,
  type EventMinisterInput,
} from "@/lib/events/policy";
import type { UserOption } from "@/lib/events/types";
import { createUsersSearchIndex, searchUserIds } from "@/lib/search";
import { useDebouncedValue } from "@/lib/search/use-debounced-value";
import { Check, Search } from "lucide-react";

interface EventMinisterFormProps {
  eventId: string;
  users: UserOption[];
  existingMinisters?: {
    userId: string;
    assignment: string;
    isMinister: boolean;
  }[];
}

export function EventMinisterForm({
  eventId,
  users,
  existingMinisters = [],
}: EventMinisterFormProps) {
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
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EventMinisterInput>({
    mode: "onTouched",
    resolver: zodResolver(eventMinisterSchema),
    defaultValues: {
      eventId,
      userId: "",
      isGuest: false,
      assignment: "",
      isMinister: false,
    },
  });

  const selectedUserId = useWatch({ control, name: "userId" });
  const isGuest = Boolean(useWatch({ control, name: "isGuest" }));
  const selectedUser = users.find(
    (userOption) => userOption.id === selectedUserId,
  );
  const existingMember = existingMinisters.find(
    (member) => member.userId === selectedUserId,
  );
  const filteredUsers = useMemo(() => {
    if (!normalizedQuery || !userSearchIndex) return users;
    const ids = searchUserIds(userSearchIndex, normalizedQuery);
    const byId = new Map(
      users.map((userOption) => [userOption.id, userOption]),
    );
    return ids
      .map((id) => byId.get(id))
      .filter(
        (userOption): userOption is UserOption => userOption !== undefined,
      );
  }, [users, userSearchIndex, normalizedQuery]);

  async function onSubmit(values: EventMinisterInput) {
    const response = await upsertEventMinisterAction(values);
    if (response?.error) {
      toast.error(response.error);
      return;
    }
    if (response?.success) {
      toast.success(response.success);
      reset({
        eventId,
        userId: "",
        isGuest: false,
        assignment: "",
        isMinister: false,
      });
      setMemberQuery("");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <input type="hidden" {...register("eventId")} />

      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Adicionar ou atualizar membro</h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Escolha um membro da organização, os instrumentos ou funções e se fica
          autorizado como ministro neste evento. Se já estiver na equipa, os
          dados são carregados para atualizar.
        </p>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <label
            htmlFor="minister-search"
            className="text-sm font-medium text-foreground"
          >
            Membro da organização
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
        <input type="hidden" {...register("userId")} />
        <fieldset
          disabled={isGuest}
          aria-disabled={isGuest}
          className={
            isGuest ? "min-w-0 space-y-2 opacity-50" : "min-w-0 space-y-2"
          }
        >
          {selectedUser ? (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setValue("userId", "", { shouldValidate: true });
                  setValue("assignment", "");
                  setValue("isMinister", false);
                  setMemberQuery("");
                  clearErrors("userId");
                }}
                className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-primary/30 bg-accent/60 px-3.5 py-2.5 text-left transition-colors hover:bg-accent"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {selectedUser.name}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {selectedUser.email}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent-foreground">
                  <Check className="size-3.5" aria-hidden="true" />
                  {existingMember ? "Na equipa · trocar" : "Novo · trocar"}
                </span>
              </button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {existingMember
                  ? "Este membro já está escalado. Guarde para atualizar o instrumento ou a permissão de ministro."
                  : "Este membro ainda não está escalado neste evento."}{" "}
                Clique no cartão para trocar de membro.
              </p>
            </div>
          ) : (
            <>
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
                  aria-controls={
                    filteredUsers.length > 0 ? "minister-results" : undefined
                  }
                  enterKeyHint="search"
                  autoComplete="off"
                  placeholder="Pesquisar por nome ou email..."
                  className="h-11 w-full rounded-lg border border-input bg-background pr-4 pl-10 text-sm placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                />
              </div>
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
                  {filteredUsers.map((userOption) => (
                    <button
                      key={userOption.id}
                      type="button"
                      onClick={() => {
                        const existing = existingMinisters.find(
                          (member) => member.userId === userOption.id,
                        );
                        setValue("userId", userOption.id, {
                          shouldValidate: true,
                        });
                        setValue("assignment", existing?.assignment ?? "");
                        setValue("isMinister", existing?.isMinister ?? false);
                        setMemberQuery("");
                      }}
                      className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-secondary/60"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {userOption.name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {userOption.email}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </fieldset>
        {isGuest ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Convidado sem conta não pertence à organização. A seleção de membro
            fica bloqueada até guardar o convidado.
          </p>
        ) : null}
      </div>

      <div className="flex min-h-11 items-center gap-2.5">
        <Controller
          control={control}
          name="isGuest"
          render={({ field }) => (
            <Checkbox
              id="isGuest"
              checked={field.value}
              onChange={(event) => {
                field.onChange(event);
                if (event.target.checked) {
                  setValue("userId", "");
                  clearErrors("userId");
                  setMemberQuery("");
                }
              }}
            />
          )}
        />
        <label htmlFor="isGuest" className="cursor-pointer text-sm">
          Convidado(a) sem conta
        </label>
      </div>

      <Controller
        control={control}
        name="assignment"
        render={({ field, fieldState }) => (
          <AssignmentField
            key={selectedUserId || "new"}
            id="assignment"
            label="Instrumentos e funções"
            required
            value={field.value}
            onChangeValue={field.onChange}
            disabled={isSubmitting}
            error={fieldState.error?.message ?? errors.assignment?.message}
          />
        )}
      />

      <div className="flex min-h-11 items-center gap-2.5">
        <Checkbox id="isMinister" {...register("isMinister")} />
        <label htmlFor="isMinister" className="cursor-pointer text-sm">
          Autorizar como ministro neste evento
        </label>
      </div>

      <div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary w-full sm:w-auto"
        >
          {isSubmitting
            ? "A guardar..."
            : existingMember
              ? "Atualizar membro da equipa"
              : "Adicionar à equipa"}
        </button>
      </div>
    </form>
  );
}
