import { Link } from 'react-router-dom'

/** To sign-in or sign-up. A guest stays a guest until they actually sign in. */
export function AccountButtons({ onLeave }: { onLeave?: () => void }) {
  return (
    <div className="grid grid-cols-1 gap-2">
      <Link to="/login" state={{ account: 'up' }} onClick={onLeave} className="app-button button-primary">Create a free account</Link>
      <Link to="/login" state={{ account: 'in' }} onClick={onLeave} className="app-button button-secondary">I have an account</Link>
    </div>
  )
}
