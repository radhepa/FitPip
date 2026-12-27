# FitPip design system

FitPip should feel alive in your hand: quick to read mid-set, satisfying to tap, and a little bit
fun. Pip, the blue-panda mascot, is part of that.

## Principles

- The next action is always the biggest, brightest thing on screen (the gradient button).
- Colour means something: the accent gradient is "do this", each kind of activity has its own
  colour, green is "goal met", red is errors and deleting.
- Everything tappable responds: buttons and cards press in, sets pop in with a check, the tab
  highlight slides, numbers roll up, timers buzz on phones that support it.
- Keep body text at 16px, inputs at 16px or larger and tap targets at least 44px.
- Keep every screen usable at 320px without horizontal scrolling. Always give a `grid` an explicit
  `grid-cols-1` base.
- Motion stops under `prefers-reduced-motion`.

## Colour

Tokens live in `src/index.css` for Night (default) and Light. Activity colours are `--cat-*`
and are looked up through `CATEGORY_INFO` in `src/lib/activity.ts`:

| Kind | Night | Light |
| --- | --- | --- |
| Strength | `#5b9dff` | `#2563eb` |
| Cardio | `#ff7a59` | `#ea580c` |
| Swimming | `#22d3ee` | `#0891b2` |
| Boxing & combat | `#ffb547` | `#b45309` |
| Yoga | `#b794ff` | `#7c3aed` |
| Stretching | `#34d399` | `#059669` |
| Sports | `#a3e635` | `#4d7c0f` |

`--grad-accent` (blue to violet) is the primary action. Use `--grad-display` for the workout clock and
rewards so the figures stay legible on both themes. `--grad-hero` is the hero card behind Pip,
the workout clock and the scale. Set `--tint` on an element to colour `.icon-tile`, `.pill`,
`.filter-chip`, `.card-tint` and `.button-tint` with a category colour (`tint(category)` in
`CategoryTile.tsx`).

## Building blocks

- `.card` (rounded 20px surface with a soft shadow), `.card-hero`, `.card-tint`, `.pressable`.
- `.card.stat-grid` groups related figures on one surface with thin dividers. Use an explicit column
  count and keep each figure and its label together in one cell.
- `Button` (primary gradient, secondary, tint, ghost, danger; `size="sm"`), `.icon-button`,
  `.segmented`, `.chip-row` + `.filter-chip`, `.field`.
- `CategoryTile` / `CategoryIcon` (one icon per activity kind), `ProgressRing`, `CountUp`,
  `Stepper` and `RepeatButton` (tap to step, hold to keep stepping), `Sheet` (springs up, rendered in
  a portal above the tab bar, slides away on close via `sheetExit.ts`, pull the handle down to close).
- `WeightRuler` (weigh-in dial): follows the finger 1:1, coasts after a flick and lands on a tenth,
  tap a number to glide there. The motion is in `hooks/useRulerMotion.ts` (maths in `lib/fling.ts`) and
  writes the transform straight to the DOM each frame instead of re-rendering.
- `BuddyCircle` (36 to 72 px): a person in a gym buddies group. The ring colour and the small icon both show
  the status, and the accessible name says it in words. `BuddyTile` adds the name, `DayStrip` shows recent days.
- `useServerData` / `useServerAction`: for gym buddies, which live on the server rather than on the device. They
  fail fast offline and keep the last load in memory.
- `fx.ts`: `buzz()` for haptics, `confetti()` for finished workouts and weight goals.
- `.stagger` animates children in one after another (set `--i` on each).
- CSS lives in layers: element defaults in `@layer base`, the classes above in
  `@layer components`, so Tailwind utilities always win.

## Avatar

Each person's own picture: one plain body with two eyes, no mouth and no words. Pip is the mascot and does the
talking; an avatar never speaks. It is shown in the profile hero and the Edit profile sheet.
`<Avatar config seed size mood? animated? label? />` (`components/avatar`) draws it; `AvatarEditor` changes it.

- **Data:** `lib/avatar.ts` holds option ids only (shape, colour, eyes, design, extra), saved in
  `user_settings.avatar`. Null means "never chosen": the default comes from the user id, the same on every
  device. Always pass the person's user id as `seed`. `Avatar` checks `config` itself, so an avatar from another
  version of the app draws safely. Only add ids, at the end of a list.
- **Drawing:** `parts.tsx`. Every body fills the same box and keeps the same face area clear, so parts combine
  without special cases. A new colour sets its own eye, design and extra tones; check it on both themes.
- **Moods:** `idle`, `happy` (for a finished workout) and `resting` (for a rest day) change the eyes and the pose,
  so they read without motion.
- **Motion:** transforms on HTML layers only (never inside the SVG, which would be redrawn every frame): breathing,
  a blink, a glance and a hop on tap, out of step between avatars. Under 40px it is still, with larger eyes and no fine patterns. It pauses off-screen and in a hidden
  tab; reduced motion shows the pose alone.

## Speed and feel on phones

- Moving between screens should never show an empty page. Screen data goes through `useAsync` with a
  `cacheKey` (include any id the load depends on), so a revisit shows the last read at once while
  nothing on the device has changed. Screens outside Today load as chunks through `screen()` in
  `screens/lazy.ts`, which renders a preloaded screen straight away.
- A new page opens at the top; Back returns to where you were; tapping the current tab scrolls up
  (`hooks/useScrollMemory.ts`, `TabBar`).
- Entrance animations use `animation-fill-mode: backwards`, so a finished animation leaves no
  transform behind (and `position: fixed` children stay pinned to the screen).
- No `backdrop-filter` over the whole screen (sheet backdrops only dim) and none behind opaque
  surfaces. Small floating glass (tab bar, rest timer, undo toast) is fine.
- Long lists: memoise rows and keep their callbacks stable (see `ExerciseChooser`), and let off-screen
  rows skip rendering with `content-visibility: auto`. A screen with a long list draws the first rows
  with the page and the rest a moment later (`useDeferredValue(SHOWN, FIRST_ROWS)` on Progress and in
  `ExerciseHistoryList`), so it opens as quickly as the others and keeps its fade-in.
- A detail page reads everything it shows in one `useAsync` (or waits for all its reads, including a
  workout's rewards), so it arrives in one piece; content that arrives after the page opened fades in
  (`page-enter`). Back to a list keeps it as long as it was (History remembers how many "Load more" pages
  were open), so the scroll position can come back. `Loading` placeholders wait a moment before
  showing, so a quick read never flashes them.
- A card that loads its own data keeps its full size while it loads (the Progress muscle map is drawn
  blank), so nothing below it jumps down when the data arrives.
- `touch-action: manipulation` on the page stops double-tap zoom on fast taps; app controls have no
  iOS long-press callout.
- Reading the on-device database: avoid Dexie's `.filter()` over a whole table (it steps a cursor row
  by row); read through an index or `toArray()` and filter in JavaScript.
- iPhone doesn't blur a field when a button is tapped. A field that saves on blur also saves after a
  pause in typing and registers with `usePendingEdit`; a button that acts on saved data (Begin, Finish,
  Start) awaits `saveAllEdits()` first. Number fields select their value on tap with `selectAll`.
- A running timer lives in `useStoredState` (it survives leaving the screen or the app being closed)
  and holds `useWakeLock` so the screen stays on.
- Every screen sits in an `ErrorBoundary`: a crash shows Try again / Today / Reload, not a blank app.
- Say counts with `countOf(n, 'set')` ("1 set", "2 sets"), never a fixed plural.

## Type

Archivo Variable (display: titles, numbers, the clock) and Atkinson Hyperlegible Next Variable
(everything else), both self-hosted. Numbers use tabular figures.

## Pip

`PipSpeech` shows Pip with a speech bubble and four chips (How am I doing?, Throwback, Pep talk, Show a trick).
Everything he says acts out a gesture, and the words match it: a flex is about strength, a yawn about
rest, a stretch about mobility. Gestures in `pip/everyday.css`, `pip/tricks.css` and `pip/training.css` coordinate the
paws, head, feet and tail. The dance adds floating music notes. Each lasts 2.8 seconds (`hooks/usePipGesture.ts`), then
Pip returns to the page's pose; tapping a sleeping Pip briefly wakes him. The speech live region stays
mounted so assistive technology can announce each new line.

**What he says.** Two kinds of line, chosen by `lib/pip/voice.ts` (pure, tested):

- *Everyday lines* in `src/config/pip/moodLines.ts` and `themeLines.ts` include 572 lines in 25 mood banks
  (one per pose or gesture) and nineteen topic banks (lifting, form, single-arm cable, cardio, cardio
  machines, swim, mobility, boxing, recovery, scale, cutting, food, Purdue and the CoRec, gym floor,
  mindset, goals, panda, pep). Keep each under 110 characters. Every bank is dealt like a shuffled deck
  (`lib/pipDeck.ts`), and the banks themselves come from a weighted deck (`lib/pip/pools.ts`): a lifting
  day leans on lifting and form, a cardio day on cardio, a rest day on recovery, a cut on cutting advice.
  Never the same bank twice in a row.
- *Personal lines* (`src/config/pip/personalLines.ts`, filled from your own history). `lib/pip/facts.ts`
  works out what he knows (best set per lift per day, records, streaks, weeks in a row, gaps by muscle
  group, cardio minutes, weigh-ins against your goal, today's plan); `lib/pip/moments/*` turns that into
  moments, each with a priority, a cooldown and a gesture: "two weeks ago you lifted 135 on Bench, now
  155", new records, first time over 225 (with the plates), a lift reaching your bodyweight, lighter
  and stronger, weight milestones on the way to your goal, kind words about a week that went up, a
  gentle word if it dropped very fast, comebacks, streaks, workout milestones, what's on today's board.
  A wording with `{name}` is only used when a display name is set. The same wording is used all day.

**When.** At launch he opens with the most fitting fresh moment (or an everyday line); the opening line
stays while you move between screens and is replaced when your data changes. A tap brings up one of your
own moments about 60% of the time, else an everyday line. On roughly one day in three, when there is a
workout still to do and it is before 9 pm, the first tap can bring up a question about energy, sleep, time or support with three quick
replies; the reply can recall what you did last time on the first lift in the plan. The chips ask for a
status (rotating between training, body and strength), a throwback, a pep talk or a trick. The trick
deck shows every move before reshuffling, and each move has its own dialogue bank. Pip keeps recent
choices in localStorage per account (`fitpip.pip-voice:<userId>`).
The starting assessment pairs each step with a line and a brief gesture.

**Elsewhere.** The Weigh-in screen has a small Pip (`PipNote`) with the best thing to say about your
weight, updating as you save weigh-ins (tap him for the next thought). The workout-complete dialog adds
one line about that workout (a record set today, a milestone, a streak) when he has one.

To add a line, append it to a bank; the tests check every line is unique, short, and that each
personal wording only uses the slots it is given (see the comment above each list).

Pip’s coat shades from pale sky blue (`#85C7FF`) through `#529EEE` to `#2E6CBD`. His navy paws,
ice-blue muzzle and pale headband with a blue diamond keep his silhouette readable on small screens.
Use the shared coat, dark and cream gradients for new poses. Reserve gold for props such as the medal.
His relaxed stance, small smile, training singlet and wrist wraps carry through from login to Today.
Keep the eyes small enough for the brows to show a shift in focus during a lift.

**Growth.** Pip has 20 stages. At three training days a week, he reaches Starter around
week 2, Athlete around week 24, All-Star around week 52 and Peak around week 104. The
schedule in `src/config/pip/growth.ts` runs a fictional 130-week plan at 1.25× speed.
That gives Pip 312 steps to Peak. Use these estimates for Pip only. People’s progress varies.

Each local workout start date earns up to one step. A finished session must have a set with
positive reps, duration or distance. Three consecutive training days can count in full.
As sessions get closer together, growth tapers toward three steps a week. Rest replenishes
capacity without adding steps. After 14 days off, every three more days take Pip back one step.
His stance, singlet, arms and calves change gradually while his face and colours stay consistent.
Add a blue stripe on each side of the headband at stages 5, 10, 15 and 20.

`src/lib/pip/growth.ts` replays the workout history to calculate his current build and best
stage. Both update when the timeline or workout history changes. Weigh-ins and goals have
no effect. Keep the dialogue encouraging when Pip regains a stage after a break.

On Today, the growth panel lets people preview any stage with the slider or arrows and jump
to milestones with the thumbnails. Keep actual progress visible during previews. Only the first
qualifying workout to finish for each date gets a growth reward. Replaying a celebration
leaves the history untouched.

`Pip` is a layered SVG rig. Artwork and motion live in `src/components/pip/`. The head, ears,
eyes, shoulders, elbows, feet, tail and headband ties have separate pivots. Each forearm rotates
inside its upper arm, keeping the wrist wrap and equipment attached through a curl, jab or wave.
Keep anticipation, landing and follow-through coordinated when changing the jump timing.
Idle movement includes breathing,
weight shifts, curious head tilts, glances, double blinks and occasional ear flicks. A quiet
24-second fidget cycle adds a shoulder roll, a shake of the paws, toe taps and a glance down
at one wrist. When thinking, Pip taps his chin as thought dots appear. When sleeping, he rests
his head on his tail, breathes slowly and occasionally twitches a paw.

**Show a trick** rotates through 11 gestures. Each lasts 2.8 seconds and draws a matching line.
The jump rope changes depth above the ears and under the shoes. For goblet squats the upper
body and kettlebell move together over planted shoes. Check both extremes of Pip’s build for
contact between his paw and the basketball and between the water bottle and his mouth.

`usePipMotion` adds gentle pointer tracking and pauses animation when Pip leaves the viewport
or the tab is hidden. Reduced motion removes animation and particles while preserving expressive
static poses. New instances use unique gradient IDs and staggered idle timing. Test at 360px,
in both themes, with rapid taps and keyboard activation; check that each reaction returns to
idle, sleep or cheer as appropriate. The home companion renders at up to 120px; speech companions
shrink on narrow cards to keep the tip readable.

Finishing a saved workout opens `WorkoutCompletion`: a focus-trapped native `PipCelebration`
dialog with ten 3.2-second finishes. Pip can jump, high-five, shuffle and bow, flex, hug a heart,
receive a medal, lift dumbbells, clap his chalked paws, cross the finish tape or raise a trophy.
Each has its own message, accent colour and held pose. The burst can feature confetti,
music notes, stars or hearts. `config/pipCelebrations.ts` owns the choices
and effect timing. `pip/celebrate.css`, `pip/finishVariations.css`, `pip/tricks.css` and
`pip/training.css` own character motion.
`pip/PipProps.tsx` and `pip/TrainingProps.tsx` hold the gesture-specific artwork.
`PipCelebrationScene` and `workoutCompletion.css` own the scene.

`lib/pip/celebrations.ts` deals all ten before reshuffling and avoids a repeat at the boundary.
`useWorkoutCelebration` remembers the deck in `fitpip.pip-celebrations.v1` localStorage, with an
in-memory fallback when storage is unavailable. Reopening the same workout preserves its choice;
Replay restarts it, while Another celebration advances the deck. View workout or Escape dismisses
the dialog immediately. The completion navigation flag is consumed after the summary loads,
so refreshing, history visits, and editing a finished workout never trigger another celebration.
Reward loading must not unmount an active celebration after that flag is consumed. Reduced motion
shows each expressive finishing pose and message immediately, without particles. Completion-only
gestures use `PipVisualMood` so they do not enter the everyday voice banks.
