ALTER TABLE "event_minister" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "event" ADD COLUMN "event_type" text DEFAULT 'service' NOT NULL;--> statement-breakpoint
ALTER TABLE "event" ADD COLUMN "meeting_type" text;--> statement-breakpoint
ALTER TABLE "event_minister" ADD COLUMN "is_guest" boolean DEFAULT false NOT NULL;