grant select on table public.profiles to anon, authenticated;
grant insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;

grant select on table public.attempts to authenticated;
grant select, insert, update, delete on table public.attempts to service_role;

grant select on table public.clears to anon, authenticated;
grant select, insert, update, delete on table public.clears to service_role;

grant select on table public.leaderboard to anon, authenticated, service_role;
