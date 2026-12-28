ALTER TABLE "song_version" ADD COLUMN "youtube_url" text;--> statement-breakpoint
ALTER TABLE "song_version" ADD COLUMN "youtube_music_url" text;--> statement-breakpoint
ALTER TABLE "song_version" ADD COLUMN "spotify_url" text;--> statement-breakpoint
ALTER TABLE "song_version" ADD COLUMN "musical_key" text;--> statement-breakpoint
ALTER TABLE "song_version" ADD COLUMN "chords_url" text;--> statement-breakpoint
ALTER TABLE "song_version" ADD COLUMN "chords_verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "song_version" SET "youtube_url" = "url" WHERE "youtube_url" IS NULL AND ("url" LIKE '%youtube.com/watch%' OR "url" LIKE '%youtu.be/%') AND "url" NOT LIKE '%music.youtube.com%';--> statement-breakpoint
UPDATE "song_version" SET "youtube_music_url" = "url" WHERE "youtube_music_url" IS NULL AND "url" LIKE '%music.youtube.com%';--> statement-breakpoint
UPDATE "song_version" SET "spotify_url" = "url" WHERE "spotify_url" IS NULL AND "url" LIKE '%open.spotify.com%';
