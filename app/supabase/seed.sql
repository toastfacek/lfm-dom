-- =============================================================================
-- LookForMe (LFM-DOM) Seed Data
-- =============================================================================
-- This file seeds the database with 145 sample posts from constants.ts.
-- All posts are authored by a single system user for demo/development purposes.
-- Posts span 5 dates (Today=2025-02-01, Jan 27, Jan 26, Jan 25, Jan 24) and
-- cover location posts, subway transit posts, bus posts, and rail posts.
--
-- Run with: supabase db reset (applies migrations then seed)
-- Or manually: psql -f supabase/seed.sql
-- =============================================================================

-- ---------------------------------------------------------------------------
-- System user
-- ---------------------------------------------------------------------------
INSERT INTO users (id, display_name, is_anonymous)
VALUES ('00000000-0000-0000-0000-000000000001', 'System', false)
ON CONFLICT (id) DO NOTHING;

-- ===========================================================================
-- Location posts: Today (1-35)
-- ===========================================================================

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'I''m the brunette that complimented your blue jacket', NULL, 'male', 'The Commodore', ST_SetSRID(ST_MakePoint(-73.9502, 40.7141), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were at the large circle table with a big group of people, we locked eyes a couple of times', NULL, 'female', 'The Commodore', ST_SetSRID(ST_MakePoint(-73.9502, 40.7141), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You held the door for me but you were leaving! I think you were wearing a Yankees jersey', NULL, 'male', 'Skinny Dennis', ST_SetSRID(ST_MakePoint(-73.9573, 40.7154), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'I''m the one that said ''ooh Miranda July'' when you past me, you laughed', NULL, 'female', 'The Strand', ST_SetSRID(ST_MakePoint(-73.9908, 40.7334), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Long line, you were with your boys, wearing a green ALD hat', NULL, 'male', 'Prince St Pizza', ST_SetSRID(ST_MakePoint(-73.9948, 40.7229), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'thin frames glasses, great smile, long brown hair, we had about 8.5 pints of Guinness together, I have your vape but not your number', NULL, 'female', 'George & Jack''s', ST_SetSRID(ST_MakePoint(-73.9595, 40.7167), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were jogging with your dog, a golden retriever. We smiled at each other by the track', NULL, 'male', 'McCarren Park', ST_SetSRID(ST_MakePoint(-73.9520, 40.7197), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You ordered the negroni, I had the old fashioned. We talked about Brooklyn bands', NULL, 'female', 'The Narrows', ST_SetSRID(ST_MakePoint(-73.9237, 40.7028), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You let me have the last everything bagel. We both laughed about it', NULL, 'male', 'Bo''s Bagels', ST_SetSRID(ST_MakePoint(-73.9815, 40.7282), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Crosswalk light turned green but we kept talking. You had the blue headphones', NULL, 'female', 'Lexington Ave & 67th St', ST_SetSRID(ST_MakePoint(-73.9654, 40.7654), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were reading on the bench facing the water. I walked past you three times', NULL, 'male', 'Domino Park', ST_SetSRID(ST_MakePoint(-73.9628, 40.7168), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'We both stood in front of the Van Gogh for like 20 minutes. You noticed me noticing you', NULL, 'female', 'The Metropolitan Museum', ST_SetSRID(ST_MakePoint(-73.9632, 40.7794), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You recommended the grandma slice. Best pizza advice I''ve ever gotten', NULL, 'male', 'Scarr''s Pizza', ST_SetSRID(ST_MakePoint(-73.9915, 40.7172), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'We reached for the same bag of Everything But The Bagel seasoning and laughed', NULL, 'female', 'Trader Joes (Union Square)', ST_SetSRID(ST_MakePoint(-73.9909, 40.7342), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were doing deadlifts in the grey tank. Caught you looking between sets', NULL, 'male', 'Rock Fitness', ST_SetSRID(ST_MakePoint(-73.9595, 40.7198), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'We both ordered oat milk cortados. You had the New Yorker tote bag', NULL, 'female', 'Blue Bottle Coffee (Williamsburg)', ST_SetSRID(ST_MakePoint(-73.9568, 40.7173), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000017', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were at the bar alone reading. I was too nervous to say hi', NULL, 'male', 'Tanner Smiths', ST_SetSRID(ST_MakePoint(-73.9799, 40.7651), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000018', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were playing guitar by the fountain. I stayed for three songs', NULL, 'female', 'Washington Square Park', ST_SetSRID(ST_MakePoint(-73.9973, 40.7308), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000019', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You helped me reach the top shelf. We talked about kombucha flavors', NULL, 'male', 'Whole Foods (Union Square)', ST_SetSRID(ST_MakePoint(-73.9903, 40.7363), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were sketching in the Egyptian wing. Your drawings were incredible', NULL, 'female', 'Brooklyn Museum', ST_SetSRID(ST_MakePoint(-73.9636, 40.6712), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You ordered the Irish coffee. We debated the best whiskey for it', NULL, 'male', 'Dead Rabbit', ST_SetSRID(ST_MakePoint(-74.0115, 40.7039), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'We both reached for the same Sally Rooney book. You let me take it', NULL, 'female', 'McNally Jackson Books', ST_SetSRID(ST_MakePoint(-73.9967, 40.7229), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000023', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You recommended the natural wine. We shared the anchovies', NULL, 'male', 'Le Dive', ST_SetSRID(ST_MakePoint(-73.9877, 40.7211), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000024', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were on the stairmaster next to me. We both struggled through it', NULL, 'female', 'Equinox (Soho)', ST_SetSRID(ST_MakePoint(-74.0009, 40.7351), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000025', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You bought me a drink after I spilled mine. So sweet', NULL, 'male', 'The Randolph', ST_SetSRID(ST_MakePoint(-73.9571, 40.7163), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000026', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were browsing poetry. I should have asked what you were looking for', NULL, 'female', 'Housing Works Bookstore', ST_SetSRID(ST_MakePoint(-73.9985, 40.7262), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000027', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were walking your husky. Our dogs played together for like 30 minutes', NULL, 'male', 'Prospect Park', ST_SetSRID(ST_MakePoint(-73.9690, 40.6602), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000028', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You got a strike on your first try. I was impressed', NULL, 'female', 'The Gutter Bowling', ST_SetSRID(ST_MakePoint(-73.9589, 40.7210), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000029', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were at the table next to us. We kept making eye contact', NULL, 'male', 'Carbone', ST_SetSRID(ST_MakePoint(-74.0026, 40.7254), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000030', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You ordered the mezcal drink. We talked about Mexico City', NULL, 'female', 'Attaboy', ST_SetSRID(ST_MakePoint(-73.9884, 40.7207), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000031', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were playing basketball. I was pretending to read on the bench', NULL, 'male', 'Juniper Valley Park', ST_SetSRID(ST_MakePoint(-73.8766, 40.7183), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000032', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'We waited 40 minutes for a table together. Should have asked for your number', NULL, 'female', 'Maison Pickle', ST_SetSRID(ST_MakePoint(-73.9754, 40.7873), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000033', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You were with friends at the picnic table. We kept looking at each other', NULL, 'male', 'Bohemian Hall & Beer Garden', ST_SetSRID(ST_MakePoint(-73.9223, 40.7698), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000034', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You had the iced cascara. We talked about coffee roasting', NULL, 'female', 'Devocion', ST_SetSRID(ST_MakePoint(-73.9559, 40.7173), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000035', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'You helped me find the right elevator. Thanks for being kind in a stressful moment', NULL, 'male', 'Mount Sinai Hospital', ST_SetSRID(ST_MakePoint(-73.9524, 40.7903), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

-- ===========================================================================
-- Location posts: Jan 27 (36-60)
-- ===========================================================================

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000036', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You ordered the negroni sbagliato. We debated Italian vs Spanish vermouth', NULL, 'female', 'Dante', ST_SetSRID(ST_MakePoint(-74.0016, 40.7303), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000037', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'We were looking at the same Hopper painting. You made a joke about diners', NULL, 'male', 'Whitney Museum', ST_SetSRID(ST_MakePoint(-74.0089, 40.7396), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000038', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You got the burger, I got the pasta. We shared everything', NULL, 'female', 'Rolo''s', ST_SetSRID(ST_MakePoint(-73.9336, 40.6995), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000039', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'We walked the spiral together. You explained abstract expressionism to me', NULL, 'male', 'Guggenheim Museum', ST_SetSRID(ST_MakePoint(-73.9589, 40.7829), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000040', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Rooftop bar, you had the margarita. We watched the sunset', NULL, 'female', 'The Garret', ST_SetSRID(ST_MakePoint(-74.0037, 40.7319), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000041', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You were eating oysters at the bar. I was one seat over', NULL, 'male', 'Balthazar', ST_SetSRID(ST_MakePoint(-73.9974, 40.7226), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000042', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'We danced near the DJ booth. You had the silver jacket', NULL, 'female', 'Elsewhere', ST_SetSRID(ST_MakePoint(-73.9298, 40.7100), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000043', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You recommended the khao soi. Life changing', NULL, 'male', 'Thai Diner', ST_SetSRID(ST_MakePoint(-73.9960, 40.7224), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000044', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'We both worked on our laptops for hours. Should have said something', NULL, 'female', 'La Colombe (Soho)', ST_SetSRID(ST_MakePoint(-73.9948, 40.7234), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000045', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You were playing with your pitbull. Sweetest dog ever', NULL, 'male', 'Tompkins Square Park', ST_SetSRID(ST_MakePoint(-73.9815, 40.7267), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000046', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You were dancing by the mirror ball. Electric energy', NULL, 'female', 'Jupiter Disco', ST_SetSRID(ST_MakePoint(-73.9170, 40.7018), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000047', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You ordered the steak au poivre. We talked about Paris', NULL, 'male', 'Raoul''s', ST_SetSRID(ST_MakePoint(-74.0008, 40.7246), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000048', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You were in the fiction section. I saw you buy three novels', NULL, 'female', 'Book Culture', ST_SetSRID(ST_MakePoint(-73.9654, 40.8070), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000049', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Oldest bar in NYC. You told me the history. Wish we kept talking', NULL, 'male', 'Ear Inn', ST_SetSRID(ST_MakePoint(-74.0094, 40.7260), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000050', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You got the grandma slice. We argued about NY vs New Haven pizza', NULL, 'female', 'Mano''s Pizzeria', ST_SetSRID(ST_MakePoint(-73.9287, 40.7026), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You were hitting the heavy bag. Impressive combos', NULL, 'male', 'Overthrow Boxing', ST_SetSRID(ST_MakePoint(-73.9931, 40.7262), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000052', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You ordered the fried chicken. Best in Brooklyn honestly', NULL, 'female', 'The Palace', ST_SetSRID(ST_MakePoint(-73.9289, 40.7024), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000053', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You were reading Didion at the bar. I wanted to ask what you thought', NULL, 'male', 'Lucien', ST_SetSRID(ST_MakePoint(-73.9901, 40.7246), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000054', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You played the best songs on the jukebox. We bonded over indie rock', NULL, 'female', 'Minnows Bar', ST_SetSRID(ST_MakePoint(-73.9310, 40.7009), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000055', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You were with coworkers. We kept catching each other''s eye', NULL, 'male', 'Walker''s', ST_SetSRID(ST_MakePoint(-74.0089, 40.7196), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000056', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'We were at the same show. You crowd surfed. Legend', NULL, 'female', 'Bowery Ballroom', ST_SetSRID(ST_MakePoint(-73.9935, 40.7207), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000057', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You were dancing alone to the opener. Confident energy', NULL, 'male', 'Baby''s All Right', ST_SetSRID(ST_MakePoint(-73.9570, 40.7117), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000058', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You got the espresso martini. We talked about speakeasies', NULL, 'female', 'Capri Social Club', ST_SetSRID(ST_MakePoint(-73.9289, 40.7023), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000059', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You were stretching after your run. We smiled at each other', NULL, 'male', 'Blink Fitness', ST_SetSRID(ST_MakePoint(-73.9899, 40.7186), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000060', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'We were at the comedy show. You laughed at all the same jokes', NULL, 'female', 'Littlefield', ST_SetSRID(ST_MakePoint(-73.9812, 40.6781), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

-- ===========================================================================
-- Location posts: Jan 26 (61-80)
-- ===========================================================================

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000061', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You destroyed me at bocce ball. Rematch?', NULL, 'male', 'Union Hall', ST_SetSRID(ST_MakePoint(-73.9807, 40.6759), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000062', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You ordered the shakshuka. We talked about Tel Aviv', NULL, 'female', 'Cafe Mogador', ST_SetSRID(ST_MakePoint(-73.9862, 40.7281), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000063', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You were at the bar with your friend. We played pool together', NULL, 'male', 'Oak & Iron', ST_SetSRID(ST_MakePoint(-73.9297, 40.7017), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000064', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'Greek restaurant in Astoria. You recommended the octopus', NULL, 'female', 'Agnanti', ST_SetSRID(ST_MakePoint(-73.9130, 40.7745), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000065', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You were at the reading. Loved your question during Q&A', NULL, 'male', 'Montauk Club', ST_SetSRID(ST_MakePoint(-73.9766, 40.6637), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000066', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You got the classic burger. We debated best burger toppings', NULL, 'female', 'Hamburger America', ST_SetSRID(ST_MakePoint(-74.0018, 40.7301), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000067', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You were at the end of the bar. We talked about whiskey', NULL, 'male', 'The Lowery', ST_SetSRID(ST_MakePoint(-73.9877, 40.7213), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000068', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'Best hot dog spot. You got it with everything on it', NULL, 'female', 'Cellar Dog', ST_SetSRID(ST_MakePoint(-73.9896, 40.7269), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000069', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'Historic tavern vibes. You told me about O. Henry writing there', NULL, 'male', 'Pete''s Tavern', ST_SetSRID(ST_MakePoint(-73.9851, 40.7371), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000070', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You got the coconut cake. I got carrot. We shared', NULL, 'female', 'Lloyd''s Carrot Cake', ST_SetSRID(ST_MakePoint(-73.9781, 40.6846), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000071', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'Mediterranean brunch spot. You had the Turkish eggs', NULL, 'male', 'Valla Table', ST_SetSRID(ST_MakePoint(-73.9569, 40.7172), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000072', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'We waited for the light together. You had the tote with the cat on it', NULL, 'female', 'Bedford Ave & N 7th St', ST_SetSRID(ST_MakePoint(-73.9615, 40.7157), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000073', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'We both got the New Orleans iced coffee. You had the poetry book', NULL, 'male', 'Blue Bottle (Chelsea)', ST_SetSRID(ST_MakePoint(-74.0069, 40.7434), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000074', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'We were in the frozen section forever. Helped each other decide', NULL, 'female', 'Trader Joes (Brooklyn)', ST_SetSRID(ST_MakePoint(-73.9914, 40.6881), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000075', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You were singing karaoke. Your voice was incredible', NULL, 'male', 'Carmelo''s', ST_SetSRID(ST_MakePoint(-73.9294, 40.7020), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000076', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'We were both waiting for the 6 train. You had the green jacket', NULL, 'female', 'Spring St & Broadway', ST_SetSRID(ST_MakePoint(-73.9972, 40.7220), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000077', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You were on a work call. I waited to order until you were done', NULL, 'male', 'La Colombe (Tribeca)', ST_SetSRID(ST_MakePoint(-74.0065, 40.7215), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000078', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You bought the last Arizona iced tea. We laughed about it', NULL, 'female', 'Bodega (2nd Ave & 9th St)', ST_SetSRID(ST_MakePoint(-73.9877, 40.7295), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000079', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'Manhattan-bound platform. You had the Yankees cap on', NULL, 'male', 'Bedford Ave L Train Platform', ST_SetSRID(ST_MakePoint(-73.9563, 40.7171), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000080', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'We were both at the cheese shop. You recommended the aged cheddar', NULL, 'female', 'Essex St Market', ST_SetSRID(ST_MakePoint(-73.9879, 40.7179), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

-- ===========================================================================
-- Location posts: Jan 25 (81-95)
-- ===========================================================================

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000081', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'You were doing pull-ups. Impressive strength', NULL, 'male', 'Rock Fitness (Greenpoint)', ST_SetSRID(ST_MakePoint(-73.9522, 40.7284), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000082', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'We were in the wine section. You helped me pick a rose', NULL, 'female', 'Whole Foods (Gowanus)', ST_SetSRID(ST_MakePoint(-73.9923, 40.6735), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000083', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'Brooklyn-bound. You were reading Murakami', NULL, 'male', 'Grand St L Train Platform', ST_SetSRID(ST_MakePoint(-73.9403, 40.7119), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000084', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'We both forgot quarters. Shared a laugh about it', NULL, 'female', 'Laundromat (Graham Ave)', ST_SetSRID(ST_MakePoint(-73.9422, 40.7202), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000085', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'You were in the spin class. We made eye contact through the glass', NULL, 'male', 'Equinox (Williamsburg)', ST_SetSRID(ST_MakePoint(-73.9577, 40.7115), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000086', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'Your corgi played with my dachshund. We should do a playdate', NULL, 'female', 'Dog park (McCarren)', ST_SetSRID(ST_MakePoint(-73.9505, 40.7207), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000087', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'Classic diner vibes. You got the pancakes', NULL, 'male', 'Diner (Williamsburg)', ST_SetSRID(ST_MakePoint(-73.9634, 40.7106), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000088', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'We bumped into each other on the sidewalk. You apologized but I should have', NULL, 'female', 'Bedford Ave & N 4th St', ST_SetSRID(ST_MakePoint(-73.9621, 40.7143), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000089', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'You got the pour over. We talked about single origin beans', NULL, 'male', 'Blue Bottle (Rockefeller)', ST_SetSRID(ST_MakePoint(-73.9787, 40.7587), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000090', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'We saw the same movie. You cried during the ending', NULL, 'female', 'Regal Cinemas (Union Square)', ST_SetSRID(ST_MakePoint(-73.9909, 40.7359), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000091', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'We both dug through the $1 books. You found a first edition', NULL, 'male', 'Strand Books (Sale Section)', ST_SetSRID(ST_MakePoint(-73.9908, 40.7333), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000092', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'Your terrier loved my lab. They played for an hour', NULL, 'female', 'Washington Square Dog Park', ST_SetSRID(ST_MakePoint(-73.9980, 40.7306), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000093', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'We both waited for bikes. You helped me unlock mine', NULL, 'male', 'Citibike Station (Kent Ave)', ST_SetSRID(ST_MakePoint(-73.9644, 40.7190), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000094', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'We were in the home goods section. You talked me out of buying that lamp', NULL, 'female', 'Target (Atlantic Terminal)', ST_SetSRID(ST_MakePoint(-73.9767, 40.6840), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000095', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'Manhattan-bound at rush hour. We were pressed against the door together', NULL, 'male', 'Subway Car (L Train)', ST_SetSRID(ST_MakePoint(-73.9563, 40.7171), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

-- ===========================================================================
-- Location posts: Jan 24 (96-100)
-- ===========================================================================

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000096', '00000000-0000-0000-0000-000000000001', '2025-01-24 12:00:00+00', 'We were both buying the same cough drops. Flu season solidarity', NULL, 'female', 'CVS (Bedford Ave)', ST_SetSRID(ST_MakePoint(-73.9597, 40.7171), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000097', '00000000-0000-0000-0000-000000000001', '2025-01-24 12:00:00+00', 'You held the door for me when my MetroCard wasn''t working. Thank you', NULL, 'male', 'MTA Subway Entrance (1st Ave)', ST_SetSRID(ST_MakePoint(-73.9812, 40.7308), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000098', '00000000-0000-0000-0000-000000000001', '2025-01-24 12:00:00+00', 'We were both in the produce section. You recommended the avocados', NULL, 'female', 'Key Food (Lorimer St)', ST_SetSRID(ST_MakePoint(-73.9600, 40.7150), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000099', '00000000-0000-0000-0000-000000000001', '2025-01-24 12:00:00+00', 'You got the Big Gulp. I got Slurpee. Late night snack run', NULL, 'male', '7-Eleven (Houston St)', ST_SetSRID(ST_MakePoint(-74.0003, 40.7342), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000100', '00000000-0000-0000-0000-000000000001', '2025-01-24 12:00:00+00', 'You got the ramen burger. We ate on the grass together', NULL, 'female', 'Smorgasburg (Prospect Park)', ST_SetSRID(ST_MakePoint(-73.9694, 40.6615), 4326)::geography, 'location', NULL, NULL, NULL, NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

-- ===========================================================================
-- Transit subway posts (101-123)
-- ===========================================================================

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Manhattan-bound around 1am. We were the only two in the car, you smiled when I got off at Bedford', 'Carhartt Jacket', 'male', 'L Train', ST_SetSRID(ST_MakePoint(-73.9501, 40.7307), 4326)::geography, 'transit', 'subway', 'L', 'gray', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000102', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Brooklyn-bound from Union Square, 7pm. You had the green beanie and we kept catching each other''s eyes', 'Green Eyes, Green Beanie', 'female', 'L Train', ST_SetSRID(ST_MakePoint(-73.9562, 40.7143), 4326)::geography, 'transit', 'subway', 'L', 'gray', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000103', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Heading to Williamsburg around 9pm. You helped someone pick up their dropped phone', 'Yankees Cap', 'male', 'L Train', ST_SetSRID(ST_MakePoint(-73.9501, 40.7307), 4326)::geography, 'transit', 'subway', 'L', 'gray', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000104', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Morning rush to Manhattan. We both rolled our eyes at the delay announcement', 'Black Leather Jacket', 'female', 'L Train', ST_SetSRID(ST_MakePoint(-73.9562, 40.7143), 4326)::geography, 'transit', 'subway', 'L', 'gray', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000105', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'You helped me when I almost spilled coffee during a sudden stop. Bedford Ave around 8am', 'Coffee Spill', 'male', 'L Train', ST_SetSRID(ST_MakePoint(-73.9501, 40.7307), 4326)::geography, 'transit', 'subway', 'L', 'gray', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000106', '00000000-0000-0000-0000-000000000001', '2025-01-25 12:00:00+00', 'We kept making eye contact while listening to music. You got off at 1st Ave', 'Red Headphones', 'female', 'L Train', ST_SetSRID(ST_MakePoint(-73.9562, 40.7143), 4326)::geography, 'transit', 'subway', 'L', 'gray', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000107', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Brooklyn-bound around 11am. You had the book tote and were reading. I wanted to ask what you were reading', 'Random House Tote', 'male', '4 Train', ST_SetSRID(ST_MakePoint(-73.9680, 40.7489), 4326)::geography, 'transit', 'subway', '4', 'lightgreen', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000108', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Uptown to UES around 5pm. Red puffer jacket, you got on at Union Square with grocery bags', 'Miss Red Puffer', 'female', '6 Train', ST_SetSRID(ST_MakePoint(-73.9596, 40.7903), 4326)::geography, 'transit', 'subway', '6', 'lightgreen', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000109', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Heading downtown, afternoon. We talked about the game last night when the train was stuck', 'Brooklyn Nets Hat', 'male', '5 Train', ST_SetSRID(ST_MakePoint(-73.9680, 40.7489), 4326)::geography, 'transit', 'subway', '5', 'lightgreen', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000110', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'Downtown towards Brooklyn Bridge, morning. You were standing by the doors, we kept almost bumping into each other when train stopped', 'Headphones Guy', 'female', '6 Train', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'subway', '6', 'lightgreen', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000111', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Queens-bound, 8:30am. You were doing the crossword in pen. I was impressed', 'Crossword Queen', 'male', 'E Train', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'subway', 'E', 'blue', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000112', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Uptown to Washington Heights, afternoon. You gave up your seat for someone. We talked about the weekend', 'Gave Up Seat', 'female', 'A Train', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'subway', 'A', 'blue', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000113', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Brooklyn-bound, evening rush. You had the blue wireless headphones and we made eye contact multiple times', 'Blue Headphones', 'male', 'C Train', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'subway', 'C', 'blue', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000114', '00000000-0000-0000-0000-000000000001', '2025-01-26 12:00:00+00', 'Late night train, heading uptown. You were sketching in a notebook', 'Long Island City', 'female', 'A Train', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'subway', 'A', 'blue', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000115', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Manhattan-bound, morning rush. Gray hoodie, you were reading a book about architecture', 'Gray Nike Hoodie', 'male', 'F Train', ST_SetSRID(ST_MakePoint(-73.9811, 40.6895), 4326)::geography, 'transit', 'subway', 'F', 'orange', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000116', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Uptown to Bronx around 6pm. I almost spilled my coffee on you when train lurched. We laughed about it', 'Coffee Moment', 'female', 'D Train', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'subway', 'D', 'orange', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000117', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Heading to Astoria around 10pm. You were with your friends but we kept making eye contact', 'Astoria Nights', 'male', 'N Train', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'subway', 'N', 'yellow', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000118', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Manhattan-bound, rainy afternoon. Your yellow jacket was impossible to miss. We smiled at each other', 'Yellow Rain Jacket', 'female', 'Q Train', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'subway', 'Q', 'yellow', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000119', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Downtown to South Ferry, lunchtime. You were sketching in your notebook. I wanted to ask what you were drawing', 'Sketchbook Artist', 'male', '1 Train', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'subway', '1', 'red', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000120', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Queens-bound to Flushing, evening. We both reached for the pole at the same time and laughed', 'Pole Moment', 'female', '7 Train', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'subway', '7', 'purple', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000121', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Heading to Greenpoint, afternoon. You had the messenger bag with all the patches', 'Greenpoint Guy', 'male', 'G Train', ST_SetSRID(ST_MakePoint(-73.9545, 40.7259), 4326)::geography, 'transit', 'subway', 'G', 'green', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000122', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Brooklyn-bound from Manhattan, morning. We both got on at Essex. You were reading The New Yorker', 'Brooklyn Bound', 'female', 'J Train', ST_SetSRID(ST_MakePoint(-73.9387, 40.7027), 4326)::geography, 'transit', 'subway', 'J', 'brown', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000123', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Grand Central shuttle, morning rush. We were squished together and you apologized even though it wasn''t your fault', 'Shuttle Rush', 'male', 'S Train', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'subway', 'S', 'cyan', NULL, NULL, NULL, false)
ON CONFLICT (id) DO NOTHING;

-- ===========================================================================
-- Bus posts (124-135)
-- ===========================================================================

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000124', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Heading towards Brooklyn, morning route. You had the navy puffer jacket and were reading', 'Girl with the Navy Puffer', 'female', 'B48 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'B48', 'Brooklyn', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000125', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Afternoon bus, you had the Lidl shopping bag. We made eye contact when someone''s phone rang loudly', 'Lidl Bag', 'male', 'Q54 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'Q54', 'Queens', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000126', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Evening route, you were wearing sandals in January! We both laughed about it', 'Sandals??', 'female', 'B67 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'B67', 'Brooklyn', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000127', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Morning commute, I was stuck on a crossword clue and you helped me figure it out', 'Helped with Crossword', 'male', 'B49 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'B49', 'Brooklyn', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000128', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Afternoon route, you dropped your coffee cup and I grabbed it before it rolled away. We both laughed', 'Coffee Cup Drop', 'female', 'Q38 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'Q38', 'Queens', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000129', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Evening bus, you had three Trader Joe''s bags. We talked about the cauliflower gnocchi', 'Trader Joes Bags', 'male', 'Q67 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'Q67', 'Queens', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000130', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Crosstown bus around 2pm. You had the purple NYU sweatshirt and were FaceTiming someone', 'NYU Sweatshirt', 'female', 'M14 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'M14', 'Manhattan', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000131', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Uptown bus, I asked for directions and you were super helpful. You got off at Lincoln Center', 'Gave Me Directions', 'male', 'M7 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'M7', 'Manhattan', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000132', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Morning route, you were in scrubs heading to work. We made eye contact when someone''s alarm went off', 'Scrubs and Sneakers', 'female', 'Bx5 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'Bx5', 'The Bronx', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000133', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Late afternoon, you had the vintage Yankees jacket. We both reached for the pole at the same time', 'Yankees Jacket', 'male', 'Bx34 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'Bx34', 'The Bronx', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000134', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Morning express bus. You were reading The Atlantic and had the coolest tote bag', 'Express to Manhattan', 'female', 'SIM10 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'SIM10', 'Staten Island', NULL, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000135', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You were talking about your dog walking business. I wanted to ask more but didn''t want to be weird', 'Dog Walker', 'male', 'S66 Bus', ST_SetSRID(ST_MakePoint(-73.9776, 40.7614), 4326)::geography, 'transit', 'bus', NULL, NULL, 'S66', 'Staten Island', NULL, false)
ON CONFLICT (id) DO NOTHING;

-- ===========================================================================
-- Rail posts (136-145)
-- ===========================================================================

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000136', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Evening train to Connecticut. You had the black briefcase and were on a work call. We made eye contact when you hung up', 'Connecticut Commute', 'female', 'Metro-North', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'rail', 'New Haven', NULL, NULL, NULL, 'Grand Central Terminal', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000137', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Morning Hudson line. You offered me your phone charger when mine died. Total lifesaver', 'North to Poughkeepsie', 'male', 'Metro-North', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'rail', 'Hudson', NULL, NULL, NULL, 'Grand Central Terminal', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000138', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Afternoon Harlem line. You were knitting something purple and it looked so cozy. We chatted about yarn', 'Knitting on Train', 'female', 'Metro-North', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'rail', 'Harlem', NULL, NULL, NULL, 'Grand Central Terminal', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000139', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Morning rush to New Haven. You saved my laptop when someone''s coffee almost spilled on it', 'Coffee Spill Save', 'male', 'Metro-North', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'rail', 'New Haven', NULL, NULL, NULL, 'Grand Central Terminal', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000140', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'You smiled at my dog when we boarded. Hudson line heading north, afternoon train', 'Smiled at Dog', 'female', 'Metro-North', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'rail', 'Hudson', NULL, NULL, NULL, 'Grand Central Terminal', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000141', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Belmont Park line after the races. You had the racing form and we talked about which horse should have won', 'Racing Day', 'male', 'LIRR', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'rail', 'Belmont Park', NULL, NULL, NULL, 'LIRR', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000142', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Long Beach line heading home from the beach. Your towel fell and I grabbed it before it hit the floor', 'Beach Towel', 'female', 'LIRR', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'rail', 'Long Beach', NULL, NULL, NULL, 'LIRR', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000143', '00000000-0000-0000-0000-000000000001', '2025-02-01 12:00:00+00', 'Babylon line evening train. You let me borrow your laptop charger when mine died. Literally saved my presentation', 'Laptop Charger', 'male', 'LIRR', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'rail', 'Babylon', NULL, NULL, NULL, 'LIRR', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000144', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Montauk line Friday evening. You had the oversized duffle and we talked about weekend plans at the beach', 'Weekend Getaway', 'female', 'LIRR', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'rail', 'Montauk', NULL, NULL, NULL, 'LIRR', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO posts (id, author_id, created_at, content, header, seeking, location_name, location_point, post_type, transit_mode, transit_line, transit_color, bus_number, borough, rail_station, is_expired)
VALUES ('10000000-0000-0000-0000-000000000145', '00000000-0000-0000-0000-000000000001', '2025-01-27 12:00:00+00', 'Early morning Babylon line. You were juggling coffee and a briefcase. We laughed when the train lurched', 'Coffee in Hand', 'male', 'LIRR', ST_SetSRID(ST_MakePoint(-73.9772, 40.7527), 4326)::geography, 'transit', 'rail', 'Babylon', NULL, NULL, NULL, 'LIRR', false)
ON CONFLICT (id) DO NOTHING;
