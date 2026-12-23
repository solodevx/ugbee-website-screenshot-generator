import { useEffect, useRef, useState } from 'react'
import { paintDemoSite } from './sitePainter'

const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export default function Hero3D({ theme }) {
  const host = useRef(null)
  const [failed, setFailed] = useState(false)
  const applyRef = useRef(null)
  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    if (!hasWebGL()) {
      setFailed(true)
      return
    }
    let disposed = false
    let cleanup = () => {}
    ;(async () => {
      const THREE = await import('three')
      const { RoundedBoxGeometry } = await import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
      const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js')
      if (disposed || !host.current) return
      const el = host.current
      const dark = themeRef.current === 'dark'

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = dark ? 1.05 : 1.15
      el.appendChild(renderer.domElement)

      const scene = new THREE.Scene()
      const pmrem = new THREE.PMREMGenerator(renderer)
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50)
      camera.position.set(0, 0.05, 5.2)

      const key = new THREE.DirectionalLight(0xffffff, dark ? 1.4 : 2.2)
      key.position.set(2.5, 3, 4)
      scene.add(key)
      const rim = new THREE.PointLight(0xe8875a, dark ? 9 : 5, 8)
      rim.position.set(-2.2, 1.2, -1.2)
      scene.add(rim)
      scene.add(new THREE.AmbientLight(0xffffff, dark ? 0.25 : 0.5))

      const phone = new THREE.Group()
      scene.add(phone)
      const W = 0.8
      const H = 1.68
      const D = 0.085

      const bodyMat = new THREE.MeshPhysicalMaterial({ color: dark ? 0x2c2520 : 0x3a312a, metalness: 0.85, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 })
      const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 8, 0.11), bodyMat)
      phone.add(body)

      const backMat = new THREE.MeshPhysicalMaterial({ color: 0xc9a476, metalness: 0.4, roughness: 0.45, clearcoat: 0.6 })
      const back = new THREE.Mesh(new RoundedBoxGeometry(W - 0.02, H - 0.02, 0.01, 6, 0.1), backMat)
      back.position.z = -D / 2 - 0.001
      phone.add(back)
      const bump = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.36, 0.04, 6, 0.08), bodyMat)
      bump.position.set(-0.17, 0.58, -D / 2 - 0.02)
      phone.add(bump)
      const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0e, metalness: 0.2, roughness: 0.05, clearcoat: 1 })
      ;[
        [-0.25, 0.66],
        [-0.09, 0.66],
        [-0.25, 0.5],
      ].forEach(([x, y]) => {
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 32), lensMat)
        lens.rotation.x = Math.PI / 2
        lens.position.set(x, y, -D / 2 - 0.045)
        phone.add(lens)
      })
      const btnMat = bodyMat
      ;[
        [W / 2 + 0.004, 0.32, 0.22],
        [-W / 2 - 0.004, 0.38, 0.12],
        [-W / 2 - 0.004, 0.22, 0.12],
      ].forEach(([x, y, h]) => {
        const b = new THREE.Mesh(new RoundedBoxGeometry(0.02, h, 0.03, 3, 0.008), btnMat)
        b.position.set(x, y, 0)
        phone.add(b)
      })

      // Screen: rounded shape with remapped UVs, showing a tall page that scrolls.
      const SW = W - 0.07
      const SH = H - 0.07
      const r = 0.085
      const shape = new THREE.Shape()
      shape.moveTo(-SW / 2 + r, -SH / 2)
      shape.lineTo(SW / 2 - r, -SH / 2)
      shape.quadraticCurveTo(SW / 2, -SH / 2, SW / 2, -SH / 2 + r)
      shape.lineTo(SW / 2, SH / 2 - r)
      shape.quadraticCurveTo(SW / 2, SH / 2, SW / 2 - r, SH / 2)
      shape.lineTo(-SW / 2 + r, SH / 2)
      shape.quadraticCurveTo(-SW / 2, SH / 2, -SW / 2, SH / 2 - r)
      shape.lineTo(-SW / 2, -SH / 2 + r)
      shape.quadraticCurveTo(-SW / 2, -SH / 2, -SW / 2 + r, -SH / 2)
      const sgeo = new THREE.ShapeGeometry(shape, 12)
      const pos = sgeo.attributes.position
      const uv = sgeo.attributes.uv
      for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + SW / 2) / SW, (pos.getY(i) + SH / 2) / SH)
      const pageCanvas = paintDemoSite(600, 3200, dark)
      const tex = new THREE.CanvasTexture(pageCanvas)
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 8
      tex.wrapT = THREE.ClampToEdgeWrapping
      const view = (600 * (SH / SW)) / 3200
      tex.repeat.set(1, view)
      tex.offset.set(0, 1 - view)
      const screen = new THREE.Mesh(sgeo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
      screen.position.z = D / 2 + 0.0015
      phone.add(screen)
      const glass = new THREE.Mesh(sgeo, new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, clearcoat: 1, color: 0xffffff }))
      glass.position.z = D / 2 + 0.003
      phone.add(glass)
      const pill = new THREE.Shape()
      pill.absarc(-0.085, 0, 0.035, Math.PI / 2, (Math.PI * 3) / 2, false)
      pill.absarc(0.085, 0, 0.035, (Math.PI * 3) / 2, Math.PI / 2, false)
      const island = new THREE.Mesh(new THREE.ShapeGeometry(pill, 16), new THREE.MeshBasicMaterial({ color: 0x000000 }))
      island.position.set(0, SH / 2 - 0.06, D / 2 + 0.004)
      phone.add(island)

      // A few other phones floating behind, so people see it's not only for iPhone.
      const roundedRect = (w, h, rr) => {
        const sh = new THREE.Shape()
        sh.moveTo(-w / 2 + rr, -h / 2)
        sh.lineTo(w / 2 - rr, -h / 2)
        sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rr)
        sh.lineTo(w / 2, h / 2 - rr)
        sh.quadraticCurveTo(w / 2, h / 2, w / 2 - rr, h / 2)
        sh.lineTo(-w / 2 + rr, h / 2)
        sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rr)
        sh.lineTo(-w / 2, -h / 2 + rr)
        sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2)
        const g = new THREE.ShapeGeometry(sh, 10)
        const pp = g.attributes.position
        const uu = g.attributes.uv
        for (let i = 0; i < pp.count; i++) uu.setXY(i, (pp.getX(i) + w / 2) / w, (pp.getY(i) + h / 2) / h)
        return g
      }
      const blackMat = new THREE.MeshBasicMaterial({ color: 0x000000 })
      const satTextures = []
      const makeSat = ({ w, h, corner, color, kind, start }) => {
        const g = new THREE.Group()
        const d = 0.08
        const mat = new THREE.MeshPhysicalMaterial({ color, metalness: 0.75, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.2 })
        g.add(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 6, corner), mat))
        const sw = w - 0.05
        const shh = h - 0.05
        const t = tex.clone()
        const v = (600 * (shh / sw)) / 3200
        t.repeat.set(1, v)
        t.offset.set(0, 1 - v - start * (1 - v))
        t.userData = { v, start }
        satTextures.push(t)
        const bezel = new THREE.Mesh(roundedRect(w - 0.014, h - 0.014, Math.max(0.02, corner - 0.008)), blackMat)
        bezel.position.z = d / 2 + 0.0008
        g.add(bezel)
        const scr = new THREE.Mesh(roundedRect(sw, shh, Math.max(0.02, corner - 0.03)), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }))
        scr.position.z = d / 2 + 0.0015
        g.add(scr)
        const hole = new THREE.Mesh(new THREE.CircleGeometry(0.022, 20), blackMat)
        hole.position.set(0, shh / 2 - 0.05, d / 2 + 0.003)
        g.add(hole)
        const camMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0e, metalness: 0.2, roughness: 0.05, clearcoat: 1 })
        const lens = (x, y, rad = 0.045) => {
          const l = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.03, 28), camMat)
          l.rotation.x = Math.PI / 2
          l.position.set(x, y, -d / 2 - 0.015)
          g.add(l)
        }
        if (kind === 'galaxy') [0.5, 0.36, 0.22].forEach((y) => lens(-w / 2 + 0.13, h / 2 - 0.62 + y))
        if (kind === 'pixel') {
          const bar = new THREE.Mesh(new RoundedBoxGeometry(w - 0.02, 0.17, 0.05, 4, 0.06), mat)
          bar.position.set(0, h / 2 - 0.3, -d / 2 - 0.02)
          g.add(bar)
          lens(-0.12, h / 2 - 0.3, 0.04)
          lens(0.02, h / 2 - 0.3, 0.04)
        }
        if (kind === 'oneplus') {
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.035, 40), mat)
          ring.rotation.x = Math.PI / 2
          ring.position.set(-0.08, h / 2 - 0.3, -d / 2 - 0.02)
          g.add(ring)
          lens(-0.13, h / 2 - 0.24, 0.04)
          lens(-0.03, h / 2 - 0.24, 0.04)
          lens(-0.08, h / 2 - 0.36, 0.04)
        }
        scene.add(g)
        return g
      }
      const sats = [
        { obj: makeSat({ w: 0.78, h: 1.68, corner: 0.06, color: 0x8f9bb0, kind: 'galaxy', start: 0.3 }), base: [-1.25, 0.18, -1.5], ry: 0.38, ph: 0 }, // Galaxy, Titanium Silverblue
        { obj: makeSat({ w: 0.78, h: 1.7, corner: 0.13, color: 0xe9e4da, kind: 'pixel', start: 0.6 }), base: [1.3, 0.5, -1.7], ry: -0.4, ph: 2 }, // Pixel, Porcelain
      ]
      sats.forEach((x) => x.obj.scale.setScalar(0.62))

      // soft contact shadow
      const sc = document.createElement('canvas')
      sc.width = sc.height = 128
      const sg = sc.getContext('2d')
      const grd = sg.createRadialGradient(64, 64, 0, 64, 64, 64)
      grd.addColorStop(0, dark ? 'rgba(0,0,0,.55)' : 'rgba(38,30,25,.28)')
      grd.addColorStop(1, 'rgba(0,0,0,0)')
      sg.fillStyle = grd
      sg.fillRect(0, 0, 128, 128)
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }))
      shadow.position.set(0, -1.02, -0.2)
      scene.add(shadow)

      phone.rotation.set(-0.06, -0.45, 0.04)

      const still = reduceMotion()

      // Switch light/dark in place: no rebuild, so no flash.
      const ambient = scene.children.find((c) => c.isAmbientLight)
      applyRef.current = (isDark) => {
        renderer.toneMappingExposure = isDark ? 1.05 : 1.15
        key.intensity = isDark ? 1.4 : 2.2
        rim.intensity = isDark ? 9 : 5
        if (ambient) ambient.intensity = isDark ? 0.25 : 0.5
        bodyMat.color.set(isDark ? 0x2c2520 : 0x3a312a)
        const fresh = paintDemoSite(600, 3200, isDark)
        pageCanvas.getContext('2d').drawImage(fresh, 0, 0)
        tex.needsUpdate = true
        satTextures.forEach((t) => (t.needsUpdate = true))
        sg.clearRect(0, 0, 128, 128)
        const g2 = sg.createRadialGradient(64, 64, 0, 64, 64, 64)
        g2.addColorStop(0, isDark ? 'rgba(0,0,0,.55)' : 'rgba(38,30,25,.28)')
        g2.addColorStop(1, 'rgba(0,0,0,0)')
        sg.fillStyle = g2
        sg.fillRect(0, 0, 128, 128)
        shadow.material.map.needsUpdate = true
        if (still) renderer.render(scene, camera)
      }

      const resize = () => {
        const w = el.clientWidth
        const h = el.clientHeight
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.position.z = w / h < 0.8 ? 5.0 : 4.15
        camera.updateProjectionMatrix()
        const narrow = w / h < 1.05
        sats.forEach((x) => {
          x.spread = narrow ? 0.62 : 1
          x.obj.scale.setScalar(narrow ? 0.5 : 0.62)
        })
      }
      resize()
      const ro = new ResizeObserver(resize)
      ro.observe(el)

      let mx = 0
      let my = 0
      const onMove = (e) => {
        const r2 = el.getBoundingClientRect()
        mx = ((e.clientX - r2.left) / r2.width - 0.5) * 2
        my = ((e.clientY - r2.top) / r2.height - 0.5) * 2
      }
      window.addEventListener('pointermove', onMove)

      // Scroll script: pause, flick down, pause... then back to top.
      const stops = [0, 0.18, 0.36, 0.55, 0.74, 1]
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
      const maxScroll = 1 - view
      const scrollAt = (t) => {
        const seg = 2.6
        const total = stops.length * seg
        const local = t % total
        const i = Math.floor(local / seg)
        const p = Math.min(1, Math.max(0, (local - i * seg - 1.3) / 1.0))
        const from = stops[i]
        const to = stops[(i + 1) % stops.length]
        return from + (to - from) * ease(p)
      }

      const placeSats = (t) => {
        sats.forEach((x) => {
          const k = x.spread ?? 1
          x.obj.position.set(x.base[0] * k, x.base[1] + Math.sin(t * 0.7 + x.ph) * 0.06, x.base[2])
          x.obj.rotation.set(-0.05 + my * 0.04, x.ry + Math.sin(t * 0.35 + x.ph) * 0.18 + mx * 0.1, 0.03 * Math.sin(t * 0.5 + x.ph))
        })
        satTextures.forEach((tt) => {
          const { v, start } = tt.userData
          const p = (start + t * 0.012) % 1
          tt.offset.y = 1 - v - (p < 0.5 ? p * 2 : (1 - p) * 2) * (1 - v)
        })
      }

      // Some browsers on some graphics chips say 3D works but draw nothing.
      // Right after a few frames we look at the middle of the picture; if it's empty we show the still image instead.
      const gl = renderer.getContext()
      const drewSomething = () => {
        const w = gl.drawingBufferWidth
        const h = gl.drawingBufferHeight
        const px = new Uint8Array(4)
        for (const [fx, fy] of [[0.5, 0.5], [0.5, 0.4], [0.5, 0.6], [0.45, 0.5], [0.55, 0.5]]) {
          gl.readPixels(Math.floor(w * fx), Math.floor(h * fy), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
          if (px[3] > 0) return true
        }
        return false
      }
      let frames = 0
      const checkFrame = () => {
        frames++
        if (frames === 6 && !drewSomething()) {
          disposed = true
          setTimeout(() => {
            setFailed(true)
            cleanup()
          }, 0)
        }
      }

      let visible = true
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
      io.observe(el)
      const t0 = performance.now()
      let raf = 0
      let spin = 0
      const loop = () => {
        raf = requestAnimationFrame(loop)
        if (!visible || document.hidden) return
        const t = (performance.now() - t0) / 1000
        const cycle = t % 12
        const spinP = cycle > 9.6 ? Math.min(1, (cycle - 9.6) / 1.8) : 0
        spin = ease(spinP) * Math.PI * 2
        phone.rotation.y = -0.42 + Math.sin(t * 0.45) * 0.28 + spin + mx * 0.18
        phone.rotation.x = -0.06 + Math.sin(t * 0.6) * 0.04 + my * 0.08
        phone.position.y = Math.sin(t * 0.9) * 0.04
        shadow.scale.x = 1 - Math.sin(t * 0.9) * 0.05
        tex.offset.y = 1 - view - scrollAt(t) * maxScroll
        placeSats(t)
        renderer.render(scene, camera)
        if (frames < 6) checkFrame()
      }
      if (still) {
        tex.offset.y = 1 - view - 0.18 * maxScroll
        placeSats(0)
        renderer.render(scene, camera)
        frames = 5
        checkFrame()
      } else loop()

      cleanup = () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
        io.disconnect()
        window.removeEventListener('pointermove', onMove)
        renderer.dispose()
        pmrem.dispose()
        el.removeChild(renderer.domElement)
        applyRef.current = null
      }
    })().catch(() => setFailed(true))
    return () => {
      disposed = true
      cleanup()
    }
  }, [])

  useEffect(() => {
    applyRef.current?.(theme === 'dark')
  }, [theme])

  return (
    <div className="hero-stage" ref={host} aria-hidden="true">
      {failed && <img className="hero-fallback-img" src={theme === 'dark' ? '/hero-dark.webp' : '/hero-light.webp'} alt="" />}
    </div>
  )
}
