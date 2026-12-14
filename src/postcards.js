import { C, L } from './land.js'
const dispatches = [
  [
    10,
    'Mara',
    'The lift opened just as Saturn came past the glass. I kept a hand on the rail all the way round the gallery. You’d have laughed. Bring the good camera.',
    '#285565',
  ],
  [
    31,
    'June',
    'A fawn stood in the middle of the trail this morning. We watched each other for a minute. Then it took one step sideways and the whole wood swallowed it.',
    '#a45431',
  ],
  [
    28,
    'Tom',
    'I meant to send a loaf from the market. The paper bag was still warm on the tram and I ate most of it on the way home. Come early and we’ll share the next one.',
    '#55724e',
  ],
  [
    30,
    'Rae',
    'The yellow plane is back on its floats. Out over the lake you can trace the roads all the way up the far wall. I tried to pick out our barn.',
    '#296276',
  ],
  [
    32,
    'Eli',
    'We cleared the lock just before supper. For a few seconds I could see the entire length of home out of one little window. I saved you a seat for next time.',
    '#9b4335',
  ],
]
const $ = (id) => document.getElementById(id)
export function correspondence(places, select) {
  const page = $('letterPage')
  const images = mailData.map((src) => {
    const img = new Image()
    img.src = src
    return img
  })
  let current = 0
  const pick = (i, back = false, still = false) => {
    current = (i + dispatches.length) % dispatches.length
    const [site, name, body, accent] = dispatches[current]
    const next = places[site]
    document.getElementById('letterPage').style.setProperty('--stamp', accent)
    $('cardScene').src = images[current].src
    $('postLocation').textContent = next.name
    $('postMessage').textContent = body
    $('postAuthor').textContent = name
    const sector = String.fromCharCode(65 + Math.floor((next.x / C + 0.5) * 16))
    $('sortCode').textContent =
      sector + ' ' + String(1 + Math.floor((next.z / L + 0.5) * 16)).padStart(2, '0')
    $('mailCount').textContent = current + 1 + ' / ' + dispatches.length
    $('postVisit').setAttribute('aria-label', 'Visit ' + next.name)
    $('postPin').setAttribute('aria-label', 'Set bearing for ' + next.name)
    if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const s = back ? -1 : 1
    page.animate(
      [
        { opacity: 0.3, transform: 'translateX(' + s * 12 + 'px) rotate(' + s * 0.52 + 'deg)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 181, easing: 'ease-out' },
    )
  }
  $('postVisit').onclick = () => select(places[dispatches[current][0]], true)
  $('postPin').onclick = () => select(places[dispatches[current][0]], false)
  $('postPrev').onclick = () => pick(current - 1, true)
  $('postNext').onclick = () => pick(current + 1)
  $('letters').onkeydown = (e) => {
    if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return
    e.preventDefault()
    $(e.code === 'ArrowLeft' ? 'postPrev' : 'postNext').click()
  }
  let touch
  page.onpointerdown = (e) => {
    touch = e.clientX
    page.setPointerCapture(e.pointerId)
  }
  page.onpointerup = (e) => {
    if (touch == null) return
    const dx = e.clientX - touch
    if (Math.abs(dx) > 31) $(dx < 0 ? 'postNext' : 'postPrev').click()
    touch = null
  }
  page.onpointercancel = () => {
    touch = null
  }
  return () => pick(current, false, true)
}
