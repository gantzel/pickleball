ALTER TABLE "venue" ADD COLUMN "link_ok_url" text;--> statement-breakpoint
-- Rikke confirmed these three links work (they redirect, which is fine).
UPDATE "venue" SET "link_ok_url" = "website" WHERE "name" IN ('Lynge-Broby Idrætsforening', 'Viborg Familie & Firmaidræt', 'Xpadel');
