// Cloud captures are free but limited: 5 websites per person in any 24 hours (both clouds together).
// A website counts once: every device and both looks for a website you already captured today are free.
// Live preview and Upload are never counted.
// A person = this browser, through an anonymous random ID kept on the device (no account, nothing personal).
// The server checks the same ID too, so the count holds when someone reloads the page.

export const DAILY_CLOUD = 5
const DAY = 24 * 60 * 60 * 1000
const KEY = 'ugbee-cloud-sites'

// The counter works everywhere, including on your own computer. To test without a limit locally, open localhost:5173/?nolimit
export const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && location.search.includes('nolimit')

// one website = its address without #parts, ?parts or a trailing slash
export function siteKey(url) {
  try {
    const u = new URL(url)
    return (u.origin + u.pathname).replace(/\/+$/, '').toLowerCase()
  } catch {
    return String(url || '')
  }
}

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list.filter((x) => x && typeof x.t === 'number' && x.t > Date.now() - DAY && x.site) : []
  } catch {
    return []
  }
}

export function cloudLeft() {
  if (LOCAL) return Infinity
  return Math.max(0, DAILY_CLOUD - read().length)
}

export function siteUsedToday(url) {
  const k = siteKey(url)
  return read().some((x) => x.site === k)
}

// may we capture this website now? (already counted today, or there's room for one more)
export function canCapture(url) {
  return LOCAL || siteUsedToday(url) || cloudLeft() > 0
}

// records the website (once a day); returns how many websites are left today
export function spendCloud(url) {
  if (LOCAL) return null
  const list = read()
  const k = siteKey(url)
  if (!list.some((x) => x.site === k)) list.push({ t: Date.now(), site: k })
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* storage unavailable */
  }
  return Math.max(0, DAILY_CLOUD - list.length)
}

// when the next free website comes back, e.g. "in 3 h" or "in 25 min"
export function nextFreeIn() {
  const list = read().sort((a, b) => a.t - b.t)
  if (list.length < DAILY_CLOUD) return ''
  const ms = list[0].t + DAY - Date.now()
  const h = Math.floor(ms / 3600000)
  return h >= 1 ? `in ${h} h` : `in ${Math.max(1, Math.ceil(ms / 60000))} min`
}

export function visitorId() {
  try {
    let id = localStorage.getItem('ugbee-id')
    if (!id) {
      id = crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now()
      localStorage.setItem('ugbee-id', id)
    }
    return id
  } catch {
    return ''
  }
}
