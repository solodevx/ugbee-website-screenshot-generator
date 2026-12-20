// Vercel function: passes a Microlink screenshot image through our own domain, so the browser can draw it
// (some image CDNs don't allow other sites to read their images). Only Microlink image hosts are allowed.
export default async function handler(req, res) {
  let u
  try {
    u = new URL(String(req.query.u || ''))
  } catch {
    return res.status(400).end()
  }
  if (u.protocol !== 'https:' || !(u.hostname === 'microlink.io' || u.hostname.endsWith('.microlink.io'))) return res.status(400).end()
  try {
    const r = await fetch(u.href)
    const type = r.headers.get('content-type') || ''
    if (!r.ok || !type.startsWith('image/')) return res.status(502).end()
    res.setHeader('Content-Type', type)
    res.setHeader('Cache-Control', 'public, max-age=86400')
    return res.status(200).send(Buffer.from(await r.arrayBuffer()))
  } catch {
    return res.status(502).end()
  }
}
