ALTER TABLE "organization" ADD COLUMN "logo_large_url" text;--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN "logo_large_invert_theme" text DEFAULT 'none' NOT NULL;