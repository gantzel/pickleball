ALTER TABLE "venue" ADD COLUMN "contact_name" text;--> statement-breakpoint
ALTER TABLE "venue" ADD COLUMN "contact_phone" text;--> statement-breakpoint
ALTER TABLE "venue" ADD COLUMN "contact_email" text;--> statement-breakpoint
-- Contact persons from the club's Wix map, matched to the places already on the map.
UPDATE "venue" SET "contact_email" = 'mail@gfspickleball.dk' WHERE "name" = 'Pickleball Galten';--> statement-breakpoint
UPDATE "venue" SET "contact_name" = 'Tim Lapage', "contact_phone" = '53504655' WHERE "name" = 'Fredensborg og Hillerød Pickleball';--> statement-breakpoint
UPDATE "venue" SET "contact_name" = 'Carsten Hansen', "contact_phone" = '40457867' WHERE "name" = 'Svendborg Firma Sport';--> statement-breakpoint
UPDATE "venue" SET "contact_name" = 'Thomas Andersen', "contact_phone" = '61630771' WHERE "name" = 'ROFI Ringkøbing';--> statement-breakpoint
UPDATE "venue" SET "contact_name" = 'Anders Juul' WHERE "name" = 'Ødsted Pickleball';--> statement-breakpoint
UPDATE "venue" SET "contact_name" = 'Carsten Pedersen', "contact_email" = 'carsten@aafs.dk', "contact_phone" = '24 22 23 28' WHERE "name" = 'Aarhus Firma Sport';--> statement-breakpoint
INSERT INTO "venue" ("id", "name", "city", "address", "contact_name", "contact_email", "contact_phone", "lat", "lng", "status")
VALUES (gen_random_uuid()::text, 'Vestereng IdrætsZone', 'Aarhus', 'Paludan-Müllers Vej 110, 8200 Aarhus', 'Brian York', 'brian@vesterengidrætszone.dk', '20 21 25 69', 56.18190, 10.17610, 'PENDING');
