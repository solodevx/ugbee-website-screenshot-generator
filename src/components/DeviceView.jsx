import { useMemo, useRef, useState } from 'react'
import { Coffee, Camera, CircleNotch } from '@phosphor-icons/react'
import { frameSVG, placeShot } from '../lib/frames'

// Shows a device frame at a given scale. The screen holds a live iframe (at the device's real CSS width,
// scaled down), a captured/uploaded image that can be dragged up and down, a "site blocks previews" notice,
// or an empty drop target.
export default function DeviceView({ device, opts, shot, liveUrl, linkState, scale, captureMode, screenRef, onOffset, onDropFile, iframeKey, style, siteScheme, outOfCaptures }) {
  const f = useMemo(() => frameSVG(device, opts), [device, opts])
  const s = f.screen
  const drag = useRef(null)
  const [over, setOver] = useState(false)

  const p = shot ? placeShot(s, shot) : null
  const extra = p?.extra || 0
  const offset = shot?.offset ?? 0

  const onPointerDown = (e) => {
    if (!shot || extra <= 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y: e.clientY, start: offset }
  }
  const onPointerMove = (e) => {
    if (!drag.current) return
    const dy = (e.clientY - drag.current.y) / scale
    onOffset?.(Math.min(1, Math.max(0, drag.current.start - dy / extra)))
  }
  const onPointerUp = () => (drag.current = null)

  const live = liveUrl && !shot && linkState === 'ok'
  let screenStyle = { left: s.x * scale, top: s.y * scale, width: s.w * scale, height: s.h * scale, borderRadius: s.r * scale }
  let iframeScale = scale
  // In capture mode the screen is shown as large as the window allows, so the grab is sharp.
  if (captureMode && live) {
    const k = Math.min(1, (window.innerWidth - 24) / s.w, (window.innerHeight - 24) / s.h)
    iframeScale = k
    screenStyle = { position: 'fixed', zIndex: 1000, left: (window.innerWidth - s.w * k) / 2, top: (window.innerHeight - s.h * k) / 2, width: s.w * k, height: s.h * k, borderRadius: 0 }
  }

  let inner
  if (shot) {
    inner = (
      <img
        src={shot.src}
        alt="Your screenshot"
        draggable={false}
        style={{ position: 'absolute', left: (p.x - s.x) * scale, top: (p.y - s.y) * scale, width: p.w * scale, height: p.h * scale, maxWidth: 'none' }}
      />
    )
  } else if (liveUrl && linkState === 'checking') {
    inner = (
      <div className="screen-msg">
        <CircleNotch size={26} className="spin" />
        <span>Opening the site…</span>
      </div>
    )
  } else if (liveUrl && linkState === 'blocked') {
    inner = (
      <div className="screen-msg soft">
        {outOfCaptures ? (
          <>
            <Coffee size={28} weight="duotone" color="#e8875a" />
            <b>That’s today’s free captures</b>
            <span>Live preview and uploads still work</span>
          </>
        ) : (
          <>
            <Camera size={28} weight="duotone" color="#e8875a" />
            <b>Ready when you are</b>
            <span>Press Capture to try again</span>
          </>
        )}
      </div>
    )
  } else if (live) {
    inner = (
      <iframe
        key={iframeKey}
        title="Website preview"
        src={liveUrl}
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        style={{ width: s.w, height: s.h, transform: `scale(${iframeScale})`, colorScheme: siteScheme || 'normal' }}
      />
    )
  } else {
    inner = (
      <div className="screen-msg" style={{ background: over ? 'rgba(232,135,90,.18)' : undefined }}>
        <b>{device.name}</b>
        {window.matchMedia?.('(pointer: coarse)').matches ? (
          <span>Open a link or upload a screenshot</span>
        ) : (
          <span>
            Paste a link, drop a screenshot here
            <br />
            or press <kbd>Ctrl</kbd> + <kbd>V</kbd>
          </span>
        )}
      </div>
    )
  }

  return (
    <div
      className="device-view"
      style={{ width: f.width * scale, height: f.height * scale, ...style }}
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const file = e.dataTransfer.files?.[0]
        if (file) onDropFile?.(file)
      }}
    >
      <div className="layer" dangerouslySetInnerHTML={{ __html: f.underSVG }} />
      <div
        ref={screenRef}
        className={`screen ${shot && extra > 0 ? 'draggable' : ''}`}
        style={{ ...screenStyle, background: shot || live ? '#fff' : '#0b0b0c' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        {inner}
      </div>
      {!(captureMode && live) && <div className="layer" dangerouslySetInnerHTML={{ __html: f.overSVG }} />}
    </div>
  )
}
