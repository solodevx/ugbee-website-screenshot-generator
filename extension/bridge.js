// Runs on the ugbeé website only: hands captured screenshots to the page. Nothing is sent anywhere else.
;(async () => {
  const SITE = 'https://ugbee.vercel.app'
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  if (!local && location.origin !== SITE) return

  let delivered = false
  const deliver = async () => {
    if (delivered) return
    const { pending } = await chrome.storage.local.get('pending')
    if (!pending || Date.now() - pending.time > 10 * 60 * 1000) return
    delivered = true
    await chrome.storage.local.remove('pending')
    window.postMessage({ source: 'ugbee-extension', type: 'shots', shots: pending.shots, orientation: pending.orientation, look: pending.look || '' }, location.origin)
  }

  window.addEventListener('message', (e) => {
    if (e.source !== window || e.data?.source !== 'ugbee-site') return
    if (e.data.type === 'ping') {
      window.postMessage({ source: 'ugbee-extension', type: 'hello' }, location.origin)
      deliver()
    }
  })
  window.postMessage({ source: 'ugbee-extension', type: 'hello' }, location.origin)
  // the page may already be listening
  setTimeout(deliver, 800)
})()
