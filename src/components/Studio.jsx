import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  LinkSimple,
  UploadSimple,
  DeviceMobile,
  DeviceTablet,
  Laptop,
  Desktop,
  Palette,
  DownloadSimple,
  ClockCounterClockwise,
  Camera,
  Stack,
  FileZip,
  ArrowsClockwise,
  Check,
  Plus,
  PuzzlePiece,
  HandGrabbing,
  ImageSquare,
  Trash,
  CircleNotch,
  ArrowCounterClockwise,
  Sparkle,
  CheckCircle,
  Info,
  CircleHalf,
  Sun,
  Moon,
  XCircle,
} from '@phosphor-icons/react'
import { DEVICES, GROUPS, SETS, byId, finishesFor } from '../lib/devices'
import { GRADIENTS, SOLIDS, renderSingle, renderSet, canvasToBlob, CANVAS_BLOCKED, CANVAS_EMPTY, rawShotBlob, download, zipBlobs, ext, slug, frameSize, exportScale } from '../lib/render'
import { addRecent, listRecent, clearRecent, RECENT_LIFETIME_MIN } from '../lib/history'
import { captureElement, tabCaptureSupported, stopTabCapture } from '../lib/tabCapture'
import { detectDevice } from '../lib/detect'
import { normaliseUrl, checkEmbeddable } from '../lib/url'
import { cloudCapture } from '../lib/cloud'
import { cloudLeft, spendCloud, nextFreeIn, canCapture, siteUsedToday, DAILY_CLOUD, LOCAL } from '../lib/quota'
import DeviceView from './DeviceView'

const D = { weight: 'duotone' }
const typeIcon = { phone: DeviceMobile, tablet: DeviceTablet, laptop: Laptop, desktop: Desktop }

const DEFAULT_STYLE = {
  background: { type: 'gradient', gradient: 'cream', color: '#f5f2eb', image: null },
  padding: 14,
  shadow: 45,
  radius: 0,
  scale: 100,
  glare: true,
}

function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem('ugbee-settings') || 'null')
  } catch {
    return null
  }
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('Please choose an image file.'))
    const r = new FileReader()
    r.onload = () => {
      const img = new Image()
      img.onload = () => resolve({ src: r.result, w: img.naturalWidth, h: img.naturalHeight, offset: 0 })
      img.onerror = () => reject(new Error('That image could not be opened.'))
      img.src = r.result
    }
    r.readAsDataURL(file)
  })
}

function bgCss(b) {
  if (b.type === 'solid') return { background: b.color }
  if (b.type === 'gradient') {
    const g = GRADIENTS.find((x) => x.id === b.gradient) || GRADIENTS[0]
    return { background: `linear-gradient(${g.angle}deg, ${g.stops[0]}, ${g.stops[1]})` }
  }
  if (b.type === 'image' && b.image) return { background: `center / cover no-repeat url(${b.image})` }
  return { background: 'transparent' }
}

// The status bar under the device while the Capture button works through its options.
function CaptureStatus({ flow, onUpload, onRetry }) {
  const icon = (st) =>
    st === 'working' || st === 'checking' ? (
      <CircleNotch size={15} className="spin" />
    ) : st === 'done' || st === 'yes' ? (
      <CheckCircle size={15} weight="fill" color="var(--ok, #3d8b5a)" />
    ) : (
      <XCircle size={15} weight="fill" color="var(--accent)" />
    )
  const liveText = {
    checking: 'Checking live preview…',
    yes: 'Live preview ready — scroll to the part you want, then press Capture this view',
    no: 'This site doesn’t allow live preview, so we’re using the cloud',
    device: 'Live preview needs a computer browser',
  }[flow.live]
  const leftText = Number.isFinite(flow.left) ? ` · ${flow.left} of ${DAILY_CLOUD} websites left today` : ''
  const ownText = {
    working: `ugbeé cloud is capturing ${flow.device}…`,
    done: `ugbeé cloud captured ${flow.device}${leftText}`,
    failed: `ugbeé cloud couldn’t get it${flow.why ? ` (${flow.why})` : ''}`,
  }[flow.own]
  const backupText = { working: 'Trying the backup cloud…', done: `Backup cloud captured ${flow.device}${leftText}`, failed: 'Backup cloud couldn’t get it either' }[flow.backup]
  return (
    <div className="capture-status" role="status" aria-live="polite">
      <span>{flow.live === 'no' || flow.live === 'device' ? <Info size={15} {...D} color="var(--duo)" /> : icon(flow.live)} {liveText}</span>
      {ownText && <span>{icon(flow.own)} {ownText}</span>}
      {backupText && <span>{icon(flow.backup)} {backupText}</span>}
      {flow.fail && (
        <span className="fail">
          {flow.fail} You can{' '}
          <button className="linkish" onClick={onUpload}>
            upload a screenshot
          </button>
          {flow.quota ? (
            '.'
          ) : (
            <>
              , or{' '}
              <button className="linkish" onClick={onRetry}>
                try again
              </button>
              .
            </>
          )}
        </span>
      )}
    </div>
  )
}

export default function Studio({ incomingUrl, notify }) {
  const saved = useMemo(() => loadSettings(), [])
  const [tab, setTab] = useState('source')
  const [mode, setMode] = useState('link')
  const [urlInput, setUrlInput] = useState('')
  const [urlError, setUrlError] = useState('')
  const [liveUrl, setLiveUrl] = useState('')
  const [linkState, setLinkState] = useState('idle')
  const [iframeKey, setIframeKey] = useState(0)
  const [activeId, setActiveId] = useState(saved?.activeId && byId[saved.activeId] ? saved.activeId : 'iphone-17-pro')
  const [selected, setSelected] = useState((saved?.selected || ['iphone-17-pro', 'galaxy-s26-ultra', 'ipad-air-11', 'macbook-air-13']).filter((id) => byId[id]))
  const [orient, setOrient] = useState(saved?.orient || {})
  const [finish, setFinish] = useState(saved?.finish || {})
  const [shots, setShots] = useState({})
  const [shared, setShared] = useState(null)
  const [style, setStyle] = useState(saved?.style ? { ...DEFAULT_STYLE, ...saved.style, background: { ...DEFAULT_STYLE.background, ...saved.style.background, image: null } } : DEFAULT_STYLE)
  const [format, setFormat] = useState(saved?.format || 'png')
  const [quality, setQuality] = useState(92)
  const [withFrame, setWithFrame] = useState(true)
  const [setId, setSetId] = useState('selected')
  const [view, setView] = useState('single')
  const [setPreview, setSetPreview] = useState(null)
  const [busy, setBusy] = useState('')
  const [captureMode, setCaptureMode] = useState(false)
  const [recent, setRecent] = useState([])
  const [extConnected, setExtConnected] = useState(false)
  const [box, setBox] = useState({ w: 800, h: 520 })
  const [dropOver, setDropOver] = useState(false)
  const [cloudBusy, setCloudBusy] = useState('')
  // what the one Capture button is doing: live preview, then our cloud, then the backup cloud
  const [flow, setFlow] = useState(null)
  const [urlDirty, setUrlDirty] = useState(false)
  // how the captured website looks: '' = its own default, 'light' or 'dark'
  // each device has its own website look: '' (the site's default), 'light' or 'dark'
  const [looks, setLooks] = useState(saved?.looks || {})
  const looksRef = useRef(looks)
  looksRef.current = looks
  const lookOf = (id) => looks[id] || ''
  // every cloud capture of this visit is kept, so switching devices or looks back is instant and free
  const cacheRef = useRef(new Map())
  const capKey = (url, id, o, look) => `${url}|${id}|${o || 'portrait'}|${look || ''}`
  const attemptedRef = useRef(new Set())
  const stageRef = useRef(null)
  const screenRef = useRef(null)
  const fileRef = useRef(null)
  const bgFileRef = useRef(null)

  const device = byId[activeId]
  const opts = useMemo(() => ({ orientation: orient[activeId] || 'portrait', finish: finish[activeId], glare: style.glare }), [orient, finish, activeId, style.glare])
  const optsFor = useCallback((id) => ({ orientation: orient[id] || 'portrait', finish: finish[id], glare: style.glare }), [orient, finish, style.glare])
  const shot = shots[activeId]
  const liveReady = mode === 'link' && liveUrl && linkState === 'ok' && !shot && view === 'single' && !urlDirty

  useEffect(() => {
    const { background, ...rest } = style
    const keep = { activeId, selected, orient, finish, format, looks, style: { ...rest, background: { ...background, image: null } } }
    try {
      localStorage.setItem('ugbee-settings', JSON.stringify(keep))
    } catch {
      /* storage unavailable */
    }
  }, [activeId, selected, orient, finish, format, style, looks])

  useEffect(() => {
    listRecent().then(setRecent)
    const t = setInterval(() => listRecent().then(setRecent), 60000)
    return () => clearInterval(t)
  }, [])

  // measure the stage so the device always fits it
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      setBox({ w: Math.max(200, r.width - 40), h: Math.max(240, r.height - 40) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const cloudRef = useRef(null)
  const activeRef = useRef(activeId)
  activeRef.current = activeId

  // One button: show the live site if it allows it (free, unlimited, pick the exact spot).
  // If it refuses, our cloud browser captures the whole page; if that fails, the backup cloud tries.
  const openLink = useCallback(async (url) => {
    setLiveUrl(url)
    setLinkState('checking')
    setView('single')
    setIframeKey((k) => k + 1)
    attemptedRef.current = new Set()
    setFlow({ live: 'checking', own: '', backup: '', device: '', fail: '', at: Date.now() })
    const ok = tabCaptureSupported() ? await checkEmbeddable(url) : false
    if (ok === true) {
      setLinkState('ok')
      setFlow((f) => ({ ...f, live: 'yes' }))
      return
    }
    setFlow((f) => ({ ...f, live: tabCaptureSupported() ? 'no' : 'device' }))
    setLinkState('blocked')
    cloudRef.current?.([activeRef.current], url)
  }, [])

  useEffect(() => {
    if (!incomingUrl) return
    setMode('link')
    setTab('source')
    setUrlInput(incomingUrl.url)
    setShots((p) => {
      const n = { ...p }
      delete n[activeId]
      return n
    })
    openLink(incomingUrl.url)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingUrl, openLink])

  // shots arriving from the browser extension
  useEffect(() => {
    const onMsg = (e) => {
      if (e.source !== window || e.data?.source !== 'ugbee-extension') return
      if (e.data.type === 'hello') setExtConnected(true)
      if (e.data.type === 'shots' && Array.isArray(e.data.shots)) {
        const next = {}
        e.data.shots.forEach((s) => {
          if (byId[s.deviceId] && typeof s.src === 'string' && s.src.startsWith('data:image/')) next[s.deviceId] = { src: s.src, w: s.w, h: s.h, offset: 0 }
        })
        const ids = Object.keys(next)
        if (!ids.length) return
        setShots((p) => ({ ...p, ...next }))
        setSelected((p) => Array.from(new Set([...p, ...ids])))
        setActiveId(ids[0])
        if (e.data.orientation) setOrient((p) => ({ ...p, ...Object.fromEntries(ids.map((id) => [id, e.data.orientation])) }))
        if (typeof e.data.look === 'string') setLooks((p) => ({ ...p, ...Object.fromEntries(ids.map((id) => [id, e.data.look])) }))
        setLiveUrl('')
        setView(ids.length > 1 ? 'set' : 'single')
        notify(`${ids.length} capture${ids.length > 1 ? 's' : ''} received from the extension`)
        document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })
      }
    }
    window.addEventListener('message', onMsg)
    window.postMessage({ source: 'ugbee-site', type: 'ping' }, '*')
    return () => window.removeEventListener('message', onMsg)
  }, [notify])

  // An uploaded screenshot goes to the device it most likely came from, and is kept for other devices too.
  const applyImage = useCallback(
    async (file) => {
      try {
        const s = await readFile(file)
        const det = detectDevice(s.w, s.h)
        setShared(s)
        setShots((p) => ({ ...p, [det.id]: { ...s } }))
        setOrient((p) => ({ ...p, [det.id]: det.orientation }))
        setSelected((p) => (p.includes(det.id) ? p : [...p, det.id]))
        setActiveId(det.id)
        setMode('upload')
        setView('single')
        notify(`Looks like a ${byId[det.id].name} screenshot — switch device anytime, your image comes with you`)
      } catch (err) {
        notify(err.message)
      }
    },
    [notify],
  )

  // switching device in upload mode carries the last upload over
  useEffect(() => {
    if (mode === 'upload' && shared && !shots[activeId]) setShots((p) => ({ ...p, [activeId]: { ...shared, offset: 0 } }))
  }, [activeId, mode, shared, shots])

  useEffect(() => {
    const onPaste = (e) => {
      const item = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith('image/'))
      if (item) {
        e.preventDefault()
        applyImage(item.getAsFile())
        document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [applyImage])

  const submitUrl = (e) => {
    e?.preventDefault()
    if (cloudBusy || linkState === 'checking') return
    const r = normaliseUrl(urlInput)
    if (r.error) return setUrlError(r.error)
    setUrlError('')
    setUrlDirty(false)
    // a new link replaces the cloud pictures on screen (they stay saved, so going back is free)
    setShots((p) => {
      const n = Object.fromEntries(Object.entries(p).filter(([, x]) => !x.via))
      delete n[activeId]
      return n
    })
    openLink(r.url)
  }

  // Cloud capture: our own browser on Vercel opens the page as each device (full page); Microlink is the backup.
  const cloudShot = async (ids, urlOverride) => {
    let target = urlOverride || liveUrl
    if (!target) {
      const r = normaliseUrl(urlInput)
      if (r.error) {
        setUrlError(r.error)
        return
      }
      target = r.url
    }
    setMode('link')
    const keyOf = (id) => capKey(target, id, orient[id], looksRef.current[id])
    ids.forEach((id) => attemptedRef.current.add(keyOf(id)))
    let done = 0
    for (const id of ids) {
      const d = byId[id]
      const saved = cacheRef.current.get(keyOf(id))
      if (saved) {
        setShots((x) => ({ ...x, [id]: saved }))
        setSelected((x) => (x.includes(id) ? x : [...x, id]))
        done++
        continue
      }
      if (!canCapture(target)) {
        setFlow((f) => ({
          live: f?.live || 'no',
          own: '',
          backup: '',
          device: d.name,
          fail: `You’ve captured ${DAILY_CLOUD} websites today. New websites are free again ${nextFreeIn()}. Websites you already captured today, live preview and uploads still work.`,
          quota: true,
          at: Date.now(),
        }))
        break
      }
      setCloudBusy(d.name)
      setFlow((f) => ({ live: f?.live || 'no', own: 'working', backup: '', why: '', device: d.name + (ids.length > 1 ? ` (${done + 1} of ${ids.length})` : ''), fail: '', at: Date.now() }))
      try {
        const res = await cloudCapture(
          target,
          d,
          orient[id] || 'portrait',
          (step, why) =>
            setFlow((f) =>
              step === 'why' ? { ...f, why } : { ...f, own: step === 'backup' ? 'failed' : 'working', backup: step === 'backup' ? 'working' : '' },
            ),
          looksRef.current[id] || '',
        )
        cacheRef.current.set(keyOf(id), res)
        setShots((x) => ({ ...x, [id]: res }))
        setSelected((x) => (x.includes(id) ? x : [...x, id]))
        const left = spendCloud(target)
        setFlow((f) => ({ ...f, [res.via === 'ugbee' ? 'own' : 'backup']: 'done', left, at: Date.now() }))
        done++
      } catch (err) {
        const fail =
          err.message === 'quota'
            ? `You’ve captured ${DAILY_CLOUD} websites today. Websites you already captured today, live preview and uploads still work.`
            : err.message === 'limit'
            ? 'The cloud browsers are busy right now.'
            : err.message === 'offline'
              ? 'Couldn’t reach the cloud browsers. Check your connection or ad blocker.'
              : `This site blocks cloud browsers too.`
        const quota = err.message === 'quota'
        setFlow((f) => ({ ...f, own: quota ? '' : f.own === 'working' ? 'failed' : f.own, backup: quota ? '' : 'failed', fail, quota, at: Date.now() }))
        break
      }
    }
    setCloudBusy('')
    if (done) setTimeout(() => setFlow((f) => (f && !f.fail && Date.now() - f.at >= 2400 ? null : f)), 2500)
    return done
  }
  cloudRef.current = cloudShot

  // After the site refused live preview, any device you switch to (or add to the set) is captured automatically.
  useEffect(() => {
    if (mode !== 'link' || !liveUrl || linkState !== 'blocked' || cloudBusy || flow?.fail) return
    const setIds = setId === 'selected' ? selected : SETS.find((x) => x.id === setId)?.devices || []
    const ids = view === 'set' ? setIds.filter((id) => !shots[id]) : shots[activeId] ? [] : [activeId]
    const todo = ids.filter((id) => !attemptedRef.current.has(capKey(liveUrl, id, orient[id], looks[id])))
    if (todo.length) cloudShot(todo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, liveUrl, linkState, cloudBusy, view, setId, selected, shots, activeId, orient, looks, flow?.fail])

  // Website look for the device on screen (or every device in the set).
  // Saved captures are reused; only a look that hasn't been captured yet is taken, and it's free for a website already captured today.
  const setIdsNow = () => (setId === 'selected' ? selected : SETS.find((x) => x.id === setId)?.devices || [])
  const changeScheme = (v) => {
    const ids = view === 'set' ? setIdsNow() : [activeId]
    if (ids.every((id) => lookOf(id) === v)) return
    const next = { ...looks }
    ids.forEach((id) => (next[id] = v))
    setLooks(next)
    looksRef.current = next
    if (mode === 'link' && liveUrl) {
      setFlow((f) => (f?.fail && !f.quota ? null : f))
      setShots((p) => {
        const n = { ...p }
        ids.forEach((id) => {
          if (!n[id]?.via) return
          const hit = cacheRef.current.get(capKey(liveUrl, id, orient[id], v))
          if (hit) n[id] = hit
          else {
            delete n[id]
            attemptedRef.current.delete(capKey(liveUrl, id, orient[id], v))
          }
        })
        return n
      })
      if (view === 'single') setIframeKey((k) => k + 1)
    }
  }
  const siteScheme = view === 'set' ? (setIdsNow().every((id) => lookOf(id) === lookOf(setIdsNow()[0])) ? lookOf(setIdsNow()[0]) : null) : lookOf(activeId)

  const tryAgain = () => {
    attemptedRef.current = new Set()
    setFlow(null)
  }

  const captureNow = async () => {
    if (!tabCaptureSupported()) {
      notify('Live capture needs Chrome, Edge or Firefox on a computer. On phones, use Upload.')
      return
    }
    setCaptureMode(true)
    document.body.classList.add('capturing')
    try {
      await new Promise((r) => setTimeout(r, 60))
      const res = await captureElement(screenRef.current)
      setShots((p) => ({ ...p, [activeId]: { ...res, offset: 0 } }))
      setSelected((p) => (p.includes(activeId) ? p : [...p, activeId]))
      notify(`${device.name} captured`)
    } catch (err) {
      notify(err?.name === 'NotAllowedError' ? 'Capture cancelled. Choose “This tab” and press Share to capture.' : 'Capture failed. Try again, or use the extension.')
    } finally {
      setCaptureMode(false)
      document.body.classList.remove('capturing')
    }
  }

  useEffect(() => () => stopTabCapture(), [])

  const removeShot = () => {
    attemptedRef.current.delete(capKey(liveUrl, activeId, orient[activeId], lookOf(activeId)))
    cacheRef.current.delete(capKey(liveUrl, activeId, orient[activeId], lookOf(activeId)))
    setShots((p) => {
      const n = { ...p }
      delete n[activeId]
      return n
    })
    if (mode === 'upload') setShared(null)
  }

  const setOffset = (v) => setShots((p) => ({ ...p, [activeId]: { ...p[activeId], offset: v } }))
  const toggleSelected = (id) => setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  const [setBuilding, setSetBuilding] = useState(false)
  const setEntries = useMemo(() => {
    const ids = setId === 'selected' ? selected : SETS.find((s) => s.id === setId)?.devices || []
    return ids.filter((id) => shots[id]).map((id) => ({ device: byId[id], opts: optsFor(id), shot: shots[id] }))
  }, [setId, selected, shots, optsFor])

  useEffect(() => {
    if (view !== 'set') return
    if (setEntries.length < 1) return setSetPreview(null)
    let gone = false
    setSetBuilding(true)
    const t = setTimeout(async () => {
      try {
        const c = await renderSet(setEntries, { ...style, scale: 100 }, 1600)
        if (!gone) setSetPreview(c.toDataURL('image/png'))
      } catch {
        /* keep the last preview */
      } finally {
        if (!gone) setSetBuilding(false)
      }
    }, 180)
    return () => {
      gone = true
      clearTimeout(t)
    }
  }, [view, setEntries, style])

  const save = async (blob, name) => {
    download(blob, name)
    await addRecent(name, blob)
    setRecent(await listRecent())
  }

  const exportOne = async () => {
    if (!shot) return notify('Capture or upload a screenshot for this device first.')
    setBusy('Rendering…')
    try {
      const blob = withFrame ? await canvasToBlob(await renderSingle(device, opts, shot, style), format, quality) : await rawShotBlob(shot, format, quality)
      await save(blob, `ugbee-${slug(device.name)}${withFrame ? '' : '-screenshot'}.${ext(format)}`)
    } catch (err) {
      notify([CANVAS_BLOCKED, CANVAS_EMPTY].includes(err?.message) ? err.message : 'Could not create the image. Try PNG, or a smaller size.')
    }
    setBusy('')
  }

  const exportSet = async () => {
    if (setEntries.length < 2) return notify('A set needs at least two devices with screenshots.')
    setBusy('Building your set…')
    try {
      const blob = await canvasToBlob(await renderSet(setEntries, style), format, quality)
      await save(blob, `ugbee-${setId === 'selected' ? 'set' : setId}.${ext(format)}`)
    } catch (err) {
      notify([CANVAS_BLOCKED, CANVAS_EMPTY].includes(err?.message) ? err.message : 'Could not create the set image.')
    }
    setBusy('')
  }

  const exportZip = async () => {
    const ids = selected.filter((id) => shots[id])
    if (!ids.length) return notify('No screenshots yet for your devices.')
    setBusy(`Packing ${ids.length} images…`)
    try {
      const files = []
      for (const id of ids) {
        const d = byId[id]
        const blob = withFrame ? await canvasToBlob(await renderSingle(d, optsFor(id), shots[id], style), format, quality) : await rawShotBlob(shots[id], format, quality)
        files.push({ name: `ugbee-${slug(d.name)}.${ext(format)}`, blob })
      }
      if (setEntries.length >= 2) files.push({ name: `ugbee-set.${ext(format)}`, blob: await canvasToBlob(await renderSet(setEntries, style), format, quality) })
      download(await zipBlobs(files), 'ugbee-mockups.zip')
    } catch (err) {
      notify([CANVAS_BLOCKED, CANVAS_EMPTY].includes(err?.message) ? err.message : 'Could not build the ZIP.')
    }
    setBusy('')
  }

  // Live preview of the export: same padding, corners and shadow as the downloaded image.
  const fs = useMemo(() => frameSize(device, opts), [device, opts])
  const k = style.padding / 200
  const M = Math.max(fs.width, fs.height)
  const fit = Math.min(box.w / (fs.width + 2 * k * M), box.h / (fs.height + 2 * k * M), 1.2)
  const pad = k * M * fit
  const devW = fs.width * fit
  const devH = fs.height * fit
  const cardW = devW + 2 * pad
  const cardH = devH + 2 * pad
  const shadowCss = style.shadow > 0 ? `drop-shadow(0 ${(style.shadow / 100) * 0.03 * devH}px ${(style.shadow / 100) * 0.09 * Math.max(devW, devH)}px rgba(20,14,10,${(0.12 + style.shadow / 250).toFixed(2)}))` : 'none'
  const exScale = exportScale(device, opts, style)
  const exportDims = withFrame ? `${Math.round((fs.width + 2 * k * M) * exScale)} × ${Math.round((fs.height + 2 * k * M) * exScale)} px` : shot ? `${shot.w} × ${shot.h} px` : ''

  const finishList = finishesFor(device)
  const canRotate = device.type === 'phone' || device.type === 'tablet'
  const shotIds = Object.keys(shots)
  const p = shot ? Math.round((shot.offset || 0) * 100) : 0
  const tallShot = shot && shot.h / shot.w > (fs.height / fs.width) * 0.9

  const railItems = [
    { id: 'source', label: 'Source', Icon: mode === 'link' ? LinkSimple : UploadSimple },
    { id: 'devices', label: 'Devices', Icon: DeviceMobile },
    { id: 'style', label: 'Style', Icon: Palette },
    { id: 'export', label: 'Export', Icon: DownloadSimple },
    'sep',
    { id: 'recent', label: 'Recent', Icon: ClockCounterClockwise },
  ]

  return (
    <div className="studio glass" id="studio">
      <nav className="rail" aria-label="Studio tools">
        {railItems.map((r, i) =>
          r === 'sep' ? (
            <hr key={i} />
          ) : (
            <button key={r.id} className={tab === r.id ? 'on' : ''} onClick={() => setTab(r.id)} aria-label={r.label} aria-pressed={tab === r.id}>
              <r.Icon size={22} {...D} />
              <span className="tip">{r.label}</span>
            </button>
          ),
        )}
      </nav>

      <aside className="panel">
        {tab === 'source' && (
          <>
            <h3>
              <LinkSimple size={18} {...D} color="var(--duo)" /> Your website
            </h3>
            <div className="seg" style={{ margin: '10px 0 14px' }}>
              <button className={mode === 'link' ? 'on' : ''} onClick={() => setMode('link')}>
                <LinkSimple size={16} {...D} /> Link
              </button>
              <button className={mode === 'upload' ? 'on' : ''} onClick={() => setMode('upload')}>
                <UploadSimple size={16} {...D} /> Upload
              </button>
            </div>
            {mode === 'link' ? (
              <>
                <form onSubmit={submitUrl}>
                  <label className="label" htmlFor="studio-url">
                    Website link
                  </label>
                  <div className="url-field" style={{ padding: 4, borderRadius: 12 }}>
                    <input
                      id="studio-url"
                      value={urlInput}
                      onChange={(e) => {
                        setUrlInput(e.target.value)
                        setUrlError('')
                        setUrlDirty(true)
                      }}
                      placeholder="yoursite.com"
                      inputMode="url"
                      autoComplete="url"
                      style={{ height: 38, fontSize: 14, paddingLeft: 8 }}
                    />
                    {liveReady ? (
                      <button className="btn primary sm" type="button" onClick={captureNow}>
                        <Camera size={15} {...D} /> Capture this view
                      </button>
                    ) : (
                      <button className="btn primary sm" type="submit" disabled={!!cloudBusy || linkState === 'checking'}>
                        {cloudBusy || linkState === 'checking' ? <CircleNotch size={15} className="spin" /> : <Camera size={15} {...D} />} Capture
                      </button>
                    )}
                  </div>
                  <p className="field-error" role="alert">
                    {urlError}
                  </p>
                </form>
                {(() => {
                  const left = cloudLeft()
                  const thisOne = liveUrl && siteUsedToday(liveUrl)
                  if (LOCAL) return <div className="quota-box">Testing without a daily limit.</div>
                  return (
                    <div className="quota-box" aria-live="polite">
                      <div className="quota-row">
                        <span>Free websites today</span>
                        <b>
                          {left} of {DAILY_CLOUD}
                        </b>
                      </div>
                      <div className="quota-bar" aria-hidden="true">
                        <i style={{ width: `${(left / DAILY_CLOUD) * 100}%` }} />
                      </div>
                      <p>
                        {left > 0
                          ? thisOne
                            ? 'This website is saved: switch devices and looks as much as you like, free.'
                            : 'ugbeé is free for everyone. Each website counts once, and a small daily limit keeps the cloud running for all of us.'
                          : thisOne
                            ? 'This website is saved: switch devices and looks freely. New websites are free again ' + nextFreeIn() + '.'
                            : `You’ve captured today’s ${DAILY_CLOUD} websites. New ones are free again ${nextFreeIn()}. Live preview and uploads stay unlimited.`}
                      </p>
                    </div>
                  )
                })()}
                <span className="label">Website look {view === 'set' ? '· all devices in the set' : '· this device'}</span>
                <div className="seg" style={{ margin: '0 0 14px' }} role="group" aria-label="Website look">
                  {[
                    ['', 'Auto', CircleHalf],
                    ['light', 'Light', Sun],
                    ['dark', 'Dark', Moon],
                  ].map(([v, label, Icon]) => (
                    <button key={v || 'auto'} type="button" className={siteScheme === v ? 'on' : ''} onClick={() => changeScheme(v)} disabled={!!cloudBusy}>
                      <Icon size={15} {...D} /> {label}
                    </button>
                  ))}
                </div>
                <ol className="steps">
                  <li>Paste a link and press <b>Capture</b>.</li>
                  <li>If the site allows it, it opens live: scroll to the part you want, then press <b>Capture this view</b>.</li>
                  <li>If not, our cloud browser captures the whole page for you. Drag inside the screen to pick the part.</li>
                </ol>
                <div className="note">
                  <PuzzlePiece size={22} {...D} color="var(--duo)" style={{ flex: 'none' }} />
                  <div>
                    {extConnected ? (
                      <>
                        <b>Extension connected.</b> Open any site, click the ugbeé icon, and capture every device at the same spot.
                      </>
                    ) : (
                      <>
                        Many big sites (Google, eBay, banks) block previews. The <a href="#extension">ugbeé extension</a> works on every site, at full sharpness.
                      </>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div
                  className={`dropzone ${dropOver ? 'over' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => fileRef.current?.click()}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDropOver(true)
                  }}
                  onDragLeave={() => setDropOver(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDropOver(false)
                    const f = e.dataTransfer.files?.[0]
                    if (f) applyImage(f)
                  }}
                >
                  <ImageSquare size={30} {...D} color="var(--duo)" style={{ margin: '0 auto 6px' }} />
                  <b>Drop a screenshot</b>
                  <br />
                  or click to choose · <kbd>Ctrl</kbd>+<kbd>V</kbd> to paste
                </div>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files[0] && applyImage(e.target.files[0])} />
                <p className="hint" style={{ marginTop: 12 }}>
                  <Sparkle size={14} {...D} color="var(--duo)" style={{ display: 'inline', verticalAlign: -2 }} /> We pick the matching device from your image’s size. Your image never leaves this device.
                </p>
              </>
            )}
                {shot && tallShot && (
                  <div className="panel-group">
                    <label className="label" htmlFor="pos">
                      Which part shows on screen
                    </label>
                    <div className="range-row">
                      <input id="pos" type="range" min="0" max="100" step="1" value={p} onChange={(e) => setOffset(+e.target.value / 100)} />
                      <span className="v">{p === 0 ? 'Top' : p === 100 ? 'Bottom' : `${p}%`}</span>
                    </div>
                    <p className="hint">Your screenshot is taller than the screen. Slide, or drag it inside the device.</p>
                  </div>
                )}
          </>
        )}

        {tab === 'devices' && (
          <>
            <h3>
              <DeviceMobile size={18} {...D} color="var(--duo)" /> Devices
            </h3>
            <p className="hint">Click a device to preview it. The round button adds it to your set and ZIP.</p>
            <div className="panel-group">
              <span className="label">{device.name} colour</span>
              <div className="swatches" role="radiogroup" aria-label="Frame colour">
                {finishList.map((f) => {
                  const on = (finish[activeId] || finishList[0].id) === f.id
                  return (
                    <button
                      key={f.id}
                      className={`swatch ${on ? 'on' : ''}`}
                      style={{ background: `linear-gradient(135deg, ${f.edge}, ${f.a} 45%, ${f.b})` }}
                      title={f.name}
                      aria-label={f.name}
                      role="radio"
                      aria-checked={on}
                      onClick={() => setFinish((x) => ({ ...x, [activeId]: f.id }))}
                    />
                  )
                })}
              </div>
              <p className="hint" style={{ margin: '6px 0 0' }}>{(finishList.find((f) => f.id === finish[activeId]) || finishList[0]).name}</p>
              {canRotate && (
                <div className="seg" style={{ marginTop: 10 }}>
                  {['portrait', 'landscape'].map((o) => (
                    <button key={o} className={(orient[activeId] || 'portrait') === o ? 'on' : ''} onClick={() => setOrient((x) => ({ ...x, [activeId]: o }))}>
                      {o === 'portrait' ? 'Portrait' : 'Landscape'}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="dev-list">
              {GROUPS.map((g) => (
                <div key={g.label}>
                  <div className="dev-group-title">{g.label}</div>
                  {DEVICES.filter((d) => g.types.includes(d.type)).map((d) => {
                    const I = typeIcon[d.type]
                    const inSet = selected.includes(d.id)
                    return (
                      <div
                        key={d.id}
                        className={`dev-item ${d.id === activeId ? 'active' : ''}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setActiveId(d.id)
                          setView('single')
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && setActiveId(d.id)}
                      >
                        {shots[d.id] ? <img className="dev-thumb" src={shots[d.id].src} alt="" /> : <I size={20} {...D} className="dev-ico" />}
                        <span className="dev-name">
                          {d.name}
                          <small>
                            {d.w}×{d.h}
                            {shots[d.id] && <em> · ready</em>}
                          </small>
                        </span>
                        <button
                          className={`add ${inSet ? 'on' : ''}`}
                          aria-label={inSet ? `Remove ${d.name} from set` : `Add ${d.name} to set`}
                          title={inSet ? 'In your set' : 'Add to set'}
                          aria-pressed={inSet}
                          onClick={(e) => {
                            e.stopPropagation()
                            toggleSelected(d.id)
                          }}
                        >
                          {inSet ? <Check size={14} weight="bold" /> : <Plus size={14} weight="bold" />}
                        </button>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'style' && (
          <>
            <h3>
              <Palette size={18} {...D} color="var(--duo)" /> Style
            </h3>
            <p className="hint">You see every change live in the preview.</p>
            <div className="panel-group">
              <span className="label">Background</span>
              <div className="seg" style={{ marginBottom: 10 }}>
                {[
                  ['gradient', 'Gradient'],
                  ['solid', 'Solid'],
                  ['image', 'Image'],
                  ['none', 'None'],
                ].map(([key, l]) => (
                  <button key={key} className={style.background.type === key ? 'on' : ''} onClick={() => (key === 'image' && !style.background.image ? bgFileRef.current?.click() : setStyle((s) => ({ ...s, background: { ...s.background, type: key } })))}>
                    {l}
                  </button>
                ))}
              </div>
              {style.background.type === 'gradient' && (
                <div className="swatches">
                  {GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      className={`swatch ${style.background.gradient === g.id ? 'on' : ''}`}
                      style={{ background: `linear-gradient(${g.angle}deg, ${g.stops[0]}, ${g.stops[1]})` }}
                      aria-label={`Gradient ${g.id}`}
                      onClick={() => setStyle((s) => ({ ...s, background: { ...s.background, gradient: g.id } }))}
                    />
                  ))}
                </div>
              )}
              {style.background.type === 'solid' && (
                <div className="swatches">
                  {SOLIDS.map((c) => (
                    <button key={c} className={`swatch ${style.background.color === c ? 'on' : ''}`} style={{ background: c }} aria-label={c} onClick={() => setStyle((s) => ({ ...s, background: { ...s.background, color: c } }))} />
                  ))}
                  <label className="swatch" style={{ display: 'grid', placeItems: 'center', cursor: 'pointer', background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }} title="Pick any colour">
                    <input type="color" value={style.background.color} onChange={(e) => setStyle((s) => ({ ...s, background: { ...s.background, color: e.target.value } }))} style={{ opacity: 0, width: 1, height: 1 }} />
                  </label>
                </div>
              )}
              {style.background.type === 'image' && (
                <button className="btn sm" onClick={() => bgFileRef.current?.click()}>
                  <ImageSquare size={16} {...D} /> Change image
                </button>
              )}
              {style.background.type === 'none' && <p className="hint">Transparent background (PNG and WebP keep it).</p>}
              <input
                ref={bgFileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={async (e) => {
                  const f = e.target.files[0]
                  if (!f) return
                  try {
                    const s = await readFile(f)
                    setStyle((st) => ({ ...st, background: { ...st.background, type: 'image', image: s.src } }))
                  } catch (err) {
                    notify(err.message)
                  }
                }}
              />
            </div>
            {[
              ['padding', 'Space around the device', 0, 40, (v) => v],
              ['shadow', 'Shadow', 0, 100, (v) => v],
              ['radius', 'Rounded image corners', 0, 100, (v) => v],
              ['scale', 'Download size', 50, 150, (v) => `${v}%`],
            ].map(([key, l, min, max, fmt]) => (
              <div key={key}>
                <label className="label" htmlFor={`st-${key}`}>
                  {l}
                </label>
                <div className="range-row">
                  <input id={`st-${key}`} type="range" min={min} max={max} step="1" value={style[key]} onChange={(e) => setStyle((s) => ({ ...s, [key]: +e.target.value }))} />
                  <span className="v">{fmt(style[key])}</span>
                </div>
              </div>
            ))}
            <p className="hint" style={{ marginTop: -4 }}>Download size: {exportDims}</p>
            <label className="toggle">
              Screen reflection
              <input type="checkbox" checked={style.glare} onChange={(e) => setStyle((s) => ({ ...s, glare: e.target.checked }))} />
            </label>
            <button className="btn sm" style={{ marginTop: 8 }} onClick={() => setStyle(DEFAULT_STYLE)}>
              <ArrowCounterClockwise size={16} {...D} /> Reset style
            </button>
          </>
        )}

        {tab === 'export' && (
          <>
            <h3>
              <DownloadSimple size={18} {...D} color="var(--duo)" /> Export
            </h3>
            <p className="hint">Free, full size, no watermark. Ever.</p>
            <div className="panel-group">
              <span className="label">Format</span>
              <div className="seg">
                {['png', 'jpeg', 'webp'].map((f) => (
                  <button key={f} className={format === f ? 'on' : ''} onClick={() => setFormat(f)}>
                    {f === 'jpeg' ? 'JPG' : f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            {format !== 'png' && (
              <div className="panel-group">
                <label className="label" htmlFor="q">
                  Quality
                </label>
                <div className="range-row">
                  <input id="q" type="range" min="60" max="100" step="1" value={quality} onChange={(e) => setQuality(+e.target.value)} />
                  <span className="v">{quality}</span>
                </div>
              </div>
            )}
            <label className="toggle">
              Include device frame
              <input type="checkbox" checked={withFrame} onChange={(e) => setWithFrame(e.target.checked)} />
            </label>
            <div className="panel-group" style={{ marginTop: 10 }}>
              <label className="label" htmlFor="setsel">
                Set
              </label>
              <select id="setsel" className="select" value={setId} onChange={(e) => setSetId(e.target.value)}>
                <option value="selected">My devices</option>
                {SETS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <p className="hint" style={{ marginTop: 8 }}>
                {setEntries.length} device{setEntries.length === 1 ? '' : 's'} ready for the set.
              </p>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              <button className="btn primary" onClick={exportOne}>
                <DownloadSimple size={18} {...D} /> Download {device.name}
              </button>
              <button className="btn" onClick={exportSet}>
                <Stack size={18} {...D} /> Download set
              </button>
              <button className="btn" onClick={exportZip}>
                <FileZip size={18} {...D} /> Download all as ZIP
              </button>
            </div>
          </>
        )}

        {tab === 'recent' && (
          <>
            <h3>
              <ClockCounterClockwise size={18} {...D} color="var(--duo)" /> Recent
            </h3>
            <p className="hint">Your last 10 downloads, kept in this browser for {RECENT_LIFETIME_MIN / 60} hours, then deleted.</p>
            {recent.length ? (
              <>
                <div className="recent-grid">
                  {recent.map((r) => (
                    <button key={r.id} onClick={() => download(r.blob, r.name)} title="Download again">
                      <img src={r.thumb} alt="" />
                      {r.name.replace('ugbee-', '')}
                    </button>
                  ))}
                </div>
                <button
                  className="btn sm"
                  style={{ marginTop: 10 }}
                  onClick={async () => {
                    await clearRecent()
                    setRecent([])
                  }}
                >
                  <Trash size={16} {...D} /> Clear
                </button>
              </>
            ) : (
              <p className="hint">Nothing yet. Your downloads will show up here.</p>
            )}
          </>
        )}
      </aside>

      <div className="stage-wrap">
        <div className="toolbar">
          <div className="seg view-seg">
            <button className={view === 'single' ? 'on' : ''} onClick={() => setView('single')}>
              Single
            </button>
            <button className={view === 'set' ? 'on' : ''} onClick={() => setView('set')}>
              <Stack size={15} {...D} /> Set
            </button>
          </div>
          <div className="chip-row" aria-label={view === 'set' ? 'Devices in the set' : 'Switch device'}>
            {view === 'single'
              ? selected.map((id) => {
                  const d = byId[id]
                  const I = typeIcon[d.type]
                  return (
                    <button key={id} className={`chip ${id === activeId ? 'on' : ''} ${shots[id] ? 'has' : ''}`} onClick={() => setActiveId(id)}>
                      {shots[id] ? <img src={shots[id].src} alt="" className="chip-thumb" /> : <I size={15} {...D} />} {d.name}
                    </button>
                  )
                })
              : shotIds.map((id) => {
                  const d = byId[id]
                  const inSet = selected.includes(id)
                  return (
                    <button key={id} className={`chip toggle-chip ${inSet ? 'on' : ''}`} aria-pressed={inSet} onClick={() => toggleSelected(id)}>
                      {inSet ? <Check size={13} weight="bold" /> : <Plus size={13} weight="bold" />} {d.name}
                    </button>
                  )
                })}
            {view === 'single' && (
              <button className="chip" onClick={() => setTab('devices')}>
                <Plus size={13} weight="bold" /> Devices
              </button>
            )}
            {view === 'set' && !shotIds.length && <span className="hint" style={{ margin: 0 }}>Add screenshots to build a set.</span>}
          </div>
        </div>

        <div className="stage" ref={stageRef}>
          {view === 'single' ? (
            <div className="export-card" style={{ width: cardW, height: cardH, padding: pad, borderRadius: style.radius ? (style.radius / 100) * Math.min(cardW, cardH) * 0.25 : 6, ...bgCss(style.background) }}>
              <DeviceView
                device={device}
                opts={opts}
                shot={shot}
                liveUrl={mode === 'link' ? liveUrl : ''}
                linkState={cloudBusy ? 'checking' : linkState}
                iframeKey={iframeKey}
                scale={fit}
                captureMode={captureMode}
                screenRef={screenRef}
                onOffset={setOffset}
                onDropFile={(f) => applyImage(f)}
                siteScheme={siteScheme}
                outOfCaptures={!canCapture(liveUrl)}
                style={{ filter: captureMode ? 'none' : shadowCss }}
              />
            </div>
          ) : setPreview && setEntries.length ? (
            <img src={setPreview} alt="Preview of the combined set" style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: 10, position: 'absolute', inset: 0, padding: 20 }} />
          ) : setBuilding && setEntries.length ? (
            <div className="empty-card">
              <CircleNotch size={26} className="spin" style={{ margin: '0 auto 8px', display: 'block' }} />
              Building your set…
            </div>
          ) : (
            <div className="empty-card">
              <Stack size={30} {...D} color="var(--duo)" style={{ margin: '0 auto 8px' }} />
              Capture or upload screenshots for two or more devices, then pick which ones go in the set.
            </div>
          )}
          {view === 'single' && shot && !(mode === 'link' && flow) && (
            <div className="stage-note">
              <div>
                {tallShot && (
                  <>
                    <HandGrabbing size={18} {...D} color="var(--duo)" /> Drag to choose the part that shows
                  </>
                )}
                <button className="btn sm" onClick={removeShot}>
                  <ArrowsClockwise size={15} {...D} /> {mode === 'link' && liveUrl ? 'Retake' : 'Remove'}
                </button>
              </div>
            </div>
          )}
          {mode === 'link' && flow && (
            <div className="stage-note status-note">
              <CaptureStatus
                flow={flow}
                onUpload={() => {
                  setMode('upload')
                  setTab('source')
                  setFlow(null)
                  setTimeout(() => fileRef.current?.click(), 50)
                }}
                onRetry={tryAgain}
              />
            </div>
          )}
        </div>

        {captureMode && <div className="capture-cover" />}

        <div className="export-bar">
          <div className="seg fmt-seg">
            {['png', 'jpeg', 'webp'].map((f) => (
              <button key={f} className={format === f ? 'on' : ''} onClick={() => setFormat(f)}>
                {f === 'jpeg' ? 'JPG' : f.toUpperCase()}
              </button>
            ))}
          </div>
          {view === 'single' && exportDims && <span className="dims">{exportDims}</span>}
          <div className="spacer" />
          {busy && (
            <span className="busy" aria-live="polite">
              <CircleNotch size={16} className="spin" /> {busy}
            </span>
          )}
          {view === 'single' ? (
            <button className={`btn ${shot ? 'primary' : ''}`} onClick={exportOne}>
              <DownloadSimple size={18} {...D} /> Download
            </button>
          ) : (
            <button className="btn primary" onClick={exportSet}>
              <Stack size={18} {...D} /> Download set
            </button>
          )}
          <button className="btn" onClick={exportZip} title="Every device with a screenshot, plus the set">
            <FileZip size={18} {...D} /> ZIP
          </button>
        </div>
      </div>
    </div>
  )
}
