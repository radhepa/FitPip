import type { ReactNode } from 'react'

/** One titled card on the plain reading pages: privacy, community rules, support. */
export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card p-4">
      <h2 className="mb-2 font-display text-lg font-extrabold">{title}</h2>
      <div className="grid grid-cols-1 gap-2 text-sm">{children}</div>
    </section>
  )
}
