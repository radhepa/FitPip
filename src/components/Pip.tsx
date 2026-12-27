import { useId, type CSSProperties } from 'react'
import { usePipMotion } from '../hooks/usePipMotion'
import { PipArms, PipBody, PipDefs, PipEffects, PipFinishAccent, PipLegs, PipTail } from './pip/PipArt'
import { ChalkCloud, FinishTape, JumpRope, Kettlebell, Basketball } from './pip/TrainingProps'
import { PipFace } from './pip/PipFace'
import { PIP_FINISH_VARIATIONS, type PipPose, type PipVisualMood } from './pip/types'
import './pip/pip.css'
import './pip/celebrate.css'
import './pip/everyday.css'
import './pip/finishVariations.css'
import './pip/tricks.css'
import './pip/training.css'

export type { PipMood, PipPose, PipReaction } from './pip/types'

interface Props {
  pose?: PipPose
  /** Continuous training progress from Rookie (0) to Peak (1). */
  build?: number
  size?: number
  line?: string
  /** A gesture (or a brief pose) that plays over the page's pose. */
  reaction?: PipVisualMood
  reactionId?: number
}

const descriptions: Record<PipVisualMood, string> = {
  rope: 'Pip skipping rope with four quick hops',
  squat: 'Pip doing goblet squats with a kettlebell',
  dribble: 'Pip bouncing a basketball beside him',
  jacks: 'Pip doing jumping jacks',
  balance: 'Pip balancing on one foot with his tail out',
  sip: 'Pip taking a sip from his water bottle',
  trophy: 'Pip raising a gold trophy for you',
  'finish-line': 'Pip running through the finish tape',
  chalk: 'Pip clapping his chalked paws in a puff of white dust',
  clap: 'Pip applauding you with two little claps',
  jog: 'Pip jogging in place',
  idea: 'Pip having a bright idea',
  box: 'Pip throwing quick jabs in red boxing gloves',
  breathe: 'Pip taking a deep breath',
  medal: 'Pip bowing to receive a gold medal',
  lift: 'Pip lifting a pair of tiny dumbbells',
  idle: 'Pip, your blue panda companion',
  cheer: 'Pip celebrating',
  sleep: 'Pip curled up asleep',
  think: 'Pip thinking',
  wave: 'Pip waving hello',
  bounce: 'Pip jumping for joy',
  love: 'Pip sending you love',
  celebrate: 'Pip jumping for joy with both paws raised. Proud of you!',
  'high-five': 'Pip leaning in with a big paw for a high-five',
  'victory-dance': 'Pip doing a victory shuffle and taking a little bow',
  'strong-finish': 'Pip showing off a tiny double flex for your big effort',
  'heart-hug': 'Pip opening his paws and squeezing a heart in a proud panda hug',
  stretch: 'Pip reaching up for a big stretch',
  dance: 'Pip doing a little happy dance',
  peekaboo: 'Pip hiding behind his paws, then playing peekaboo',
  flex: 'Pip flexing his little muscles',
  nod: 'Pip giving you an encouraging nod',
  yawn: 'Pip having a sleepy yawn',
}

/** A layered SVG rig: movement, breathing, head, gaze and limbs have separate pivots. */
export function Pip({ pose = 'idle', size = 140, build = 0, line, reaction, reactionId = 0 }: Props) {
  const id = useId().replace(/:/g, '')
  const { ref, paused, onPointerMove, resetGaze } = usePipMotion()
  const mood = reaction ?? pose
  const finishVariation = PIP_FINISH_VARIATIONS.some((id) => id === mood)
  const phase = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 29
  const headOffset = 5 - 10 * build
  const style = {
    width: size,
    '--pip-phase': `${-phase / 7}s`,
    '--sip-align': mood === 'sip' ? `${-headOffset}px` : undefined,
  } as CSSProperties

  return (
    <figure
      ref={ref}
      className={`pip-figure pip--${mood}${finishVariation ? ' pip--finish-variation' : ''}${paused ? ' pip--paused' : ''}`}
      style={style}
      onPointerMove={onPointerMove}
      onPointerLeave={resetGaze}
      onPointerCancel={resetGaze}
    >
      <svg viewBox="0 0 260 260" role="img" aria-label={descriptions[mood]} focusable="false">
        <PipDefs id={id} />
        <ellipse className="pip-aura" cx="133" cy="232" rx="79" ry="17" fill={`url(#${id}-aura)`} />
        <g key={`${mood}-${reactionId}`}>
          <ellipse className="pip-shadow" cx="135" cy="234" rx="48" ry="8" fill="#07162E" opacity=".2" />
          {/* The keyed rig restarts on every tap and on return to rest. Enter only once. */}
          <g className={reactionId === 0 ? 'pip-arrival' : undefined}>
            <g className="pip-action">
              <g className="pip-breathe">
                {mood === 'rope' && <JumpRope behind />}
                <PipTail id={id} />
                <PipLegs id={id} build={build} />
                <g className="pip-upper">
                  <PipBody id={id} build={build} />
                  <g className="pip-head-position">
                    <g className="pip-head">
                      <g className="pip-head-follow">
                        <g transform={mood === 'sleep' ? undefined : `translate(0 ${headOffset})`}>
                          <PipFace id={id} mood={mood} build={build} />
                        </g>
                      </g>
                    </g>
                  </g>
                  <PipFinishAccent id={id} mood={mood} />
                  {mood === 'squat' && <Kettlebell id={id} />}
                  {mood === 'dribble' && <Basketball />}
                  <PipArms id={id} mood={mood} build={build} />
                </g>
                {mood === 'rope' && <JumpRope />}
                {mood === 'chalk' && <ChalkCloud />}
              </g>
            </g>
          </g>
          {mood === 'finish-line' && <FinishTape />}
          {!finishVariation && <PipEffects id={id} mood={mood} />}
        </g>
      </svg>
      {line && <figcaption>{line}</figcaption>}
    </figure>
  )
}
