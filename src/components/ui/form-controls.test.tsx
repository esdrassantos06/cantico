import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Checkbox,
  ColorField,
  DateField,
  FileField,
  FormNumberField,
  NumberField,
  TimeField,
} from "./form-controls";

describe("form-controls", () => {
  it("renderiza data em dd/mm/aaaa com calendário e hora padronizados", () => {
    const dateHtml = renderToStaticMarkup(
      <DateField id="event-date" defaultValue="2026-12-31" />,
    );
    const timeHtml = renderToStaticMarkup(<TimeField id="event-time" />);

    expect(dateHtml).toContain('placeholder="dd/mm/aaaa"');
    expect(dateHtml).toContain('value="31/12/2026"');
    expect(dateHtml).toContain('value="2026-12-31"');
    expect(dateHtml).not.toContain('type="date"');
    expect(dateHtml).toContain('aria-label="Abrir calendário"');
    expect(dateHtml).toContain('aria-haspopup="dialog"');
    expect(dateHtml).toContain('aria-expanded="false"');
    expect(dateHtml).toContain("tabular-nums");
    expect(dateHtml).toContain("min-w-0");
    expect(dateHtml).toContain("max-w-full");
    expect(timeHtml).toContain('placeholder="hh:mm"');
    expect(timeHtml).not.toContain('type="time"');
    expect(timeHtml).toContain('aria-label="Abrir seletor de hora"');
    expect(timeHtml).toContain('aria-haspopup="dialog"');
    expect(timeHtml).toContain('aria-expanded="false"');
    expect(timeHtml).toContain("tabular-nums");
    expect(timeHtml).toContain("min-w-0");
    expect(timeHtml).toContain("max-w-full");
  });

  it("renderiza número com botões de incremento e decremento", () => {
    const html = renderToStaticMarkup(
      <NumberField id="bpm" min={20} max={400} step={1} defaultValue="120" />,
    );

    expect(html).toContain('type="number"');
    expect(html).toContain('inputMode="numeric"');
    expect(html).toContain('aria-label="Diminuir"');
    expect(html).toContain('aria-label="Aumentar"');
    expect(html).toContain("min-w-0");
    expect(html).toContain("max-w-full");
  });

  it("integra campos numéricos em formulários com label e erro", () => {
    const html = renderToStaticMarkup(
      <FormNumberField
        id="bpm"
        label="BPM (opcional)"
        error="BPM inválido."
        hint="Entre 20 e 400."
      />,
    );

    expect(html).toContain('for="bpm"');
    expect(html).toContain("BPM (opcional)");
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="bpm-hint bpm-error"');
  });

  it("padroniza checkbox, cor e ficheiro", () => {
    const checkboxHtml = renderToStaticMarkup(<Checkbox id="verified" />);
    const colorHtml = renderToStaticMarkup(<ColorField id="color" />);
    const fileHtml = renderToStaticMarkup(<FileField id="file" />);

    expect(checkboxHtml).toContain('type="checkbox"');
    expect(checkboxHtml).toContain("peer sr-only");
    expect(checkboxHtml).toContain("peer-checked:bg-primary");
    expect(checkboxHtml).not.toContain("accent-primary");
    expect(colorHtml).not.toContain('type="color"');
    expect(colorHtml).toContain('aria-haspopup="dialog"');
    expect(colorHtml).toContain('aria-expanded="false"');
    expect(colorHtml).toContain('type="hidden"');
    expect(fileHtml).toContain('type="file"');
    expect(fileHtml).toContain("sr-only");
    expect(fileHtml).toContain("Escolher ficheiro");
    expect(fileHtml).toContain("min-h-11");
    expect(fileHtml).toContain("max-w-full");
  });
});
