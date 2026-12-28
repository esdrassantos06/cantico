ALTER TABLE "event" ADD COLUMN "suborganization_id" uuid;--> statement-breakpoint
ALTER TABLE "event" ADD CONSTRAINT "event_suborganization_id_organization_id_fk" FOREIGN KEY ("suborganization_id") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "event_suborganization_id_idx" ON "event" USING btree ("suborganization_id");