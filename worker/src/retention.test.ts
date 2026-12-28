import { describe, expect, it, vi } from "vitest";
import type { Pool } from "pg";
import {
  cleanupRetainedData,
  retentionCutoff,
  TERMINAL_JOB_STATUSES,
} from "./retention";

describe("worker retention", () => {
  it("calcula o limite de retenção em dias", () => {
    expect(
      retentionCutoff(90, new Date("2026-06-01T00:00:00.000Z")).toISOString(),
    ).toBe("2026-03-03T00:00:00.000Z");
  });

  it("só apaga jobs em estados terminais e usa o limite para logs e auditoria", async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rowCount: 2 })
      .mockResolvedValueOnce({ rowCount: 5 })
      .mockResolvedValueOnce({ rowCount: 1 });
    const pool = { query } as unknown as Pool;
    const now = new Date("2026-06-01T00:00:00.000Z");

    const result = await cleanupRetainedData(pool, {
      notificationRetentionDays: 90,
      auditRetentionDays: 365,
      now,
    });

    expect(result).toEqual({
      notificationJobsDeleted: 2,
      notificationLogsDeleted: 5,
      auditLogsDeleted: 1,
    });
    const [jobSql, jobParams] = query.mock.calls[0] as [string, unknown[]];
    expect(jobSql).toContain("status = ANY($1::text[])");
    expect(jobSql).toContain("updated_at < $2");
    expect(jobParams?.[0]).toEqual([...TERMINAL_JOB_STATUSES]);
    expect(jobParams?.[0]).not.toContain("pending");
    expect(jobParams?.[0]).not.toContain("processing");
    expect((jobParams?.[1] as Date).toISOString()).toBe(
      "2026-03-03T00:00:00.000Z",
    );
    const [logSql, logParams] = query.mock.calls[1] as [string, unknown[]];
    expect(logSql).toContain("notification_log");
    expect((logParams?.[0] as Date).toISOString()).toBe(
      "2026-03-03T00:00:00.000Z",
    );
    const [auditSql, auditParams] = query.mock.calls[2] as [string, unknown[]];
    expect(auditSql).toContain("audit_log");
    expect((auditParams?.[0] as Date).toISOString()).toBe(
      "2025-06-01T00:00:00.000Z",
    );
  });
});
