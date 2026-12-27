import { Link } from 'react-router-dom'

/** Under the button that makes or joins a group: other people read what you write from here on. */
export function AgreeToRules({ action }: { action: string }) {
  return (
    <p className="mt-2 text-center text-sm text-muted">
      By {action} you agree to the <Link to="/rules" className="font-semibold text-accent underline">community rules</Link>.
    </p>
  )
}
