# Gym buddies

Accountability groups of 2 to 10 people. Members see each other's schedules and lifts, and a missed day
without a valid reason costs the punishment that member chose for themselves.

## How it goes

1. Someone makes a group (name, plus their own display name) and shares the invite link,
   `<brand.webUrl>/join/<code>`, through the share sheet.
2. People open the link, sign in or create an account, see who invited them and **exactly what the group
   will be able to see**, and join. The group screen shows each person's circle as they arrive.
   Creating or joining saves the chosen name to the profile immediately. Later profile renames apply to all groups.
3. The owner taps **Create accountability group** once at least two people are in. The link keeps working
   afterwards, so people can be added later, up to ten.
4. Every member must post a schedule (their training days, prefilled from their week plan) and choose a
   punishment (dare, special favor, or their own words) before they can use the active group.
   Until then they see only the roster, who owns the group and who's ready.
5. Each day counts as below. Members can open each other's profile to see schedule, recent workouts and best lifts.

## Rules

- **A day** is the member's own calendar day, in the time zone saved with their commitment.
- **Done:** any finished workout with at least one logged set that started that day, planned or not.
  Each workout counts once, using the commitment in effect when it started. A new time zone takes effect
  at midnight in that zone on the new commitment's start date, even if the workout syncs later.
- **Missed:** the day is over, it was on the schedule, and there is no such workout. Worked out when the group is
  read, never stored, so a workout logged offline clears the miss once that phone syncs.
- **Schedule changes count from the member's next local day** and never rewrite earlier days (each version is kept
  with its start date). The first commitment also counts from the next day. Days before the group was
  started are never counted.
- **Reason:** the member can give one for today or a missed day from the last 14 days. Any one *other* member
  accepts or turns it down. Nobody can review their own. The first decision stands even if the reviewer
  deletes their account, which clears their ID from the review.
- **Punishment:** owed for `missed` and `owed` days. Each debt keeps the punishment for that day, even after
  the member changes their commitment. The member marks it done (`settled`).
- **Owner:** can start, rename, reset the link and remove people. If the owner leaves or deletes their account, the
  longest-standing member takes over. The last person out deletes the group.
  Removing someone resets the invite link immediately so they can't rejoin with the old link.
- **Leaving** takes that person's schedule, reasons and punishments with them.

## Privacy and safety

- Shared inside a group: display name, avatar, schedule, punishment, reasons, finished workouts (name, times, exercises,
  sets) and best lifts. **Never shared:** email, body weight, notes, calories, settings.
- Guests have no account on the server, so they are asked to sign up first.
- Anyone can leave, report a member or block one; the owner can remove one (App Review guideline 1.2).
- **Rules:** making or joining a group means agreeing to the community rules at `/rules`.

## Moderation

Everything here is in `supabase/migrations/20261227000300_group_safety.sql`.

- **Word filter** (`buddy.is_clean`): group names, display names, punishments, reasons and day labels with slurs, sexual
  words, strong swearing or "kill yourself" are refused. Profile, workout and exercise names come from the synced log,
  which must never be refused, so those are replaced when someone else reads them. It is a short English list of whole
  words: it can't judge meaning, so reports still matter.
- **Blocking** hides two people from each other in every group, whoever blocked whom. The blocked person is also removed
  from groups the blocker runs and can't rejoin them. Undo it under **Blocked people** on the Buddies tab.
- **Reports** land in `public.buddy_reports` (Supabase > Table Editor), kept even after a group or account is gone.
  Act within 24 hours: that is what we tell Apple.
- **Banning:** Supabase > Authentication > Users > the person > **Ban user**. They lose gym buddies at once. What they
  wrote stays visible to their groups; **Delete user** removes that too.

**Report alerts.** Reports are easy to miss without this. In Discord, make a private channel, then Channel settings >
Integrations > Webhooks > New webhook > Copy URL. In Supabase > SQL Editor, run this with your URL:

```sql
select vault.create_secret('https://discord.com/api/webhooks/...', 'report_alert_url');
```

The message says only that a report is waiting, never who or what. Treat the URL as a password.

## The one thing not to break

Sync reads `select *` from every table in `SYNC_TABLES` with **no user filter**: row-level security is the only
thing that keeps it to your own rows. Never add a policy that lets a member read another person's
`sessions`, `sets`, `exercises`, `week_plan_items` or `user_settings`, or their workouts will be copied into your log.
Everything about other people goes through the `security definer` functions in
`supabase/migrations/20261227000100_groups.sql`, each of which checks membership first. The group tables
themselves give clients no direct access and are not in `SYNC_TABLES`.
