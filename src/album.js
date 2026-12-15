import { hanging } from './shopFloor.js'
import { activePlot } from './cityPlans.js'
import { stockPrint, printFrame } from './lettering.js'
import { U } from './render.js'

const $ = (id) => document.getElementById(id)
const shots = []
let front = -1
const picture = (i) => shots[i] || stockPrint(i)

export function nearestPrint(p, d = activePlot(p)) {
  if (
    !d ||
    d.kind !== 0 ||
    (d.lift && d.width - (p.x - d.a) * d.side < 3.613 && Math.abs(p.z - d.b) < 2.316)
  )
    return -1
  const x = p.x - d.a,
    z = p.z - d.b
  let closest = -1,
    dist = 4.291
  for (let a of hanging(d)) {
    let u = a.x - x,
      v = a.z - z
    let r = Math.hypot(u, v)
    if (r >= dist || v * a.face >= 0 || Math.abs(u) > 2.388) continue
    if ((Math.sin(p.yaw) * u - Math.cos(p.yaw) * v) / Math.max(0.03, r) < 0.327) continue
    closest = a.index
    dist = r
  }
  return closest
}

export function expose(source, spot, time, weather, onPhoto, lens) {
  const image = document.createElement('canvas')
  const k = Math.min(1, 1752 / Math.max(source.width, source.height))
  image.width = Math.max(1, Math.round(k * source.width))
  image.height = Math.max(1, Math.round(k * source.height))
  const g = image.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.drawImage(source, 0, 0, image.width, image.height)
  const photo = { image, title: spot.name, spot, time, weather, lens }
  onPhoto?.(photo)
  return hangPrint(photo)
}
export function hangPrint(photo) {
  front = (front + 1) % 5
  shots[front] = photo
  printFrame(U.gallery.value.image, front, photo)
  U.gallery.value.needsUpdate = true
  return front + 1
}

export function exhibition(places, onVisit, say) {
  const tray = $('thumbnails'),
    large = $('printView')
  const mat = large.getContext('2d')
  const controls = []
  let selected = 0,
    room = null
  function mount(clear = false) {
    const { frame, pictures } = room
    const q = picture(selected)
    // Commit a separate copy, independent of subsequent gallery changes.
    const paper = document.createElement('canvas')
    if (!clear) pictures.imageFor(frame, q.image, paper)
    pictures.store(frame, clear ? null : q, paper, () => say?.('Session only · Local storage unavailable'))
    $('menu').close()
    say?.(
      clear ? 'Original artwork restored' : 'Hung in all twelve Guild Rooms · ' + pictures.labels[frame],
    )
  }
  $('originalArt').onclick = () => mount(true)
  function show(index = front < 0 ? 0 : front) {
    selected = (index + 5) % 5
    const item = picture(selected)
    $('albumName').textContent = item.title
    const text = item.spot
      ? ['Your photograph', item.lens, item.time, item.weather].filter(Boolean).join(' · ')
      : 'Habitat collection · ' + places[item.site].kind
    $('albumDetails').textContent = text
    $('albumIndex').textContent = '0' + (selected + 1) + ' / 05'
    $('albumGo').textContent = item.spot ? 'Return to spot' : 'Visit location'
    for (let [i, { button, canvas }] of controls.entries()) {
      const q = picture(i),
        photo = q.image
      button.setAttribute('aria-pressed', String(i === selected))
      button.setAttribute('aria-label', 'Photograph ' + (i + 1) + ' · ' + q.title)
      const g = canvas.getContext('2d')
      const k = Math.max(canvas.width / photo.width, canvas.height / photo.height)
      g.drawImage(
        photo,
        (canvas.width - photo.width * k) * 0.5,
        (canvas.height - photo.height * k) * 0.5,
        photo.width * k,
        photo.height * k,
      )
    }
    const { image } = item
    $('albumNote').hidden = !!room
    $('originalArt').hidden = !room || !room.pictures.held[room.frame]
    $('exhibitTitle').textContent = room ? room.pictures.labels[room.frame] : 'Lightwell Gallery'
    if (room) {
      const { frame, pictures } = room
      pictures.imageFor(frame, image, large)
      $('albumDetails').textContent = 'All twelve Guild Rooms · On this device'
      $('albumGo').textContent = 'Hang print'
    } else {
      large.width = image.width
      large.height = image.height
      mat.drawImage(image, 0, 0)
    }
    large.setAttribute('aria-label', item.title + ' · ' + text)
  }
  for (let i = 0; i < 5; i++) {
    const button = document.createElement('button'),
      canvas = document.createElement('canvas')
    canvas.width = 174
    canvas.height = 104
    button.append(canvas)
    button.onclick = () => show(i)
    tray.append(button)
    controls.push({ button, canvas })
  }
  $('albumGo').onclick = () => {
    if (room) return mount()
    const item = picture(selected)
    onVisit(item.spot || places[item.site])
  }
  $('albumPrev').onclick = () => show(selected - 1)
  $('albumNext').onclick = () => show(selected + 1)
  $('album').onkeydown = (e) => {
    if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return
    e.preventDefault()
    const focus = tray.contains(document.activeElement)
    show(selected + (e.code === 'ArrowRight' ? 1 : -1))
    if (focus) controls[selected].button.focus({ preventScroll: true })
  }
  let swiping
  large.onpointerdown = (e) => {
    swiping = e.clientX
    large.setPointerCapture(e.pointerId)
  }
  large.onpointerup = (e) => {
    if (swiping === undefined) return
    const dx = e.clientX - swiping
    if (Math.abs(dx) >= 25) show(selected + (dx > 0 ? -1 : 1))
    swiping = undefined
  }
  large.onpointercancel = () => {
    swiping = undefined
  }
  return (index) => {
    room = index?.pictures ? index : null
    show(room || index == null ? undefined : index)
  }
}
