CREATE TABLE "event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"event_date" date NOT NULL,
	"start_time" text,
	"responsible_id" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_minister" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"assignment" text NOT NULL,
	"is_minister" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "event_song" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"slot" text NOT NULL,
	"category" text NOT NULL,
	"position" integer,
	"song_id" uuid,
	"version_id" uuid,
	"song_bank" text NOT NULL,
	"title" text NOT NULL,
	"main_artist" text NOT NULL,
	"version_label" text,
	"version_performer" text,
	"version_url" text NOT NULL,
	"musical_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_instrument_tag" (
	"user_id" text NOT NULL,
	"tag" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_instrument_tag_user_id_tag_pk" PRIMARY KEY("user_id","tag")
);
--> statement-breakpoint
ALTER TABLE "event" ADD CONSTRAINT "event_responsible_id_user_id_fk" FOREIGN KEY ("responsible_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event" ADD CONSTRAINT "event_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_minister" ADD CONSTRAINT "event_minister_event_id_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_minister" ADD CONSTRAINT "event_minister_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_song" ADD CONSTRAINT "event_song_event_id_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_song" ADD CONSTRAINT "event_song_song_id_song_id_fk" FOREIGN KEY ("song_id") REFERENCES "public"."song"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_song" ADD CONSTRAINT "event_song_version_id_song_version_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."song_version"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_instrument_tag" ADD CONSTRAINT "user_instrument_tag_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_date_idx" ON "event" USING btree ("event_date");--> statement-breakpoint
CREATE UNIQUE INDEX "event_minister_event_user_idx" ON "event_minister" USING btree ("event_id","user_id");--> statement-breakpoint
CREATE INDEX "event_minister_user_id_idx" ON "event_minister" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "event_song_event_slot_idx" ON "event_song" USING btree ("event_id","slot");--> statement-breakpoint
CREATE INDEX "event_song_event_id_idx" ON "event_song" USING btree ("event_id");