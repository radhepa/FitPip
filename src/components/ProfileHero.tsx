import type { CSSProperties } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useSettings } from '../hooks/useSettings'
import { formatWhole } from '../lib/format'
import type { Profile } from '../lib/profile'
import { rankName } from '../lib/rankFormat'
import { Avatar } from './avatar/Avatar'
import { CountUp } from './CountUp'
import { PencilIcon } from './icons'
import { RankEmblem } from './RankEmblem'

interface Props {
  name: string | null
  profile: Profile
  onEdit: () => void
  onEditAvatar: () => void
}

/** The top of the profile: avatar (tap to change it), name, overall rank, and XP level with its bar. */
export function ProfileHero({ name, profile, onEdit, onEditAvatar }: Props) {
  const { avatar } = useSettings()
  const { session } = useAuth()
  const { overall, xp } = profile
  const shownRank = overall?.rank ?? profile.startingRank?.rank
  const rankLabel = overall ? 'Overall rank' : profile.startingRank ? 'Starting rank' : 'Overall rank'
  return (
    <section className="card card-hero p-3 min-[360px]:p-4" aria-label="Your rank and level">
      <div className="flex items-start gap-2 min-[360px]:gap-3">
        <button type="button" className="pressable relative shrink-0" aria-label="Change your avatar" onClick={onEditAvatar}>
          <Avatar config={avatar} seed={session?.user.id ?? ''} size={96} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex min-h-11 items-center justify-between gap-2">
            <p className="line-clamp-2 min-w-0 font-display text-[1.35rem] leading-tight font-extrabold break-words">{name ?? 'Add your name'}</p>
            <button type="button" className="icon-button shrink-0" aria-label="Edit profile" onClick={onEdit}>
              <PencilIcon />
            </button>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <RankEmblem rank={shownRank ?? null} size={44} artKey="overall" label={shownRank ? `${rankLabel}: ${rankName(shownRank)}` : 'Not ranked yet'} className="badge-pop" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-muted">{rankLabel}</p>
              <p className="truncate font-extrabold">{shownRank ? rankName(shownRank) : 'Unranked'}</p>
            </div>
          </div>
        </div>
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
