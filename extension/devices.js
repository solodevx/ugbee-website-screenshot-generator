// Same catalogue as the website (web/src/lib/devices.js). Keep the ids in sync.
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
