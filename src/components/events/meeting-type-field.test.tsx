import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MeetingTypeField } from "./meeting-type-field";

describe("MeetingTypeField", () => {
  it("mostra um tipo de reunião com ensaio técnico opcional", () => {
    const html = renderToStaticMarkup(
      <MeetingTypeField
        id="meetingTypes"
        value={["monthly_meeting", "technical_rehearsal"]}
        onChangeValue={() => undefined}
      />,
    );

    expect(html).toContain("Tipo de reunião");
    expect(html).toContain("Um tipo de reunião, com Ensaio Técnico opcional");
    expect(html).toContain("Reunião Mensal");
    expect(html).toContain("Ensaio Técnico");
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(2);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(1);
  });

  it("mostra o erro associado ao grupo", () => {
    const html = renderToStaticMarkup(
      <MeetingTypeField
        id="meetingTypes"
        value={[]}
        onChangeValue={() => undefined}
        error="Escolha pelo menos um tipo de reunião."
      />,
    );

    expect(html).toContain('aria-describedby="meetingTypes-error"');
    expect(html).toContain('role="alert"');
    expect(html).toContain("Escolha pelo menos um tipo de reunião.");
  });
});
