import { Link } from 'react-router-dom'
import { InfoSection } from '../components/InfoSection'
import { PageHeader } from '../components/PageHeader'
import { brand } from '../config/brand'

/** Shown at /support, without signing in: the App Store listing's Support URL (App Review guideline 1.5). */
export function SupportScreen() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-2xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <PageHeader back backTo="/login" title="Help and support" subtitle={brand.name} />
      <div className="grid grid-cols-1 gap-3">
        <InfoSection title="Contact us">
          <p>Questions, problems, or something wrong in a group? Email us:</p>
          <a href={`mailto:${brand.supportEmail}`} className="app-button button-primary w-full break-all">{brand.supportEmail}</a>
          <p>Found a bug and have a GitHub account? You can also <a className="font-semibold text-accent underline" href={brand.issuesUrl} target="_blank" rel="noreferrer">report it publicly</a>. Leave personal details out.</p>
        </InfoSection>
        <InfoSection title="Common questions">
          <p><strong>Forgot your password?</strong> Type your email on the sign-in screen and tap “Forgot password?”.</p>
          <p><strong>Get a copy of your data:</strong> Settings, Your data.</p>
          <p><strong>Delete your account or guest data:</strong> Settings, Account. It is removed at once and can’t be undone.</p>
          <p><strong>Report or block someone:</strong> open the group, tap the three dots, and choose.</p>
        </InfoSection>
        <InfoSection title="Training and health">
          <p>{brand.name} keeps a log. It doesn’t give medical advice. Check with a doctor before you start training or change how you eat, especially with an injury or a health condition.</p>
        </InfoSection>
        <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
          <Link to="/rules" className="app-button button-secondary w-full">Community rules</Link>
          <Link to="/privacy" className="app-button button-secondary w-full">Privacy policy</Link>
        </div>
      </div>
    </main>
  )
}
