-- Етап 2.5: кроки проєктів з розкладом (кількість виконань / дні тижня / час).
-- Запуск: Supabase → SQL Editor → вставити файл → Run (після 001–003).

-- Правило розкладу: {"startDate","days","time","count","endDate"}; null = звичайний крок.
alter table public.project_steps add column schedule jsonb;

-- Факти виконання кроку з розкладом у конкретну дату (як task_completions для шаблонів).
create table public.step_completions (
  step_id uuid not null references public.project_steps on delete cascade,
  date date not null,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  done_at timestamptz not null default now(),
  primary key (step_id, date)
);
create index on public.step_completions (user_id);

alter table public.step_completions enable row level security;
create policy "own rows" on public.step_completions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
