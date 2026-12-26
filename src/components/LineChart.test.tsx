import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { formatShortDate } from '../lib/format'
import { LineChart } from './LineChart'
import { ProgressRing } from './ProgressRing'

const points = [165.3, 165.1, 165.2].map((y, day) => ({ x: new Date(2026, 1, day + 1).getTime(), y }))

describe('progress charts', () => {
  it('shows three distinct labels for a change of a few tenths', () => {
    const html = renderToStaticMarkup(<LineChart points={points} unit="lb" goal={165.2} />)
    const labels = [...html.matchAll(/<text [^>]*>([\d.]+)<\/text>/g)].map((m) => m[1])
    expect(new Set(labels).size).toBe(3)
    expect(html).toContain('Goal 165.2')
    expect(html.slice(html.indexOf('<svg'))).not.toContain('Goal')
  })

  it('exposes the latest date and reading when selecting among multiple entries', () => {
    const html = renderToStaticMarkup(<LineChart points={points} unit="lb" />)
    expect(html).toContain('role="slider"')
    expect(html).toContain('aria-valuenow="3"')
    expect(html).toContain(`aria-valuetext="${formatShortDate(points[2].x)} · 165.2 lb"`)
  })

  it('describes a single reading without an unusable slider', () => {
    const html = renderToStaticMarkup(<LineChart points={[points[0]]} unit="lb" />)
    expect(html).toContain('role="img"')
    expect(html).toContain(`aria-label="Progress chart · ${formatShortDate(points[0].x)} · 165.3 lb"`)
    expect(html).not.toContain('NaN')
  })

  it('gives repeated charts and rings their own gradients', () => {
    const html = renderToStaticMarkup(<>
      <LineChart points={points} unit="lb" />
      <LineChart points={points} unit="lb" />
      <ProgressRing value={0.2} />
      <ProgressRing value={0.8} />
    </>)
    const ids = [...html.matchAll(/<linearGradient id="([^"]+)"/g)].map((m) => m[1])
    expect(new Set(ids).size).toBe(4)
    for (const id of ids) expect(html).toContain(`url(#${id})`)
  })
})
