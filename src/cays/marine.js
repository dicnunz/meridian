import { art } from '../nocturne/console.js'
import { icon, choose, numeral, room, rideLight } from '../peach/decals.js'
import { handLens } from './pan.js'
export const halt = icon('M8 5v14M16 5v14')
export const go = icon('M7 4v16l12-8z')
export const left = icon('M18 4v16L6 12zM5 4v16')
export const right = icon('M6 4v16l12-8zM19 4v16')
export const home = icon('M5 12h3m8 0h3M12 5v3m0 8v3m-7-7a7 7 0 1 0 14 0 7 7 0 1 0-14 0')
export const lens = icon(
  'M6 18a6 6 0 1 1 12 0M4 19a3 3 0 1 1 6 0 3 3 0 1 1-6 0m10 0a3 3 0 1 1 6 0 3 3 0 1 1-6 0M4 18 7 6l3-1v4m10 9L17 6l-3-1v4',
)
export const list = icon('M5 3h14v18H5zM8 6h8v7H8zM8 16h8m-8 2h6')
const ship = icon('M2 18q3-3 5 0t5 0 5 0 5 0m-17-3L3 10l9-3 9 3-2 5M12 7v7M7 8V5h10v3M10 5V2h4v3')
const light = icon(
  'M2 21h20M7 21l2-10h6l2 10M8 11h8V6l-4-3-4 3zM5 6 2 5m3 4-3 1m17-4 3-1m-3 4 3 1M8.5 14h7M8 17h8M12 7v2',
)
export function mast(text, sub, isBoat = false) {
  return (
    '<div class="pk-seal"><div>' +
    (isBoat ? ship : light) +
    '</div><section><i id="seaDistrict">' +
    sub +
    '</i><strong id="seaTitle">' +
    text +
    '</strong></section></div>'
  )
}
export function buttons(title, choices) {
  return (
    room(title) +
    '<div class="pk-rail"><div id="pkMessage" aria-live="polite"></div><div class="pk-bar"><section class="pk-motion">' +
    choices +
    '</section><section class="pk-views">' +
    choose('View', 'Change view', lens + '<span></span>', 'V') +
    choose('Center', 'Centre lens', home, 'C') +
    choose('Photo', 'Save photograph', art.photo, 'K') +
    '</section></div></div>' +
    '<aside class="pk-position"><div><span id="pkTick"></span></div><b id="pkHeight"></b></aside>' +
    choose('Show', 'Show controls', art.show, 'H')
  )
}
export function marine(env, c, options) {
  const { input, root, $, savePrint, text, leave } = env
  const pan = handLens(root, c)
  const light = rideLight(env)
  const show = $('pkShow')
  show.hidden = true
  const coarse = matchMedia('(pointer: coarse)').matches
  const name = $('pkView').querySelector('span')
  let hint = '',
    until = -1
  const message = (s, t = 2.67) => {
    hint = s
    until = c.elapsed + t
  }
  function display() {
    if (c.hidden) return
    light.update()
    if (name.textContent !== c.location) name.textContent = c.location
    const line = options.refresh(input.active, coarse)
    text('pkMessage', c.elapsed < until ? hint : line)
  }
  function hide() {
    c.hidden = !c.hidden
    root.classList.toggle('isQuiet', c.hidden)
    show.hidden = !c.hidden
    root.focus({ preventScroll: true })
  }
  function press(code) {
    const index = +code.slice(5) - 1
    if (code === 'KeyH') hide()
    else if (code === 'KeyL') light.toggle()
    else if (code === 'KeyC') {
      c.centre()
      message('Centred')
    } else if (code === 'KeyK') {
      const frame = options.frame()
      const n = savePrint($('game'), null, frame)
      const result = options.photo?.($('game'))
      message(result || 'Photograph ' + numeral(n) + '  ·  Saved to your album')
    } else if (code === 'KeyV' || (code.startsWith('Digit') && index >= 0 && index < options.count)) {
      c.choose(code === 'KeyV' ? c.view + 1 : index)
      if (options.view) options.view()
      message(options.describe?.() || c.location + ' view', 1.947)
    } else options.press(code, message)
    display()
  }
  const map = {
    Prev: 'KeyQ',
    Next: 'KeyE',
    Pause: 'Space',
    Gear: 'KeyR',
    View: 'KeyV',
    Center: 'KeyC',
    Photo: 'KeyK',
    Show: 'KeyH',
    Hide: 'KeyH',
    Sun: 'KeyL',
    ...options.keys,
  }
  for (let [id, code] of Object.entries(map)) $('pk' + id).onclick = () => press(code)
  $('pkEnd').onclick = leave
  $('pkAudio').onclick = () => {
    $('audio').click()
    display()
  }
  function step(dt) {
    const [x, y] = input.axis()
    const manual = options.time(dt, x, y) || [x, y]
    pan.step(dt, input, ...manual)
  }
  return {
    kind: options.kind,
    sea: c,
    display,
    press,
    step,
    camera: options.camera,
    stop() {
      this.exitShore = options.end?.()
      pan.stop()
      light.restore()
    },
    blur() {
      pan.clear()
      options.blur?.()
    },
    padButton(hit) {
      if (hit(10)) press('KeyK')
      else if (hit(11)) press('KeyC')
      else if (hit(8)) press('KeyH')
      else if (hit(6) || hit(7)) options.aux?.()
    },
  }
}
