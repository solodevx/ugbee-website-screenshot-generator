// ugbeé's own cloud capture (Vercel serverless function, free Hobby plan).
// A real Chromium opens the page at the chosen device size and returns a JPEG of the page.
// Nothing is stored: the image goes straight back to the visitor, and Vercel's CDN keeps
// identical requests for a few hours so repeats cost nothing.
//
// GET /api/capture?url=https://site.com&w=402&h=874&dpr=2&mobile=1&ua=ios
import { getBrowser } from './_lib/browser.js'
import { isPublicHost, parseHttpUrl } from './_lib/guard.js'

const MAX_CSS_HEIGHT = 7000 // longest page we photograph, in CSS pixels
const MAX_BYTES = 4_200_000 // Vercel answers are capped at 4.5 MB
const DEADLINE_MS = 40_000

const UA = {
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  ipad: 'Mozilla/5.0 (iPad; CPU OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36',
  'android-tab': 'Mozilla/5.0 (Linux; Android 15; SM-X520) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
  desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
}

// Fair use of the free monthly pool: 5 websites per person per 24 hours (same as the site shows).
// A website counts once, so more devices and looks for it are free, up to a generous number of pictures.
// A looser cap per network, because phone networks put many people behind one IP address.
// Only successful captures count. Off when testing on your own computer.
const DAY = 24 * 60 * 60 * 1000
const SITES_PER_PERSON = 5
const SHOTS_PER_PERSON = 80
const SHOTS_PER_NETWORK = 400
const uses = new Map()
const recent = (key) => (uses.get(key) || []).filter((x) => x.t > Date.now() - DAY)
const siteOf = (u) => (u.origin + u.pathname).replace(/\/+$/, '').toLowerCase()
function overLimit(person, ip, site) {
  if (!process.env.VERCEL) return false
  const mine = recent('p:' + person)
  const sites = new Set(mine.map((x) => x.site))
  if (!sites.has(site) && sites.size >= SITES_PER_PERSON) return true
  return mine.length >= SHOTS_PER_PERSON || recent('n:' + ip).length >= SHOTS_PER_NETWORK
}
function count(person, ip, site) {
  for (const k of ['p:' + person, 'n:' + ip]) uses.set(k, [...recent(k), { t: Date.now(), site }])
}

const num = (v, min, max, def) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 100) / 100)) : def
}

// Hides cookie and consent banners without accepting anything.
function hideBanners() {
  const sel = [
    '#onetrust-consent-sdk', '#onetrust-banner-sdk', '#CybotCookiebotDialog', '#CybotCookiebotDialogBodyUnderlay',
    '.cc-window', '.cc-banner', '#cookie-law-info-bar', '.cookie-notice', '#cookie-notice', '.fc-consent-root',
    '#usercentrics-root', '#didomi-host', '.qc-cmp2-container', '#truste-consent-track', '.osano-cm-window',
    '#cmpbox', '#cmpbox2', '.cmp-root', '#sp_message_container', '[id^="sp_message_container"]',
    '#gdpr-cookie-message', '.cky-consent-container', '.cky-overlay', '#hs-eu-cookie-confirmation',
  ]
  let hid = 0
  for (const s of sel) document.querySelectorAll(s).forEach((el) => { el.style.setProperty('display', 'none', 'important'); hid++ })
  const words = /cookie|consent|gdpr|privacy choices|your privacy|we use cookies/i
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el)
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue
    const t = (el.innerText || '').slice(0, 3000)
    if (t.length > 20 && t.length < 3000 && words.test(t)) { el.style.setProperty('display', 'none', 'important'); hid++ }
  }
  if (hid) {
    for (const el of [document.documentElement, document.body]) {
      if (el && getComputedStyle(el).overflow === 'hidden') el.style.setProperty('overflow', 'visible', 'important')
    }
  }
  return hid
}

export default async function handler(req, res) {
  const fail = (code, error) => {
    res.setHeader('Cache-Control', 'no-store')
    return res.status(code).json({ error })
  }
  const target = parseHttpUrl(req.query.url)
  if (!target) return fail(400, 'bad url')
  if (!(await isPublicHost(target.hostname))) return fail(403, 'not allowed')

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'
  const person = String(req.headers['x-ugbee-id'] || '').slice(0, 64) || 'ip:' + ip
  const site = siteOf(target)
  if (overLimit(person, ip, site)) return fail(429, 'daily limit')

  const w = num(req.query.w, 240, 2600, 402)
  const h = num(req.query.h, 300, 1800, 874)
  let dpr = num(req.query.dpr, 1, 2, 2)
  const mobile = req.query.mobile === '1'
  const ua = UA[req.query.ua] || (mobile ? UA.android : UA.desktop)
  const full = req.query.full !== '0'
  const scheme = ['light', 'dark'].includes(req.query.scheme) ? req.query.scheme : ''

  let context
  const timer = setTimeout(() => context?.close().catch(() => {}), DEADLINE_MS)
  try {
    const browser = await getBrowser()
    context = await browser.createBrowserContext()
    const page = await context.newPage()
    await page.setUserAgent(ua)
    await page.setExtraHTTPHeaders({ 'accept-language': 'en-US,en;q=0.9' })
    await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile })
    if (scheme) await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }])

    // every request the page makes is checked, so the browser can never be pointed at private servers
    await page.setRequestInterception(true)
    page.on('request', async (r) => {
      if (r.isInterceptResolutionHandled()) return
      try {
        const u = new URL(r.url())
        if (u.protocol === 'data:' || u.protocol === 'blob:') return r.continue()
        if (!/^https?:$/.test(u.protocol)) return r.abort()
        if (r.resourceType() === 'media') return r.abort()
        if (!(await isPublicHost(u.hostname))) return r.abort()
        return r.continue()
      } catch {
        return r.abort().catch(() => {})
      }
    })

    const resp = await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 20_000 })
    const status = resp?.status() ?? 0
    await page.waitForNetworkIdle({ idleTime: 600, timeout: 6000 }).catch(() => {})

    const title = (await page.title().catch(() => '')) || ''
    if (status >= 400 || /just a moment|attention required|access denied|are you a robot|verify you are human/i.test(title)) {
      return fail(502, 'site refused')
    }

    // scroll through so lazy images load, then go back to the top
    const pageH = await page.evaluate(async (cap, vh) => {
      const total = () => Math.min(cap, Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight || 0))
      for (let y = 0; y < total() && y < cap; y += Math.round(vh * 0.8)) {
        window.scrollTo(0, y)
        await new Promise((r) => setTimeout(r, 110))
      }
      window.scrollTo(0, 0)
      await new Promise((r) => setTimeout(r, 150))
      return total()
    }, MAX_CSS_HEIGHT, h)
    await page.waitForNetworkIdle({ idleTime: 500, timeout: 3000 }).catch(() => {})
    await page.evaluate(hideBanners).catch(() => 0)
    await page.evaluate(() => document.fonts?.ready).catch(() => {})
    await new Promise((r) => setTimeout(r, 350))

    const shotH = full ? Math.max(h, Math.min(pageH, MAX_CSS_HEIGHT)) : h
    const take = (quality) =>
      page.screenshot({ type: 'jpeg', quality, clip: { x: 0, y: 0, width: w, height: shotH }, captureBeyondViewport: true })

    let buf = await take(82)
    if (buf.length > MAX_BYTES) buf = await take(62)
    if (buf.length > MAX_BYTES && dpr > 1) {
      dpr = 1
      await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile })
      buf = await take(78)
    }
    if (buf.length > MAX_BYTES) return fail(413, 'too big')

    count(person, ip, site)
    res.setHeader('Content-Type', 'image/jpeg')
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=21600, stale-while-revalidate=86400')
    res.setHeader('X-Ugbee-Size', `${w}x${shotH}@${dpr}`)
    return res.status(200).send(Buffer.from(buf))
  } catch (e) {
    console.error('[capture]', target.href, e?.message)
    const msg = String(e?.message || e)
    res.setHeader('Cache-Control', 'no-store')
    return res.status(/timeout|Target closed|closed/i.test(msg) ? 504 : 502).json({ error: 'capture failed', detail: msg.slice(0, 120) })
  } finally {
    clearTimeout(timer)
    context?.close().catch(() => {})
  }
}
