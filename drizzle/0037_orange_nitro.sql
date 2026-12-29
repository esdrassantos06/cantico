ALTER TABLE "song_version" ADD COLUMN "original_key" text;--> statement-breakpoint
ALTER TABLE "song_version" ADD COLUMN "bpm" integer;--> statement-breakpoint
UPDATE "song_version" sv
SET
  "original_key" = COALESCE(sv."original_key", s."original_key"),
  "bpm" = COALESCE(sv."bpm", s."bpm")
FROM "song" s
WHERE sv."song_id" = s."id"
  AND (sv."original_key" IS NULL OR sv."bpm" IS NULL)
  AND (s."original_key" IS NOT NULL OR s."bpm" IS NOT NULL);