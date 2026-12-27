import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { formatDate } from '../../lib/format'
import { dateMs } from '../../lib/bodyWeight'
import { parseAvatar } from '../../lib/avatar'
import { STATUS_LABEL, type CircleStatus } from '../../lib/groups'
import { WEEKDAY_SHORT } from '../../lib/weekPlan'
import type { GroupDay, GroupMember } from '../../types/groups'
import { Avatar } from '../avatar/Avatar'
import { AlertIcon, CalendarIcon, CategoryIcon, ChatIcon, CheckIcon, MinusIcon, MoonIcon, PencilIcon } from '../icons'

const MARK: Record<CircleStatus, ReactNode> = {
  joined: <CheckIcon size="size-full" />,
  setup: <PencilIcon size="size-full" />,
  tomorrow: <CalendarIcon size="size-full" />,
  rest: <MoonIcon size="size-full" />,
  planned: <CategoryIcon category="strength" size="size-full" />,
  done: <CheckIcon size="size-full" />,
  missed: <MinusIcon size="size-full" />,
  waiting: <ChatIcon size="size-full" />,
  excused: <CheckIcon size="size-full" />,
  owed: <AlertIcon size="size-full" />,
  settled: <CheckIcon size="size-full" />,
}

interface CircleProps {
  member: Pick<GroupMember, 'user_id' | 'name' | 'is_me' | 'avatar'>
  status: CircleStatus
  /** 36 to 72. */
  size?: number
}

/** A person: their avatar. The ring and the small icon both say how their day is going. */
export function BuddyCircle({ member, status, size = 48 }: CircleProps) {
  return (
    <span className="buddy-circle" data-status={status} style={{ '--size': `${size}px` } as CSSProperties} role="img" aria-label={`${member.is_me ? 'You' : member.name}: ${STATUS_LABEL[status]}`}>
      <span className="buddy-face"><Avatar config={parseAvatar(member.avatar)} seed={member.user_id} size={Math.round(size * 0.74)} /></span>
      <span className="buddy-mark" aria-hidden="true">{MARK[status]}</span>
    </span>
  )
}

/** A circle with its name, and optionally its status in words. Give new arrivals an `index` to pop in. */
export function BuddyTile({ caption, to, index = 0, ...circle }: CircleProps & { caption?: string; to?: string; index?: number }) {
  const content = (
    <>
      <BuddyCircle {...circle} />
      <span className="mt-1 block w-full truncate text-xs font-bold" aria-hidden="true">{circle.member.is_me ? 'You' : circle.member.name}</span>
      {caption && <span className="block w-full text-[.7rem] leading-tight text-muted" aria-hidden="true">{caption}</span>}
    </>
  )
  const props = { className: 'buddy-tile buddy-pop', style: { '--i': index } as CSSProperties }
  return to ? <Link to={to} {...props}>{content}</Link> : <span {...props}>{content}</span>
}

/** Recent days, oldest first, a week per row. */
export function DayStrip({ days }: { days: GroupDay[] }) {
  return (
    <ol className="m-0 grid list-none grid-cols-7 gap-1 p-0">
      {days.map((day) => {
        const date = dateMs(day.date)
        return (
          <li key={day.date} className="flex flex-col items-center gap-1" aria-label={`${formatDate(date)}: ${STATUS_LABEL[day.status]}`} title={`${formatDate(date)}: ${STATUS_LABEL[day.status]}`}>
            <span className="text-[.7rem] font-bold text-muted" aria-hidden="true">{WEEKDAY_SHORT[new Date(date).getDay()].slice(0, 2)}</span>
            <span className="buddy-day" data-status={day.status} aria-hidden="true">{MARK[day.status]}</span>
          </li>
        )
      })}
    </ol>
  )
}
