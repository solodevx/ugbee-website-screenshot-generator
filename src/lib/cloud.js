import { viewportOf } from './devices'
import { visitorId } from './quota'

// Cloud capture: a real browser on a server opens the page as the chosen device and returns a full-page
// screenshot, so it works even on sites that refuse to be shown inside other pages.
// 1. Our own browser (api/capture.js on Vercel): free, shared monthly allowance.
// 2. Microlink's free API as a backup: 5 a day per visitor.

function toDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader()
    fr.onload = () => resolve(fr.result)
    fr.onerror = reject
    fr.readAsDataURL(blob)
  })
}

async function imageBlob(url) {
  // 1. straight from Microlink's image server
  try {
    const r = await fetch(url, { mode: 'cors' })
    if (r.ok && (r.headers.get('content-type') || '').startsWith('image/')) return await r.blob()
  } catch {
    /* blocked by the image server: try our pass-through */
  }
  // 2. through our own Vercel function (works on the live site)
  const r = await fetch('/api/cloud-image?u=' + encodeURIComponent(url))
  if (r.ok && (r.headers.get('content-type') || '').startsWith('image/')) return await r.blob()
  throw new Error('image')
}

async function microlinkCapture(url, device, orientation, scheme) {
  const v = viewportOf(device, orientation)
  const mobile = device.type === 'phone' || device.type === 'tablet'
  const params = new URLSearchParams({
    url,
    screenshot: 'true',
    meta: 'false',
    'screenshot.fullPage': 'true',
    'viewport.width': String(v.w),
    'viewport.height': String(v.h),
    'viewport.deviceScaleFactor': String(Math.min(device.dpr, 2)),
    'viewport.isMobile': String(mobile),
    'viewport.hasTouch': String(mobile),
    'viewport.isLandscape': String(v.w > v.h && mobile),
    adblock: 'true',
  })
  if (scheme) params.set('colorScheme', scheme)
  let r
  try {
    r = await fetch('https://api.microlink.io/?' + params.toString())
  } catch (e) {
    console.warn('[ugbee] cloud capture request failed', e)
    throw new Error('offline')
  }
  let body = null
  try {
    body = await r.json()
  } catch {
    /* not json */
  }
  if (r.status === 429 || body?.code === 'ERATE') throw new Error('limit')
  const shotUrl = body?.data?.screenshot?.url
  if (!r.ok || body?.status !== 'success' || !shotUrl) {
    console.warn('[ugbee] cloud capture error', r.status, body)
    const e = new Error('failed')
    e.detail = body?.message || body?.code || `HTTP ${r.status}`
    throw e
  }
  let blob
  try {
    blob = await imageBlob(shotUrl)
  } catch (e) {
    console.warn('[ugbee] could not read the screenshot image', shotUrl, e)
    throw new Error('image')
  }
  const src = await toDataUrl(blob)
  const dims = await new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
    img.onerror = reject
    img.src = src
  })
  return { src, ...dims, offset: 0 }
}

function uaKey(device) {
  if (device.brand === 'Apple') return device.type === 'phone' ? 'ios' : device.type === 'tablet' ? 'ipad' : 'mac'
  if (device.type === 'phone') return 'android'
  if (device.type === 'tablet') return 'android-tab'
  return 'desktop'
}

async function ownCapture(url, device, orientation, scheme) {
  const v = viewportOf(device, orientation)
  const mobile = device.type === 'phone' || device.type === 'tablet'
  const params = new URLSearchParams({
    url,
    w: String(v.w),
    h: String(v.h),
    dpr: String(Math.min(device.dpr, 2)),
    mobile: mobile ? '1' : '0',
    ua: uaKey(device),
  })
  if (scheme) params.set('scheme', scheme)
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 55000)
  try {
    const r = await fetch('/api/capture?' + params.toString(), { signal: ctrl.signal, headers: { 'x-ugbee-id': visitorId() } })
    if (!r.ok || !(r.headers.get('content-type') || '').startsWith('image/')) {
      let why = `HTTP ${r.status}`
      try {
        const j = await r.json()
        why = j.detail ? `${j.error}: ${j.detail}` : j.error || why
      } catch {
        /* not json (e.g. running with npm run dev, where /api doesn't exist) */
      }
      throw new Error(why)
    }
    const src = await toDataUrl(await r.blob())
    const dims = await new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
      img.onerror = reject
      img.src = src
    })
    return { src, ...dims, offset: 0, via: 'ugbee' }
  } finally {
    clearTimeout(t)
  }
}

// onStep('own') when our browser starts, onStep('backup') when we move to the backup
// scheme: '' (the site's default), 'light' or 'dark'
export async function cloudCapture(url, device, orientation, onStep = () => {}, scheme = '') {
  onStep('own')
  try {
    return await ownCapture(url, device, orientation, scheme)
  } catch (e) {
    // the daily allowance covers both clouds, so a used-up allowance doesn't move on to the backup
    if (e?.message === 'daily limit') throw new Error('quota')
    console.warn('[ugbee] own cloud capture unavailable, trying backup:', e?.message)
    onStep('why', e?.message === 'The user aborted a request.' ? 'took too long' : e?.message)
  }
  onStep('backup')
  const res = await microlinkCapture(url, device, orientation, scheme)
  return { ...res, via: 'microlink' }
}
