-- Wire the profile-creation trigger.
--
-- public.handle_new_user() exists (from the baseline dump) and inserts a
-- profiles row for each new auth user, but the trigger that fires it lives on
-- auth.users -- which a public-schema dump can't capture -- so it was never in
-- version control. Without it, a fresh database (every local db:reset) never
-- creates profile rows, so /account has nothing to read.
--
-- Idempotent (DROP ... IF EXISTS first), so it is safe to re-run and safe to
-- push to an environment that may already have the trigger.
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
