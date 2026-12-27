import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { BrandMark } from '../components/icons'
import { Pip } from '../components/Pip'
import { ErrorBanner } from '../components/feedback'
import { requestPasswordReset, signIn, signInAsGuest, signUp } from '../data/auth'
import { useAuth } from '../hooks/useAuth'
import { isConfigured } from '../lib/supabase'
import { brand } from '../config/brand'
import { pendingInvite } from '../lib/pendingInvite'

export function LoginScreen() {
  const { session } = useAuth()
  /** Set when a guest (or an invite) sent someone here to get an account. */
  const wanted = (useLocation().state as { account?: 'in' | 'up' } | null)?.account
  if (session && !(session.guest && wanted)) return <Navigate to="/" replace />

  return (
    <main className="mx-auto min-h-dvh w-full max-w-4xl px-4 pt-[max(env(safe-area-inset-top),clamp(1rem,6vh-1rem,4rem))] pb-[max(2rem,env(safe-area-inset-bottom))] md:px-8">
      <div className="mx-auto max-w-md">
        <div className="card card-hero mb-3 flex items-center justify-between gap-2 py-3 pr-3 pl-4">
          <div className="min-w-0">
            <p className="mb-1 flex items-center gap-2 font-display text-3xl font-extrabold"><BrandMark />{brand.name}</p>
            <p className="text-sm leading-snug font-semibold text-balance text-muted">Lift, run, swim, stretch. Pip keeps count.</p>
          </div>
          <div className="w-20 shrink-0 min-[360px]:w-24"><Pip pose="idle" size={96} /></div>
        </div>
        <section className="card min-w-0 p-4 pb-2 min-[360px]:px-5">
          {isConfigured ? <AccountForm start={wanted} /> : (
            <>
              <h1 className="font-display text-3xl font-extrabold">Train as a guest</h1>
              <p className="my-4 text-sm text-muted">
                Log workouts, plan your week and track your progress. Your data stays in this browser.
                Export a backup from Settings before clearing browser data or switching devices.
              </p>
              <Button variant="primary" block onClick={signInAsGuest}>Continue as guest</Button>
            </>
          )}
          <div className="mt-1 flex justify-center gap-5 text-xs text-muted underline underline-offset-4">
            <Link to="/privacy" className="min-h-11 py-3">Privacy policy</Link>
            <Link to="/support" className="min-h-11 py-3">Help</Link>
          </div>
        </section>
      </div>
    </main>
  )
}

function AccountForm({ start = 'in' }: { start?: 'in' | 'up' }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'in' | 'up'>(start)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [notice, setNotice] = useState<string | null>(() => (pendingInvite() ? 'Sign in or create an account to open your invite.' : null))

  async function forgot() {
    setError(null)
    setNotice(null)
    const address = email.trim()
    if (!address) {
      setError(new Error('Type your email above, then tap “Forgot password?” again.'))
      return
    }
    setBusy(true)
    try {
      await requestPasswordReset(address)
      setNotice(`If ${address} has an account, a link to choose a new password is on its way. Open it on this device.`)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      if (mode === 'in') {
        await signIn(email.trim(), password)
      } else if (await signUp(email.trim(), password)) {
        setNotice('Check your email to confirm your account, then sign in.')
        setMode('in')
      }
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1 className="mb-4 font-display text-3xl leading-tight font-extrabold">
        {mode === 'in' ? 'Welcome back' : 'Create account'}
      </h1>

      <form onSubmit={submit} className="space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-muted">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-muted">Password</span>
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
          />
        </label>
        {notice && <p className="rounded-xl bg-accent/15 p-3 text-sm text-accent">{notice}</p>}
        <ErrorBanner error={error} />
        <Button type="submit" variant="primary" block disabled={busy}>
          {busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}
        </Button>
        {mode === 'in' && (
          <>
            <div>
              <button type="button" onClick={forgot} disabled={busy} className="block min-h-11 w-full text-center text-sm font-semibold text-accent">
                Forgot password?
              </button>
              <Button block disabled={busy} onClick={() => { signInAsGuest(); navigate('/') }}>Continue as guest</Button>
              <p className="mt-2 text-center text-[.8125rem] text-muted">Guest workouts stay on this device.</p>
            </div>
          </>
        )}
      </form>

      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setMode(mode === 'in' ? 'up' : 'in')
          setError(null)
          setNotice(null)
        }}
        className="mt-4 min-h-11 w-full border-t border-line text-center text-sm font-semibold text-accent underline underline-offset-4"
      >
        {mode === 'in' ? 'No account yet? Create one' : 'Already have an account? Sign in'}
      </button>
    </>
  )
}
