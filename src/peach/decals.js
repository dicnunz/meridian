import { art } from '../nocturne/console.js'
const { sin, cos, round } = Math
export const icon = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'
const night = icon('M20.9 14.8A9 9 0 0 1 9 3.1a9.2 9.2 0 1 0 11.9 11.7ZM18 3v5M15.5 5.5h5')
const noon = icon(
  'M16.4 12a4.4 4.4 0 1 1-8.8 0 4.4 4.4 0 0 1 8.8 0M12 2v2M19.1 4.9l-1.4 1.4M22 12h-2M19.1 19.1l-1.4-1.4M12 22v-2M4.9 19.1l1.4-1.4M2 12h2M4.9 4.9l1.4 1.4',
)
export const numeral = (n) => String(n).padStart(2, '0')
const suns = Array.from({ length: 20 }, (_, i) => {
  const a = (i * Math.PI) / 10,
    t = sin(a),
    b = -cos(a)
  const line = (x, y) => round((24 + x * y) * 100) / 100
  return (
    '<path d="M' +
    line(8, t) +
    ' ' +
    line(8, b) +
    'L' +
    line(i % 2 ? 15 : 19, t) +
    ' ' +
    line(i % 2 ? 15 : 19, b) +
    '"/>'
  )
}).join('')
const rosette =
  '<svg viewBox="0 0 48 48" aria-hidden="true">' +
  suns +
  '<circle cx="24" cy="24" r="19.5"/><circle cx="24" cy="24" r="5.9" fill="currentColor"/></svg>'
export const choose = (id, label, body, key = '') => {
  const tip = key ? label + ' (' + key + ')' : label
  return (
    '<button type="button" id="pk' +
    id +
    '" aria-label="' +
    tip +
    '" title="' +
    tip +
    '">' +
    body +
    '</button>'
  )
}
export function mast(title, line) {
  return (
    '<div class="pk-seal"><div>' +
    rosette +
    '</div><section><i>' +
    line +
    '</i><strong>' +
    title +
    '</strong></section></div>'
  )
}
export function room(label = 'Leave ride') {
  return (
    '<aside class="pk-tools">' +
    choose('Sun', 'Night view', night, 'L') +
    choose('Audio', 'Sound', art.sound, 'B') +
    choose('Hide', 'Hide controls', art.hide, 'H') +
    choose('End', label, art.out, 'X') +
    '</aside>'
  )
}
export function rideLight(env) {
  const { settings, $ } = env
  const initial = { hour: settings.hour, cycle: settings.cycle, weather: settings.weather }
  let override = false
  function dark() {
    return settings.hour > 19.25 || settings.hour < 5.7
  }
  function toggle() {
    settings.hour = dark() ? 16.671 : 20.617
    settings.weather = 0
    settings.cycle = 0
    override = true
    update()
  }
  const lamp = $('pkSun'),
    audio = $('pkAudio')
  let isDark, silent
  function update() {
    if (isDark !== dark()) {
      isDark = dark()
      lamp.innerHTML = isDark ? noon : night
      lamp.title = (isDark ? 'Daylight' : 'Night view') + ' (L)'
      lamp.setAttribute('aria-label', lamp.title)
    }
    const muted = $('audio').getAttribute('aria-pressed') !== 'true'
    if (muted !== silent) {
      silent = muted
      audio.setAttribute('aria-pressed', String(!muted))
      audio.innerHTML = muted ? art.quiet : art.sound
    }
  }
  function restore() {
    if (override) Object.assign(settings, initial)
  }
  return { toggle, update, restore }
}
