// Starts (and reuses) the capture browser.
// On Vercel: the Chromium from @sparticuz/chromium. On your own computer: the Chrome or Edge you already have.
import puppeteer from 'puppeteer-core'
import chromium from '@sparticuz/chromium'
import fs from 'node:fs'

export const onServer = () => !!(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME)

// On your own computer we use the Chrome or Edge you already have.
export function localBrowserPath() {
  const pf = process.env.PROGRAMFILES || 'C:\\Program Files'
  const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)'
  const appData = process.env.LOCALAPPDATA || ''
  const list = [
    process.env.CHROME_PATH,
    `${pf}\\Google\\Chrome\\Application\\chrome.exe`,
    `${pf86}\\Google\\Chrome\\Application\\chrome.exe`,
    appData && `${appData}\\Google\\Chrome\\Application\\chrome.exe`,
    `${pf86}\\Microsoft\\Edge\\Application\\msedge.exe`,
    `${pf}\\Microsoft\\Edge\\Application\\msedge.exe`,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean)
  const found = list.find((p) => fs.existsSync(p))
  if (!found) throw new Error('No Chrome or Edge found on this computer. Set CHROME_PATH to its chrome.exe.')
  return found
}

let browserPromise = null
export async function getBrowser() {
  if (browserPromise) {
    const b = await browserPromise.catch(() => null)
    if (b?.connected) return b
  }
  const local = !onServer()
  browserPromise = local
    ? puppeteer.launch({ executablePath: localBrowserPath(), headless: true, args: ['--no-sandbox', '--hide-scrollbars'] })
    : puppeteer.launch({
        args: await puppeteer.defaultArgs({ args: [...chromium.args, '--hide-scrollbars'], headless: 'shell' }),
        executablePath: await chromium.executablePath(),
        headless: 'shell',
      })
  return browserPromise
}

