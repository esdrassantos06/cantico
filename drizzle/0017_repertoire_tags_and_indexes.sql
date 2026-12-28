CREATE TABLE "song_tag" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "song_tag_link" (
	"song_id" uuid NOT NULL,
	"tag_id" uuid NOT NULL,
	CONSTRAINT "song_tag_link_song_id_tag_id_pk" PRIMARY KEY("song_id","tag_id")
);
--> statement-breakpoint
ALTER TABLE "song_tag" ADD CONSTRAINT "song_tag_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "song_tag_link" ADD CONSTRAINT "song_tag_link_song_id_song_id_fk" FOREIGN KEY ("song_id") REFERENCES "public"."song"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "song_tag_link" ADD CONSTRAINT "song_tag_link_tag_id_song_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."song_tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "song_tag_organization_name_idx" ON "song_tag" USING btree ("organization_id","name");--> statement-breakpoint
CREATE INDEX "song_tag_link_tag_id_idx" ON "song_tag_link" USING btree ("tag_id");--> statement-breakpoint
CREATE INDEX "event_status_date_idx" ON "event" USING btree ("status","event_date");--> statement-breakpoint
CREATE INDEX "event_song_song_id_idx" ON "event_song" USING btree ("song_id");