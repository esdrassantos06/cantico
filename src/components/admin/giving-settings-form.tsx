"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { updateGivingOptionsAction } from "@/app/home/actions";
import { fieldClassName } from "@/components/ui/form-field";
import { cn } from "@/lib/utils";

export type GivingOptionValue = { method: string; details: string };

export function GivingSettingsForm({
  initialOptions,
}: {
  initialOptions: GivingOptionValue[];
}) {
  const router = useRouter();
  const [options, setOptions] = useState<GivingOptionValue[]>(initialOptions);
  const [pending, startTransition] = useTransition();
  const hasIncompleteOptions = options.some(
    (option) => !option.method.trim() || !option.details.trim(),
  );

  function update(
    index: number,
    field: keyof GivingOptionValue,
    value: string,
  ) {
    setOptions((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  function save() {
    if (pending) return;
    startTransition(async () => {
      const result = await updateGivingOptionsAction({ options });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Opções de dízimos e ofertas guardadas.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-muted-foreground">
        Cada opção precisa de método e dados para aparecer na página inicial
        (ex.: MB Way e o número, ou IBAN). Opções sem dados não são mostradas.
        Máximo de 10.
      </p>
      <div className="space-y-2">
        {options.map((option, index) => (
          <div
            key={index}
            className="grid gap-2 rounded-xl border border-border bg-background p-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)_auto] sm:items-end"
          >
            <div className="space-y-1">
              <label
                htmlFor={`giving-method-${index}`}
                className="text-[11px] font-medium text-muted-foreground"
              >
                Método *
              </label>
              <input
                id={`giving-method-${index}`}
                required
                value={option.method}
                onChange={(event) =>
                  update(index, "method", event.target.value)
                }
                maxLength={80}
                disabled={pending}
                placeholder="Ex.: PIX"
                className={cn(fieldClassName, "text-sm")}
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor={`giving-details-${index}`}
                className="text-[11px] font-medium text-muted-foreground"
              >
                Dados / descrição *
              </label>
              <input
                id={`giving-details-${index}`}
                required
                value={option.details}
                onChange={(event) =>
                  update(index, "details", event.target.value)
                }
                maxLength={300}
                disabled={pending}
                placeholder="Ex.: IBAN ou chave PIX"
                className={cn(fieldClassName, "text-sm")}
              />
            </div>
            <button
              type="button"
              onClick={() =>
                setOptions((current) => current.filter((_, i) => i !== index))
              }
              disabled={pending}
              aria-label={`Remover opção ${option.method || index + 1}`}
              className="inline-flex size-11 items-center justify-center rounded-full text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            setOptions((current) => [...current, { method: "", details: "" }])
          }
          disabled={pending || options.length >= 10}
          className="btn btn-secondary btn-sm"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Adicionar opção
        </button>
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="btn btn-primary btn-sm"
        >
          <Save className="size-3.5" aria-hidden="true" />
          {pending ? "A guardar..." : "Guardar dízimos e ofertas"}
        </button>
      </div>
      {hasIncompleteOptions ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Preenche o método e os dados de todas as opções para poderes guardar.
        </p>
      ) : null}
      {options.length >= 10 ? (
        <p className="text-[11px] text-muted-foreground">
          Limite de 10 opções atingido.
        </p>
      ) : null}
    </div>
  );
}
