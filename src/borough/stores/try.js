import { kitchen, takeOrder, palate, recipes } from '../../bell/market/recipes.js'
import { wearable } from '../../closet.js'
import { fitting } from './fitting.js'
import { sampleText } from './excerpts.js'
import { annotation } from './ticket.js'
import { equipment } from '../../filmstock.js'

const lamps = new Set(['shade', 'opal', 'libraryLamp', 'lantern'])
const pottery = new Set(['cup', 'blackCup', 'carafe', 'teapot', 'bowl', 'vase', 'urn'])
const glazes = [
  ['Lake', 0.188, 0.499, 0.501],
  ['Umber', 0.464, 0.242, 0.146],
  ['Mica', 0.911, 0.842, 0.728],
  ['Quince', 0.869, 0.597, 0.246],
  ['Seagrass', 0.459, 0.542, 0.352],
  ['Ink', 0.148, 0.178, 0.244],
  ['Peony', 0.772, 0.438, 0.427],
]
const pad = (n) => String(Math.floor(n)).padStart(2, '0')
const format = (t) => pad(t / 60) + ':' + pad(t % 60)
function glaze({ article, button, options, more, status }) {
  const name = () => (options.hidden ? 'Choose glaze' : 'Done')
  const reset = document.createElement('button')
  const wrap = document.createElement('div')
  wrap.className = 'testTiles'
  function sync() {
    const v = article.tint
    reset.setAttribute('aria-pressed', String(!v))
    for (let [i, b] of [...wrap.children].entries()) {
      if (i === 0) continue
      b.setAttribute('aria-pressed', String(!!v && v[0] === glazes[i - 1][1]))
    }
  }
  function apply(tint, label) {
    more({ tint })
    sync()
    status(label)
  }
  reset.textContent = '↺'
  reset.setAttribute('aria-label', 'Original glaze')
  reset.title = 'Original glaze'
  reset.onclick = () => apply(null, 'Original glaze')
  wrap.append(reset)
  for (let [name, ...rgb] of glazes) {
    const b = document.createElement('button')
    b.title = name
    b.setAttribute('aria-label', name)
    b.style.setProperty('--swatch', 'rgb(' + rgb.map((k) => Math.round(255 * k)).join(',') + ')')
    b.onclick = () => apply(rgb, name + ' glaze')
    wrap.append(b)
  }
  options.append(wrap)
  wrap.setAttribute('role', 'group')
  wrap.setAttribute('aria-label', 'Glaze colours')
  sync()
  if (kitchen.has(article.kind)) return
  function toggle() {
    options.hidden = !options.hidden
    button(name(), toggle)
  }
  button(name(), toggle)
}

function sample(s, r) {
  const { options, article, p, status, perform, button } = s
  options.hidden = false
  const notes = palate()
  if (pottery.has(article.kind)) glaze(s)
  const link = document.createElement('button')
  link.className = 'seeTastes'
  link.textContent =
    (notes.at[r.index] !== null ? '✓  ' : '') + 'Tasting book  ·  ' + notes.count + ' / ' + recipes.length
  link.onclick = s.tastes
  options.append(link)
  button((r.drink ? 'Pour ' : 'Try ') + r.name.toLowerCase(), () => {
    if (!takeOrder(p, article))
      return status(p.tasting ? 'Finish your sample first.' : 'Try this on foot or seated in Palm Court.')
    perform(r.name + ' · ' + (r.drink ? 'Two sips · Look down at the cup' : 'Look down at the plate'))
  })
}
function clock({ options, button, status, stage, settings, hands, p }) {
  const time = document.createElement('input')
  time.type = 'range'
  time.min = 0
  time.max = 1439
  time.step = 1
  time.value = String(Math.floor(settings.hour * 60) % 1440)
  time.setAttribute('aria-label', 'Station time, in minutes from midnight')
  const dial = document.createElement('label')
  const face = document.createElement('span')
  dial.className = 'testTime'
  dial.append(time, face)
  options.append(dial)
  function change() {
    const v = Number(time.value)
    time.setAttribute('aria-valuetext', format(v))
    face.textContent = format(v)
    hands.x = (Math.PI * v) / 360
    hands.y = (Math.PI * v) / 30
    hands.z = 0
    stage.update({})
  }
  time.oninput = change
  function set() {
    const v = +time.value
    settings.hour = v / 60
    p.sunSweep = null
    p.lightEvent = (p.lightEvent || 0) + 1
    options.hidden = true
    status('Station time set to ' + format(v))
    button('Set time', show)
  }
  function show() {
    options.hidden = false
    change()
    button('Apply time', set)
    time.focus({ preventScroll: true })
    status('This changes the time across the habitat.')
  }
  button('Set time', show)
}
export function demonstration(s) {
  const { article, button, more, status, copy } = s
  const { kind } = article
  const paragraphs = sampleText(article)
  if (paragraphs) {
    let isReading = false
    const label = kind === 'newspaper' ? 'Read story' : 'Read excerpt'
    function read() {
      isReading = !isReading
      copy.classList.toggle('caseReading', isReading)
      copy.textContent = isReading ? paragraphs.join('\n\n') : annotation(article)
      copy.scrollTop = 0
      if (isReading) {
        copy.tabIndex = 0
        copy.focus({ preventScroll: true })
      } else copy.removeAttribute('tabindex')
      button(isReading ? 'Close page' : label, read)
    }
    button(label, read)
  } else if (lamps.has(kind)) {
    function state() {
      button(article.on === false ? 'Light lamp' : 'Extinguish', () => {
        more({ on: article.on === false })
        state()
      })
    }
    state()
  } else if (kitchen.has(kind)) sample(s, kitchen.get(kind))
  else if (pottery.has(kind)) glaze(s)
  else if (kind === 'mantel' || kind === 'alarm') clock(s)
  else if (wearable(kind)) fitting(s)
  else if (equipment(kind)) {
    const label = kind === 'film' ? 'Load film' : kind === 'telephoto' ? 'Fit long lens' : 'Use camera'
    button(label, () => {
      const { variant } = article
      s.perform()
      document
        .getElementById('studio')
        .dispatchEvent(new CustomEvent('mountCamera', { detail: { kind, variant } }))
    })
  } else return false
  return true
}
