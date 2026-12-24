import { useEffect } from 'react'
import { FEEDBACK_EMAIL } from '../lib/config'

const UPDATED = '21 December 2026'
const mail = <a href={`mailto:${FEEDBACK_EMAIL}`}>{FEEDBACK_EMAIL}</a>

function Privacy() {
  return (
    <>
      <h1>Privacy policy</h1>
      <p className="legal-date">Last updated {UPDATED}</p>
      <p className="legal-lead">
        ugbeé is a free tool for putting website screenshots into device frames. It needs no account, sets no cookies and shows no ads. This page explains exactly what
        happens to your data.
      </p>

      <h2>The short version</h2>
      <ul>
        <li>We don’t ask for your name, email or any account details.</li>
        <li>Screenshots you upload never leave your device.</li>
        <li>Cloud captures are made on our server and sent straight back to you. We don’t keep them.</li>
        <li>We don’t sell, share or rent data to anyone, and we don’t use tracking or advertising tools.</li>
      </ul>

      <h2>What stays on your device</h2>
      <p>ugbeé saves a few things in your own browser so it works better. They never reach us, and clearing your browser’s site data removes all of them:</p>
      <ul>
        <li>
          <b>Your settings</b> — chosen devices, style, format and theme.
        </li>
        <li>
          <b>Recent downloads</b> — your last 10 images, deleted automatically after 2 hours.
        </li>
        <li>
          <b>Daily capture count</b> — a random ID and the times of your cloud captures, used only for the free daily limit. The ID isn’t linked to you in any way.
        </li>
      </ul>

      <h2>When you paste a link</h2>
      <p>
        <b>Live preview.</b> If the website allows it, it loads directly in your browser from that website, the same as visiting it. To find out whether it allows this, our
        server makes one quick request to the website and reads only its response headers.
      </p>
      <p>
        <b>Cloud capture.</b> If the website doesn’t allow live preview, the link, the device size and the light or dark choice are sent to our server. A browser on our
        server opens the page, takes the screenshot and sends the image back to you. The image isn’t saved. Our hosting provider’s network may keep a copy of a public
        page’s image for up to 6 hours so the same request loads faster; nobody can find it without the exact same link and settings.
      </p>
      <p>
        To keep the service free and fair, our server also sees your IP address and the random ID above. They’re used only to count captures, held in the server’s memory
        for up to 24 hours, and never written to a database.
      </p>
      <p>
        <b>Backup cloud.</b> If our server can’t capture a page, the link and device size may be sent to{' '}
        <a href="https://microlink.io/privacy" target="_blank" rel="noreferrer">
          Microlink
        </a>
        , a screenshot service, which returns the image to your browser.
      </p>
      <p>Please don’t capture pages with personal or private information in their address.</p>

      <h2>The ugbeé browser extension</h2>
      <p>
        The extension shows the tab you choose as a phone, tablet or laptop and takes screenshots of it, using your browser’s built-in device tools. It only works on
        a tab when you press Start or the shortcut.
      </p>
      <ul>
        <li>Screenshots stay in your browser. They are handed straight to the ugbeé page on your device and are never sent to us or anyone else.</li>
        <li>It saves only your chosen devices, orientation and look, so they’re ready next time.</li>
        <li>It doesn’t read your browsing history, collect personal information or track you, and it runs on the ugbeé site only to hand over your screenshots.</li>
      </ul>

      <h2>Hosting</h2>
      <p>
        ugbeé is hosted on{' '}
        <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noreferrer">
          Vercel
        </a>
        . Like any web host, Vercel keeps short-lived technical logs (such as IP address, time and the page requested) to run and protect the service.
      </p>

      <h2>Support link</h2>
      <p>The “Buy me a coffee” button takes you to Selar. Anything you do there is covered by Selar’s own privacy policy.</p>

      <h2>Children</h2>
      <p>ugbeé is not directed at children under 13, and we don’t knowingly collect anything from them.</p>

      <h2>Changes</h2>
      <p>If this policy changes, we’ll update this page and the date at the top.</p>

      <h2>Contact</h2>
      <p>Questions or requests about your data: {mail}</p>
    </>
  )
}

function Terms() {
  return (
    <>
      <h1>Terms of use</h1>
      <p className="legal-date">Last updated {UPDATED}</p>
      <p className="legal-lead">By using ugbeé you agree to these terms. They’re short, and written to be read.</p>

      <h2>1. The service</h2>
      <p>
        ugbeé lets you capture websites and place screenshots into device frames. It’s free, needs no account and adds no watermark. Live preview and uploads are
        unlimited. Cloud captures are limited to 5 per person every 24 hours; this limit may change to keep the service free for everyone.
      </p>

      <h2>2. Your screenshots</h2>
      <p>
        The images you make are yours to use. ugbeé claims no rights over them. You are responsible for what you capture and how you use it: only capture pages that are
        public or that you have the right to use, and respect the copyright, trademarks and privacy of the websites and people shown.
      </p>

      <h2>3. Fair use</h2>
      <p>Please don’t:</p>
      <ul>
        <li>send automated or bulk requests, or try to get around the daily limit;</li>
        <li>use ugbeé to reach private networks, or to attack, overload or scrape other websites;</li>
        <li>capture or share illegal content, or use ugbeé to mislead people, for example with fake pages or fake records.</li>
      </ul>
      <p>We may block access that breaks these rules.</p>

      <h2>4. Device names and frames</h2>
      <p>
        Device frames are drawn illustrations. Names such as iPhone, iPad, MacBook, Galaxy, Pixel and OnePlus are trademarks of their owners. ugbeé is not affiliated with
        or endorsed by Apple, Samsung, Google or OnePlus.
      </p>

      <h2>5. No guarantee</h2>
      <p>
        ugbeé is provided free and “as is”. We do our best to keep it working, but we can’t promise it will always be available, error-free, or able to capture every
        website. Some websites block capture tools.
      </p>

      <h2>6. Liability</h2>
      <p>To the extent the law allows, ugbeé is not liable for any loss or damage that comes from using, or not being able to use, the service.</p>

      <h2>7. Changes</h2>
      <p>We may update these terms. The date at the top shows the latest version, and using ugbeé after a change means you accept it.</p>

      <h2>8. Law</h2>
      <p>These terms are governed by the laws of the Federal Republic of Nigeria.</p>

      <h2>9. Contact</h2>
      <p>Questions or feedback: {mail}</p>
    </>
  )
}

const META = {
  privacy: ['Privacy policy | ugbeé', 'How ugbeé handles your data: no accounts, no cookies, uploads stay on your device, and cloud captures are never stored.'],
  terms: ['Terms of use | ugbeé', 'The terms for using ugbeé, the free website screenshot and device mockup generator.'],
}

// gives each page its own title, description and canonical address
function usePageMeta(page) {
  useEffect(() => {
    const [title, desc] = META[page] || META.privacy
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', desc)
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', `${location.origin}/${page}`)
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', `${location.origin}/${page}`)
  }, [page])
}

export default function Legal({ page }) {
  usePageMeta(page)
  return (
    <main className="legal">
      <div className="wrap">
        <article className="legal-card glass">
          <a className="legal-back" href="/">
            ← Back to ugbeé
          </a>
          {page === 'terms' ? <Terms /> : <Privacy />}
        </article>
      </div>
    </main>
  )
}
