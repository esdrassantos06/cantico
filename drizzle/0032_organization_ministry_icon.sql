ALTER TABLE "organization" ADD COLUMN "ministry_icon" text DEFAULT 'users' NOT NULL;
--> statement-breakpoint
UPDATE "organization" SET "ministry_icon" = 'music' WHERE "parent_id" IS NOT NULL AND "ministry_type" = 'worship';
--> statement-breakpoint
UPDATE "organization" SET "ministry_icon" = 'heart' WHERE "parent_id" IS NOT NULL AND "ministry_type" = 'diaconate';
--> statement-breakpoint
UPDATE "organization" SET "ministry_icon" = 'kids' WHERE "parent_id" IS NOT NULL AND "ministry_type" = 'kids';
