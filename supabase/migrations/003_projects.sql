-- Етап 2: проєкти та дерево кроків.
-- Запуск: Supabase → SQL Editor → вставити файл → Run (після 001 і 002).

create table public.projects (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null,
  description text not null default '',
  color text not null default '#5b4ef0',
  sort integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_steps (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  project_id uuid not null references public.projects on delete cascade,
  parent_id uuid references public.project_steps on delete cascade,  -- null = верхній рівень
  title text not null,
  done_at timestamptz,
  planned_date date,                                                   -- показати у списку дня
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.projects (user_id);
create index on public.project_steps (user_id, project_id);
create index on public.project_steps (user_id, planned_date);

create trigger touch before update on public.projects for each row execute function public.touch_updated_at();
create trigger touch before update on public.project_steps for each row execute function public.touch_updated_at();

do $$
declare t text;
begin
  foreach t in array array['projects','project_steps'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
