// Vercel serverless function (free tier): checks whether a website allows itself to be shown inside another page.
// It only reads the response headers. Nothing is stored or returned except yes/no and a reason.
import { isPublicHost } from './_lib/guard.js'

function verdict(headers, pageOrigin) {
  const xfo = (headers.get('x-frame-options') || '').toLowerCase()
  if (xfo.includes('deny')) return { embeddable: false, reason: 'x-frame-options: deny' }
  if (xfo.includes('sameorigin')) return { embeddable: false, reason: 'x-frame-options: sameorigin' }
  const csp = headers.get('content-security-policy') || ''
  const fa = csp.split(';').map((p) => p.trim()).find((p) => p.toLowerCase().startsWith('frame-ancestors'))
  if (fa) {
    const sources = fa.split(/\s+/).slice(1)
    const ok = sources.some((src) => src === '*' || (pageOrigin && (src === pageOrigin || src === pageOrigin.replace(/^https?:/, ''))))
    if (!ok) return { embeddable: false, reason: 'content-security-policy: ' + fa }
  }
  return { embeddable: true }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
  let target
  try {
    target = new URL(String(req.query.url || ''))
    if (!/^https?:$/.test(target.protocol)) throw new Error()
  } catch {
    return res.status(400).json({ error: 'bad url' })
  }
  const safe = (u) => isPublicHost(u.hostname)
  if (!(await safe(target))) return res.status(400).json({ error: 'not allowed' })
  const pageOrigin = req.headers.origin || ''
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 6000)
  try {
    const ua = { 'user-agent': 'Mozilla/5.0 (compatible; ugbee-preview-check)' }
    let url = target
    let r
    // follow up to 4 redirects by hand so every hop is checked
    for (let hop = 0; hop < 5; hop++) {
      r = await fetch(url.href, { method: 'HEAD', redirect: 'manual', signal: ctrl.signal, headers: ua })
      if (r.status === 405 || r.status === 403 || r.status === 501) {
        r = await fetch(url.href, { method: 'GET', redirect: 'manual', signal: ctrl.signal, headers: ua })
        r.body?.cancel?.()
      }
      const loc = r.status >= 300 && r.status < 400 && r.headers.get('location')
      if (!loc) break
      url = new URL(loc, url)
      if (!/^https?:$/.test(url.protocol) || !(await safe(url))) return res.status(400).json({ error: 'not allowed' })
    }
    if (r.status >= 400) return res.status(200).json({ embeddable: false, reason: 'site answered ' + r.status })
    return res.status(200).json(verdict(r.headers, pageOrigin))
  } catch {
    return res.status(200).json({ embeddable: null, reason: 'could not check' })
  } finally {
    clearTimeout(timer)
  }
}
