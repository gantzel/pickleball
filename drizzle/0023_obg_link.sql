-- New link for ØBG; clear the share image so it is looked up again.
UPDATE "venue" SET "website" = 'https://badminton.xn--bg-kka.dk/klub/obg-badminton/hold/pickleball-onsdag-19-00-21-00', "preview_image_url" = NULL, "preview_kind" = NULL, "preview_credit" = NULL, "preview_checked_at" = NULL, "updated_at" = now() WHERE "name" = 'ØBG';
