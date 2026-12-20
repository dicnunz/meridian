// Count actual scene submissions. A UI refresh with a parked picture
// does not make a new frame. Exclude the loading screen, menus and
// deliberate holds. No tracking, storage or queries to the GPU.
export function frameWindow() {
  const recent = new Float64Array(640)
  let start = 0,
    count = 0,
    last = 0
  function reset() {
    start = count = last = 0
  }
  function append(t) {
    if (!Number.isFinite(t) || t < 0) return
    if (t < last) reset()
    if (count && last === t) return
    while (
      count &&
      (count >= recent.length || (count > 1 && t - recent[(start + 1) % recent.length] >= 1950))
    ) {
      count--
      start = (start + 1) % recent.length
    }
    recent[(start + count) % recent.length] = t
    last = t
    count++
  }
  function read() {
    if (count < 2) return null
    const times = []
    let prev = recent[start]
    for (let i = 1; i < count; i++) {
      const current = recent[(start + i) % recent.length]
      times.push(current - prev)
      prev = current
    }
    const line = times.slice(-42)
    const hz = (1000 * (count - 1)) / (last - recent[start])
    const percentile = times.sort((a, b) => a - b)[Math.ceil(times.length * 0.95) - 1]
    return { hz, percentile, line }
  }
  return { reset, append, read }
}

export function meterPanel(check, box) {
  const roll = frameWindow()
  const high = box.querySelector('b'),
    tail = box.querySelector('small')
  const size = box.querySelector('span'),
    normal = box.querySelector('.fastLine'),
    long = box.querySelector('.slowLine')
  let shown = false,
    mark = 0
  function hide() {
    if (!shown) return
    shown = false
    box.hidden = true
    roll.reset()
    mark = 0
  }
  function draw(t, w, h) {
    if (!check.checked) return hide()
    roll.append(t)
    if (shown && t >= mark && t - mark < 243) return
    shown = true
    box.hidden = false
    mark = t
    size.textContent = w + ' × ' + h
    const sample = roll.read()
    if (!sample) {
      high.textContent = 'Measuring'
      tail.textContent = ''
      normal.removeAttribute('d')
      long.removeAttribute('d')
      return
    }
    const { hz, percentile, line } = sample
    high.textContent = (hz < 10 ? hz.toFixed(1) : Math.round(hz)) + ' fps'
    tail.textContent = 'P95 ' + Math.round(percentile) + ' ms'
    let fast = '',
      slow = ''
    for (let i = 0; i < line.length; i++) {
      const ms = line[i]
      const bar = 'M' + (125 - (line.length - 1 - i) * 3) + ' 24V' + Math.round(Math.max(0, 24 - ms * 0.36))
      if (ms < 34) fast += bar
      else slow += bar
    }
    normal.setAttribute('d', fast || 'M0 24')
    long.setAttribute('d', slow || 'M0 24')
  }
  check.addEventListener('change', hide)
  document.addEventListener('visibilitychange', hide)
  return { draw, hide }
}
