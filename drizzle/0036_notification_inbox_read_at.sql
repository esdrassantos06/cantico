ALTER TABLE "notification_job" ADD COLUMN "read_at" timestamp with time zone;--> statement-breakpoint
UPDATE "notification_job" SET "read_at" = now() WHERE "read_at" IS NULL;--> statement-breakpoint
CREATE INDEX "notification_job_user_read_idx" ON "notification_job" USING btree ("user_id","read_at");
