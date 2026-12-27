-- FitPip / avatar: the character a person made for themselves.
-- Paste into the Supabase SQL Editor and run. Safe to re-run.
--
-- * avatar: option ids only, like {"shape":"orb","color":"tide","eyes":"dot","design":"dip","extra":"cap"}.
--   Never drawings, colours or links. Null until chosen: the app shows a default worked out from the user id.
--
-- The app reads each part safely, so this only checks that it is a small object.

alter table public.user_settings
  add column if not exists avatar jsonb;

alter table public.user_settings drop constraint if exists user_settings_avatar_check;
alter table public.user_settings
  add constraint user_settings_avatar_check
  check (avatar is null or (jsonb_typeof(avatar) = 'object' and char_length(avatar::text) <= 500));
