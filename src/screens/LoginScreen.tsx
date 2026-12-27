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

const inputClass = 'field !min-h-14'

export function LoginScreen() {
  const { session } = useAuth()
  /** Set when a guest (or an invite) sent someone here to get an account. */
  const wanted = (useLocation().state as { account?: 'in' | 'up' } | null)?.account
  if (session && !(session.guest && wanted)) return <Navigate to="/" replace />

  return (
    <main className="mx-auto min-h-dvh w-full max-w-4xl px-4 pt-[max(3rem,12vh)] pb-8 md:px-8">
      <div className="mx-auto max-w-md">
        <div className="card card-hero mb-5 flex items-end gap-3 p-4">
          <Pip pose="idle" size={110} />
          <div className="mb-2 min-w-0">
            <p className="mb-1 flex items-center gap-2 font-display text-3xl font-extrabold"><BrandMark />{brand.name}</p>
            <p className="text-sm font-semibold text-muted">Lift, run, swim, stretch. Pip keeps count.</p>
          </div>
        </div>
        <section className="card min-w-0 p-5">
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
          <Link to="/privacy" className="mt-1 block min-h-11 py-3 text-center text-xs text-muted underline underline-offset-4">
            Privacy policy
          </Link>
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
      <h1 className="mb-5 font-display text-4xl leading-none font-extrabold">
        {mode === 'in' ? 'Welcome back' : 'Create account'}
      </h1>

      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-muted">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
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
            className={inputClass}
          />
        </label>
        {notice && <p className="rounded-xl bg-accent/15 p-3 text-sm text-accent">{notice}</p>}
        <ErrorBanner error={error} />
        <Button type="submit" variant="primary" block disabled={busy}>
          {busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}
        </Button>
        {mode === 'in' && (
          <>
            <button type="button" onClick={forgot} disabled={busy} className="block min-h-11 w-full text-center text-sm font-semibold text-accent">
              Forgot password?
            </button>
            <Button type="button" variant="ghost" block disabled={busy} onClick={() => { signInAsGuest(); navigate('/') }}>Continue as guest</Button>
            <p className="m-0 text-center text-xs text-muted">Guest workouts stay on this device.</p>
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
        className="mt-4 min-h-11 text-sm font-semibold text-muted underline decoration-line-strong underline-offset-4"
      >
        {mode === 'in' ? 'No account yet? Create one' : 'Already have an account? Sign in'}
      </button>
    </>
  )
}
