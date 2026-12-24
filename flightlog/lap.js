const $ = (id) => document.getElementById(id)
const tracks = JSON.parse($('data').textContent)
$('data').remove()
const slider = $('slider'),
  scene = $('scenery'),
  dialog = document.querySelector('dialog')
let n = 0,
  night = 0,
  drag = null
const column = $('marks')
for (let i = 0; i < 64; i++) {
  const tick = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  tick.setAttribute('d', 'M62 7v' + (i % 8 === 0 ? 5 : 2.3))
  tick.setAttribute('transform', 'rotate(' + (360 * i) / 64 + ' 62 62)')
  column.appendChild(tick)
}
function clearHUD(hide = !document.body.classList.contains('clear')) {
  document.body.classList.toggle('clear', hide)
}
function show(index, period = night) {
  n = (Math.round(index) + 67) % 67
  night = period
  const row = tracks[night][n]
  const flight = night ? 'Westbound' : 'Eastbound'
  const height = row.alt + ' altitude',
    direction = night ? -1 : 1
  const tag = n === 0 ? 'Departure' : n === 66 ? 'Back at the farm' : flight
  $('tag').textContent = tag + '   /   ' + (night ? 'Night' : 'Day')
  $('title').textContent = row.place
  $('height').textContent = height
  $('leg').textContent = n === 0 || n === 66 ? flight + ' lap' : 'Facing north'
  $('coords').textContent = row.coords.toUpperCase()
  $('day').setAttribute('aria-pressed', String(!night))
  $('night').setAttribute('aria-pressed', String(!!night))
  const v = row.dist
  const angle = v / 15
  const a = Math.min(Math.PI * 2 - 0.0001, angle)
  const x = 62 + direction * 47.5 * Math.sin(a),
    y = 62 + 47.5 * Math.cos(a)
  $('travel').setAttribute(
    'd',
    v < 0.001
      ? 'M62 109.5'
      : 'M62 109.5 A47.5 47.5 0 ' + (a > Math.PI ? 1 : 0) + ' ' + night + ' ' + x + ' ' + y,
  )
  $('dot').setAttribute('cx', x)
  $('dot').setAttribute('cy', y)
  $('km').textContent = v.toFixed(2)
  $('distance').textContent = '94.25 km lap'
  $('count').textContent = String(n + 1).padStart(2, '0') + ' / 67'
  slider.value = n
  slider.style.setProperty('--fill', (100 * n) / 66 + '%')
  slider.setAttribute(
    'aria-valuetext',
    flight +
      ', ' +
      (n + 1) +
      ' of 67, ' +
      row.place +
      ', ' +
      v.toFixed(2) +
      ' kilometres around the station',
  )
  scene.alt = row.place + ', ' + (night ? 'night' : 'day') + ' view. ' + row.coords + '. ' + height + '.'
  scene.src = 'data:image/jpeg;base64,' + row.jpg
}
function choose(i) {
  if (i !== night) show(n === 0 || n === 66 ? n : 66 - n, i)
}
function opposite() {
  const step = Math.max(0, Math.min(64, n - 1))
  show(1 + ((step + 32) % 64))
}
function help() {
  clearHUD(false)
  dialog.showModal()
  dialog.scrollTop = 0
}
$('day').onclick = () => choose(0)
$('night').onclick = () => choose(1)
$('more').onclick = help
$('hide').onclick = () => clearHUD(true)
$('close').onclick = () => dialog.close()
$('next').onclick = () => show(n + 1)
$('prev').onclick = () => show(n - 1)
$('jump').onclick = $('against').onclick = opposite
slider.oninput = () => show(+slider.value)
scene.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return
  scene.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, n }
}
scene.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const delta = e.clientX - drag.x
  const step = Math.round(delta / Math.max(20, innerWidth / 30))
  if (step || Math.abs(delta) > 7) drag.moved = true
  const k = (drag.n - step + 134) % 67
  if (k !== n) show(k)
}
scene.onpointerup = (e) => {
  if (
    drag &&
    drag.id === e.pointerId &&
    !drag.moved &&
    Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8
  )
    clearHUD()
  drag = null
}
scene.onlostpointercapture = scene.onpointercancel = () => {
  drag = null
}
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.ctrlKey || e.metaKey || e.altKey) return
  switch (e.key.toLowerCase()) {
    case 'arrowleft':
    case 'a':
      show(n - 1)
      break
    case 'arrowright':
    case 'd':
      show(n + 1)
      break
    case 'home':
      show(0)
      break
    case 'end':
      show(66)
      break
    case 'u':
      if (!e.repeat) opposite()
      break
    case 't':
      if (!e.repeat) choose(1 - night)
      break
    case 'escape':
      clearHUD(false)
      break
    case 'h':
      if (!e.repeat) clearHUD()
      break
    case '?':
      help()
      break
    case 'tab':
      clearHUD(false)
      return
    default:
      return
  }
  e.preventDefault()
})
show(0)
