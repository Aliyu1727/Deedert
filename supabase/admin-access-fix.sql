-- Apply to an existing project if the admin login says the account lacks access.
-- The logged-in user can read only their own role row; all other profile access
-- remains protected by the existing administrator policy.
begin;
grant select on table public.profiles to authenticated;
drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());
commit;
