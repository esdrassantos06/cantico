ALTER TABLE "user" ADD COLUMN "is_master_admin" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "user" SET "is_master_admin" = true WHERE "role" = 'admin';
