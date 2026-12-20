// This small client runs while the browser reads the rest of the offline
// file. The player can pick an initial camera without delaying entry.
import { entrances, localTime } from './entryRoutes.js'
const $ = (id) => document.getElementById(id)
const page = $('loading')
const picker = $('arrivalOptions')
const panel = $('arrivalList')
const audioButton = $('arrivalSound')
const views = Array.from(page.querySelectorAll('.arrivalScenes img'))
const query = new URLSearchParams(location.search)
const target = query.get('site')
const preset = entrances.findIndex((e) => e.id === query.get('start'))
const fixed = query.has('still')
let directed = /^\d{1,3}$/.test(target || '') && Number(target) < 41
let selected = -1
let milestone = 0
let active = true
let context,
  speakers,
  playing = false
let lastTone = -100
const capture = new AbortController()
const signal = capture.signal
$('hud').inert = $('tourbar').inert = true
picker.hidden = directed || fixed

// The sound switch is a real gesture even during download. Give this
// very same audio context to the simulation, including in mobile Safari.
function chime(index, start = false) {
  if (!playing || document.hidden || !context || context.currentTime - lastTone < 0.14) return
  lastTone = context.currentTime
  const notes = start
    ? [50, 57, 62, 64]
    : [
        [62, 69],
        [66, 69],
        [71, 76],
        [64, 74],
      ][index]
  notes.forEach((key, i) => {
    const at = lastTone + 0.011 + i * (start ? 0.164 : 0.106)
    const fundamental = 440 * Math.pow(2, (key - 69) / 12)
    for (const [ratio, power] of [
      [1, 0.044],
      [2.008, 0.011],
      [3.011, 0.0046],
      [4.96, 0.0018],
    ]) {
      const voice = context.createOscillator(),
        amplifier = context.createGain()
      voice.frequency.value = fundamental * ratio
      const gain = amplifier.gain
      const level = power * (start ? 1 : 0.67)
      gain.setValueAtTime(0, at)
      gain.linearRampToValueAtTime(level, at + 0.034)
      const duration = (start ? 3.69 : 2.35) / Math.pow(ratio, 0.63)
      gain.exponentialRampToValueAtTime(0.00001, at + duration)
      voice.connect(amplifier).connect(speakers)
      voice.start(at)
      voice.stop(at + duration + 0.03)
    }
  })
}
function sound() {
  if (!active) return
  try {
    if (!context) {
      context = new AudioContext()
      speakers = context.createGain()
      speakers.connect(context.destination)
    }
    playing = !playing
    if (playing) context.resume().catch(() => {})
    speakers.gain.setTargetAtTime(playing ? 1 : 0, context.currentTime, 0.034)
    audioButton.setAttribute('aria-pressed', String(playing))
    audioButton.querySelector('span').textContent = playing ? 'Sound on' : 'Sound off'
    if (playing) chime(selected, true)
  } catch {
    playing = false
    audioButton.hidden = true
  }
}
if (typeof AudioContext === 'undefined') audioButton.hidden = true
audioButton.addEventListener('click', sound, { signal })
function display(index, name, area, note) {
  for (let i = 0; i < views.length; i++) {
    views[i].classList.toggle('current', i === index)
    buttons[i].setAttribute('aria-pressed', String(index === i))
  }
  $('arrivalTitle').textContent = name
  $('arrivalMeta').textContent = area
  $('arrivalNote').textContent = note
}
function select(i, focus = false) {
  if (!active) return
  if (focus) buttons[i].focus({ preventScroll: true })
  if (i === selected) return
  selected = i
  const { name, area, hour, note } = entrances[i]
  display(i, name, hour == null ? area : area + '  ·  ' + localTime(hour), note)
  chime(i)
}
const buttons = entrances.map(({ label, id, name }, i) => {
  const button = document.createElement('button')
  button.type = 'button'
  button.dataset.start = id
  button.setAttribute('aria-label', label + ' · ' + name)
  button.setAttribute('aria-keyshortcuts', String(i + 1))
  const image = document.createElement('img')
  image.alt = ''
  image.draggable = false
  image.src = views[i].src
  const caption = document.createElement('span')
  caption.textContent = label
  const key = document.createElement('kbd')
  key.setAttribute('aria-hidden', 'true')
  key.textContent = String(i + 1)
  button.append(image, caption, key)
  button.addEventListener('click', () => select(i), { signal })
  panel.append(button)
  return button
})
select(directed ? (+target === 0 ? 1 : +target === 34 ? 0 : 3) : preset >= 0 ? preset : fixed ? 1 : 0)
if (directed && +target !== 0 && +target !== 34) display(3, 'Meridian', 'Orbital habitat', '')
window.addEventListener(
  'keydown',
  (event) => {
    if (!active) return
    event.stopImmediatePropagation()
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const key = event.code
    if (key === 'KeyB') {
      event.preventDefault()
      if (!event.repeat) sound()
      return
    }
    if (picker.hidden) return
    const length = entrances.length
    let n = -1
    if (key === 'ArrowLeft' || key === 'ArrowUp') n = (selected + length - 1) % length
    else if (key === 'ArrowRight' || key === 'ArrowDown') n = (selected + 1) % length
    else if (/^Digit[1-4]$/.test(key)) n = Number(key.at(-1)) - 1
    else if (key === 'Home') n = 0
    else if (key === 'End' || key === 'KeyJ') n = length - 1
    if (n >= 0) {
      event.preventDefault()
      if (!event.repeat) select(n, true)
    }
  },
  { capture: true, signal },
)
window.addEventListener('keyup', (event) => event.stopImmediatePropagation(), { capture: true, signal })
function unbind() {
  active = false
  capture.abort()
  audioButton.hidden = picker.hidden = true
  if (speakers) speakers.gain.setTargetAtTime(0, context.currentTime, 0.07)
  if (context && !playing) context.close().catch(() => {})
}
function error(text) {
  if (!active) return
  playing = false
  unbind()
  page.dataset.failed = ''
  $('loadmsg').textContent = /webgl|context/i.test(text)
    ? 'Meridian needs WebGL 2. Turn on hardware acceleration or use a browser with 3D graphics enabled.'
    : 'Could not load the habitat. Reload the page to try again.'
}
window.addEventListener('error', (e) => error(e.message), { signal })
window.meridianArrival = {
  get route() {
    return entrances[selected]
  },
  // Ticks are completed stages, never a wall-clock or bandwidth estimate.
  // Linking and the first draw can each take longer than a whole city.
  stage(label, index = milestone + 1) {
    if (!active) return
    milestone = index
    page.style.setProperty('--stages', String(index))
    $('loadmsg').textContent = label
  },
  direct(place) {
    if (!place) return
    directed = true
    picker.hidden = true
    display(+target === 0 ? 1 : +target === 34 ? 0 : 3, place.name, place.kind || 'Orbital habitat', '')
  },
  error,
  end() {
    if (!active) return
    unbind()
    if (page.contains(document.activeElement)) document.activeElement.blur()
    $('hud').inert = $('tourbar').inert = false
    page.hidden = true
    // Keep the current plate for the graphics reconnection notice.
    // The other three images and their previews can be released.
    panel.replaceChildren()
    for (const image of views) if (!image.classList.contains('current')) image.remove()
    delete window.meridianArrival
    return playing ? context : null
  },
}
