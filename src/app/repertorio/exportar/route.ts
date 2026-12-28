import { getCurrentUser } from "@/lib/auth/session";
import { getSongsByBank } from "@/lib/repertoire/queries";
import { songsToCsv } from "@/lib/repertoire/csv";
import {
  RATE_LIMIT_RULES,
  consumeRateLimit,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return new Response("Não autenticado.", { status: 401 });
  }
  if (
    !["master", "admin", "leader"].includes(user.role) ||
    !user.enabledModules.includes("repertoire")
  ) {
    return new Response("Sem permissão para exportar o repertório.", {
      status: 403,
    });
  }
  const limit = await consumeRateLimit(
    `repertoire-export:${user.id}`,
    RATE_LIMIT_RULES.repertoireExport,
  );
  if (!limit.allowed) {
    return new Response(rateLimitErrorMessage((limit.retryAfterSeconds ?? 60)), {
      status: 429,
      headers: {
        "Retry-After": String((limit.retryAfterSeconds ?? 60)),
        "Cache-Control": "no-store",
      },
    });
  }
  const [official, external] = await Promise.all([
    getSongsByBank("official", user.organizationId),
    getSongsByBank("external", user.organizationId),
  ]);
  const csv = songsToCsv([...official, ...external]);
  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition":
        'attachment; filename="repertorio-cantico.csv"',
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
