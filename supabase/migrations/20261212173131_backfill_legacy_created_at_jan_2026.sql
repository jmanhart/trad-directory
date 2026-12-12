-- Backfill created_at for legacy artist/shop rows that predate created_at
-- tracking. created_at only started populating ~2026-01-05 (artist id 403);
-- rows id 1-402 (and the equivalent shop backlog) were seeded earlier and have
-- a null created_at, so the "Date Added" label in the map detail panel had
-- nothing to show for them.
--
-- Stamp those legacy rows with 2026-01-01 12:00 UTC: midday UTC renders as
-- "Jan 2026" in every timezone (the label formats in local time), and Jan 1
-- sorts them oldest, ahead of the first real tracked date.
--
-- Idempotent: only touches rows that are still null, so it is safe to re-run.
update public.artists
set created_at = '2026-01-01T12:00:00+00:00'
where created_at is null;

update public.tattoo_shops
set created_at = '2026-01-01T12:00:00+00:00'
where created_at is null;
