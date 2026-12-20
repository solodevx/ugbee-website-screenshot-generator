import { get, set } from 'idb-keyval'

const KEY = 'ugbee-recent'
const LIFETIME = 2 * 60 * 60 * 1000
const LIMIT = 10

async function readAll() {
  const list = (await get(KEY)) || []
  const now = Date.now()
  const fresh = list.filter((x) => now - x.time < LIFETIME)
  if (fresh.length !== list.length) await set(KEY, fresh)
  return fresh
}

async function thumb(blob) {
  const bmp = await createImageBitmap(blob)
  const s = 320 / Math.max(bmp.width, bmp.height)
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * s)
  c.height = Math.round(bmp.height * s)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return c.toDataURL('image/webp', 0.8)
}

export async function addRecent(name, blob) {
  try {
    const list = await readAll()
    const item = { id: crypto.randomUUID(), name, blob, thumb: await thumb(blob), time: Date.now() }
    await set(KEY, [item, ...list].slice(0, LIMIT))
  } catch {
    // private mode or storage full: history is optional
  }
}

export async function listRecent() {
  try {
    return await readAll()
  } catch {
    return []
  }
}

export async function clearRecent() {
  try {
    await set(KEY, [])
  } catch {
    // ignore
  }
}

export const RECENT_LIFETIME_MIN = LIFETIME / 60000
