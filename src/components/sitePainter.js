// Paints a tall, believable website into a canvas. Used on the 3D phone screen.
export function paintDemoSite(width = 600, height = 3200, dark = false) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const g = c.getContext('2d')
  const W = width
  const ink = dark ? '#f5f2eb' : '#261e19'
  const soft = dark ? '#3a302a' : '#e9e1d5'
  const bg = dark ? '#17110e' : '#fbf8f3'
  const accent = dark ? '#e8875a' : '#b4532a'
  g.fillStyle = bg
  g.fillRect(0, 0, W, height)

  const bar = (x, y, w, h, col = soft, r = h / 2) => {
    g.fillStyle = col
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.fill()
  }
  const text = (s, x, y, size, col = ink, weight = 600) => {
    g.fillStyle = col
    g.font = `${weight} ${size}px Inter, system-ui, sans-serif`
    g.fillText(s, x, y)
  }

  // status bar space + nav
  let y = 110
  bar(36, y, 44, 44, accent, 14)
  text('Nova Studio', 96, y + 31, 28)
  bar(W - 84, y + 8, 48, 6, ink, 3)
  bar(W - 84, y + 22, 48, 6, ink, 3)
  bar(W - 84, y + 36, 32, 6, ink, 3)
  y += 110

  // hero
  const hg = g.createLinearGradient(0, y, W, y + 620)
  hg.addColorStop(0, dark ? '#3b2a20' : '#f3c8a8')
  hg.addColorStop(1, dark ? '#1d1511' : '#e9d3bd')
  g.fillStyle = hg
  g.beginPath()
  g.roundRect(28, y, W - 56, 620, 36)
  g.fill()
  bar(64, y + 56, 170, 34, dark ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.65)')
  text('NEW · 2026', 86, y + 80, 18, accent, 700)
  text('Design that', 64, y + 170, 62, ink, 700)
  text('feels alive.', 64, y + 240, 62, ink, 700)
  bar(64, y + 290, 380, 16, dark ? 'rgba(255,255,255,.18)' : 'rgba(38,30,25,.18)')
  bar(64, y + 320, 300, 16, dark ? 'rgba(255,255,255,.18)' : 'rgba(38,30,25,.18)')
  bar(64, y + 380, 200, 64, accent, 18)
  text('Get started', 92, y + 421, 24, '#fff', 600)
  // floating card inside hero
  bar(310, y + 400, 230, 170, dark ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.75)', 24)
  g.fillStyle = accent
  g.beginPath()
  g.arc(350, y + 445, 18, 0, Math.PI * 2)
  g.fill()
  bar(380, y + 436, 120, 14)
  bar(330, y + 490, 190, 12)
  bar(330, y + 514, 150, 12)
  y += 680

  // logos row
  for (let i = 0; i < 4; i++) bar(40 + i * 135, y, 110, 30, soft, 8)
  y += 90

  // section title
  text('What we do', 40, y + 40, 40, ink, 700)
  bar(40, y + 70, 420, 14)
  y += 130
  const icons = ['#e8875a', '#7c9479', '#3f6e8c']
  for (let i = 0; i < 3; i++) {
    bar(36, y, W - 72, 170, dark ? '#211915' : '#ffffff', 28)
    bar(64, y + 34, 64, 64, icons[i], 18)
    bar(150, y + 40, 220, 20, ink)
    bar(150, y + 78, 320, 12)
    bar(150, y + 102, 260, 12)
    y += 196
  }
  y += 30

  // image + quote
  const ig = g.createLinearGradient(0, y, W, y + 380)
  ig.addColorStop(0, '#3f6e8c')
  ig.addColorStop(1, '#8c6d9e')
  g.fillStyle = ig
  g.beginPath()
  g.roundRect(28, y, W - 56, 380, 32)
  g.fill()
  g.fillStyle = 'rgba(255,255,255,.18)'
  g.beginPath()
  g.arc(W - 150, y + 120, 90, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = 'rgba(0,0,0,.18)'
  g.beginPath()
  g.moveTo(28, y + 380)
  g.lineTo(220, y + 180)
  g.lineTo(380, y + 300)
  g.lineTo(470, y + 230)
  g.lineTo(W - 28, y + 330)
  g.lineTo(W - 28, y + 380)
  g.fill()
  y += 420
  text('“They made our site', 40, y + 40, 34, ink, 600)
  text('look world-class.”', 40, y + 86, 34, ink, 600)
  bar(40, y + 120, 56, 56, soft, 28)
  bar(110, y + 132, 160, 14, ink)
  bar(110, y + 156, 110, 12)
  y += 230

  // gallery
  text('Recent work', 40, y + 40, 40, ink, 700)
  y += 80
  const tiles = ['#f2a07b', '#dfe7d6', '#cfe3ee', '#e9d3bd']
  for (let i = 0; i < 4; i++) {
    const x = 36 + (i % 2) * ((W - 88) / 2 + 16)
    const yy = y + Math.floor(i / 2) * 250
    bar(x, yy, (W - 88) / 2, 230, tiles[i], 24)
  }
  y += 540

  // footer
  g.fillStyle = dark ? '#0d0a08' : '#261e19'
  g.fillRect(0, y, W, height - y)
  text('Nova Studio', 40, y + 80, 30, '#f5f2eb', 700)
  bar(40, y + 110, 260, 12, 'rgba(245,242,235,.25)')
  bar(40, y + 134, 200, 12, 'rgba(245,242,235,.25)')
  for (let i = 0; i < 3; i++) bar(40 + i * 60, y + 180, 40, 40, 'rgba(245,242,235,.12)', 12)
  return c
}
