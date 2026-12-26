import type { CSSProperties } from 'react'
import { formatWhole } from '../lib/format'
import type { Profile } from '../lib/profile'
import { rankName } from '../lib/rankFormat'
import { CountUp } from './CountUp'
import { PencilIcon } from './icons'
import { RankEmblem } from './RankEmblem'

interface Props {
  name: string | null
  profile: Profile
  onEdit: () => void
}

/** The top of the profile: overall rank emblem, name, and XP level with its bar. */
export function ProfileHero({ name, profile, onEdit }: Props) {
  const { overall, xp } = profile
  const shownRank = overall?.rank ?? profile.startingRank?.rank
  const rankLabel = overall ? 'Overall rank' : profile.startingRank ? 'Starting rank' : 'Overall rank'
  return (
    <section className="card card-hero p-3 min-[360px]:p-4" aria-label="Your rank and level">
      <div className="flex items-start gap-2 min-[360px]:gap-3.5">
        <RankEmblem rank={shownRank ?? null} size={84} artKey="overall" label={shownRank ? `${rankLabel}: ${rankName(shownRank)}` : 'Not ranked yet'} className="badge-pop size-16 min-[360px]:size-21" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-extrabold tracking-wide text-muted uppercase">{rankLabel}</p>
          <p className="font-display text-[1.4rem] min-[360px]:text-[1.6rem] leading-tight font-extrabold">{shownRank ? rankName(shownRank) : 'Unranked'}</p>
          <p className="truncate text-sm font-bold text-muted">{name ?? 'Add your name'}</p>
        </div>
        <button type="button" className="icon-button shrink-0" aria-label="Edit profile" onClick={onEdit}>
          <PencilIcon />
        </button>
      </div>

      <div className="mt-4">
        <div className="flex items-end justify-between gap-3">
          <p className="font-display text-xl leading-none font-extrabold">
            Level <CountUp value={xp.level} />
          </p>
          <p className="text-xs font-bold text-muted tabular-nums">
            {formatWhole(xp.into)} / {formatWhole(xp.span)} XP
          </p>
        </div>
        <div className="xp-bar mt-2" role="progressbar" aria-valuemin={0} aria-valuemax={xp.span} aria-valuenow={Math.round(xp.into)} aria-label={`XP to level ${xp.level + 1}`}>
          <span style={{ '--fill': `${Math.round(xp.progress * 100)}%` } as CSSProperties} />
        </div>
        <p className="mt-2 text-xs font-semibold text-muted">
          {formatWhole(xp.total)} XP earned · +{formatWhole(xp.thisWeek)} in the last 7 days
        </p>
      </div>
    </section>
  )
}
