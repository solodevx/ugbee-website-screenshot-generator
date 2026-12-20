// Viewport = CSS pixels in portrait. dpr = device pixel ratio. bodyCm = real body width, used to size devices against each other in sets.
export const DEVICES = [
  { id: 'iphone-17-pro-max', name: 'iPhone 17 Pro Max', brand: 'Apple', type: 'phone', frame: 'iphone', w: 440, h: 956, dpr: 3, bodyCm: 7.8 },
  { id: 'iphone-17-pro', name: 'iPhone 17 Pro', brand: 'Apple', type: 'phone', frame: 'iphone', w: 402, h: 874, dpr: 3, bodyCm: 7.2 },
  { id: 'iphone-air', name: 'iPhone Air', brand: 'Apple', type: 'phone', frame: 'iphone', w: 420, h: 912, dpr: 3, bodyCm: 7.5 },
  { id: 'galaxy-s26-ultra', name: 'Galaxy S26 Ultra', brand: 'Samsung', type: 'phone', frame: 'galaxy', w: 412, h: 891, dpr: 3.5, bodyCm: 7.8 },
  { id: 'galaxy-s26', name: 'Galaxy S26', brand: 'Samsung', type: 'phone', frame: 'galaxy-round', w: 360, h: 780, dpr: 3, bodyCm: 7.2 },
  { id: 'pixel-10-pro', name: 'Pixel 10 Pro', brand: 'Google', type: 'phone', frame: 'pixel', w: 410, h: 914, dpr: 3, bodyCm: 7.2 },
  { id: 'oneplus-15', name: 'OnePlus 15', brand: 'OnePlus', type: 'phone', frame: 'oneplus', w: 424, h: 924, dpr: 3, bodyCm: 7.6 },
  { id: 'ipad-air-11', name: 'iPad Air 11"', brand: 'Apple', type: 'tablet', frame: 'ipad', w: 820, h: 1180, dpr: 2, bodyCm: 17.9 },
  { id: 'ipad-pro-13', name: 'iPad Pro 13"', brand: 'Apple', type: 'tablet', frame: 'ipad', w: 1032, h: 1376, dpr: 2, bodyCm: 21.5 },
  { id: 'galaxy-tab-11', name: 'Galaxy Tab 11"', brand: 'Samsung', type: 'tablet', frame: 'android-tab', w: 800, h: 1280, dpr: 2, bodyCm: 16.6 },
  { id: 'macbook-air-13', name: 'MacBook Air 13"', brand: 'Apple', type: 'laptop', frame: 'macbook', w: 1470, h: 956, dpr: 2, bodyCm: 30.4 },
  { id: 'macbook-pro-14', name: 'MacBook Pro 14"', brand: 'Apple', type: 'laptop', frame: 'macbook', w: 1512, h: 982, dpr: 2, bodyCm: 31.3 },
  { id: 'macbook-pro-16', name: 'MacBook Pro 16"', brand: 'Apple', type: 'laptop', frame: 'macbook', w: 1728, h: 1117, dpr: 2, bodyCm: 35.6 },
  { id: 'laptop-1366', name: 'Laptop 1366×768', brand: 'Windows', type: 'laptop', frame: 'windows', w: 1366, h: 768, dpr: 1, bodyCm: 34 },
  { id: 'laptop-1536', name: 'Laptop 1536×864', brand: 'Windows', type: 'laptop', frame: 'windows', w: 1536, h: 864, dpr: 1.25, bodyCm: 36 },
  { id: 'laptop-1920', name: 'Laptop 1920×1080', brand: 'Windows', type: 'laptop', frame: 'windows', w: 1920, h: 1080, dpr: 1, bodyCm: 36 },
  { id: 'desktop-1440', name: 'Desktop 1440×900', brand: 'Desktop', type: 'desktop', frame: 'monitor', w: 1440, h: 900, dpr: 1, bodyCm: 47 },
  { id: 'desktop-1920', name: 'Desktop 1920×1080', brand: 'Desktop', type: 'desktop', frame: 'monitor', w: 1920, h: 1080, dpr: 1, bodyCm: 54 },
  { id: 'desktop-2560', name: 'Desktop 2560×1440', brand: 'Desktop', type: 'desktop', frame: 'monitor', w: 2560, h: 1440, dpr: 1, bodyCm: 61 },
]

export const byId = Object.fromEntries(DEVICES.map((d) => [d.id, d]))

export const GROUPS = [
  { label: 'Phones', types: ['phone'] },
  { label: 'Tablets', types: ['tablet'] },
  { label: 'Laptops', types: ['laptop'] },
  { label: 'Desktops', types: ['desktop'] },
]

export const SETS = [
  { id: 'apple', name: 'Apple set', devices: ['macbook-air-13', 'ipad-air-11', 'iphone-17-pro'] },
  { id: 'android', name: 'Android set', devices: ['laptop-1536', 'galaxy-tab-11', 'galaxy-s26-ultra', 'pixel-10-pro'] },
  { id: 'mix', name: 'Mixed set', devices: ['macbook-pro-14', 'galaxy-s26-ultra', 'iphone-17-pro'] },
  { id: 'phones', name: 'Phone trio', devices: ['iphone-17-pro', 'galaxy-s26-ultra', 'pixel-10-pro'] },
]

// Official colours per device family. Only the frame edge shows from the front, so each colour is the metal/edge tone.
const C = (id, name, base) => ({ id, name, base })
export const FINISH_SETS = {
  'iphone-pro': [C('orange', 'Cosmic Orange', '#d9692e'), C('deep-blue', 'Deep Blue', '#34415e'), C('silver', 'Silver', '#d7d7d9')],
  'iphone-air': [C('space-black', 'Space Black', '#2c2c2e'), C('cloud-white', 'Cloud White', '#ecebe6'), C('light-gold', 'Light Gold', '#e2cfa8'), C('sky-blue', 'Sky Blue', '#bcd2e6')],
  galaxy: [C('black', 'Black', '#2b2b2e'), C('white', 'White', '#d9dadd'), C('sky-blue', 'Sky Blue', '#8fb3d6'), C('cobalt-violet', 'Cobalt Violet', '#5a4a8c'), C('silver-shadow', 'Silver Shadow', '#b6b8bc'), C('pink-gold', 'Pink Gold', '#dcb7a4')],
  pixel: [C('obsidian', 'Obsidian', '#2f3133'), C('porcelain', 'Porcelain', '#e4dfd5'), C('moonstone', 'Moonstone', '#78838f'), C('jade', 'Jade', '#c9b27a')],
  oneplus: [C('infinite-black', 'Infinite Black', '#242426'), C('sand-storm', 'Sand Storm', '#c6b394'), C('ultra-violet', 'Ultra Violet', '#6a5a88')],
  'ipad-air': [C('space-gray', 'Space Gray', '#5d5e62'), C('blue', 'Blue', '#9fb4ca'), C('purple', 'Purple', '#b5aacd'), C('starlight', 'Starlight', '#e1d9c9')],
  'ipad-pro': [C('space-black', 'Space Black', '#2e2e30'), C('silver', 'Silver', '#d9d9db')],
  'galaxy-tab': [C('gray', 'Gray', '#4b4d52'), C('silver', 'Silver', '#cdced1')],
  'macbook-air': [C('sky-blue', 'Sky Blue', '#c2d1df'), C('silver', 'Silver', '#d9dadc'), C('starlight', 'Starlight', '#e2dacb'), C('midnight', 'Midnight', '#2f3441')],
  'macbook-pro': [C('space-black', 'Space Black', '#2b2b2d'), C('silver', 'Silver', '#d9dadc')],
  windows: [C('black', 'Black', '#2a2a2c'), C('silver', 'Silver', '#cfd0d3'), C('graphite', 'Graphite', '#4a4b50')],
  monitor: [C('black', 'Black', '#232325'), C('silver', 'Silver', '#d4d5d8'), C('white', 'White', '#ecece9')],
}

const FAMILY = {
  'iphone-17-pro-max': 'iphone-pro', 'iphone-17-pro': 'iphone-pro', 'iphone-air': 'iphone-air',
  'galaxy-s26-ultra': 'galaxy', 'galaxy-s26': 'galaxy', 'pixel-10-pro': 'pixel', 'oneplus-15': 'oneplus',
  'ipad-air-11': 'ipad-air', 'ipad-pro-13': 'ipad-pro', 'galaxy-tab-11': 'galaxy-tab',
  'macbook-air-13': 'macbook-air', 'macbook-pro-14': 'macbook-pro', 'macbook-pro-16': 'macbook-pro',
}

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function mix(h, target, t) {
  const [r, g, b] = hexToRgb(h)
  const m = (c) => Math.round(c + (target - c) * t)
  return '#' + [m(r), m(g), m(b)].map((v) => v.toString(16).padStart(2, '0')).join('')
}

export function finishesFor(device) {
  const key = FAMILY[device.id] || (device.frame === 'monitor' ? 'monitor' : device.type === 'laptop' ? 'windows' : 'galaxy')
  return FINISH_SETS[key].map((f) => ({ ...f, a: f.base, b: mix(f.base, 0, 0.42), edge: mix(f.base, 255, 0.45) }))
}

export function viewportOf(device, orientation) {
  const land = orientation === 'landscape' && (device.type === 'phone' || device.type === 'tablet')
  return land ? { w: device.h, h: device.w } : { w: device.w, h: device.h }
}
