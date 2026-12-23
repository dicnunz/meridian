// Runs before any heavy world data is read. The photograph is the actual
// game camera. No user input, rendering or motion is needed to load.
const $ = (id) => document.getElementById(id)
const page = $('loading')
const load = $('progress')
const label = $('loadmsg')
const enter = $('enter')
const retry = $('retry')
const proof = new URLSearchParams(location.search).has('still')
let done = false
let step = 0
let onEnter
let failed = false
let transferred = 0
let resumeTransfer
function error(message, redo) {
  if (page.hidden || failed) return
  failed = true
  page.dataset.failed = ''
  load.hidden = false
  enter.hidden = true
  label.textContent = /webgl|context|graphics/i.test(message)
    ? 'Meridian needs WebGL 2. Check that hardware acceleration is enabled.'
    : 'The world could not load. Check your connection or reopen the game.'
  resumeTransfer = redo
  retry.hidden = false
}
retry.addEventListener('click', () => {
  if (!resumeTransfer) return location.reload()
  const again = resumeTransfer
  resumeTransfer = undefined
  retry.hidden = true
  failed = false
  delete page.dataset.failed
  label.textContent = 'Opening Meridian'
  again()
})
const trap = (event) => error(event.message)
window.addEventListener('error', trap)
function start(event) {
  if (!done || failed || page.hidden || !onEnter) return
  // A click, return key or controller press owns the gesture for audio.
  const play = onEnter
  onEnter = null
  window.removeEventListener('error', trap)
  page.inert = true
  page.classList.add('away')
  const dismiss = () => {
    page.hidden = true
    $('plate').removeAttribute('src')
  }
  play(event)
  if (proof) dismiss()
  else {
    page.addEventListener('transitionend', (e) => {
      if (e.target === page) dismiss()
    })
    setTimeout(dismiss, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 850)
  }
  delete window.meridianArrival
}
enter.addEventListener('click', start)
window.meridianArrival = {
  transfer(ratio) {
    if (done || failed || step) return
    transferred = Math.max(transferred, 0.26 * Math.min(1, ratio))
    load.style.setProperty('--stages', String(transferred))
  },
  stage(title, index = step + 1) {
    if (done || failed) return
    step = Math.max(step, index)
    // Fractions denote actual phases completed, not estimated time left.
    load.style.setProperty('--stages', String(Math.min(0.94, transferred + (1 - transferred) * step / 10)))
    label.textContent = title
  },
  error,
  end(play) {
    if (failed || done) return
    onEnter = play
    done = true
    if (proof) return start()
    load.hidden = true
    enter.hidden = false
    enter.focus({ preventScroll: true })
  },
}
