CREATE TABLE "member_unavailability" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"substituted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "notification_job" ADD COLUMN "subject_user_id" text;--> statement-breakpoint
ALTER TABLE "member_unavailability" ADD CONSTRAINT "member_unavailability_event_id_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_unavailability" ADD CONSTRAINT "member_unavailability_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "member_unavailability_event_user_idx" ON "member_unavailability" USING btree ("event_id","user_id");--> statement-breakpoint
CREATE INDEX "member_unavailability_event_id_idx" ON "member_unavailability" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "member_unavailability_user_id_idx" ON "member_unavailability" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "notification_job" ADD CONSTRAINT "notification_job_subject_user_id_user_id_fk" FOREIGN KEY ("subject_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;