-- Необов'язковий час для задач: у списку дня задачі з часом сортуються за годиною.
-- Запуск: Supabase → SQL Editor → вставити файл → Run (після 001).
alter table public.template_tasks add column time time;
alter table public.tasks add column time time;
