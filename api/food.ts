import type { IncomingMessage, ServerResponse } from 'node:http'

// Browsers overwrite User-Agent. Relay only explicit lookups to two fixed read endpoints,
// never the caller's headers, account, diary or cookies. Limits are per upstream IP.
// https://openfoodfacts.github.io/openfoodfacts-server/api/#rate-limits
// shortcut: counted per server instance and shared by everyone, use a food database of our own when searches start getting refused.
const requests = { barcode: [] as number[], search: [] as number[] }

export default async function lookupFood(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', 'capacitor://localhost')
  res.setHeader('Cache-Control', 'no-store')
  // The search service reads these characters as its query language.
  const query = new URL(req.url ?? '/', 'http://localhost').searchParams.get('q')?.replace(/[\s+\-=&|<>!(){}[\]^"~*?:\\/]+/g, ' ').trim()
  if (req.method !== 'GET' || !query || query.length > 100) return res.writeHead(400).end()

  const barcode = /^(?:\d{8}|\d{12,14})$/.test(query)
  const times = barcode ? requests.barcode : requests.search
  const now = Date.now()
  while (times.length && times[0] <= now - 60000) times.shift()
  if (times.length >= (barcode ? 15 : 10)) return res.writeHead(429).end()
  times.push(now)

  const staging = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test' || process.env.VERCEL_ENV === 'preview'
  // The main site's own text search now turns away callers without an account.
  const url = new URL(barcode ? `https://world.openfoodfacts.${staging ? 'net' : 'org'}/api/v3.6/product/${query}.json` : 'https://search.openfoodfacts.org/search')
  if (!barcode) url.search = new URLSearchParams({ q: query, page_size: '12' }).toString()
  url.searchParams.set('fields', 'code,product_name,brands,serving_size,quantity,product_quantity_unit,' + (barcode ? 'nutrition' : 'nutriments'))
  const headers = new Headers({ 'User-Agent': 'FitPip/0.1.0 (https://github.com/radhepa/FitPip/issues)' })
  // Public staging credentials from the API guide.
  if (staging && barcode) headers.set('Authorization', 'Basic ' + btoa('off:off'))
  try {
    const reply = await fetch(url, { headers, signal: AbortSignal.timeout(9000) })
    if (!reply.ok) return res.writeHead(reply.status).end()
    const data = await reply.json()
    // Browsers keep nothing, but Vercel answers a repeated search itself, without using up the limit.
    res.setHeader('Vercel-CDN-Cache-Control', 'max-age=86400')
    return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(data))
  } catch {
    return res.writeHead(502).end()
  }
}
