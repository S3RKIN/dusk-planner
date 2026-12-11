-- Етап 3: цілі місяця й кварталу. Новий тип цілі 'linked' —
-- рахується за досягнутими прив'язаними цілями нижчого рівня.
-- Запусти в Supabase → SQL Editor → Run (після 001–005).

alter table public.goals drop constraint goals_kind_check;
alter table public.goals add constraint goals_kind_check
  check (kind in ('check', 'counter', 'recurring', 'linked'));
