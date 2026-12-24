import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import {
  Sun,
  Moon,
  LinkSimple,
  ShieldCheck,
  Sparkle,
  Lightning,
  DeviceMobile,
  Laptop,
  CursorClick,
  ArrowsDownUp,
  DownloadSimple,
  Stack,
  FrameCorners,
  LockSimple,
  PuzzlePiece,
  CaretDown,
  Info,
  Coffee,
  List,
  X,
  ArrowUp,
} from '@phosphor-icons/react'
import { Brand, Mark, Wordmark } from './components/Logo'
import Studio from './components/Studio'
import Signature from './components/Signature'
import Legal from './components/Legal'
import { normaliseUrl } from './lib/url'
import { SUPPORT_URL, FEEDBACK_EMAIL, BUILD } from './lib/config'

const Hero3D = lazy(() => import('./components/Hero3D'))
const D = { weight: 'duotone' }
const NAV = [
  ['studio', 'Studio'],
  ['how', 'How it works'],
  ['extension', 'Extension'],
  ['faq', 'FAQ'],
]

const LEGAL = { '/privacy': 'privacy', '/terms': 'terms' }[location.pathname.replace(/\/+$/, '')] || ''

export default function App() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const [active, setActive] = useState('')
  const [heroUrl, setHeroUrl] = useState('')
  const [heroError, setHeroError] = useState('')
  const [incoming, setIncoming] = useState(null)
  const [toast, setToast] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem('ugbee-theme', theme)
    } catch {
      /* ignore */
    }
  }, [theme])

  useEffect(() => {
    const els = NAV.map(([id]) => document.getElementById(id)).filter(Boolean)
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    const root = document.documentElement
    root.classList.add('theme-switching')
    root.dataset.theme = next
    setTheme(next)
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')))
  }

  const notify = useCallback((msg) => {
    setToast(msg)
    clearTimeout(window.__ugbeeToast)
    window.__ugbeeToast = setTimeout(() => setToast(''), Math.max(3800, String(msg).length * 70))
  }, [])

  const submitHero = (e) => {
    e.preventDefault()
    const r = normaliseUrl(heroUrl)
    if (r.error) return setHeroError(r.error)
    setHeroError('')
    setIncoming({ url: r.url, t: Date.now() })
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <header className={`header ${scrolled ? 'scrolled' : ''}`} id="top">
        <div className="wrap">
          <Brand />
          <nav className="nav" aria-label="Main">
            {NAV.map(([id, label]) => (
              <a key={id} href={`${LEGAL ? '/' : ''}#${id}`} className={active === id ? 'active' : ''}>
                {label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <a
              className="coffee"
              href={SUPPORT_URL || '#'}
              target={SUPPORT_URL ? '_blank' : undefined}
              rel="noopener noreferrer"
              onClick={(e) => {
                if (!SUPPORT_URL) {
                  e.preventDefault()
                  notify('Support page coming soon. Thank you for wanting to help!')
                }
              }}
            >
              <Coffee size={18} weight="duotone" />
              <span>Buy me a coffee</span>
            </a>
            <button className="icon-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
              {theme === 'dark' ? <Sun size={20} {...D} /> : <Moon size={20} {...D} />}
            </button>
            <button className="icon-btn menu-btn" onClick={() => setMenu((m) => !m)} aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu}>
              {menu ? <X size={20} {...D} /> : <List size={20} {...D} />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="mobile-menu glass" aria-label="Menu">
            {NAV.map(([id, label]) => (
              <a key={id} href={`${LEGAL ? '/' : ''}#${id}`} className={active === id ? 'active' : ''} onClick={() => setMenu(false)}>
                {label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {LEGAL ? (
        <Legal page={LEGAL} />
      ) : (
      <main>
          <div className="wrap hero">
            <div>
              <span className="eyebrow">
                <span className="dot" /> Free forever · No sign-up · No watermark
              </span>
              <h1>
                Your website,
                <br />
                on every <em>device</em>.
              </h1>
              <p className="lead">A free website screenshot generator: paste a link, scroll to the part you’re proud of, and download it inside realistic iPhone, Galaxy, Pixel, iPad and MacBook mockups.</p>
              <form onSubmit={submitHero} noValidate>
                <label htmlFor="hero-url" className="sr-only">
                  Website link
                </label>
                <div className="url-field">
                  <span className="lead">
                    <LinkSimple size={20} {...D} />
                  </span>
                  <input
                    id="hero-url"
                    value={heroUrl}
                    onChange={(e) => {
                      setHeroUrl(e.target.value)
                      setHeroError('')
                    }}
                    placeholder="https://yoursite.com"
                    inputMode="url"
                    autoComplete="url"
                  />
                  <button className="btn primary" type="submit">
                    <span>Capture</span>
                  </button>
                </div>
                <p className="field-error" role="alert">
                  {heroError}
                </p>
              </form>
              <div className="cta-row">
                <a className="btn" href="#studio">
                  <DownloadSimple size={18} {...D} /> Upload a screenshot instead
                </a>
              </div>
              <div className="assure">
                <span>
                  <ShieldCheck size={18} {...D} color="var(--duo)" /> Images stay on your device
                </span>
                <span>
                  <Sparkle size={18} {...D} color="var(--duo)" /> Realistic frames
                </span>
                <span>
                  <Lightning size={18} {...D} color="var(--duo)" /> PNG, JPG, WebP
                </span>
              </div>
            </div>
            <div style={{ position: 'relative' }}>
              <Suspense fallback={<div className="hero-stage" />}>
                <Hero3D theme={theme} />
              </Suspense>
              <span className="float-chip glass" style={{ top: '14%', left: '2%' }}>
                <DeviceMobile size={16} {...D} color="var(--duo)" /> iPhone 17 Pro
              </span>
              <span className="float-chip glass hide-sm" style={{ bottom: '18%', right: '0%', animationDelay: '-2s' }}>
                <Laptop size={16} {...D} color="var(--duo)" /> + Galaxy, Pixel, iPad, MacBook
              </span>
              <span className="float-chip glass hide-sm" style={{ top: '46%', right: '4%', animationDelay: '-4s' }}>
                <ArrowsDownUp size={16} {...D} color="var(--duo)" /> Scroll to any section
              </span>
            </div>
          </div>
  
          <section className="studio-section">
            <div className="wrap">
              <div className="section-head">
                <span className="eyebrow">
                  <span className="dot" /> The studio
                </span>
                <h2>Pick the moment. Frame it. Download.</h2>
                <p>Framing and downloads happen in your browser. Nothing you make is stored on a server.</p>
              </div>
              <Studio incomingUrl={incoming} notify={notify} />
            </div>
          </section>
  
          <section id="how">
            <div className="wrap">
              <div className="section-head">
                <span className="eyebrow">
                  <span className="dot" /> How it works
                </span>
                <h2>Made for showing your work.</h2>
                <p>Portfolios, client handovers, case studies, social posts — get the exact shot you want on every screen size.</p>
              </div>
              <div className="cards">
                {[
                  [LinkSimple, '01', 'Paste a link', 'Open any public page at the real width of an iPhone, Galaxy, Pixel, iPad, MacBook or desktop.'],
                  [CursorClick, '02', 'Scroll to your best part', 'The nav, the about section, the footer — scroll inside the device and capture exactly what you see.'],
                  [DownloadSimple, '03', 'Download single or set', 'One device at a time, an Apple or Android set, or everything at once in a ZIP.'],
                  [FrameCorners, '', 'Realistic frames', 'Dynamic Island, punch-hole cameras, notches, real proportions and finishes — not flat outlines.'],
                  [Stack, '', 'Sets in one click', 'MacBook + iPad + iPhone arranged like a product shot, at true relative sizes.'],
                  [LockSimple, '', 'Private by design', 'Screenshots are made and framed on your device. Recent work is kept for 2 hours in your browser, then deleted.'],
                ].map(([I, num, title, body]) => (
                  <div className="card glass" key={title}>
                    <div className="ico">
                      <I size={26} {...D} />
                    </div>
                    {num && <span className="num">STEP {num}</span>}
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
  
          <section id="extension">
            <div className="wrap">
              <div className="band">
                <div style={{ position: 'relative' }}>
                  <span className="eyebrow">
                    <PuzzlePiece size={14} {...D} /> Browser extension
                  </span>
                  <h2>Pixel-perfect captures of any site.</h2>
                  <p>Some sites refuse to load inside other pages. The free ugbeé extension works on every site — even ones behind your login — and shows them exactly as a real phone would, at full sharpness.</p>
                  <a className="btn primary" href="https://github.com/" onClick={(e) => e.preventDefault()} aria-disabled="true">
                    <PuzzlePiece size={18} {...D} /> Chrome Web Store — coming soon
                  </a>
                </div>
                <ol>
                  {[
                    ['Open any website', 'and click the ugbeé icon in your toolbar.'],
                    ['Pick your devices', '— the tab turns into a real iPhone, Galaxy or iPad screen.'],
                    ['Scroll to your favourite part', 'then press Capture. Every device is captured at the same section.'],
                    ['Your shots open here', 'ready to frame, style and download.'],
                  ].map(([b, t], i) => (
                    <li key={b}>
                      <span className="n">{i + 1}</span>
                      <span>
                        <b>{b}</b> {t}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>
  
          <section id="faq">
            <div className="wrap">
              <div className="section-head">
                <span className="eyebrow">
                  <span className="dot" /> FAQ
                </span>
                <h2>Questions, answered.</h2>
              </div>
              <div className="faq">
                {[
                  ['Is it really free?', 'Yes. No account, no trial, no watermark, no limit on downloads. Live preview and uploads are unlimited. Cloud captures are 5 websites a day per person — every device and look for those websites is free — so the service can reach everyone.'],
                  ['Do you keep my screenshots?', 'No. Framing and downloads happen inside your browser, and uploads never leave your device. A cloud capture is taken on our server and sent straight back to you — it isn’t saved. Your last 10 downloads stay in your own browser for 2 hours, then they’re deleted.'],
                  ['Why do some sites use a cloud capture?', 'Many websites (Google, eBay, banks) don’t allow being shown inside other pages. When that happens, ugbeé captures the page in a real browser in the cloud instead, and you drag inside the screen to pick the part you want.'],
                  ['Which devices are included?', 'iPhone 17 Pro, 17 Pro Max and Air, Galaxy S26 and S26 Ultra, Pixel 10 Pro, OnePlus 15, iPad Air and Pro, Galaxy Tab, MacBook Air and Pro, plus the most common Windows laptop and desktop screen sizes.'],
                  ['Does it work on my phone?', 'Yes. Paste a link and ugbeé captures it in the cloud, or upload a screenshot. Live preview capture needs Chrome, Edge or Firefox on a computer.'],
                ].map(([q, a]) => (
                  <details className="glass" key={q}>
                    <summary>
                      {q} <CaretDown size={18} {...D} />
                    </summary>
                    <p>{a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        </main>
      )}

      <footer className="footer">
        <div className="wrap">
          <div className="footer-grid">
            <div>
              <span className="footer-brand">
                <Mark size={30} />
                <Wordmark height={17} />
              </span>
              <p>Free website screenshots in realistic device frames. No sign-up, no watermark.</p>
            </div>
            <div>
              <h4>Product</h4>
              <a href="/#studio">Studio</a>
              <a href="/#how">How it works</a>
              <a href="/#extension">Extension</a>
              <a href="/#faq">FAQ</a>
            </div>
            <div>
              <h4>About</h4>
              <a href="/privacy">Privacy policy</a>
              <a href="/terms">Terms of use</a>
              <a href={`mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent('ugbeé feedback')}`}>Send feedback</a>
              {SUPPORT_URL && (
                <a href={SUPPORT_URL} target="_blank" rel="noreferrer">
                  Support ugbeé
                </a>
              )}
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} ugbeé. Free forever. <span className="build-tag">Build {BUILD}</span>
            </span>
            <button className="to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <ArrowUp size={16} {...D} /> Back to top
            </button>
          </div>
        </div>
        <Signature />
      </footer>

      {toast && (
        <div className="toast glass" role="status" aria-live="polite">
          <Info size={18} {...D} color="var(--duo)" /> {toast}
        </div>
      )}
    </>
  )
}
