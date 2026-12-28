CREATE TABLE "rehearsal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"suborganization_id" uuid,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"weekday" integer,
	"date" date,
	"start_time" text NOT NULL,
	"description" text,
	"replaces_rehearsal_id" uuid,
	"cancelled_at" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rehearsal_participant" (
	"rehearsal_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	CONSTRAINT "rehearsal_participant_rehearsal_id_user_id_pk" PRIMARY KEY("rehearsal_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "notification_job" ALTER COLUMN "event_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "notification_log" ALTER COLUMN "event_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "organization" ALTER COLUMN "enabled_modules" SET DEFAULT '{"home","repertoire","events","rehearsals","agenda","history","notifications"}';--> statement-breakpoint
ALTER TABLE "notification_job" ADD COLUMN "rehearsal_id" uuid;--> statement-breakpoint
ALTER TABLE "notification_log" ADD COLUMN "rehearsal_id" uuid;--> statement-breakpoint
ALTER TABLE "rehearsal" ADD CONSTRAINT "rehearsal_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rehearsal" ADD CONSTRAINT "rehearsal_suborganization_id_organization_id_fk" FOREIGN KEY ("suborganization_id") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rehearsal" ADD CONSTRAINT "rehearsal_replaces_rehearsal_id_rehearsal_id_fk" FOREIGN KEY ("replaces_rehearsal_id") REFERENCES "public"."rehearsal"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rehearsal" ADD CONSTRAINT "rehearsal_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rehearsal_participant" ADD CONSTRAINT "rehearsal_participant_rehearsal_id_rehearsal_id_fk" FOREIGN KEY ("rehearsal_id") REFERENCES "public"."rehearsal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rehearsal_participant" ADD CONSTRAINT "rehearsal_participant_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rehearsal_organization_id_idx" ON "rehearsal" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "rehearsal_kind_idx" ON "rehearsal" USING btree ("kind");--> statement-breakpoint
CREATE INDEX "rehearsal_date_idx" ON "rehearsal" USING btree ("date");--> statement-breakpoint
CREATE INDEX "rehearsal_participant_user_id_idx" ON "rehearsal_participant" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "notification_job" ADD CONSTRAINT "notification_job_rehearsal_id_rehearsal_id_fk" FOREIGN KEY ("rehearsal_id") REFERENCES "public"."rehearsal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_log" ADD CONSTRAINT "notification_log_rehearsal_id_rehearsal_id_fk" FOREIGN KEY ("rehearsal_id") REFERENCES "public"."rehearsal"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
UPDATE "organization" SET "enabled_modules" = array_append("enabled_modules", 'rehearsals') WHERE NOT ('rehearsals' = ANY("enabled_modules"));
