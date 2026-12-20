import { panoramaButtons } from './taps.js'
import { decodeCube } from './rays.js'
import { turn } from './turn.js'
const $ = (id) => document.getElementById(id)
async function frame() {
  panoramaButtons(document.body)
  const view = JSON.parse($('memory').textContent)
  $('memory').remove()
  document.title = view.place + ' · Meridian in 360°'
  $('location').textContent = view.place
  const faces = await Promise.all(
    view.faces.map(async (src) => {
      const img = new Image()
      img.src = src
      await img.decode()
      return img
    }),
  )
  const lens = decodeCube(faces)
  view.faces = null
  faces.length = 0
  const viewer = turn(lens, $('view'), view, ({ heading, spinning }) => {
    $('angle').textContent = heading
    $('pan').textContent = spinning ? 'Pause' : 'Auto'
    $('pan').setAttribute('aria-pressed', String(spinning))
  })
  $('pan').onclick = viewer.spin
  $('home').onclick = viewer.home
  $('near').onclick = () => viewer.zoom(0.82)
  $('far').onclick = () => viewer.zoom(1 / 0.82)
  $('print').onclick = () => {
    const still = viewer.print()
    still.toBlob(
      (blob) => {
        if (!blob) return
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'Meridian-' + still.width + 'x' + still.height + '-' + Date.now() + '.jpg'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 30000)
        still.width = still.height = 1
      },
      'image/jpeg',
      0.96,
    )
  }
  const hide = () => {
    const hidden = document.body.classList.toggle('quiet')
    $('clean').ariaLabel = hidden ? 'Show controls' : 'Hide controls'
    $('clean').textContent = hidden ? '•••' : 'Hide'
    $('view').focus({ preventScroll: true })
  }
  $('clean').onclick = hide
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.repeat) return
    if (e.code === 'KeyH' || (e.code === 'Escape' && document.body.classList.contains('quiet'))) hide()
    if (e.code === 'KeyP') $('print').click()
  })
  $('view').focus({ preventScroll: true })
  $('note').textContent = 'Drag to look around · Pinch or scroll to zoom'
  setTimeout(() => $('note').remove(), 5400)
}
frame().catch(() => {
  $('note').textContent = 'Could not open this panorama. Try a newer browser.'
})
