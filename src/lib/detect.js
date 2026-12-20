import { DEVICES } from './devices'


// Guesses which device a screenshot came from, using its pixel width (at common sharpness levels) and its shape.
// Full-page screenshots (much taller than the screen) are matched on width only.
export function detectDevice(w, h) {
  let best = null
  for (const d of DEVICES) {
    const orients = d.type === 'phone' || d.type === 'tablet' ? ['portrait', 'landscape'] : ['portrait']
    for (const o of orients) {
      const vw = o === 'landscape' ? d.h : d.w
      const vh = o === 'landscape' ? d.w : d.h
      const imgAspect = h / w
      const devAspect = vh / vw
      const aspectErr = imgAspect > devAspect * 1.12 ? 0 : Math.abs(imgAspect - devAspect) / devAspect
      const handheld = d.type === 'phone' || d.type === 'tablet'
      const scales = handheld ? [...new Set([d.dpr, 2, 3])] : [1, 1.25, 1.5, 2]
      for (const k of scales) {
        const widthErr = Math.abs(w / k - vw) / vw
        const usual = k === d.dpr || (!handheld && k === 1)
        const score = widthErr + aspectErr * 0.6 + (usual ? 0 : 0.02) + (o === 'landscape' ? 0.04 : 0) + (d.brand === 'Apple' && handheld ? -0.01 : 0)
        if (!best || score < best.score) best = { id: d.id, orientation: o, score }
      }
    }
  }
  if (best && best.score < 0.3) return best
  const r = h / w
  if (r < 0.9) return { id: 'macbook-air-13', orientation: 'portrait', score: 1 }
  if (r < 1.6) return { id: 'ipad-air-11', orientation: 'portrait', score: 1 }
  return { id: 'iphone-17-pro', orientation: 'portrait', score: 1 }
}
