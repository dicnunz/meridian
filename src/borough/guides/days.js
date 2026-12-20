import { surveyDays, sections, dayNumber } from './town.js'
import { seal, dateLabel, passportPrint, inkpot } from './stamps.js'
import { bell, inBorough, inGarden } from '../../bell/survey.js'

const $ = (id) => document.getElementById(id)
const file = 'meridian.bellwether.passport.v1'
const { abs, hypot, floor, round } = Math
const slot = (i) => floor(i / 6)
const photo = (e, i) =>
  (e.style.backgroundPosition = (i % 6) * 20 + '% ' + (slot(i) * 100) / (sections.length - 1) + '%')
export const inGallery = (p) =>
  p.mode === 'walk' && !p.deck && inGarden(p.x, p.z) && abs(p.y - (bell.top + bell.gallery + 1.72)) < 1.42
export function passport(entries, get = () => localStorage) {
  const dates = entries.map(() => 0)
  let durable = true
  try {
    const before = JSON.parse(get().getItem(file))
    if (Array.isArray(before))
      for (const [i, t] of before.slice(0, entries.length).entries()) {
        if (Number.isInteger(t) && t > 0 && t < 8640000000000000) dates[i] = t
      }
  } catch {
    durable = false
  }
  const count = () => dates.filter(Boolean).length
  function mark(i) {
    if (dates[i] || !entries[i]) return false
    dates[i] = Date.now()
    try {
      get().setItem(file, JSON.stringify(dates))
      durable = true
    } catch {
      durable = false
    }
    return true
  }
  return { dates, count, mark, onDisk: () => durable }
}
// The menu and the on-foot visit share one entry. The real floor
// matters at the Exchange, where shops sit below the upper gallery.
export function fieldGuide(city) {
  return bindDays(surveyDays(city), city)
}
export function bindDays(entries, { p, go, set, map, say, ground, wrap }) {
  const book = passport(entries)
  const sheet = typeof files !== 'undefined' && files['outingCards.webp']
  const grid = $('days'),
    list = $('dayList'),
    topics = $('dayTopics'),
    image = $('dayScene')
  let selected = 0,
    section = -1,
    timer = 0,
    full = book.count() === entries.length
  const levels = entries.map(({ pin: q }) =>
    q.upper ? bell.top + bell.gallery + 1.72 : ground(q.x, q.z) + 1.72,
  )
  function near(d) {
    return (
      p.mode === 'walk' &&
      !p.deck &&
      !p.wet &&
      !p.pod &&
      abs(levels[d.id] - p.y) < 2.571 &&
      (p.x - d.pin.x) ** 2 + (p.z - d.pin.z) ** 2 < d.r ** 2
    )
  }
  function watch(dt) {
    if (full || p.mode !== 'walk' || p.deck || !inBorough(p.x, p.z)) return
    timer -= dt
    if (timer > 0) return
    timer = 0.242
    for (const d of entries) {
      if (book.dates[d.id] || !near(d)) continue
      if (!book.mark(d.id)) return
      full = book.count() === entries.length
      if (!p.chimes && !p.lift && !p.match && !p.pastime && !p.derby && !p.errand)
        say(
          full
            ? 'All ' + entries.length + ' stamps · Print your passport in the city guide'
            : d.name + '  ·  Stamp ' + book.count() + ' of ' + entries.length,
        )
      break
    }
  }
  const buttons = entries.map((d) => {
    const b = document.createElement('button')
    b.innerHTML =
      '<span class="dayPlate" aria-hidden="true"></span><span><small></small><strong></strong></span><b></b>'
    photo(b.firstChild, d.id)
    b.querySelector('small').textContent = dayNumber(d.id) + '   /   ' + d.area
    b.querySelector('strong').textContent = d.name
    b.lastChild.innerHTML = seal(d.id)
    b.lastChild.style.color = inkpot[slot(d.id)]
    b.onclick = () => turn(d.id)
    return b
  })
  const tabs = sections.map((s, k) => {
    const b = document.createElement('button')
    b.textContent = s
    b.onclick = () => {
      if (section !== k) turn(k * 6)
    }
    topics.append(b)
    return b
  })
  const marks = entries.map(({ name, area, id: i }) => {
    const b = document.createElement('button')
    b.innerHTML = '<span>' + seal(i) + '</span><strong></strong><small></small>'
    b.querySelector('strong').textContent = name
    b.style.setProperty('--stamp', inkpot[slot(i)])
    b.onclick = () => {
      open(i)
      buttons[i].focus({ preventScroll: true })
    }
    b.title = area
    $('dayMarks').append(b)
    return b
  })
  function turn(i = selected, focus = false) {
    selected = (i + entries.length) % entries.length
    const d = entries[selected],
      q = d.pin
    if (section !== slot(selected)) {
      section = slot(selected)
      list.replaceChildren(...buttons.slice(6 * section, 6 * section + 6))
      tabs.forEach((b, j) => b.setAttribute('aria-pressed', j === section))
    }
    for (const b of buttons.slice(6 * section, 6 * section + 6)) {
      b.setAttribute('aria-pressed', b === buttons[selected])
      b.tabIndex = b === buttons[selected] ? 0 : -1
    }
    const b = buttons[selected]
    photo(image, selected)
    const distance = hypot(wrap(q.x - p.x), q.z - p.z)
    $('dayCaption').firstChild.textContent = dayNumber(selected) + '   /   ' + d.area
    $('dayCaption').lastChild.textContent = near(d)
      ? 'You’re here'
      : distance < 1000
        ? round(distance) + ' m'
        : (distance / 1000).toFixed(1) + ' km'
    $('dayName').textContent = d.name
    $('dayCopy').textContent = d.copy
    const [key, label] = d.action.split('   ')
    const hint = $('dayAction')
    hint.replaceChildren()
    if (label) {
      const k = document.createElement('kbd')
      k.textContent = key
      hint.append(k)
    }
    hint.append(label || key)
    const now = book.dates[selected],
      stamp = $('dayDate')
    stamp.hidden = !now
    if (now) {
      stamp.innerHTML = seal(selected) + '<small>' + dateLabel(now) + '</small>'
      stamp.style.color = inkpot[section]
    }
    if (focus) b.focus({ preventScroll: true })
    b.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function registry(flag) {
    $('dayBook').setAttribute('aria-expanded', flag)
    $('dayPassport').hidden = !flag
    $('dayPages').hidden = flag
    if (!flag) return
    const explanation = full
      ? 'You’ve filled your passport. Choose any stamp to return to its page.'
      : 'Walk to a place or choose Visit to earn a stamp. Choose any stamp to open its page.'
    $('dayDetails').textContent = explanation + (book.onDisk() ? '' : ' Stamps are kept for this session.')
    $('dayNext').textContent = full ? 'Surprise me' : 'Next outing'
    for (const [i, b] of marks.entries()) {
      const time = book.dates[i]
      b.lastChild.textContent = time ? dateLabel(time) : dayNumber(i) + '  ·  ' + entries[i].area
      b.classList.toggle('embossed', !!time)
      b.setAttribute(
        'aria-label',
        entries[i].name + (time ? ' · Visited ' + dateLabel(time) : ' · Unvisited'),
      )
    }
    const ledger = $('dayMarks')
    // On narrow screens the whole register scrolls under the fixed actions.
    ledger.scrollTop = 0
    const active = marks[selected]
    if (active.offsetTop + active.offsetHeight > ledger.clientHeight)
      ledger.scrollTop = Math.max(0, active.offsetTop - (ledger.clientHeight - active.offsetHeight) / 2)
  }
  function open(i = selected) {
    if (sheet && !grid.style.getPropertyValue('--cards'))
      grid.style.setProperty('--cards', 'url("' + sheet + '")')
    timer = 0
    watch(0)
    $('dayTally').textContent = book.count() + ' / ' + entries.length
    for (const [j, b] of buttons.entries()) {
      const date = book.dates[j]
      b.lastChild.hidden = !date
      b.setAttribute('aria-label', entries[j].name + (date ? ' · Visited' : ''))
    }
    registry(false)
    turn(i ?? selected)
  }
  function step(inc, group) {
    if ($('dayPages').hidden) {
      const a = Math.max(0, marks.indexOf(document.activeElement))
      const step = group ? group * 6 : inc
      marks[(a + step + marks.length) % marks.length].focus()
    } else turn(selected + (group ? group * 6 : inc), true)
  }
  grid.addEventListener('turn', (e) => step(...e.detail))
  grid.addEventListener('keydown', (e) => {
    if (!$('menu').open || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === '5') {
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) $('menu').close()
      return
    }
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    const vert = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    const hor = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const cols = getComputedStyle($('dayMarks')).gridTemplateColumns.split(' ').length
    if (!$('dayPages').hidden) step(vert, hor)
    else step(hor || vert * cols, 0)
  })
  function use(cb) {
    $('menu').close()
    cb(entries[selected].pin)
  }
  $('dayMap').onclick = () => use(map)
  $('dayPin').onclick = () => use(set)
  $('dayVisit').onclick = () => {
    use(go)
    timer = 0
  }
  $('dayBook').onclick = () => registry($('dayPassport').hidden)
  $('dayBack').onclick = () => {
    registry(false)
    turn(selected, true)
  }
  $('dayNext').onclick = () => {
    let j = 1
    if (full) j += floor(Math.random() * (entries.length - 1))
    else while (book.dates[(selected + j) % entries.length] && j < entries.length) j++
    registry(false)
    turn(selected + j, true)
  }
  $('dayCollect').onclick = async () => {
    const button = $('dayCollect')
    button.disabled = true
    try {
      await passportPrint(sheet, entries, book.dates.slice())
    } catch {
      $('dayDetails').textContent = 'Could not make the print. Try again in a separate tab.'
    } finally {
      button.disabled = false
    }
  }
  return { open, watch }
}
