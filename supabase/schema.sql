-- 家练 · Supabase 数据库结构
-- 在 Supabase Dashboard → SQL Editor 中执行本文件。

create table if not exists public.workouts (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  person_id text not null check (person_id in ('me','wife')),
  session_id text not null check (session_id in ('A','B','C')),
  date date not null,
  started_at timestamptz,
  finished_at timestamptz,
  notes text default '',
  entries jsonb not null default '[]',
  mobility_done jsonb not null default '[]',
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);

create table if not exists public.body_metrics (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  person_id text not null check (person_id in ('me','wife')),
  date date not null,
  weight_kg numeric,
  waist_cm numeric,
  posture jsonb,
  note text default '',
  updated_at timestamptz not null default now(),
  deleted boolean not null default false
);

create table if not exists public.program_overrides (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  person_id text not null check (person_id in ('me','wife')),
  program jsonb not null,
  schedule jsonb not null,
  updated_at timestamptz not null default now(),
  deleted boolean not null default false,
  primary key (user_id, person_id)
);

create index if not exists workouts_user_updated on public.workouts (user_id, updated_at);
create index if not exists body_metrics_user_updated on public.body_metrics (user_id, updated_at);
create index if not exists program_overrides_user_updated on public.program_overrides (user_id, updated_at);

alter table public.workouts enable row level security;
alter table public.body_metrics enable row level security;
alter table public.program_overrides enable row level security;

create policy "own rows" on public.workouts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on public.body_metrics
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on public.program_overrides
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
