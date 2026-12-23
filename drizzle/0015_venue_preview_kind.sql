ALTER TABLE "venue" ADD COLUMN "preview_kind" text;--> statement-breakpoint
-- Check the places without a picture again, now also trying the front page and the logo.
UPDATE "venue" SET "preview_kind" = 'photo' WHERE "preview_image_url" IS NOT NULL;--> statement-breakpoint
UPDATE "venue" SET "preview_checked_at" = NULL WHERE "preview_image_url" IS NULL;
