import JSZip from 'jszip'
import { frameSVG, placeShot } from './frames'
import { byId } from './devices'

export const GRADIENTS = [
  { id: 'cream', stops: ['#f5f2eb', '#e7dccb'], angle: 160 },
  { id: 'clay', stops: ['#f3c8a8', '#b4532a'], angle: 135 },
  { id: 'cocoa', stops: ['#4b4338', '#17110e'], angle: 160 },
  { id: 'dusk', stops: ['#f6d7c3', '#8c6d9e'], angle: 135 },
  { id: 'sage', stops: ['#dfe7d6', '#7c9479'], angle: 150 },
  { id: 'ocean', stops: ['#cfe3ee', '#3f6e8c'], angle: 150 },
  { id: 'night', stops: ['#2b2f3a', '#0c0d12'], angle: 160 },
  { id: 'peach', stops: ['#ffe3cf', '#f2a07b'], angle: 135 },
]

export const SOLIDS = ['#f5f2eb', '#ffffff', '#ece6dc', '#261e19', '#111111', '#b4532a', '#e8875a', '#dfe7d6', '#d6e4f0', '#f4d9d0']

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

async function svgToImage(svg) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    const img = await loadImage(url)
    await img.decode?.().catch(() => {})
    return img
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
}

// Draws one framed device onto its own canvas: frame back, then the screenshot, then the frame front.
// The screenshot is drawn straight onto the canvas (not inside the SVG), because Firefox often paints
// an SVG before the picture inside it has loaded, which gave black or white downloads.
// All export drawing happens on the processor, not the graphics chip ("willReadFrequently").
// Some browsers on older graphics chips (seen with Firefox) draw nothing on large GPU canvases.
function ctx2d(c) {
  return c.getContext('2d', { willReadFrequently: true })
}

// Cuts a piece out of a picture without handing the whole (possibly huge) picture to the graphics chip.
async function cropImage(src, img, sx, sy, sw, sh) {
  if (typeof createImageBitmap === 'function') {
    try {
      const blob = await (await fetch(src)).blob()
      return await createImageBitmap(blob, sx, sy, sw, sh)
    } catch {
      /* fall back below */
    }
  }
  const c = document.createElement('canvas')
  c.width = sw
  c.height = sh
  ctx2d(c).drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)
  return c
}

async function frameCanvas(device, opts, shot, scale) {
  const f = frameSVG(device, opts)
  const W = Math.round(f.width * scale)
  const H = Math.round(f.height * scale)
  const sized = (svg) => svg.replace('<svg ', `<svg width="${W}" height="${H}" `)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = ctx2d(c)
  ctx.drawImage(await svgToImage(sized(f.underSVG)), 0, 0, W, H)
  if (shot?.src) {
    const img = await loadImage(shot.src)
    await img.decode?.().catch(() => {})
    const iw = img.naturalWidth
    const ih = img.naturalHeight
    const sc = f.screen
    const p = placeShot(sc, { ...shot, w: shot.w || iw, h: shot.h || ih })
    // Only the part of the page that shows on the screen is cut out and drawn.
    // A full-page capture can be 14,000 px tall, which older graphics chips can't draw in Firefox (blank downloads).
    const x0 = Math.max(sc.x, p.x)
    const y0 = Math.max(sc.y, p.y)
    const x1 = Math.min(sc.x + sc.w, p.x + p.w)
    const y1 = Math.min(sc.y + sc.h, p.y + p.h)
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(sc.x * scale, sc.y * scale, sc.w * scale, sc.h * scale, (sc.r || 0) * scale)
    ctx.clip()
    if (x1 > x0 && y1 > y0) {
      const sx = Math.max(0, Math.floor(((x0 - p.x) / p.w) * iw))
      const sy = Math.max(0, Math.floor(((y0 - p.y) / p.h) * ih))
      const sw = Math.min(iw - sx, Math.ceil(((x1 - x0) / p.w) * iw))
      const sh = Math.min(ih - sy, Math.ceil(((y1 - y0) / p.h) * ih))
      const part = await cropImage(shot.src, img, sx, sy, sw, sh)
      ctx.drawImage(part, x0 * scale, y0 * scale, (x1 - x0) * scale, (y1 - y0) * scale)
      part.close?.()
    }
    ctx.restore()
  }
  ctx.drawImage(await svgToImage(sized(f.overSVG)), 0, 0, W, H)
  return { canvas: c, w: W, h: H }
}

async function paintBackground(ctx, W, H, bg) {
  if (bg.type === 'none') return
  if (bg.type === 'solid') {
    ctx.fillStyle = bg.color
    ctx.fillRect(0, 0, W, H)
  } else if (bg.type === 'gradient') {
    const g = GRADIENTS.find((x) => x.id === bg.gradient) || GRADIENTS[0]
    const a = ((g.angle - 90) * Math.PI) / 180
    const r = Math.hypot(W, H) / 2
    const cx = W / 2
    const cy = H / 2
    const grad = ctx.createLinearGradient(cx - Math.cos(a) * r, cy - Math.sin(a) * r, cx + Math.cos(a) * r, cy + Math.sin(a) * r)
    grad.addColorStop(0, g.stops[0])
    grad.addColorStop(1, g.stops[1])
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)
  } else if (bg.type === 'image' && bg.image) {
    const img = await loadImage(bg.image)
    const s = Math.max(W / img.width, H / img.height)
    ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s)
  }
}

function roundClip(ctx, W, H, r) {
  if (!r) return
  ctx.beginPath()
  ctx.roundRect(0, 0, W, H, r)
  ctx.clip()
}

// Each placed item: { device, opts, shot, x, y, scale } in output pixels.
async function compose(items, style, contentW, contentH, outScale) {
  const pad = Math.round((style.padding / 100) * Math.max(contentW, contentH) * 0.5)
  const W = Math.round(contentW + pad * 2)
  const H = Math.round(contentH + pad * 2)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = ctx2d(canvas)
  ctx.save()
  roundClip(ctx, W, H, style.radius ? (style.radius / 100) * Math.min(W, H) * 0.25 : 0)
  await paintBackground(ctx, W, H, style.background)
  for (const it of items) {
    const f = frameSVG(it.device, it.opts)
    const { canvas: img } = await frameCanvas(it.device, it.opts, it.shot, it.scale)
    const w = f.width * it.scale
    const h = f.height * it.scale
    if (style.shadow > 0) {
      ctx.save()
      ctx.shadowColor = `rgba(20,14,10,${0.12 + style.shadow / 250})`
      ctx.shadowBlur = (style.shadow / 100) * 0.09 * Math.max(w, h)
      ctx.shadowOffsetY = (style.shadow / 100) * 0.03 * h
      ctx.drawImage(img, pad + it.x, pad + it.y, w, h)
      ctx.restore()
    } else {
      ctx.drawImage(img, pad + it.x, pad + it.y, w, h)
    }
  }
  ctx.restore()
  return canvas
}

export function frameSize(device, opts) {
  const f = frameSVG(device, opts)
  return { width: f.width, height: f.height }
}

const MAX_EDGE = 4200

export function exportScale(device, opts, style) {
  const { width, height } = frameSize(device, opts)
  return Math.min(device.dpr * (style.scale / 100), MAX_EDGE / Math.max(width, height))
}

export async function renderSingle(device, opts, shot, style) {
  const { width, height } = frameSize(device, opts)
  const scale = exportScale(device, opts, style)
  return compose([{ device, opts, shot, x: 0, y: 0, scale }], style, width * scale, height * scale, scale)
}

// Arranges a set like a product photo: big screen at the back, tablet front-left, phones front-right.
export function layoutSet(entries) {
  const pxPerCm = 1
  const sized = entries.map((e) => {
    const { width, height } = frameSize(e.device, e.opts)
    const bodyW = e.opts.orientation === 'landscape' && (e.device.type === 'phone' || e.device.type === 'tablet') ? e.device.bodyCm * (height / width) : e.device.bodyCm
    const realW = e.device.type === 'laptop' || e.device.type === 'desktop' ? e.device.bodyCm : bodyW
    const s = (realW * pxPerCm) / width
    return { ...e, fw: width, fh: height, s, w: width * s, h: height * s }
  })
  const big = sized.filter((e) => e.device.type === 'laptop' || e.device.type === 'desktop')
  // Handhelds sit in front of the big screen; shrink them a little, like a product photo with depth.
  const shrink = (e, k) => ({ ...e, s: e.s * k, w: e.w * k, h: e.h * k })
  const tabs = sized.filter((e) => e.device.type === 'tablet').map((e) => (big.length ? shrink(e, 0.62) : e))
  const phones = sized.filter((e) => e.device.type === 'phone').map((e) => (big.length ? shrink(e, 0.8) : e))
  const placed = []
  let baseline
  let left
  let right
  if (big.length) {
    let x = 0
    big.forEach((b, i) => {
      placed.push({ ...b, x, y: -b.h })
      x += b.w * (i === big.length - 1 ? 1 : 0.92)
    })
    baseline = 0
    left = 0
    right = x
  } else {
    baseline = 0
    left = 0
    right = 0
  }
  let tx = left
  tabs.forEach((t, i) => {
    const x = big.length ? left - t.w * 0.38 + i * t.w * 0.3 : tx
    placed.push({ ...t, x, y: baseline - t.h + (big.length ? t.h * 0.04 : 0) })
    tx = x + t.w + (big.length ? 0 : t.w * 0.08)
  })
  let px = big.length ? right - phones.reduce((a, p) => a + p.w * 0.78, 0) * 0.6 : Math.max(tx, right)
  if (!big.length && tabs.length) px = tx
  phones.forEach((p) => {
    placed.push({ ...p, x: px, y: baseline - p.h + (big.length ? p.h * 0.05 : 0) })
    px += p.w * (big.length ? 0.78 : 1.12)
  })
  const minX = Math.min(...placed.map((p) => p.x))
  const minY = Math.min(...placed.map((p) => p.y))
  const maxX = Math.max(...placed.map((p) => p.x + p.w))
  const maxY = Math.max(...placed.map((p) => p.y + p.h))
  const order = { desktop: 0, laptop: 1, tablet: 2, phone: 3 }
  placed.sort((a, b) => order[a.device.type] - order[b.device.type])
  return { items: placed.map((p) => ({ ...p, x: p.x - minX, y: p.y - minY })), w: maxX - minX, h: maxY - minY }
}

export async function renderSet(entries, style, targetWidth = 3600) {
  const lay = layoutSet(entries)
  const k = (targetWidth * (style.scale / 100)) / lay.w
  const items = lay.items.map((p) => ({ device: p.device, opts: p.opts, shot: p.shot, x: p.x * k, y: p.y * k, scale: p.s * k }))
  return compose(items, style, lay.w * k, lay.h * k, k)
}

// Some browsers (Firefox with fingerprinting protection, Brave, or privacy add-ons) hand websites
// a blank picture when they read a canvas. We check with a tiny test picture before every download.
export const CANVAS_BLOCKED =
  'This browser couldn’t create the image on this computer, so nothing was saved. Please download with Chrome, Edge or Brave.'
export function canvasReadable() {
  try {
    const c = document.createElement('canvas')
    c.width = 4
    c.height = 4
    const x = c.getContext('2d', { willReadFrequently: true })
    x.fillStyle = 'rgb(180,83,42)'
    x.fillRect(0, 0, 4, 4)
    const d = x.getImageData(1, 1, 1, 1).data
    return Math.abs(d[0] - 180) < 6 && Math.abs(d[1] - 83) < 6 && Math.abs(d[2] - 42) < 6 && d[3] > 250
  } catch {
    return false
  }
}

export const CANVAS_EMPTY = CANVAS_BLOCKED

// true when every sampled point of the picture is see-through (the browser drew nothing)
function looksEmpty(canvas) {
  try {
    const x = ctx2d(canvas)
    for (let i = 1; i <= 5; i++)
      for (let j = 1; j <= 5; j++) {
        const d = x.getImageData(Math.floor((canvas.width * i) / 6), Math.floor((canvas.height * j) / 6), 1, 1).data
        if (d[3] > 0) return false
      }
    return true
  } catch {
    return false
  }
}

export function canvasToBlob(canvas, format, quality) {
  if (!canvasReadable()) return Promise.reject(new Error(CANVAS_BLOCKED))
  if (looksEmpty(canvas)) return Promise.reject(new Error(CANVAS_EMPTY))
  const type = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png'
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image. Try PNG, or a smaller size.'))), type, format === 'png' ? undefined : quality / 100),
  )
}

export async function rawShotBlob(shot, format, quality) {
  // Cloud captures are already JPEG: hand over the original file untouched.
  if (format === 'jpeg' && /^data:image\/jpe?g/.test(shot.src)) {
    if (!canvasReadable()) throw new Error(CANVAS_BLOCKED)
    return (await fetch(shot.src)).blob()
  }
  const img = await loadImage(shot.src)
  await img.decode?.().catch(() => {})
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  const ctx = ctx2d(c)
  if (format === 'jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, c.width, c.height)
  }
  // drawn in strips so no single piece is too tall for older graphics chips
  const STRIP = 2000
  for (let y = 0; y < c.height; y += STRIP) {
    const h = Math.min(STRIP, c.height - y)
    const part = await cropImage(shot.src, img, 0, y, c.width, h)
    ctx.drawImage(part, 0, y, c.width, h)
    part.close?.()
  }
  return canvasToBlob(c, format, quality)
}

export function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

export async function zipBlobs(files) {
  const zip = new JSZip()
  files.forEach((f) => zip.file(f.name, f.blob))
  return zip.generateAsync({ type: 'blob' })
}

export function ext(format) {
  return format === 'jpeg' ? 'jpg' : format
}

export function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export { byId }
