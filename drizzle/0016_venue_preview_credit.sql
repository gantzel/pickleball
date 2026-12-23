ALTER TABLE "venue" ADD COLUMN "preview_credit" text;--> statement-breakpoint
-- Look again, deeper, for places without a photo (none yet, or only a logo).
UPDATE "venue" SET "preview_checked_at" = NULL WHERE "image_key" IS NULL AND ("preview_image_url" IS NULL OR "preview_kind" = 'logo');
