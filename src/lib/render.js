import JSZip from 'jszip'
import { frameSVG } from './frames'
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
    return await loadImage(url)
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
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
  const ctx = canvas.getContext('2d')
  ctx.save()
  roundClip(ctx, W, H, style.radius ? (style.radius / 100) * Math.min(W, H) * 0.25 : 0)
  await paintBackground(ctx, W, H, style.background)
  for (const it of items) {
    const f = frameSVG(it.device, it.opts, it.shot)
    const img = await svgToImage(f.svg.replace(/width="[^"]+" height="[^"]+">/, `width="${Math.round(f.width * it.scale)}" height="${Math.round(f.height * it.scale)}">`))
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

export function canvasToBlob(canvas, format, quality) {
  const type = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png'
  return new Promise((resolve) => canvas.toBlob(resolve, type, format === 'png' ? undefined : quality / 100))
}

export async function rawShotBlob(shot, format, quality) {
  const img = await loadImage(shot.src)
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  const ctx = c.getContext('2d')
  if (format === 'jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, c.width, c.height)
  }
  ctx.drawImage(img, 0, 0)
  return canvasToBlob(c, format, quality)
}

export function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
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
