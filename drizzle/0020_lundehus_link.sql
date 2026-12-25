-- New link for Lundehus; clear the share image so it is looked up again from the new page.
UPDATE "venue"
SET "website" = 'https://www.lundehusbasketball.dk/klub/lundehus-basketball/hold/pickleball-badminton-morgen-traening',
    "preview_image_url" = NULL, "preview_kind" = NULL, "preview_credit" = NULL, "preview_checked_at" = NULL,
    "updated_at" = now()
WHERE "name" ILIKE 'Lundehus%';
