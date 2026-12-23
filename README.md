# ugbeé

Free website screenshots inside realistic device frames. No sign-up, no watermark, no server costs.

## What's in this folder

| Folder / file | What it is |
| --- | --- |
| `src/` | The website's code |
| `public/` | Files served as they are (favicon) |
| `index.html`, `package.json`, `vite.config.js` | Website setup files |
| `extension/` | The Chrome extension. Separate from the website; the website ignores it |
| `brand/` | Logo files (PNG + SVG) |
| `api/capture.js` | ugbeé's own cloud capture: a real Chromium on Vercel photographs the page as the chosen device. Free Hobby allowance, shared by all visitors. Microlink is used only as a backup. Runs only on Vercel |
| `api/health.js` | Open `/api/health` to check the capture browser starts and light/dark work. Shows `"ok": true` when all is well |
| `api/_lib/browser.js` | Starts the capture browser: Chromium on Vercel, your own Chrome or Edge on your computer |
| `api/_lib/guard.js` | Safety checks so the capture browser can never reach private servers |
| `vercel.json` | Gives the capture function up to 60 seconds and includes the Chromium files |
| `api/frame-check.js` | Tiny free Vercel function that checks whether a site allows previews. Runs only on Vercel, not with `npm run dev` |

## Run it on your computer

Open this folder in VS Code, open the terminal (Ctrl + `), then:

```
npm install
```
Downloads the libraries the site needs. First time only.

```
npm run dev
```
Starts the site at http://localhost:5173

## Put it online (free, Vercel)

1. Push this folder to a new GitHub repo.
2. On vercel.com: Add New → Project → pick the repo → Deploy. Nothing to change; Vercel detects it.

## Try the extension in Chrome

1. Open `chrome://extensions` and turn on Developer mode.
2. Load unpacked → choose the `extension` folder.
3. Click the ugbeé icon → Settings → site address `http://localhost:5173` while testing.

## Where things live

| What | File |
| --- | --- |
| Device list | `src/lib/devices.js` (copy changes to `extension/devices.js`) |
| Frame drawings | `src/lib/frames.js` |
| Export, sets, ZIP | `src/lib/render.js` |
| Recent downloads | `src/lib/history.js` |
| Live tab capture | `src/lib/tabCapture.js` |
| Studio screen | `src/components/Studio.jsx` |
| 3D hero phone | `src/components/Hero3D.jsx` |
| Colours, glass, dark mode | `src/styles.css` |
| Support (coffee) link | `src/lib/config.js` |
| Screenshot → device detection | `src/lib/detect.js` |
