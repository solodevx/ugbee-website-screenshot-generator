import { DEVICES, byId } from './devices.js'

const $ = (s) => document.querySelector(s)
const GROUPS = [
  ['Phones', 'phone'],
  ['Tablets', 'tablet'],
  ['Laptops', 'laptop'],
  ['Desktops', 'desktop'],
]
const stored = await chrome.storage.local.get(['ids', 'orientation', 'look'])
let ids = stored.ids || ['iphone-17-pro', 'galaxy-s26-ultra', 'ipad-air-11', 'macbook-air-13']
let orientation = stored.orientation || 'portrait'
let look = stored.look || ''

const ask = (msg) => chrome.runtime.sendMessage(msg)
const showError = (t) => ($('#error').textContent = t || '')

function renderList(disabled) {
  const list = $('#list')
  list.textContent = ''
  for (const [label, type] of GROUPS) {
    const g = document.createElement('div')
    g.className = 'group'
    g.textContent = label
    list.append(g)
    for (const d of DEVICES.filter((x) => x.type === type)) {
      const row = document.createElement('label')
      row.className = 'row'
      const cb = document.createElement('input')
      cb.type = 'checkbox'
      cb.checked = ids.includes(d.id)
      cb.disabled = disabled
      cb.addEventListener('change', () => {
        ids = cb.checked ? [...ids, d.id] : ids.filter((x) => x !== d.id)
        chrome.storage.local.set({ ids })
      })
      const name = document.createElement('span')
      name.textContent = d.name
      const size = document.createElement('small')
      size.textContent = `${d.w}×${d.h}`
      row.append(cb, name, size)
      list.append(row)
    }
  }
}

function setOrientationUI() {
  document.querySelectorAll('#orient button').forEach((b) => b.classList.toggle('on', b.dataset.o === orientation))
}
function setLookUI() {
  document.querySelectorAll('#look button').forEach((b) => b.classList.toggle('on', b.dataset.l === look))
}

async function refresh() {
  const res = await ask({ cmd: 'status' })
  const st = res?.state
  $('#idle').hidden = !!st
  $('#live').hidden = !st
  renderList(!!st)
  document.querySelectorAll('#orient button').forEach((b) => (b.disabled = !!st))
  if (st) {
    $('#status').textContent = `Live: ${st.ids.length} device${st.ids.length > 1 ? 's' : ''} · ${st.orientation}`
    const sel = $('#preview')
    sel.textContent = ''
    st.ids.forEach((id) => {
      const o = document.createElement('option')
      o.value = id
      o.textContent = byId[id].name
      o.selected = id === st.previewing
      sel.append(o)
    })
  } else {
    $('#status').textContent = 'Pick devices, then start'
  }
}

// the look can change any time, even while a tab is live
document.querySelectorAll('#look button').forEach((b) =>
  b.addEventListener('click', async () => {
    look = b.dataset.l
    chrome.storage.local.set({ look })
    setLookUI()
    await ask({ cmd: 'look', look })
  }),
)

document.querySelectorAll('#orient button').forEach((b) =>
  b.addEventListener('click', () => {
    orientation = b.dataset.o
    chrome.storage.local.set({ orientation })
    setOrientationUI()
  }),
)

$('#start').addEventListener('click', async () => {
  showError('')
  const order = DEVICES.map((d) => d.id).filter((id) => ids.includes(id))
  if (!order.length) return showError('Tick at least one device.')
  $('#start').disabled = true
  const r = await ask({ cmd: 'start', ids: order, orientation, look })
  $('#start').disabled = false
  if (!r?.ok) return showError(r?.error || 'Could not start on this tab.')
  window.close()
})

$('#preview').addEventListener('change', async (e) => {
  const r = await ask({ cmd: 'preview', id: e.target.value })
  if (!r?.ok) showError(r?.error)
})

$('#capture').addEventListener('click', async () => {
  showError('')
  $('#capture').disabled = true
  $('#capture').textContent = 'Capturing…'
  const r = await ask({ cmd: 'capture' })
  $('#capture').disabled = false
  $('#capture').textContent = 'Capture all ticked devices'
  if (!r?.ok) return showError(r?.error || 'Capture failed.')
  window.close()
})

$('#stop').addEventListener('click', async () => {
  await ask({ cmd: 'stop' })
  refresh()
})

setOrientationUI()
setLookUI()
refresh()
