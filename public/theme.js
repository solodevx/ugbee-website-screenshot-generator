// Sets light or dark before the page paints, so there's no flash.
try {
  var t = localStorage.getItem('ugbee-theme')
  if (!t) t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  document.documentElement.dataset.theme = t
} catch (e) {
  document.documentElement.dataset.theme = 'light'
}
