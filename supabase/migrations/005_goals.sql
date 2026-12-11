-- Етап 3: цілі тижня (модель одразу для тижня, місяця й кварталу).
-- Запусти в Supabase → SQL Editor → Run (після 001–004).

create table public.goals (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  period text not null check (period in ('week', 'month', 'quarter')),
  period_start date not null,
  title text not null,
  kind text not null check (kind in ('check', 'counter', 'recurring')),
  target int check (target is null or target > 0),
  count int not null default 0,
  template_task_ids uuid[] not null default '{}',
  done_at timestamptz,
  parent_id uuid references public.goals on delete set null,
  carried_from uuid references public.goals on delete set null,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index goals_period_idx on public.goals (user_id, period, period_start);

create trigger goals_touch before update on public.goals
  for each row execute function public.touch_updated_at();

alter table public.goals enable row level security;
create policy "own rows" on public.goals for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
