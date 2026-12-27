# ugbeé: free website screenshot generator

[![Live site](https://img.shields.io/badge/live-ugbee.vercel.app-b4532a?style=flat-square&logo=vercel&logoColor=white)](https://ugbee.vercel.app)
[![Status](https://img.shields.io/badge/status-live-22b55e?style=flat-square)](https://ugbee.vercel.app/api/health)
[![Price](https://img.shields.io/badge/price-free%20forever-22b55e?style=flat-square)](https://ugbee.vercel.app)
[![No sign-up](https://img.shields.io/badge/no%20sign--up-no%20watermark-261e19?style=flat-square)](https://ugbee.vercel.app)
[![Last commit](https://img.shields.io/github/last-commit/solodevx/ugbee-website-screenshot-generator?style=flat-square&color=b4532a)](https://github.com/solodevx/ugbee-website-screenshot-generator/commits/main)
<br>
[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Three.js](https://img.shields.io/badge/Three.js-3D%20hero-000000?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org)
[![Puppeteer](https://img.shields.io/badge/Puppeteer-cloud%20capture-40b5a4?style=flat-square&logo=puppeteer&logoColor=white)](https://pptr.dev)
[![Vercel](https://img.shields.io/badge/Vercel-functions-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com)
[![Extension](https://img.shields.io/badge/extension-Manifest%20V3-4285f4?style=flat-square&logo=googlechrome&logoColor=white)](#browser-extension)
[![Support](https://img.shields.io/badge/support-buy%20me%20a%20coffee-e8875a?style=flat-square&logo=buymeacoffee&logoColor=white)](https://selar.com/showlove/solodevx)

**Try it: [ugbee.vercel.app](https://ugbee.vercel.app)**

Paste a link, scroll to the part you're proud of, and download it inside realistic iPhone, Galaxy, Pixel, iPad and MacBook mockups. Free forever, no sign-up, no watermark.

![ugbeé: website screenshots in real device frames](public/og.jpg)

*ugbeé* means "mirror" in Delta Igbo.

## Contents

- [Features](#features)
- [Free limits](#free-limits)
- [Privacy](#privacy)
- [For developers](#for-developers)
  - [Tech stack](#tech-stack)
  - [Requirements](#requirements)
  - [Run it on your computer](#run-it-on-your-computer)
  - [Scripts](#scripts)
  - [How a capture works](#how-a-capture-works)
  - [API](#api)
  - [Environment variables](#environment-variables)
  - [Security](#security)
  - [Deploy (free, Vercel)](#deploy-free-vercel)
  - [Browser extension](#browser-extension)
  - [Project structure](#project-structure)
  - [Browser support](#browser-support)
  - [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Feedback and support](#feedback-and-support)
- [Licence](#licence)

## Features

- **Capture from a link:** live preview when a site allows it, or a full-page cloud capture when it doesn't, in the site's light or dark mode
- **One Capture button:** tries live preview, then ugbeé's own cloud, then a backup cloud, with a status bar showing each step
- **19 real devices:** iPhone 17 Pro, Pro Max and Air, Galaxy S26 and S26 Ultra, Pixel 10 Pro, OnePlus 15, iPads, Galaxy Tab, MacBooks, and common laptop and desktop sizes, in their official colours
- **Portrait and landscape**, with Dynamic Island, punch-hole cameras, notches and real proportions
- **Device sets:** Apple, Android or mixed, arranged like a product shot at true relative sizes
- **Styling:** gradient, solid, image or no background, padding, shadow, corners, reflection
- **Downloads:** PNG, JPG or WebP at the device's real sharpness, single images, sets, or a ZIP of everything
- **Upload your own screenshot:** ugbeé picks the matching device from the image size
- **Recent:** your last 10 downloads, kept in your browser for 2 hours
- **Browser extension** (coming to the stores): captures any page, even behind a login, as each device

## Free limits

| What | Limit |
| --- | --- |
| Live preview | Unlimited |
| Uploads | Unlimited |
| Downloads | Unlimited |
| Cloud captures | 5 websites a day per person. Every device and light/dark look for those websites is free |

## Privacy

Framing and downloads happen in your browser. Uploads never leave your device, and cloud captures are sent straight back to you, not stored. No account, no tracking cookies. [Privacy policy](https://ugbee.vercel.app/privacy) · [Terms](https://ugbee.vercel.app/terms)

---

## For developers

### Tech stack

| Part | Tools |
| --- | --- |
| Website | React 19, Vite 8, plain CSS (variables, glass, light/dark) |
| 3D hero | Three.js, with still-image fallback when WebGL can't draw |
| Icons and font | Phosphor (duotone), Inter |
| Export | Canvas 2D, `createImageBitmap`, JSZip |
| Storage in the browser | idb-keyval (IndexedDB) for recent downloads, localStorage for settings and the daily counter |
| Cloud capture | Vercel serverless functions, puppeteer-core, @sparticuz/chromium |
| Backup capture | Microlink API |
| Extension | Chrome Manifest V3, Chrome DevTools Protocol (`debugger`) |
| Linting | oxlint |

### Requirements

- **Node.js 20.19 or newer** (22 recommended), with npm
- **Chrome or Edge** installed, for cloud capture on your own computer (or set `CHROME_PATH`)
- Git

### Run it on your computer

```
git clone https://github.com/solodevx/ugbee-website-screenshot-generator.git
cd ugbee-website-screenshot-generator
npm install
npm run dev
```

Opens at http://localhost:5173. The `/api` functions run inside `npm run dev` too, and cloud capture uses the Chrome or Edge on your computer, with no daily limit. Check it at http://localhost:5173/api/health.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site and the `/api` functions on localhost |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the built `dist/` to check it |
| `npm run lint` | Checks the code with oxlint |

### How a capture works

1. **Live preview:** `/api/frame-check` asks whether the site allows being shown in a frame. If it does, the site opens inside the device at its real width, and **Capture this view** grabs exactly what's on screen.
2. **ugbeé cloud:** if not, `/api/capture` opens the page in a real Chromium as that device (width, pixel ratio, phone browser identity, light or dark), hides cookie banners, loads lazy images and returns a full-page JPEG.
3. **Backup cloud:** if our cloud fails, Microlink takes the shot instead.
4. The result is saved per website, device, orientation and look, so switching devices or looks reuses it without spending the daily limit.
5. Framing, styling and export all happen in the browser.

### API

All endpoints are `GET`.

| Endpoint | Query | Returns |
| --- | --- | --- |
| `/api/capture` | `url`, `w`, `h`, `dpr`, `mobile`, `ua`, `full`, `scheme` (`light` or `dark`) | JPEG image. `400` bad address, `403` private address, `429` daily limit, `502` the site refused, `413` too big |
| `/api/frame-check` | `url` | `{ embeddable, reason }` |
| `/api/health` | none | `{ ok, where, browser, times }`, checks the browser starts and light/dark work |

The site sends an anonymous visitor id in the `x-ugbee-id` header so the daily limit counts per person.

### Environment variables

None are needed to run or deploy. Optional:

| Name | Use |
| --- | --- |
| `CHROME_PATH` | Path to Chrome or Edge on your computer, if it isn't found by itself |
| `UGBEE_ALLOW_PRIVATE=1` | Lets local tests capture localhost or private addresses. Ignored on Vercel |

### Security

- **SSRF guard** (`api/_lib/guard.js`): only public `http`/`https` addresses; every request the capture browser makes is checked, including redirects
- **Limits on the server:** 5 websites, 80 pictures per person and 400 per network a day
- **Headers** (`vercel.json`): strict Content Security Policy, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy, COOP, HSTS
- **Extension:** only talks to `ugbee.vercel.app` and localhost, no tab reading, nothing sent anywhere else

Found a problem? Email [chukwunnoso.isu@gmail.com](mailto:chukwunnoso.isu@gmail.com?subject=ugbe%C3%A9%20security) instead of opening a public issue.

### Deploy (free, Vercel)

1. Push to GitHub.
2. On vercel.com: **Add New → Project →** pick the repo **→ Deploy**. Leave the settings as they are (Vite is detected).
3. Every push to `main` updates the live site. Check `/api/health` after a deploy.

Runs on the free Hobby plan. `vercel.json` gives the capture function 60 seconds and bundles Chromium with it.

### Browser extension

The extension lives in `extension/`, separate from the website.

1. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
2. **Load unpacked**, then choose the `extension` folder.
3. Open any website, click the ugbeé icon, pick devices and a website look, and press **Start on this tab**.
4. Scroll to the part you want and press **Capture** (or **Alt+Shift+S**). The shots open in the ugbeé studio.

Permissions: `debugger` (device emulation and capture), `activeTab`, `storage`, `unlimitedStorage`.

### Project structure

| Folder / file | What it is |
| --- | --- |
| `src/` | The website's code |
| `public/` | Files served as they are (icons, share image, sitemap, robots.txt, Google verification file: keep it) |
| `api/capture.js` | ugbeé's own cloud capture |
| `api/health.js` | `/api/health` |
| `api/frame-check.js` | Checks whether a site allows live preview |
| `api/_lib/` | Starting the capture browser, and the safety checks |
| `vercel.json` | Function settings, page addresses and security headers |
| `vite.config.js` | Vite settings, plus the plugin that runs `/api` during `npm run dev` |
| `extension/` | The browser extension |
| `brand/` | Logo files |

| To change | Edit |
| --- | --- |
| Device list | `src/lib/devices.js` (copy changes to `extension/devices.js`) |
| Frame drawings | `src/lib/frames.js` |
| Export, sets, ZIP | `src/lib/render.js` |
| Cloud capture and daily limit | `src/lib/cloud.js`, `src/lib/quota.js` |
| Studio screen | `src/components/Studio.jsx` |
| 3D hero | `src/components/Hero3D.jsx` |
| Privacy and Terms | `src/components/Legal.jsx` |
| Colours, glass, dark mode | `src/styles.css` |
| Support link, feedback email, build number | `src/lib/config.js` |

### Browser support

Tested in Chrome, Edge, Brave and Firefox on Windows, and on phone. Live preview capture needs a computer browser; on phones, cloud capture and uploads work.

### Troubleshooting

| Problem | Fix |
| --- | --- |
| `/api/health` fails on your computer | Install Chrome or Edge, or set `CHROME_PATH` |
| Downloads come out empty | Some graphics drivers block canvas reading. Use Chrome, Edge or Brave |
| 3D hero shows a still picture | WebGL isn't available on that computer. Everything else works |
| Changes don't show after `git pull` | Run `npm install` again, then restart `npm run dev` |

## Roadmap

- [x] Website, cloud capture, sets, ZIP, light/dark look
- [x] SEO, security headers, privacy and terms pages
- [x] Browser extension 1.0
- [ ] Edge Add-ons and Chrome Web Store listings
- [ ] Switch the code to TypeScript
- [ ] More free tools in the same family (image converter next)

## Feedback and support

- Feedback or a bug: [send an email](mailto:chukwunnoso.isu@gmail.com?subject=ugbe%C3%A9%20feedback) or open an issue
- Like it? [Buy me a coffee](https://selar.com/showlove/solodevx)

Built by [solo.devx](https://solodevx.vercel.app).

## Licence

No open-source licence has been chosen yet, so all rights are reserved. You're welcome to use the live site for free.
