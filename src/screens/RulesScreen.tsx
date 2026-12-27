import { Link } from 'react-router-dom'
import { InfoSection } from '../components/InfoSection'
import { PageHeader } from '../components/PageHeader'
import { brand } from '../config/brand'

/** Shown at /rules: what people agree to when they make or join a group (App Review guideline 1.2). */
export function RulesScreen() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-2xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <PageHeader back title="Community rules" subtitle="For gym buddies groups" />
      <div className="grid grid-cols-1 gap-3">
        <InfoSection title="Be good to each other">
          <p>Groups are for encouragement. There is no tolerance for bullying, harassment, threats, hate, sexual content, or pretending to be someone else. That covers names, punishments and reasons.</p>
        </InfoSection>
        <InfoSection title="Keep punishments harmless">
          <p>Pick only for yourself, and only something safe, legal and kind. Nothing that could hurt anyone, nothing sexual, no bets for money, no extra or extreme exercise, and nothing about skipping food or water.</p>
          <p>A punishment is a joke between friends. Nobody has to do one, and nobody may pressure you. Never train through illness or injury to avoid one.</p>
        </InfoSection>
        <InfoSection title="If someone breaks the rules">
          <p><strong>Report</strong> or <strong>block</strong> them: open the group, tap the three dots, and choose. Whoever runs the group can also remove them.</p>
          <p>Some words are refused automatically. We review every report, and we remove people who break these rules from {brand.name}.</p>
          <p>Need us directly? See <Link to="/support" className="font-semibold text-accent underline">Help and support</Link>.</p>
        </InfoSection>
      </div>
    </main>
  )
}
