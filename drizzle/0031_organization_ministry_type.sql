ALTER TABLE "organization" ADD COLUMN "ministry_type" text DEFAULT 'none' NOT NULL;
--> statement-breakpoint
UPDATE "organization" SET "ministry_type" = 'worship' WHERE "parent_id" IS NOT NULL AND lower("name") LIKE '%louvor%';
--> statement-breakpoint
UPDATE "organization" SET "ministry_type" = 'diaconate' WHERE "parent_id" IS NOT NULL AND "ministry_type" = 'none' AND lower("name") LIKE '%diaconia%';
--> statement-breakpoint
UPDATE "organization" SET "ministry_type" = 'kids' WHERE "parent_id" IS NOT NULL AND "ministry_type" = 'none' AND (lower("name") LIKE '%kids%' OR lower("name") LIKE '%infantil%');
--> statement-breakpoint
UPDATE "organization" SET "ministry_type" = 'other' WHERE "parent_id" IS NOT NULL AND "ministry_type" = 'none';
