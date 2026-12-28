import { and, desc, eq, gte, ilike, lte, type SQL } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { auditLog, user } from "@/lib/db/schema";
import { getActiveOrganizationForUser } from "@/lib/organizations/context";
import { getClientIp } from "./rate-limit";

const FORBIDDEN_METADATA_KEY =
  /token|password|secret|private.?key|api.?key|authorization|cookie|email.?body|html|push|payload/i;

function sanitizeValue(value: unknown, depth: number): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return value.slice(0, 500);
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Date) return value.toISOString();
  if (depth >= 4) return "[omitido]";
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const sanitized: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      if (FORBIDDEN_METADATA_KEY.test(key)) continue;
      sanitized[key] = sanitizeValue(item, depth + 1);
    }
    return sanitized;
  }
  return undefined;
}

export function sanitizeAuditMetadata(
  metadata: Record<string, unknown> | undefined,
): Record<string, unknown> | null {
  if (!metadata) return null;
  return sanitizeValue(metadata, 0) as Record<string, unknown>;
}

export type RecordAuditInput = {
  actorUserId: string | null;
  organizationId?: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
};

export async function recordAudit(input: RecordAuditInput): Promise<void> {
  let ip: string | null = null;
  try {
    ip = getClientIp(await headers());
  } catch {
    ip = null;
  }

  let organizationId = input.organizationId;
  if (!organizationId && input.actorUserId) {
    try {
      organizationId = (
        await getActiveOrganizationForUser(input.actorUserId)
      )?.organizationId;
    } catch {
      organizationId = undefined;
    }
  }
  if (!organizationId) return;

  try {
    await getDb()
      .insert(auditLog)
      .values({
        organizationId,
        actorUserId: input.actorUserId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        metadata: sanitizeAuditMetadata(input.metadata),
        ip: ip && ip !== "unknown" ? ip : null,
      });
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        scope: "audit",
        event: "audit_write_failed",
        action: input.action,
        message: error instanceof Error ? error.message : "Erro desconhecido",
      }),
    );
  }
}

export type AuditFilters = {
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
  page?: number;
};

const AUDIT_PAGE_SIZE = 50;

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

export async function listAuditLogs(
  filters: AuditFilters,
  organizationId: string,
) {
  const conditions: SQL[] = [eq(auditLog.organizationId, organizationId)];
  if (filters.action?.trim()) {
    conditions.push(
      ilike(auditLog.action, `%${escapeLike(filters.action.trim())}%`),
    );
  }
  if (filters.entityType?.trim()) {
    conditions.push(
      ilike(
        auditLog.entityType,
        `%${escapeLike(filters.entityType.trim())}%`,
      ),
    );
  }
  if (filters.from && /^\d{4}-\d{2}-\d{2}$/.test(filters.from)) {
    conditions.push(gte(auditLog.createdAt, new Date(`${filters.from}T00:00:00.000Z`)));
  }
  if (filters.to && /^\d{4}-\d{2}-\d{2}$/.test(filters.to)) {
    conditions.push(lte(auditLog.createdAt, new Date(`${filters.to}T23:59:59.999Z`)));
  }

  const page = Math.max(1, filters.page ?? 1);
  const rows = await getDb()
    .select({
      id: auditLog.id,
      actorUserId: auditLog.actorUserId,
      actorName: user.name,
      action: auditLog.action,
      entityType: auditLog.entityType,
      entityId: auditLog.entityId,
      metadata: auditLog.metadata,
      ip: auditLog.ip,
      createdAt: auditLog.createdAt,
    })
    .from(auditLog)
    .leftJoin(user, eq(user.id, auditLog.actorUserId))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(auditLog.createdAt))
    .limit(AUDIT_PAGE_SIZE + 1)
    .offset((page - 1) * AUDIT_PAGE_SIZE);

  return {
    items: rows.slice(0, AUDIT_PAGE_SIZE),
    hasNext: rows.length > AUDIT_PAGE_SIZE,
    page,
  };
}

export const AUDIT_PAGE_SIZE_VALUE = AUDIT_PAGE_SIZE;
