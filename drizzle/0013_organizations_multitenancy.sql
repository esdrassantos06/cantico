CREATE TABLE "organization" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'church' NOT NULL,
	"parent_id" uuid,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization_member" (
	"organization_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "organization_member_organization_id_user_id_pk" PRIMARY KEY("organization_id","user_id")
);
--> statement-breakpoint
INSERT INTO "organization" ("id", "name", "kind", "created_at", "updated_at")
VALUES ('00000000-0000-0000-0000-000000000001', 'Organização principal', 'church', now(), now());
--> statement-breakpoint
ALTER TABLE "audit_log" ADD COLUMN "organization_id" uuid;--> statement-breakpoint
ALTER TABLE "event" ADD COLUMN "organization_id" uuid;--> statement-breakpoint
ALTER TABLE "installation_setting" ADD COLUMN "organization_id" uuid;--> statement-breakpoint
ALTER TABLE "invitation" ADD COLUMN "organization_id" uuid;--> statement-breakpoint
ALTER TABLE "song" ADD COLUMN "organization_id" uuid;--> statement-breakpoint
UPDATE "audit_log" SET "organization_id" = '00000000-0000-0000-0000-000000000001' WHERE "organization_id" IS NULL;--> statement-breakpoint
UPDATE "event" SET "organization_id" = '00000000-0000-0000-0000-000000000001' WHERE "organization_id" IS NULL;--> statement-breakpoint
UPDATE "installation_setting" SET "organization_id" = '00000000-0000-0000-0000-000000000001' WHERE "organization_id" IS NULL;--> statement-breakpoint
UPDATE "invitation" SET "organization_id" = '00000000-0000-0000-0000-000000000001' WHERE "organization_id" IS NULL;--> statement-breakpoint
UPDATE "song" SET "organization_id" = '00000000-0000-0000-0000-000000000001' WHERE "organization_id" IS NULL;--> statement-breakpoint
ALTER TABLE "audit_log" ALTER COLUMN "organization_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "event" ALTER COLUMN "organization_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "installation_setting" ALTER COLUMN "organization_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "invitation" ALTER COLUMN "organization_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "song" ALTER COLUMN "organization_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "organization" ADD CONSTRAINT "organization_parent_id_organization_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization" ADD CONSTRAINT "organization_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "organization" ("id", "name", "kind", "parent_id", "created_at", "updated_at")
SELECT "id", "name", 'suborganization', '00000000-0000-0000-0000-000000000001', "created_at", now()
FROM "ministry"
ON CONFLICT ("id") DO NOTHING;--> statement-breakpoint
INSERT INTO "organization_member" ("organization_id", "user_id", "role", "created_at")
SELECT '00000000-0000-0000-0000-000000000001', "id", CASE WHEN "role" = 'admin' THEN 'admin' ELSE 'member' END, "created_at"
FROM "user"
ON CONFLICT ("organization_id", "user_id") DO NOTHING;--> statement-breakpoint
INSERT INTO "organization_member" ("organization_id", "user_id", "role", "created_at")
SELECT "ministry_id", "user_id", 'member', "created_at"
FROM "user_ministry"
ON CONFLICT ("organization_id", "user_id") DO NOTHING;--> statement-breakpoint
CREATE INDEX "organization_parent_id_idx" ON "organization" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "organization_member_user_id_idx" ON "organization_member" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event" ADD CONSTRAINT "event_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "installation_setting" ADD CONSTRAINT "installation_setting_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "song" ADD CONSTRAINT "song_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_log_organization_idx" ON "audit_log" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "event_organization_id_idx" ON "event" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "song_organization_id_idx" ON "song" USING btree ("organization_id");--> statement-breakpoint
UPDATE "organization" SET "updated_at" = now() WHERE "id" = '00000000-0000-0000-0000-000000000001';
