import type { ReactNode } from 'react'
import { PageHeader } from '../components/PageHeader'
import { brand } from '../config/brand'
import { SUGGEST_ENABLED } from '../config/features'

/** Shown at /privacy: linked from sign-in, Settings and the App Store listing. Keep it true to the code. */
const UPDATED = '27 December 2026'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card p-4">
      <h2 className="mb-2 font-display text-lg font-extrabold">{title}</h2>
      <div className="grid grid-cols-1 gap-2 text-sm">{children}</div>
    </section>
  )
}

export function PrivacyScreen() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-2xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <PageHeader back backTo="/login" title="Privacy policy" subtitle={`${brand.name} · Updated ${UPDATED}`} />
      <div className="grid grid-cols-1 gap-3">
        <Section title="The short version">
          <p>
            {brand.name} keeps your training log so you can see it on your devices. Other people see it only if you join a gym buddies
            group with them. No ads, no tracking, no analytics, and your
            data is never sold or shared for marketing.
          </p>
        </Section>

        <Section title="What is stored">
          <p><strong>Your account:</strong> your email address and a password (stored hashed by our sign-in provider, never readable by us).</p>
          <p>
            <strong>What you enter:</strong> workouts, sets, exercises, routines, your week plan, notes, body-weight weigh-ins and goal,
            settings, and, if you choose them, a display name and the sex used to compare your lifts with strength standards.
          </p>
          <p>If you turn on calorie tracking, we store your goal and food diary, including meals, portions and nutrients. Turning it off keeps your entries private and hides the diary.</p>
          <p>
            <strong>Gym buddies, if you use them:</strong> your groups, the schedule and punishment you post, your time zone, the reasons
            you give for missed days, and any report you send about another member.
          </p>
          <p><strong>Your avatar:</strong> the look you pick is stored with your settings, and people in your gym buddy groups see it.</p>
          <p>Ranks, badges and XP are worked out on your device from that data; nothing extra is collected for them.</p>
        </Section>

        <Section title="Where it is kept">
          <p>
            On your device first, so the app works offline. With an account, it is also copied to our database (hosted by Supabase) so
            it syncs between your devices. Guest logs stay on your device. Gym buddies groups are kept only in our database, so they need a
            connection.
          </p>
          <p>Data is sent over encrypted connections (HTTPS). Database rules let each account read and change only its own rows. The one exception is what gym buddies share, below.</p>
        </Section>

        <Section title="Gym buddies">
          <p>Groups are optional. Nothing is shared until you make or join one, and only people in that group can see it.</p>
          <p>
            <strong>Members of your group see:</strong> your name and avatar, your training schedule and punishment, whether you trained each
            day, the reasons you give for missed days, your finished workouts (name, times, exercises and sets, including ones from before you
            joined), your best lifts, and whether you use pounds or kilograms, miles or kilometers.
          </p>
          <p><strong>They never see:</strong> your email, body weight, notes, calories or other settings.</p>
          <p>
            <strong>Before you join:</strong> anyone signed in who has the invite link can see the group's name, who runs it and how many
            people are in it.
          </p>
          <p>
            <strong>Leaving</strong> stops the sharing at once and deletes the schedule, reasons and punishments you posted there. If you report
            someone, the report (who sent it, who it is about, their name and punishment, and what you wrote) is kept so we can review it, even
            after a group or account is gone. The group isn't told.
          </p>
        </Section>

        <Section title="Other services">
          <p><strong>Supabase</strong> runs sign-in and the database. <strong>Vercel</strong> hosts the website version of the app.</p>
          <p>
            Common foods and recent entries are searched on your device. When you submit a packaged food search, including as a guest,
            Vercel forwards your search words or barcode to <strong>Open Food Facts</strong>. Your diary and account details stay out of the request.
          </p>
          <p>
            <strong>ExerciseDB</strong> (oss.exercisedb.dev): when you search its library, your search words go to it, and exercise
            pictures load from it. Nothing about you or your workouts is sent.
          </p>
          {SUGGEST_ENABLED && (
            <p>
              <strong>OpenRouter</strong>: when you ask for a workout suggestion, a summary of your recent training (muscle volume,
              recent workouts, exercise names) is sent to an AI model to write it. Your email and account id are not included.
            </p>
          )}
          <p>These services may keep standard technical logs (such as IP addresses) to run and protect their systems.</p>
        </Section>

        <Section title="Your choices">
          <p><strong>Export:</strong> Settings, Your data gives you spreadsheets or one file with everything in your log. It leaves out your gym buddies groups and your fitness assessment answers.</p>
          <p>
            <strong>Delete:</strong> Settings, Account, Delete account removes your account and all its data from our database at once, including what you shared with groups (only reports about members are kept, see Gym buddies).
            The copy on a device is erased when you delete your account there, uninstall the app, or clear the browser's site data.
          </p>
        </Section>

        <Section title="Children">
          <p>{brand.name} is not meant for children under 13, and we don't knowingly collect their data.</p>
        </Section>

        <Section title="Changes and contact">
          <p>If this policy changes, the date above changes with it and the new version is posted here.</p>
          <p>
            Questions or requests:{' '}
            <a className="font-semibold text-accent underline" href={brand.supportUrl} target="_blank" rel="noreferrer">
              {brand.supportUrl.replace(/^https:\/\//, '')}
            </a>
          </p>
        </Section>
      </div>
    </main>
  )
}
