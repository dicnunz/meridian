// Standalone viewer. Decode only the selected stop. A new selection
// supersedes any images which are still waiting to be decoded.
addEventListener('DOMContentLoaded', () => {
  panoramaButtons(document.body)
  const get = (id) => document.getElementById(id)
  const { views, margin, sectors, perSector } = JSON.parse(get('photographs').textContent)
  get('photographs').remove()
  const field = get('field'),
    lens = get('lens'),
    strip = get('strip'),
    notes = get('instructions')
  const status = get('status'),
    ticks = get('ticks')
  const PI = Math.PI,
    rad = PI / 180,
    step = PI / 12
  const clip = (n, lo, hi) => Math.min(Math.max(n, lo), hi)
  const two = (n) => String(n).padStart(2, '0')
  const delta = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let sharpen = 0
  let yaw = 0,
    pitch = 0,
    angle = 94,
    focal = 0,
    current = -1,
    wanted = 0,
    generation = 0,
    box
  let previousTick = NaN,
    task = 0,
    paintTask = 0
  const sound = panoramaAudio(get('audio'), () => {
    const ticket = generation
    status.textContent = 'Sound unavailable on this device'
    status.hidden = false
    setTimeout(() => {
      if (ticket === generation) status.hidden = true
    }, 2700)
  })
  let engaged = false
  const asleep = () => document.body.classList.contains('minimal')
  function engage() {
    if (!engaged) {
      engaged = true
      document.body.classList.add('dismissed')
    }
  }
  function minimal(on = !asleep()) {
    engage()
    document.body.classList.toggle('minimal', on)
    get('hud').inert = on
    field.focus({ preventScroll: true })
  }
  function compass() {
    const offset = Math.round(yaw / step)
    if (previousTick !== offset) {
      previousTick = offset
      const parts = []
      for (let k = -6; k <= 6; k++) {
        const i = (((offset + k) % 24) + 24) % 24
        const label = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i / 3] || String(i * 15)
        const item = document.createElement('span')
        item.textContent = label
        item.style.left = 39 * k + 'px'
        parts.push(item)
      }
      ticks.replaceChildren(...parts)
    }
    ticks.style.transform = 'translateX(' + 39 * (offset - yaw / step) + 'px)'
  }
  function show(moving = false) {
    clearTimeout(sharpen)
    paintTask = 0
    if (!box) return
    yaw = delta(yaw)
    pitch = clip(pitch, -PI / 2, PI / 2)
    angle = clip(angle, 28, 114)
    const w = field.clientWidth,
      h = field.clientHeight
    const long = Math.max(w, h),
      short = Math.min(w, h)
    focal = Math.max(long * 0.232, (Math.min(long, 1.68 * short) * 0.5) / Math.tan(rad * angle * 0.5))
    if (w && h) box.project(w, h, focal, yaw, pitch, margin, moving)
    if (moving) sharpen = setTimeout(() => show(), 129)
    get('plus').disabled = angle <= 28
    get('minus').disabled = angle >= 114 || focal <= long * 0.232
    const raised = pitch > 1.485
    const label = raised ? 'Look level' : 'Look straight up'
    get('up').setAttribute('aria-label', label)
    get('up').title = label + ' (U)'
    get('up').style.transform = raised ? 'rotate(180deg)' : ''
    compass()
    sound.turn(yaw, pitch)
  }
  function request() {
    if (!paintTask) paintTask = requestAnimationFrame(() => show(true))
  }
  function cancel() {
    get('drift').hidden = true
    cancelAnimationFrame(task)
    task = 0
  }
  function ease(y, p, a, ms = 430) {
    if (!box) return
    engage()
    cancel()
    const then = performance.now(),
      start = yaw,
      vertical = pitch,
      lens = angle
    const length = delta(y - start)
    const frame = (t) => {
      const f = clip((t - then) / ms, 0, 1)
      const r = f * f * (3 - 2 * f)
      yaw = start + length * r
      pitch = vertical + (p - vertical) * r
      angle = lens + (a - lens) * r
      request()
      if (f < 1) task = requestAnimationFrame(frame)
    }
    if (reduced.matches) frame(then + ms)
    else task = requestAnimationFrame(frame)
  }
  function pan() {
    if (!box) return
    const on = get('drift').hidden
    cancel()
    engage()
    if (!on) return
    get('drift').hidden = false
    let last = performance.now(),
      built = 0
    const turn = (t) => {
      const dt = Math.max(0, Math.min(0.085, (t - last) / 1000))
      last = t
      built = Math.min(1, built + dt * 1.23)
      yaw += 0.117 * dt * built * built * (3 - 2 * built)
      show(true)
      task = requestAnimationFrame(turn)
    }
    task = requestAnimationFrame(turn)
  }
  let printing = false
  function save() {
    if (!box || printing || current < 0) return
    engage()
    cancel()
    printing = true
    const id = generation
    const message = (text) => {
      printing = false
      if (generation !== id) return
      status.textContent = text
      status.hidden = false
      setTimeout(() => {
        if (generation === id && status.textContent === text) status.hidden = true
      }, 2560)
    }
    try {
      const loc = views[current]
      const photo = box.project(
        field.clientWidth,
        field.clientHeight,
        focal,
        yaw,
        pitch,
        margin,
        false,
        true,
      )
      photo.toBlob(
        (b) => {
          if (!b) return message('Could not save the photograph')
          const link = document.createElement('a')
          link.download = 'Meridian-' + loc.slug + '.jpg'
          link.href = URL.createObjectURL(b)
          document.body.appendChild(link)
          link.click()
          link.remove()
          setTimeout(() => URL.revokeObjectURL(link.href), 30000)
          message(loc.name + ' · ' + photo.width + ' × ' + photo.height)
        },
        'image/jpeg',
        0.955,
      )
    } catch {
      message('Could not save the photograph')
    }
  }
  function reset() {
    if (current < 0) return
    const loc = views[current]
    ease(loc.yaw, loc.pitch, loc.angle)
  }
  function sky() {
    ease(yaw, pitch > 1.485 ? 0 : PI / 2, Math.max(79, angle), 625)
  }
  const image = (bits) => {
    const img = new Image()
    img.draggable = false
    img.alt = ''
    img.src = 'data:image/webp;base64,' + bits
    return img
  }
  for (const [index, v] of views.entries()) {
    const button = document.createElement('button')
    button.setAttribute('aria-label', v.name)
    button.title = v.name + ' (' + (index + 1) + ')'
    button.append(image(v.preview))
    button.onclick = () => {
      engage()
      if (current === index && wanted === current) reset()
      else visit(index)
    }
    strip.append(button)
  }
  function centerThumbnail() {
    const selected = strip.children[current]
    if (!selected) return
    const a = selected.getBoundingClientRect(),
      b = strip.getBoundingClientRect()
    strip.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2
  }
  async function visit(index) {
    cancel()
    const ticket = ++generation
    wanted = (index + views.length) % views.length
    const loc = views[wanted]
    status.textContent = 'Opening ' + loc.name
    status.hidden = false
    const faces = loc.faces.map(image)
    try {
      await Promise.all(faces.map((img) => img.decode()))
    } catch (e) {
      if (generation === ticket) {
        status.textContent = 'Could not load this view. Select a photo to try again.'
        if (asleep()) minimal(false)
      }
      return
    }
    if (generation !== ticket) return
    cancel()
    current = wanted
    pitch = loc.pitch
    yaw = loc.yaw
    angle = loc.angle
    box = decodeCube(faces)
    lens.replaceChildren(box.layer)
    sound.switchTo(loc.slug, yaw, pitch)
    get('kind').textContent = two(current + 1) + ' · ' + loc.type
    get('name').textContent = loc.name
    get('pin').textContent = 'Map ' + two(loc.pin)
    get('elevation').textContent = Math.round(loc.height).toLocaleString('en-US') + ' m'
    const mins = Math.round(loc.hour * 60)
    get('hour').textContent = two(Math.floor(mins / 60)) + ':' + two(mins % 60)
    field.setAttribute('aria-label', loc.name)
    get('description').textContent = loc.detail
    document.title = loc.name + ' · Meridian 360°'
    for (const [k, item] of Array.from(strip.children).entries())
      item.setAttribute('aria-current', String(k === current))
    status.hidden = true
    centerThumbnail()
    show()
    return true
  }
  function change(n) {
    engage()
    visit(wanted + n)
  }
  const pointers = new Map()
  let last,
    drag = false,
    downAt = 0
  function reading() {
    const [a, b] = pointers.values()
    if (!b) return { x: a.x, y: a.y, span: 0 }
    return {
      x: (a.x + b.x) * 0.5,
      y: (a.y + b.y) * 0.5,
      span: Math.max(5, Math.hypot(a.x - b.x, a.y - b.y)),
    }
  }
  field.onpointerdown = (e) => {
    if (!box || e.button !== 0) return
    cancel()
    field.setPointerCapture(e.pointerId)
    if (!pointers.size) {
      drag = false
      downAt = performance.now()
    } else drag = true
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    last = reading()
  }
  field.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const point = reading(),
      dx = point.x - last.x,
      dy = point.y - last.y
    if (!drag && Math.hypot(dx, dy) < 4) return
    drag = true
    engage()
    if (last.span && point.span) {
      angle = clip((Math.atan((Math.tan(rad * angle * 0.5) * last.span) / point.span) * 2) / rad, 28, 114)
    }
    yaw -= Math.atan(dx / focal)
    pitch = clip(pitch + Math.atan(dy / focal), -PI / 2, PI / 2)
    last = point
    request()
  }
  function release(e) {
    if (!pointers.delete(e.pointerId)) return
    if (pointers.size) last = reading()
    else if (e.type === 'pointerup' && !drag && performance.now() - downAt < 390 && e.detail < 2) minimal()
  }
  field.onpointerup = field.onpointercancel = field.onlostpointercapture = release
  field.ondblclick = () => {
    minimal(false)
    reset()
  }
  field.addEventListener(
    'wheel',
    (e) => {
      if (!box || e.ctrlKey || e.metaKey) return
      e.preventDefault()
      engage()
      cancel()
      const amount = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 150 : 1)
      angle = clip(angle * Math.exp(clip(amount * 0.0013, -0.4, 0.4)), 28, 114)
      request()
    },
    { passive: false },
  )
  function zoom(steps) {
    ease(yaw, pitch, clip(angle * 1.28 ** steps, 28, 114), 185)
  }
  const big = document.fullscreenEnabled && document.documentElement.requestFullscreen
  get('full').hidden = get('fullKey').hidden = get('fullTip').hidden = !big
  async function toggleScreen() {
    engage()
    if (!big) return
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      status.textContent = 'Full screen is unavailable in this window'
      status.hidden = false
      const ticket = generation
      setTimeout(() => {
        if (ticket === generation) status.hidden = true
      }, 2600)
    }
  }
  document.onfullscreenchange = () => {
    const active = !!document.fullscreenElement
    const label = active ? 'Exit full screen' : 'Full screen'
    get('full').setAttribute('aria-label', label)
    get('full').title = label + ' (F)'
    get('fullDraw').setAttribute(
      'd',
      active ? 'M3 8H8V3M16 3V8H21M21 16H16V21M8 21V16H3' : 'M8 3H3V8M16 3H21V8M21 16V21H16M8 21H3V16',
    )
    request()
  }
  function help() {
    engage()
    cancel()
    if (notes.open) notes.close()
    else notes.showModal()
  }
  notes.onclick = (e) => {
    if (e.target === notes) {
      const b = notes.getBoundingClientRect()
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        notes.close()
    }
  }
  const directory = photoIndex({
    get,
    views,
    perSector,
    sectors,
    image,
    number: two,
    engage,
    here: () => current,
    focus: visit,
    stop: cancel,
    pan,
    save,
    sky: () => ({ yaw, pitch }),
  })
  const actions = {
    directory: directory.open,
    drift: cancel,
    prev: () => change(-1),
    next: () => change(1),
    help,
    audio: () => {
      engage()
      sound.toggle()
    },
    full: toggleScreen,
    hide: () => minimal(true),
    up: sky,
    centre: reset,
    plus: () => zoom(-1),
    minus: () => zoom(1),
  }
  for (const [name, fn] of Object.entries(actions)) get(name).onclick = fn
  const keys = {
    PageUp: 'prev',
    PageDown: 'next',
    '?': 'help',
    h: 'hide',
    b: 'audio',
    f: 'full',
    u: 'up',
    Home: 'centre',
    '+': 'plus',
    '=': 'plus',
    '-': 'minus',
  }
  const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || directory.sheet.open) return
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (key === '?' && !e.repeat) {
      e.preventDefault()
      help()
      return
    }
    if (notes.open) return
    if (key === ' ' && e.target.tagName !== 'BUTTON') {
      e.preventDefault()
      if (!e.repeat) pan()
      return
    }
    if (!e.repeat && key === 'm') return directory.open()
    if (!e.repeat && key === 'p') return save()
    if (key in arrows) {
      e.preventDefault()
      engage()
      cancel()
      const [x, y] = arrows[key],
        step = angle * rad * (e.shiftKey ? 0.147 : 0.041)
      yaw += step * x
      pitch = clip(pitch + step * y, -PI / 2, PI / 2)
      request()
    } else if (!e.repeat) {
      if (key === 'h' || (key === 'Escape' && asleep())) minimal(!asleep())
      else if (/^[1-9]$/.test(key) && +key <= views.length) {
        engage()
        visit(+key - 1)
      } else if (key in keys) {
        e.preventDefault()
        actions[keys[key]]()
      }
    }
  })
  addEventListener('resize', () => {
    request()
    centerThumbnail()
  })
  const start = views.findIndex((v) => v.slug === new URLSearchParams(location.search).get('look'))
  visit(start >= 0 ? start : 0)
})
