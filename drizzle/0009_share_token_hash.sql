ALTER TABLE "event_share" ADD COLUMN "token_hash" text;--> statement-breakpoint
UPDATE "event_share" SET "token_hash" = encode(sha256(convert_to("token", 'UTF8')), 'hex') WHERE "token" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "event_share" ALTER COLUMN "token_hash" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "event_share" ADD CONSTRAINT "event_share_token_hash_unique" UNIQUE("token_hash");
