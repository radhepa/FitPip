-- Delete my account: lets a signed-in user remove their account and everything in it from inside
-- the app (an App Store requirement for any app that creates accounts, guideline 5.1.1(v)).
--
-- Every table references auth.users ON DELETE CASCADE, so deleting the auth row removes the data.
-- Two things need help:
--   * sets.exercise_id is ON DELETE RESTRICT, and the cascade may reach exercises before sets,
--     so sets go first.
--   * each cascaded deletion writes a tombstone to deleted_rows (no foreign key on purpose), so
--     those are removed last.
-- Safe to run more than once.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Sign in to delete your account.' using errcode = '28000';
  end if;
  delete from public.sets where user_id = me;
  delete from auth.users where id = me;
  delete from public.deleted_rows where user_id = me;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
