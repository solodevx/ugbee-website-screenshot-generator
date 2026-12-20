// Shared safety checks for our server functions.
// Files in api/ whose names start with "_" are not turned into endpoints by Vercel.
import dns from 'node:dns/promises'
import net from 'node:net'

// Only for testing on your own computer. On Vercel this is always off.
const ALLOW_PRIVATE = process.env.UGBEE_ALLOW_PRIVATE === '1' && !process.env.VERCEL

export function isPrivateIp(ip) {
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase()
    if (v.startsWith('::ffff:')) return isPrivateIp(v.slice(7))
    return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80')
  }
  const [a, b] = ip.split('.').map(Number)
  return (
    a === 10 || a === 127 || a === 0 || a >= 224 ||
    (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127)
  )
}

const cache = new Map()

// true when the host name points only at public addresses
export async function isPublicHost(hostname) {
  if (ALLOW_PRIVATE) return true
  const h = hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (!h || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.internal') || h.endsWith('.local')) return false
  if (net.isIP(h)) return !isPrivateIp(h)
  const hit = cache.get(h)
  if (hit && hit.t > Date.now() - 60_000) return hit.ok
  let ok = false
  try {
    const addrs = await dns.lookup(h, { all: true })
    ok = addrs.length > 0 && !addrs.some((x) => isPrivateIp(x.address))
  } catch {
    ok = false
  }
  cache.set(h, { ok, t: Date.now() })
  return ok
}

export function parseHttpUrl(raw) {
  try {
    const u = new URL(String(raw || ''))
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null
    return u
  } catch {
    return null
  }
}
