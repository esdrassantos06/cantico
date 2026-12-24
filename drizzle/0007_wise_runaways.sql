CREATE TABLE "ministry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ministry_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "user_ministry" (
	"user_id" text NOT NULL,
	"ministry_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_ministry_user_id_ministry_id_pk" PRIMARY KEY("user_id","ministry_id")
);
--> statement-breakpoint
ALTER TABLE "song" ADD COLUMN "original_key" text;--> statement-breakpoint
ALTER TABLE "song" ADD COLUMN "chords_url" text;--> statement-breakpoint
ALTER TABLE "song" ADD COLUMN "chords_verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_ministry" ADD CONSTRAINT "user_ministry_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_ministry" ADD CONSTRAINT "user_ministry_ministry_id_ministry_id_fk" FOREIGN KEY ("ministry_id") REFERENCES "public"."ministry"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_ministry_ministry_id_idx" ON "user_ministry" USING btree ("ministry_id");