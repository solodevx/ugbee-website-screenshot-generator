import { viewportOf, finishesFor } from './devices'

let uidCounter = 0
const n = (v) => Math.round(v * 100) / 100

function rr(x, y, w, h, r, extra = '') {
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" ${extra}/>`
}

function finishFor(device, finishId) {
  const list = finishesFor(device)
  return list.find((f) => f.id === finishId) || list[0]
}

function metalDefs(id, f, vertical = false) {
  const [x2, y2] = vertical ? [0, 1] : [1, 0]
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">
<stop offset="0" stop-color="${f.b}"/><stop offset=".06" stop-color="${f.edge}"/><stop offset=".14" stop-color="${f.a}"/>
<stop offset=".86" stop-color="${f.a}"/><stop offset=".94" stop-color="${f.edge}"/><stop offset="1" stop-color="${f.b}"/></linearGradient>`
}

function phoneGeometry(device, W, H) {
  const k = Math.min(W, H)
  const radiusMap = { iphone: 0.135, galaxy: 0.045, 'galaxy-round': 0.11, pixel: 0.115, oneplus: 0.1 }
  const rs = k * (radiusMap[device.frame] ?? 0.11)
  const b = k * (device.frame === 'iphone' ? 0.026 : 0.024)
  const t = k * 0.016
  const btn = k * 0.012
  return { rs, b, t, btn }
}

// Builds a portrait phone or tablet, then rotates it for landscape.
function handheld(device, orientation, finish, u, glare) {
  const W = device.w
  const H = device.h
  const isTab = device.type === 'tablet'
  const k = W
  let rs, b, t, btn
  if (isTab) {
    rs = k * (device.frame === 'ipad' ? 0.024 : 0.02)
    b = k * (device.frame === 'ipad' ? 0.03 : 0.034)
    t = k * 0.007
    btn = k * 0.006
  } else {
    ;({ rs, b, t, btn } = phoneGeometry(device, W, H))
  }
  const bodyW = W + 2 * (b + t)
  const bodyH = H + 2 * (b + t)
  const TW = bodyW + 2 * btn
  const TH = bodyH
  const bx = btn
  const R = rs + b + t
  const sx = bx + t + b
  const sy = t + b
  const defs = metalDefs(`m${u}`, finish) + metalDefs(`mv${u}`, finish, true)

  let under = ''
  if (isTab) {
    under += rr(bx + bodyW - btn * 0.2, bodyH * 0.06, btn * 1.2, bodyH * 0.06, btn * 0.5, `fill="url(#mv${u})"`)
    under += rr(bx + bodyW * 0.72, -btn * 0.2, bodyW * 0.08, btn * 1.2, btn * 0.5, `fill="url(#m${u})"`)
  } else {
    under += rr(bx + bodyW - btn * 0.4, bodyH * 0.27, btn * 1.4, bodyH * 0.1, btn * 0.6, `fill="url(#mv${u})"`)
    under += rr(0, bodyH * 0.2, btn * 1.4, bodyH * 0.055, btn * 0.6, `fill="url(#mv${u})"`)
    under += rr(0, bodyH * 0.29, btn * 1.4, bodyH * 0.055, btn * 0.6, `fill="url(#mv${u})"`)
    if (device.frame === 'iphone') under += rr(bx + bodyW - btn * 0.4, bodyH * 0.55, btn * 1.4, bodyH * 0.07, btn * 0.6, `fill="url(#mv${u})"`)
  }
  under += rr(bx, 0, bodyW, bodyH, R, `fill="url(#m${u})"`)
  under += rr(bx + t * 0.35, t * 0.35, bodyW - t * 0.7, bodyH - t * 0.7, R - t * 0.35, `fill="none" stroke="${finish.edge}" stroke-opacity=".55" stroke-width="${n(t * 0.25)}"`)
  under += rr(bx + t, t, bodyW - 2 * t, bodyH - 2 * t, rs + b, `fill="#050505"`)
  under += rr(sx, sy, W, H, rs, `fill="#0b0b0c"`)

  let over = ''
  if (!isTab && device.frame === 'iphone') {
    const iw = W * 0.31
    const ih = W * 0.088
    over += rr(sx + (W - iw) / 2, sy + W * 0.028, iw, ih, ih / 2, 'fill="#000"')
    over += `<circle cx="${n(sx + W / 2 + iw * 0.3)}" cy="${n(sy + W * 0.028 + ih / 2)}" r="${n(ih * 0.18)}" fill="#0d1526"/>`
  } else if (!isTab) {
    const r = W * 0.026
    const cy = sy + W * 0.045
    over += `<circle cx="${n(sx + W / 2)}" cy="${n(cy)}" r="${n(r)}" fill="#000"/>`
    over += `<circle cx="${n(sx + W / 2)}" cy="${n(cy)}" r="${n(r * 0.42)}" fill="#111a2b"/>`
  } else {
    const camX = device.frame === 'ipad' ? bx + bodyW - (t + b / 2) : bx + bodyW / 2
    const camY = device.frame === 'ipad' ? bodyH / 2 : t + b / 2
    over += `<circle cx="${n(camX)}" cy="${n(camY)}" r="${n(b * 0.16)}" fill="#1a1d24"/>`
  }
  if (glare) {
    over += `<path d="M${n(sx)} ${n(sy)} h${n(W * 0.62)} L${n(sx)} ${n(sy + H * 0.55)} Z" fill="url(#g${u})" clip-path="url(#c${u})"/>`
  }

  let geo = { width: TW, height: TH, screen: { x: sx, y: sy, w: W, h: H, r: rs } }
  const land = orientation === 'landscape'
  if (land) {
    geo = {
      width: TH,
      height: TW,
      screen: { x: sy, y: TW - sx - W, w: H, h: W, r: rs },
      transform: `translate(0 ${n(TW)}) rotate(-90)`,
    }
  }
  return { ...geo, defs, under, over }
}

function laptop(device, finish, u, glare) {
  const W = device.w
  const H = device.h
  const mac = device.frame === 'macbook'
  const bs = W * (mac ? 0.012 : 0.009)
  const bt = W * (mac ? 0.022 : 0.02)
  const bb = W * (mac ? 0.03 : 0.036)
  const rim = W * 0.0028
  const lidW = W + 2 * bs
  const lidH = H + bt + bb
  const baseW = lidW * (mac ? 1.13 : 1.09)
  const baseH = W * (mac ? 0.026 : 0.024)
  const TW = baseW
  const TH = lidH + baseH
  const lx = (baseW - lidW) / 2
  const sx = lx + bs
  const sy = bt
  const rTop = W * 0.016
  const lidColor = mac ? '#0b0b0c' : '#141416'
  const defs =
    metalDefs(`m${u}`, finish) +
    `<linearGradient id="b${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${finish.edge}"/><stop offset=".25" stop-color="${finish.a}"/><stop offset="1" stop-color="${finish.b}"/></linearGradient>`
  let under = ''
  under += `<path d="M${n(lx + rTop)} 0 H${n(lx + lidW - rTop)} Q${n(lx + lidW)} 0 ${n(lx + lidW)} ${n(rTop)} V${n(lidH)} H${n(lx)} V${n(rTop)} Q${n(lx)} 0 ${n(lx + rTop)} 0 Z" fill="url(#m${u})"/>`
  under += `<path d="M${n(lx + rTop)} ${n(rim)} H${n(lx + lidW - rTop)} Q${n(lx + lidW - rim)} ${n(rim)} ${n(lx + lidW - rim)} ${n(rTop)} V${n(lidH)} H${n(lx + rim)} V${n(rTop)} Q${n(lx + rim)} ${n(rim)} ${n(lx + rTop)} ${n(rim)} Z" fill="${lidColor}"/>`
  under += rr(sx, sy, W, H, W * 0.004, 'fill="#0b0b0c"')
  const br = baseH * 0.7
  under += `<path d="M0 ${n(lidH)} H${n(baseW)} V${n(lidH + baseH - br)} Q${n(baseW)} ${n(lidH + baseH)} ${n(baseW - br * 2.2)} ${n(lidH + baseH)} H${n(br * 2.2)} Q0 ${n(lidH + baseH)} 0 ${n(lidH + baseH - br)} Z" fill="url(#b${u})"/>`
  under += rr(0, lidH + baseH * 0.78, baseW, baseH * 0.22, baseH * 0.1, `fill="${finish.b}" opacity=".55"`)
  if (mac) under += `<path d="M${n(baseW / 2 - W * 0.08)} ${n(lidH)} H${n(baseW / 2 + W * 0.08)} q0 ${n(baseH * 0.38)} -${n(baseH * 0.38)} ${n(baseH * 0.38)} H${n(baseW / 2 - W * 0.08 + baseH * 0.38)} q-${n(baseH * 0.38)} 0 -${n(baseH * 0.38)} -${n(baseH * 0.38)} Z" fill="${finish.b}" opacity=".7"/>`
  let over = ''
  if (mac) {
    const nw = W * 0.11
    const nh = W * 0.016
    over += `<path d="M${n(sx + W / 2 - nw / 2)} ${n(sy)} H${n(sx + W / 2 + nw / 2)} V${n(sy + nh - nh * 0.5)} q0 ${n(nh * 0.5)} -${n(nh * 0.5)} ${n(nh * 0.5)} H${n(sx + W / 2 - nw / 2 + nh * 0.5)} q-${n(nh * 0.5)} 0 -${n(nh * 0.5)} -${n(nh * 0.5)} Z" fill="#000"/>`
    over += `<circle cx="${n(sx + W / 2)}" cy="${n(sy + nh * 0.45)}" r="${n(nh * 0.18)}" fill="#141c2c"/>`
  } else {
    over += `<circle cx="${n(sx + W / 2)}" cy="${n(bt / 2)}" r="${n(bt * 0.13)}" fill="#22262e"/>`
  }
  if (glare) over += `<path d="M${n(sx)} ${n(sy)} h${n(W * 0.55)} L${n(sx)} ${n(sy + H * 0.9)} Z" fill="url(#g${u})" clip-path="url(#c${u})"/>`
  return { width: TW, height: TH, screen: { x: sx, y: sy, w: W, h: H, r: W * 0.004 }, defs, under, over }
}

function monitor(device, finish, u, glare) {
  const W = device.w
  const H = device.h
  const bz = W * 0.008
  const chin = W * 0.032
  const lidW = W + 2 * bz
  const lidH = H + bz + chin
  const neckH = W * 0.15
  const footH = W * 0.016
  const footW = W * 0.34
  const TW = lidW
  const TH = lidH + neckH + footH
  const defs =
    metalDefs(`m${u}`, finish) +
    `<linearGradient id="b${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${finish.b}"/><stop offset=".3" stop-color="${finish.a}"/><stop offset="1" stop-color="${finish.edge}"/></linearGradient>`
  let under = ''
  const cx = TW / 2
  under += `<path d="M${n(cx - W * 0.055)} ${n(lidH - 2)} H${n(cx + W * 0.055)} L${n(cx + W * 0.07)} ${n(lidH + neckH)} H${n(cx - W * 0.07)} Z" fill="url(#m${u})"/>`
  under += rr(cx - footW / 2, lidH + neckH - footH * 0.2, footW, footH * 1.2, footH * 0.5, `fill="url(#b${u})"`)
  under += rr(0, 0, lidW, lidH, W * 0.008, `fill="url(#m${u})"`)
  under += rr(W * 0.002, W * 0.002, lidW - W * 0.004, lidH - W * 0.004, W * 0.007, 'fill="#101012"')
  under += rr(0, lidH - chin + W * 0.002, lidW, chin - W * 0.002, W * 0.006, `fill="url(#m${u})"`)
  under += rr(bz, bz, W, H, 0, 'fill="#0b0b0c"')
  let over = ''
  if (glare) over += `<path d="M${n(bz)} ${n(bz)} h${n(W * 0.5)} L${n(bz)} ${n(bz + H * 0.9)} Z" fill="url(#g${u})" clip-path="url(#c${u})"/>`
  return { width: TW, height: TH, screen: { x: bz, y: bz, w: W, h: H, r: 0 }, defs, under, over }
}

export function buildFrame(device, { orientation = 'portrait', finish: finishId, glare = true } = {}) {
  const u = `f${++uidCounter}`
  const finish = finishFor(device, finishId)
  let g
  if (device.type === 'phone' || device.type === 'tablet') g = handheld(device, orientation, finish, u, glare)
  else if (device.frame === 'monitor') g = monitor(device, finish, u, glare)
  else g = laptop(device, finish, u, glare)
  const s = g.screen
  // clip + glare gradient work in the un-rotated space, so build them from the portrait screen when rotated.
  const ps = g.transform ? { x: g.height - s.y - s.h, y: s.x, w: s.h, h: s.w, r: s.r } : s
  g.defs += `<clipPath id="c${u}">${rr(ps.x, ps.y, ps.w, ps.h, ps.r)}</clipPath>
<linearGradient id="g${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>`
  g.uid = u
  return g
}

// Full SVG with the screenshot inside. shot = { src, w, h, offset (0..1) }
export function frameSVG(device, opts = {}, shot) {
  const g = buildFrame(device, opts)
  const s = g.screen
  let content = ''
  if (shot?.src) {
    const p = placeShot(s, shot)
    content = `<clipPath id="sc${g.uid}">${rr(s.x, s.y, s.w, s.h, s.r)}</clipPath>
<image href="${shot.src}" x="${n(p.x)}" y="${n(p.y)}" width="${n(p.w)}" height="${n(p.h)}" preserveAspectRatio="none" clip-path="url(#sc${g.uid})"/>`
  }
  const wrap = (inner) => (g.transform ? `<g transform="${g.transform}">${inner}</g>` : inner)
  return {
    ...g,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${n(g.width)} ${n(g.height)}" width="${n(g.width)}" height="${n(g.height)}"><defs>${g.defs}</defs>${wrap(g.under)}${content}${wrap(g.over)}</svg>`,
    underSVG: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(g.width)} ${n(g.height)}" preserveAspectRatio="none"><defs>${g.defs}</defs>${wrap(g.under)}</svg>`,
    overSVG: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(g.width)} ${n(g.height)}" preserveAspectRatio="none"><defs>${g.defs}</defs>${wrap(g.over)}</svg>`,
  }
}

// Where the screenshot sits on the screen: full width, scrolled by offset; a short image is scaled up to fill the height.
export function placeShot(s, shot) {
  const fitH = s.w * (shot.h / shot.w)
  if (fitH >= s.h) {
    const extra = fitH - s.h
    return { x: s.x, y: s.y - extra * (shot.offset ?? 0), w: s.w, h: fitH, extra }
  }
  const w = s.h * (shot.w / shot.h)
  return { x: s.x - (w - s.w) / 2, y: s.y, w, h: s.h, extra: 0 }
}

export { viewportOf }
