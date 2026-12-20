export function normaliseUrl(raw) {
  let v = raw.trim()
  if (!v) return { error: 'Paste a website link first.' }
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v
  try {
    const u = new URL(v)
    if (!u.hostname.includes('.') && u.hostname !== 'localhost') return { error: 'That doesn’t look like a website address.' }
    if (u.protocol === 'http:' && location.protocol === 'https:') return { error: 'Use the https:// version of the link. Browsers block plain http pages inside a secure site.' }
    return { url: u.href }
  } catch {
    return { error: 'That doesn’t look like a website address.' }
  }
}

// Asks our free check (api/frame-check.js on Vercel) whether the site allows being shown inside another page.
// true = allowed, false = blocked, null = couldn't tell (we then just try).
export async function checkEmbeddable(url) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 7000)
  try {
    const r = await fetch('/api/frame-check?url=' + encodeURIComponent(url), { signal: ctrl.signal })
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return null
    const data = await r.json()
    return typeof data.embeddable === 'boolean' ? data.embeddable : null
  } catch {
    return null
  } finally {
    clearTimeout(t)
  }
}
