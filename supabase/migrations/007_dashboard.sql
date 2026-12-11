-- Етап 4: віджети дашборда. Налаштування віджета — у jsonb (тип і параметри),
-- тож нові види показників не потребують нових міграцій.
-- Запусти в Supabase → SQL Editor → Run (після 001–006).

create table public.dashboard_widgets (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  sort int not null default 0,
  config jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger dashboard_widgets_touch before update on public.dashboard_widgets
  for each row execute function public.touch_updated_at();

alter table public.dashboard_widgets enable row level security;
create policy "own rows" on public.dashboard_widgets for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
