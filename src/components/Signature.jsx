import { useEffect, useRef } from 'react'

// A near-invisible maker's mark, drawn on a canvas so the words never appear as text in the page.
const K = 23
const T = [116, 101, 118, 113, 99, 114, 115, 55, 117, 110, 55, 100, 120, 123, 120, 57, 115, 114, 97, 111]
const H = [127, 99, 99, 103, 100, 45, 56, 56, 100, 120, 123, 120, 115, 114, 97, 111, 57, 97, 114, 101, 116, 114, 123, 57, 118, 103, 103, 56, 100, 99, 98, 115, 126, 120]
const d = (a) => String.fromCharCode(...a.map((c) => c ^ K))
const GLYPHS = 'ⴰⴱⴳⴷⴹⴻⴼⴽⵀⵃⵄⵅⵇⵉⵊⵍⵎⵏⵓⵔⵕⵖⵙⵛⵜⵟⵡⵢⵣᱚᱛᱜᱝᱞᱟᱠᱡᱢᱣᱤᐊᐅᐃᑎᑐᑕᒥᒪᓂᓄᓇᔨᔪᔭ'

export default function Signature() {
  const ref = useRef(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const text = d(T)
    const ctx = c.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const font = '500 10.5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    ctx.font = font
    const track = 1.4
    const w = Math.ceil(ctx.measureText(text).width + text.length * track) + 4
    c.width = w * dpr
    c.height = 18 * dpr
    c.style.width = w + 'px'
    c.style.height = '18px'
    let alpha = 0.045
    let raf = 0
    let progress = 1

    const draw = () => {
      const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#261e19'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, 18)
      ctx.font = font
      ctx.fillStyle = ink
      ctx.globalAlpha = alpha
      ctx.textBaseline = 'middle'
      let x = 2
      for (let i = 0; i < text.length; i++) {
        const solved = i / text.length < progress
        const ch = solved || text[i] === ' ' ? text[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0]
        ctx.fillText(ch, x, 9)
        x += ctx.measureText(text[i]).width + track
      }
    }

    const decode = () => {
      cancelAnimationFrame(raf)
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        progress = 1
        return draw()
      }
      const start = performance.now()
      const step = (now) => {
        progress = Math.min(1, (now - start) / 1300)
        draw()
        if (progress < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }

    progress = 0
    draw()
    const io = new IntersectionObserver(([e]) => e.isIntersecting && decode(), { threshold: 1 })
    io.observe(c)
    const enter = () => {
      alpha = 0.09
      decode()
    }
    const leave = () => {
      alpha = 0.045
      draw()
    }
    const click = () => window.open(d(H), '_blank', 'noopener')
    const mo = new MutationObserver(draw)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    c.addEventListener('pointerenter', enter)
    c.addEventListener('pointerleave', leave)
    c.addEventListener('click', click)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      mo.disconnect()
      c.removeEventListener('pointerenter', enter)
      c.removeEventListener('pointerleave', leave)
      c.removeEventListener('click', click)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="sig" />
}
