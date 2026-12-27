-- FitPip / our own how-to steps.
-- Accounts made before 2026-12-27 hold how-to text and picture links copied from another exercise library.
-- This replaces the text on their starter lifts with ours and clears the rest. Names, muscles, equipment and
-- logged sets are not touched.
--
-- Run 20260921000210_starter_exercise_catalog.sql again first: it holds the new text.
-- Paste into the Supabase SQL Editor and run. Safe to re-run.

do $$
begin
  if exists (select 1 from public.starter_exercise_catalog() c where c.image_url is not null) then
    raise exception 'Run 20260921000210_starter_exercise_catalog.sql again first: this database still has the old text.';
  end if;
end $$;

update public.exercises e
set image_url = null,
    -- Anything imported from that library by searching is not in our list, so its steps are cleared.
    instructions = coalesce(
      (select c.instructions from public.starter_exercise_catalog() c where c.external_id = e.external_id),
      '{}'
    )
where e.external_id is not null
  and (
    e.image_url is not null
    or e.instructions is distinct from coalesce(
      (select c.instructions from public.starter_exercise_catalog() c where c.external_id = e.external_id),
      '{}'
    )
  );
