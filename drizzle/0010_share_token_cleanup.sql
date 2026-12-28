ALTER TABLE "event_share" ALTER COLUMN "token" DROP NOT NULL;--> statement-breakpoint
UPDATE "event_share" SET "token" = NULL WHERE "token" IS NOT NULL;
