-- Each signed-in player owns one revisioned snapshot. The client includes
-- the previously read revision in every UPDATE so stale writes affect zero rows.
create table public.lantern_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null,
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object' and snapshot ? 'save'
    and snapshot ? 'reviews' and snapshot ? 'format'
    and octet_length(snapshot::text) <= 65536
  )
);
alter table public.lantern_saves enable row level security;
revoke all on public.lantern_saves from public, anon, authenticated;
grant select, insert, update (revision, snapshot) on public.lantern_saves to authenticated;

create policy "Read own Lantern Pass game" on public.lantern_saves
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Start own Lantern Pass game" on public.lantern_saves
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Save own Lantern Pass game" on public.lantern_saves
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
