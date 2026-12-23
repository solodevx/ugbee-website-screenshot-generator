// Quick check that the capture browser works: open /api/health in any browser.
// It starts the browser, renders a tiny built-in page in light and dark, and reports what happened.
// It never visits other websites.
import { getBrowser, localBrowserPath, onServer } from './_lib/browser.js'

const PAGE = 'data:text/html,' + encodeURIComponent('<style>@media (prefers-color-scheme: dark){body{background:#000}}</style><body>ok</body>')

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, s-maxage=60')
  const out = { ok: false, where: onServer() ? 'vercel' : 'your computer', node: process.version, platform: process.platform }
  const t0 = Date.now()
  try {
    if (!onServer()) out.browserPath = localBrowserPath()
    const browser = await getBrowser()
    out.browser = await browser.version()
    out.startMs = Date.now() - t0
    const ctx = await browser.createBrowserContext()
    try {
      const page = await ctx.newPage()
      await page.goto(PAGE)
      await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }])
      out.darkWorks = await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches)
      await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }])
      out.lightWorks = !(await page.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches))
      const shot = await page.screenshot({ type: 'jpeg', quality: 50 })
      out.screenshotBytes = shot.length
      out.ok = out.darkWorks && out.lightWorks && shot.length > 0
    } finally {
      await ctx.close().catch(() => {})
    }
  } catch (e) {
    out.error = String(e?.message || e).slice(0, 300)
  }
  out.totalMs = Date.now() - t0
  res.status(out.ok ? 200 : 500).json(out)
}
