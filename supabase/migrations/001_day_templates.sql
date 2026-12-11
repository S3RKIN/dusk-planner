-- Етап 1: шаблони дня, повторювані задачі, виконання, разові задачі.
-- Запуск: Supabase → SQL Editor → вставити весь файл → Run.
--
-- Кожна таблиця має user_id з default auth.uid(): клієнт його не передає,
-- а політики RLS (Row Level Security) дозволяють бачити й змінювати
-- лише власні рядки. Тому anon key можна спокійно тримати у фронтенді.

create table public.day_templates (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  weekdays smallint[] not null default '{}',   -- 1 = Пн … 7 = Нд
  color text not null default '#7a5cf0',
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.template_tasks (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  template_id uuid not null references public.day_templates on delete cascade,
  title text not null,
  days smallint[],                              -- null = щодня
  sort integer not null default 0,
  archived_at timestamptz,                      -- "видалена" задача лишається для історії
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.task_completions (
  template_task_id uuid not null references public.template_tasks on delete cascade,
  date date not null,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  done_at timestamptz not null default now(),
  primary key (template_task_id, date)
);

create table public.day_entries (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  template_id uuid references public.day_templates on delete set null,
  note text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.tasks (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  title text not null,
  done_at timestamptz,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.template_tasks (user_id);
create index on public.task_completions (user_id, date);
create index on public.tasks (user_id, date);

-- updated_at оновлюється автоматично
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

create trigger touch before update on public.day_templates for each row execute function public.touch_updated_at();
create trigger touch before update on public.template_tasks for each row execute function public.touch_updated_at();
create trigger touch before update on public.day_entries for each row execute function public.touch_updated_at();
create trigger touch before update on public.tasks for each row execute function public.touch_updated_at();

-- RLS: кожен бачить і змінює тільки своє
do $$
declare t text;
begin
  foreach t in array array['day_templates','template_tasks','task_completions','day_entries','tasks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;
