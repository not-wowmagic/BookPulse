-- Phase 7 (109): honest fields schema.
-- Additive and reversible only. Existing rows gain safe defaults
-- (is_ph_author = false, genre = null) so no backfill is required for
-- the schema itself to work; the owner-run backfill (110) only flips
-- is_ph_author to true for curated Filipino authors.
--
-- Reverse (down), run manually if this migration must be undone:
--   alter table books drop column if exists is_ph_author;
--   alter table books drop column if exists genre;
--   drop index if exists idx_source_mentions_key_source_captured;
-- The drop statements above are documentation of the reverse, not part
-- of the up migration.

alter table books
  add column if not exists is_ph_author boolean not null default false;

alter table books
  add column if not exists genre text;

comment on column books.is_ph_author is
  'Phase 7 (110): true only when the author is on the curated Filipino-author list (backend/data/phAuthors.js); default false.';
comment on column books.genre is
  'Phase 7 (111): first normalized OpenLibrary subject persisted at ingest; null when no subject was returned.';

-- Supports the earliest-capture-per-source read for firstSeenBySource (114).
create index if not exists idx_source_mentions_key_source_captured
  on source_mentions (canonical_key, source, captured_at asc);
