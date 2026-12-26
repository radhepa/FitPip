import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useWorkoutCelebration } from '../hooks/useWorkoutCelebration'
import { growthReward, type PipGrowth } from '../lib/pip/growth'
import { CheckIcon } from './icons'
import { PipCelebration } from './PipCelebration'

/** Consume the navigation signal once, after the saved summary has loaded. */
export function WorkoutCompletion({ sessionId, justFinished, sets, growth, pipLine = null }: {
  sessionId: string; justFinished: boolean; sets: number; growth?: PipGrowth; pipLine?: string | null
}) {
  const [finishedHere] = useState(justFinished)
  const [open, setOpen] = useState(justFinished)
  const { celebration, another } = useWorkoutCelebration(sessionId, finishedHere)
  const replayRef = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (!justFinished) return
    // History and reloads should show the workout, without celebrating it again.
    navigate(location.pathname + location.search + location.hash, {
      replace: true,
      state: { ...location.state, justFinished: false },
    })
  }, [justFinished, location, navigate])

  useEffect(() => {
    if (finishedHere && !open) replayRef.current?.focus({ preventScroll: true })
  }, [finishedHere, open])

  if (!finishedHere) return null
  const reward = growth ? growthReward(growth, sessionId) : null
  return (
    <>
      <section className="card card-hero mb-4 flex flex-wrap items-center justify-between gap-2 p-4">
        <p className="flex items-center gap-2 font-bold"><CheckIcon /> {reward ?? 'Workout complete. Proud of you!'}</p>
        <button ref={replayRef} type="button" className="app-button button-ghost button-sm" onClick={() => setOpen(true)}>Celebrate with Pip</button>
      </section>
      {open && celebration && <PipCelebration celebration={celebration} sets={sets} build={growth?.build} reward={reward} pipLine={pipLine} onAnother={another} onDismiss={() => setOpen(false)} />}
    </>
  )
}
