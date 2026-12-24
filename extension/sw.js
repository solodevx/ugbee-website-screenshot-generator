import { byId } from './devices.js'

// Captures open here. Running the site locally? Use the npm run dev address in localhost testing.
const SITE = 'https://ugbee.vercel.app'

const UA = {
  apple: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  appleTab: 'Mozilla/5.0 (iPad; CPU OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36',
  androidTab: 'Mozilla/5.0 (Linux; Android 15; SM-X520) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
}

const getState = async () => (await chrome.storage.session.get('state')).state || null
const setState = (state) => chrome.storage.session.set({ state })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const send = (tabId, method, params = {}) => chrome.debugger.sendCommand({ tabId }, method, params)

function uaFor(d) {
  if (d.type === 'phone') return d.brand === 'Apple' ? UA.apple : UA.android
  if (d.type === 'tablet') return d.brand === 'Apple' ? UA.appleTab : UA.androidTab
  return ''
}

function viewport(d, orientation) {
  const land = orientation === 'landscape' && (d.type === 'phone' || d.type === 'tablet')
  return land ? { w: d.h, h: d.w } : { w: d.w, h: d.h }
}

async function emulate(tabId, d, orientation, look = '') {
  const v = viewport(d, orientation)
  const mobile = d.type === 'phone' || d.type === 'tablet'
  await send(tabId, 'Emulation.setDeviceMetricsOverride', {
    width: v.w,
    height: v.h,
    deviceScaleFactor: d.dpr,
    mobile,
    screenWidth: v.w,
    screenHeight: v.h,
    screenOrientation: v.w > v.h ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 },
  })
  await send(tabId, 'Emulation.setUserAgentOverride', { userAgent: uaFor(d) || navigator.userAgent })
  await send(tabId, 'Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false })
  await send(tabId, 'Emulation.setScrollbarsHidden', { hidden: true }).catch(() => {})
  await setLook(tabId, look)
}

// Website look: '' keeps the site's own default, 'light' or 'dark' asks the site for that mode.
async function setLook(tabId, look) {
  await send(tabId, 'Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: look || '' }] }).catch(() => {})
}

// Remembers which element is at the top of the screen, so every device is captured at the same section.
const ANCHOR_READ = `(() => {
  let el = document.elementFromPoint(innerWidth / 2, Math.min(40, innerHeight / 10));
  while (el && el.parentElement && el.parentElement !== document.body && el.getBoundingClientRect().height < innerHeight * 0.25) el = el.parentElement;
  if (!el || el === document.documentElement || el === document.body) return JSON.stringify({ path: null, y: scrollY / Math.max(1, document.documentElement.scrollHeight) });
  const parts = [];
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const i = [...n.parentElement.children].filter((c) => c.tagName === n.tagName).indexOf(n) + 1;
    parts.unshift(n.tagName.toLowerCase() + ':nth-of-type(' + i + ')');
  }
  const r = el.getBoundingClientRect();
  return JSON.stringify({ path: 'body > ' + parts.join(' > '), f: -r.top / Math.max(1, r.height), y: scrollY / Math.max(1, document.documentElement.scrollHeight) });
})()`

const anchorApply = (a) => `(() => {
  const a = ${JSON.stringify(a)};
  const el = a.path && document.querySelector(a.path);
  document.documentElement.style.scrollBehavior = 'auto';
  if (el) { const r = el.getBoundingClientRect(); window.scrollTo(0, scrollY + r.top + a.f * r.height); }
  else window.scrollTo(0, a.y * document.documentElement.scrollHeight);
  return true;
})()`

async function evaluate(tabId, expression) {
  const r = await send(tabId, 'Runtime.evaluate', { expression, returnByValue: true })
  return r?.result?.value
}

async function attach(tabId) {
  try {
    await chrome.debugger.attach({ tabId }, '1.3')
  } catch (e) {
    if (!String(e?.message).includes('Already attached')) throw e
  }
}

async function start({ ids, orientation, look = '', tabId }) {
  const [tab] = tabId ? [await chrome.tabs.get(tabId)] : await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id || (tab.url && !/^https?:/.test(tab.url))) throw new Error('Open a normal website tab first.')
  try {
    await attach(tab.id)
  } catch (e) {
    throw new Error(/chrome|edge|extension|webstore|gallery/i.test(String(e?.message)) ? 'Browser pages and extension stores can’t be captured. Open a normal website tab first.' : e?.message || 'Could not start on this tab.')
  }
  await send(tab.id, 'Page.enable')
  const first = byId[ids[0]]
  await emulate(tab.id, first, orientation, look)
  await send(tab.id, 'Page.reload', { ignoreCache: false })
  await setState({ tabId: tab.id, ids, orientation, look, previewing: first.id })
  return { ok: true }
}

async function switchPreview(id) {
  const st = await getState()
  if (!st) throw new Error('Start a session first.')
  const a = JSON.parse(await evaluate(st.tabId, ANCHOR_READ))
  await emulate(st.tabId, byId[id], st.orientation, st.look)
  await wait(500)
  await evaluate(st.tabId, anchorApply(a))
  await setState({ ...st, previewing: id })
  return { ok: true }
}

async function captureAll() {
  const st = await getState()
  if (!st) throw new Error('Start a session first.')
  const { tabId, ids, orientation, look = '' } = st
  chrome.action.setBadgeText({ text: '…' })
  chrome.action.setBadgeBackgroundColor({ color: '#b4532a' })
  const anchor = JSON.parse(await evaluate(tabId, ANCHOR_READ))
  const shots = []
  for (const id of ids) {
    const d = byId[id]
    await emulate(tabId, d, orientation, look)
    await wait(700)
    await evaluate(tabId, anchorApply(anchor))
    await wait(450)
    const v = viewport(d, orientation)
    const { data } = await send(tabId, 'Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false })
    shots.push({ deviceId: id, src: 'data:image/png;base64,' + data, w: Math.round(v.w * d.dpr), h: Math.round(v.h * d.dpr) })
  }
  const prev = byId[st.previewing] || byId[ids[0]]
  await emulate(tabId, prev, orientation, look)
  await wait(300)
  await evaluate(tabId, anchorApply(anchor))
  await chrome.storage.local.set({ pending: { shots, orientation, look, time: Date.now() } })
  chrome.action.setBadgeText({ text: '' })
  await chrome.tabs.create({ url: SITE + '/#studio' })
  return { ok: true, count: shots.length }
}

async function stop() {
  const st = await getState()
  if (st) {
    try {
      await send(st.tabId, 'Emulation.clearDeviceMetricsOverride')
      await send(st.tabId, 'Emulation.setUserAgentOverride', { userAgent: navigator.userAgent })
      await send(st.tabId, 'Emulation.setTouchEmulationEnabled', { enabled: false })
      await setLook(st.tabId, '')
      await chrome.debugger.detach({ tabId: st.tabId })
    } catch {
      // tab closed or already detached
    }
  }
  await chrome.storage.session.remove('state')
  return { ok: true }
}

chrome.debugger.onDetach.addListener(async (src) => {
  const st = await getState()
  if (st && src.tabId === st.tabId) chrome.storage.session.remove('state')
})

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const st = await getState()
  if (st?.tabId === tabId) chrome.storage.session.remove('state')
})

chrome.commands.onCommand.addListener((cmd) => {
  if (cmd === 'capture') captureAll().catch(() => chrome.action.setBadgeText({ text: '' }))
})

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const run = {
    start: () => start(msg),
    preview: () => switchPreview(msg.id),
    capture: () => captureAll(),
    look: async () => {
      const st = await getState()
      if (st) {
        await setLook(st.tabId, msg.look || '')
        await setState({ ...st, look: msg.look || '' })
      }
      return { ok: true }
    },
    stop: () => stop(),
    status: async () => ({ ok: true, state: await getState() }),
  }[msg?.cmd]
  if (!run || sender.id !== chrome.runtime.id) return false
  run()
    .then(reply)
    .catch((e) => {
      chrome.action.setBadgeText({ text: '' })
      reply({ ok: false, error: e?.message || String(e) })
    })
  return true
})
