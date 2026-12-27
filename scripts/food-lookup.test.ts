import type { IncomingMessage, ServerResponse } from 'node:http'
import { afterEach, expect, it, vi } from 'vitest'
import lookupFood from '../api/food.ts'

afterEach(() => vi.unstubAllGlobals())

it('relays only the explicit query, with app identification and separate limits for searches and barcodes', async () => {
  const fetch = vi.fn(async (_url: URL, _init: RequestInit) => Response.json({}))
  vi.stubGlobal('fetch', fetch)
  const response = { setHeader: vi.fn(), writeHead: vi.fn().mockReturnThis(), end: vi.fn() }
  const lookup = (q: string) => lookupFood({
    method: 'GET', url: '/api/food?q=' + q + '&user=private', headers: { cookie: 'private' },
  } as IncomingMessage, response as unknown as ServerResponse)

  await lookup('')
  expect(response.writeHead).toHaveBeenCalledWith(400)
  for (let i = 0; i < 11; i++) await lookup('oat+(milk')
  expect(fetch).toHaveBeenCalledTimes(10)
  expect(response.writeHead).toHaveBeenLastCalledWith(429)
  const [url, init] = fetch.mock.calls[0]
  expect(url.searchParams.get('q')).toBe('oat milk')
  expect(url.host).toBe('search.openfoodfacts.org')
  expect(url.href).not.toContain('private')
  const headers = new Headers(init.headers)
  expect(headers.has('cookie')).toBe(false)
  expect(headers.get('user-agent')).toMatch(/^FitPip\//)

  await lookup('3017620422003')
  expect(fetch.mock.calls.at(-1)?.[0].pathname).toBe('/api/v3.6/product/3017620422003.json')
  expect(response.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', 'capacitor://localhost')
})
