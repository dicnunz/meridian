import { conservationBook as book, paintings } from './wall.js'
import { coverage } from './conservation.js'
import { restorationSpots } from './bench.js'
import { repaint } from './roller.js'
import { serial, stories } from './stories.js'
import { preparePaper, savePaper, formats, postcardTitle } from './edition.js'
import { sets, inks } from './palette.js'

const $ = (id) => document.getElementById(id)
const decorate = (e, i) => {
  e.style.backgroundPosition = ((i % 4) * 100) / 3 + '% ' + (Math.floor(i / 4) * 100) / 3 + '%'
}
export function signShop({ go, set, press, days }) {
  const spots = restorationSpots(paintings, repaint, book)
  const cabinet = $('signs'),
    browser = $('gsPages'),
    studio = $('gsStudio'),
    grid = $('gsList'),
    memo = $('gsMemo')
  const art = { number: 0, set: 0, format: 0, memo: '' }
  memo.placeholder = postcardTitle
  const plates = spots.map((spot, i) => {
    spot.print = press
    const b = document.createElement('button')
    b.className = 'gs-block'
    b.innerHTML = '<span>' + serial(i) + '</span>'
    b.title = spot.name
    b.onclick = () => view(i)
    decorate(b, i)
    grid.append(b)
    return b
  })
  function view(number) {
    art.number = number
    const { wall: w } = spots[number]
    const ready = !!book.stamps[number],
      frac = coverage(book.boards[number])
    const footnote = ready ? 'Restored' : frac > 0 ? Math.floor(frac * 100) + '% restored' : ''
    $('gsNumber').textContent = 'No. ' + serial(number) + (footnote ? '  ·  ' + footnote : '')
    $('gsStreet').textContent = w.address
    $('gsName').textContent = w.name
    $('gsStory').textContent = stories[number][1]
    $('gsMake').hidden = !ready
    $('gsGo').textContent = ready ? 'Visit' : 'Visit wall'
    $('gsProof').classList.toggle('archived', ready)
    decorate($('gsProof'), number)
    plates.forEach((b, k) => {
      b.setAttribute('aria-pressed', String(k === number))
      b.setAttribute('aria-label', b.title + (book.stamps[k] ? ', restored' : ''))
      b.classList.toggle('archived', !!book.stamps[k])
    })
  }
  const goTo = (fn) => {
    $('menu').close()
    fn(spots[art.number].at)
  }
  $('gsSet').onclick = () => goTo(set)
  $('gsGo').onclick = () => goTo(go)
  $('gsGuide').onclick = () => {
    if (!studio.hidden) return bindery(false)
    $('menu').close()
    days()
  }
  function options(list, key, container) {
    return list.map(([label], i) => {
      const b = document.createElement('button')
      b.textContent = label
      if (key === 'set') b.append(document.createElement('i'))
      b.onclick = () => {
        art[key] = i
        proof()
      }
      container.append(b)
      return b
    })
  }
  const sizes = options(formats, 'format', $('gsSizes'))
  const swatches = options(sets, 'set', $('gsSwatches'))
  const save = $('gsSave')
  let revision = 0,
    raf = 0
  function proof() {
    const { number, set, format } = art
    revision++
    const [, width, height] = formats[format]
    $('gsTitlePrint').textContent = format === 2 ? 'The collection' : spots[number].name
    $('gsSheet').textContent = width + ' × ' + height + ' pixels'
    sizes[2].hidden = book.count() < plates.length
    sizes.forEach((b, i) => b.setAttribute('aria-pressed', String(i === format)))
    swatches.forEach((b, i) => {
      const colors = inks(number, i)
      b.setAttribute('aria-pressed', String(i === set))
      b.lastChild.style.background =
        'linear-gradient(90deg,' +
        [0, 1, 2, 5, 4, 3]
          .map((k, j) => colors[k] + ' ' + (j * 100) / 6 + '% ' + ((j + 1) * 100) / 6 + '%')
          .join(',') +
        ')'
    })
    $('gsMemoBox').hidden = format !== 1
    art.memo = memo.value
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => preparePaper($('gsPaper'), art, 736))
  }
  function bindery(open) {
    if (open && !book.stamps[art.number]) return
    studio.hidden = !open
    browser.hidden = open
    const label = open ? 'Back to all signs' : 'Back to city guide'
    $('gsGuide').title = label
    $('gsGuide').setAttribute('aria-label', label)
    if (open) {
      proof()
      sizes[art.format].focus({ preventScroll: true })
    } else plates[art.number].focus({ preventScroll: true })
    $('menu').scrollTop = 0
  }
  save.onclick = () => {
    if (!book.stamps[art.number] || (art.format === 2 && book.count() !== plates.length)) return
    const id = revision
    save.disabled = true
    $('gsSheet').textContent = 'Making print…'
    function finish(ok) {
      save.disabled = false
      if (id !== revision) return
      $('gsSheet').textContent = ok ? 'Print ready' : 'Could not make a print'
    }
    try {
      savePaper({ ...art }, finish)
    } catch {
      finish(false)
    }
  }
  $('gsBack').onclick = () => bindery(false)
  $('gsMake').onclick = () => bindery(true)
  memo.oninput = proof
  memo.onkeydown = (e) => e.stopPropagation()
  function step(d) {
    if (!browser.hidden) {
      view((art.number + d + plates.length) % plates.length)
      plates[art.number].focus()
    } else {
      art.set = (art.set + d + swatches.length) % swatches.length
      swatches[art.set].focus()
      proof()
    }
  }
  cabinet.addEventListener('signTurn', (e) => step(e.detail))
  cabinet.addEventListener('paperTurn', (e) => {
    const end = sizes[2].hidden ? 2 : 3
    art.format = (art.format + e.detail + end) % end
    proof()
    sizes[art.format].focus()
  })
  cabinet.addEventListener('keydown', (e) => {
    if (!$('menu').open || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === '6') {
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) $('menu').close()
      return
    }
    if (!e.key.startsWith('Arrow')) return
    const shift = { ArrowUp: -4, ArrowDown: 4, ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!shift || e.target.closest('#gsSizes')) return
    e.preventDefault()
    step(browser.hidden ? Math.sign(shift) : shift)
  })
  return (requested) => {
    if (!cabinet.style.getPropertyValue('--sheet'))
      cabinet.style.setProperty('--sheet', 'url("' + files['signpaint.webp'] + '")')
    const bookCount = book.count()
    $('gsEdition').textContent = bookCount + ' / 16 restored'
    const showId = Number.isInteger(requested?.id) ? requested.id : art.number
    view(showId)
    bindery(!!requested?.printing)
  }
}
