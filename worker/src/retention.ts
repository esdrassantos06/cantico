import type { Pool } from "pg";

export const TERMINAL_JOB_STATUSES = [
  "sent",
  "failed",
  "cancelled",
  "skipped",
] as const;

export function retentionCutoff(days: number, now: Date = new Date()): Date {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

export type RetentionCleanupResult = {
  notificationJobsDeleted: number;
  notificationLogsDeleted: number;
  auditLogsDeleted: number;
};

export async function cleanupRetainedData(
  pool: Pool,
  options: {
    notificationRetentionDays: number;
    auditRetentionDays: number;
    now?: Date;
  },
): Promise<RetentionCleanupResult> {
  const now = options.now ?? new Date();
  const notificationCutoff = retentionCutoff(
    options.notificationRetentionDays,
    now,
  );
  const auditCutoff = retentionCutoff(options.auditRetentionDays, now);

  const jobs = await pool.query(
    `DELETE FROM notification_job
     WHERE status = ANY($1::text[])
       AND updated_at < $2`,
    [[...TERMINAL_JOB_STATUSES], notificationCutoff],
  );
  const logs = await pool.query(
    `DELETE FROM notification_log
     WHERE created_at < $1`,
    [notificationCutoff],
  );
  const audits = await pool.query(
    `DELETE FROM audit_log
     WHERE created_at < $1`,
    [auditCutoff],
  );

  return {
    notificationJobsDeleted: jobs.rowCount ?? 0,
    notificationLogsDeleted: logs.rowCount ?? 0,
    auditLogsDeleted: audits.rowCount ?? 0,
  };
}
