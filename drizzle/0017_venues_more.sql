-- Two clubs from the Facebook group "Pickleball i Danmark" that weren't on the map.
INSERT INTO "venue" ("id", "name", "city", "address", "lat", "lng", "status")
SELECT gen_random_uuid()::text, 'Langebæk Badminton Club', 'Langebæk', '4772 Langebæk', 55.00470, 12.11450, 'APPROVED'
WHERE NOT EXISTS (SELECT 1 FROM "venue" WHERE "name" ILIKE 'Langebæk%');--> statement-breakpoint
INSERT INTO "venue" ("id", "name", "city", "address", "lat", "lng", "status")
SELECT gen_random_uuid()::text, 'Ilskov Kultur & Idrætsliv', 'Ilskov', 'Ilskov, 7470 Karup J', 56.27400, 9.18300, 'APPROVED'
WHERE NOT EXISTS (SELECT 1 FROM "venue" WHERE "name" ILIKE 'Ilskov%');
