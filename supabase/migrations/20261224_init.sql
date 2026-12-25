create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null unique,
  tutorial_done boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  map_id text not null,
  mode text not null check (mode in ('ranked', 'training')),
  status text not null check (status in ('assigned', 'preview', 'navigation', 'finished', 'aborted')),
  preview_started_at timestamptz,
  preview_ended_at timestamptz,
  nav_started_at timestamptz,
  nav_ended_at timestamptz,
  hints_used integer not null default 0,
  preview_multiplier numeric,
  nav_multiplier numeric,
  nav_seconds numeric,
  score numeric,
  reached_exit boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.clears (
  user_id uuid not null references public.profiles (id) on delete cascade,
  map_id text not null,
  score numeric not null,
  preview_multiplier numeric not null default 0,
  nav_multiplier numeric not null default 0,
  nav_seconds numeric not null default 0,
  reached_exit boolean not null default false,
  closed_at timestamptz not null default now(),
  primary key (user_id, map_id)
);

create view public.leaderboard as
select
  p.id as user_id,
  p.nickname,
  coalesce(sum(c.score), 0) as score,
  count(c.map_id) as maps,
  coalesce(max(c.preview_multiplier), 0) as best_preview,
  coalesce(max(c.nav_multiplier), 0) as best_nav,
  (
    select c2.map_id
    from public.clears c2
    where c2.user_id = p.id
    order by c2.closed_at desc
    limit 1
  ) as last_map
from public.profiles p
left join public.clears c on c.user_id = p.id
group by p.id, p.nickname;

alter table public.profiles enable row level security;
alter table public.attempts enable row level security;
alter table public.clears enable row level security;

create policy "profiles read" on public.profiles for select using (true);
create policy "profiles insert self" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles update self" on public.profiles for update using (auth.uid() = id);

create policy "attempts read self" on public.attempts for select using (auth.uid() = user_id);
create policy "clears read all" on public.clears for select using (true);

grant select on public.leaderboard to anon, authenticated;
