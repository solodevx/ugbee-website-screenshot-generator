// Captures what this tab is showing (including a cross-origin iframe) using the browser's own
// screen-share picker. Nothing is uploaded; the frame is read straight from the local stream.
let stream = null
let video = null

export const tabCaptureSupported = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)

async function ensureStream() {
  if (stream && stream.getVideoTracks().some((t) => t.readyState === 'live')) return
  stream = await navigator.mediaDevices.getDisplayMedia({
    video: { displaySurface: 'browser', frameRate: 5 },
    audio: false,
    preferCurrentTab: true,
    selfBrowserSurface: 'include',
    surfaceSwitching: 'exclude',
  })
  stream.getVideoTracks()[0].addEventListener('ended', () => {
    stream = null
  })
  video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.srcObject = stream
  await video.play()
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// element: the iframe. Returns a PNG data URL cropped to the element.
export async function captureElement(element, hideDuring = []) {
  await ensureStream()
  hideDuring.forEach((el) => el && (el.style.visibility = 'hidden'))
  await wait(350)
  const rect = element.getBoundingClientRect()
  const vw = video.videoWidth
  const vh = video.videoHeight
  const sx = vw / window.innerWidth
  const sy = vh / window.innerHeight
  const c = document.createElement('canvas')
  c.width = Math.round(rect.width * sx)
  c.height = Math.round(rect.height * sy)
  c.getContext('2d').drawImage(video, rect.left * sx, rect.top * sy, rect.width * sx, rect.height * sy, 0, 0, c.width, c.height)
  hideDuring.forEach((el) => el && (el.style.visibility = ''))
  return { src: c.toDataURL('image/png'), w: c.width, h: c.height }
}

export function stopTabCapture() {
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
}
