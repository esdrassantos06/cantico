import { parsePublicEnv } from "@/lib/env";
import { buildEventIcs } from "@/lib/sharing/ics";
import { getPublicEventByToken } from "@/lib/sharing/queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const event = await getPublicEventByToken(token);
  if (!event) {
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const domain = new URL(parsePublicEnv().NEXT_PUBLIC_APP_URL).hostname;
  const ics = buildEventIcs(
    {
      id: event.id,
      name: event.name,
      eventDate: event.eventDate,
      startTime: event.startTime,
      calendarSequence: event.calendarSequence,
      description: `Escala de ${event.name} publicada no Cântico.`,
    },
    { domain },
  );

  return new Response(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="evento-${event.id.slice(0, 8)}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
