import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

// Runs the files in /api during `npm run dev`, the same way Vercel runs them online.
// Cloud capture then uses the Chrome (or Edge) already installed on your computer.
function localApi() {
  return {
    name: 'ugbee-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const u = new URL(req.url, 'http://localhost')
        const m = u.pathname.match(/^\/api\/([\w-]+)(\.js)?$/)
        if (!m) return next()
        const file = path.resolve('api', m[1] + '.js')
        const send = (code, body, type = 'application/json') => {
          res.statusCode = code
          if (!res.getHeader('content-type')) res.setHeader('content-type', type)
          res.end(body)
        }
        if (!fs.existsSync(file)) return send(404, JSON.stringify({ error: 'not found' }))
        try {
          const mod = await import(pathToFileURL(file).href + '?t=' + fs.statSync(file).mtimeMs)
          const vres = {
            setHeader: (k, v) => res.setHeader(k, v),
            status(c) { res.statusCode = c; return this },
            json(b) { send(res.statusCode || 200, JSON.stringify(b)) },
            send(b) { res.end(b) },
          }
          await mod.default({ query: Object.fromEntries(u.searchParams), headers: req.headers, method: req.method }, vres)
        } catch (e) {
          console.error('[api]', m[1], e?.message)
          if (!res.headersSent) send(500, JSON.stringify({ error: 'local api failed', detail: String(e?.message || e) }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localApi()],
})
