create table if not exists public.project_activity_ping (
  id smallint primary key check (id = 1),
  touched_at timestamptz not null default now()
);

insert into public.project_activity_ping (id)
values (1)
on conflict (id) do nothing;

alter table public.project_activity_ping enable row level security;

revoke all on table public.project_activity_ping from public, anon, authenticated;
grant select on table public.project_activity_ping to anon;

drop policy if exists "Allow anonymous activity ping read" on public.project_activity_ping;
create policy "Allow anonymous activity ping read"
on public.project_activity_ping
for select
to anon
using (true);
