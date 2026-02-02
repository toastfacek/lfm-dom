-- Enable required PostgreSQL extensions
-- PostGIS: geospatial queries for location-based posts
-- pgcrypto: gen_random_uuid() for primary keys, crypt()/gen_salt() for bcrypt
-- pg_trgm: trigram similarity for fuzzy text search

create extension if not exists postgis;
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
