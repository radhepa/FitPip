import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { hasFinishedOnboarding } from '../data/onboarding'
import { useAsync } from '../hooks/useAsync'
import { useAuth } from '../hooks/useAuth'
import { pendingInvite } from '../lib/pendingInvite'
import { ErrorBanner, Loading } from './feedback'

export function RequireOnboarding() {
  const location = useLocation()
  const { session } = useAuth()
  const { data: complete, loading, error, reload } = useAsync(hasFinishedOnboarding, [])
  if (error) return <main className="app-content"><ErrorBanner error={error} onRetry={reload} /></main>
  if (loading) return <Loading label="Getting things ready…" />
  if (!complete) return <Navigate to="/welcome" replace state={{ returnTo: location.pathname + location.search + location.hash }} />
  // An invite opened before signing up: this is the first moment it can be answered.
  const invite = session?.guest ? null : pendingInvite()
  if (invite) return <Navigate to={`/join/${invite}`} replace />
  return <Outlet />
}
