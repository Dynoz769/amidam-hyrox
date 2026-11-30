-- FITSYNC schema. Private friends-group app: NO Supabase Auth, NO user accounts.
-- All access goes through the Next.js server using the service-role key.
-- RLS is enabled with no policies, so the public anon key can read/write nothing.

create extension if not exists pgcrypto;

create table public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  avatar_emoji text not null default '💪',
  avatar_color text not null default 'lime',
  goal text not null default '',
  status text,
  weekly_target int not null default 4 check (weekly_target between 1 and 14),
  calorie_target int not null default 2400,
  protein_target int not null default 150,
  carbs_target int not null default 250,
  fat_target int not null default 75,
  water_target_ml int not null default 3000,
  goal_weight numeric(5,1),
  created_at timestamptz not null default now(),
  -- soft delete: removing a member hides them but keeps their history recoverable
  deleted_at timestamptz
);

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  name text not null,
  weekday int check (weekday between 0 and 6),
  exercises jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  date date not null,
  title text not null,
  duration_min int not null default 0,
  notes text,
  exercises jsonb not null default '[]',
  volume numeric not null default 0,
  created_at timestamptz not null default now()
);

create table public.food_logs (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  date date not null,
  meal text not null check (meal in ('breakfast','lunch','dinner','snack')),
  name text not null,
  calories int not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  created_at timestamptz not null default now()
);

create table public.water_logs (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  date date not null,
  ml int not null check (ml between -5000 and 5000),
  created_at timestamptz not null default now()
);

create table public.body_metrics (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  date date not null,
  weight numeric(5,1),
  body_fat numeric(4,1),
  waist numeric(5,1),
  chest numeric(5,1),
  arms numeric(5,1),
  hips numeric(5,1),
  thighs numeric(5,1),
  created_at timestamptz not null default now()
);

create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  date date not null,
  path text not null,
  caption text,
  created_at timestamptz not null default now()
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  metric text not null check (metric in ('workouts','volume','water_days','protein_days','active_days')),
  target numeric not null check (target > 0),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  created_at timestamptz not null default now()
);

create table public.challenge_participants (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (challenge_id, member_id)
);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  code text not null,
  created_at timestamptz not null default now(),
  unique (member_id, code)
);

create index on public.routines (member_id);
create index on public.workouts (member_id, date);
create index on public.food_logs (member_id, date);
create index on public.water_logs (member_id, date);
create index on public.body_metrics (member_id, date);
create index on public.progress_photos (member_id);
create index on public.challenge_participants (member_id);
create index on public.achievements (member_id);

-- Lock every table to the service role.
alter table public.members enable row level security;
alter table public.routines enable row level security;
alter table public.workouts enable row level security;
alter table public.food_logs enable row level security;
alter table public.water_logs enable row level security;
alter table public.body_metrics enable row level security;
alter table public.progress_photos enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_participants enable row level security;
alter table public.achievements enable row level security;

-- Private bucket for progress photos (served only through the app server).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('progress-photos', 'progress-photos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
