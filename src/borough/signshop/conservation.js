// The values are fractional coverage except in the packed local
// checkpoint. Only the centres touched by the roller count as painted.
export const pad = 192
export const swath = 0.212
const edge = swath * pad * 0.5
const radius = pad * 0.036
const feather = 1.683
const { min, max, ceil, floor, hypot, abs } = Math
const label = 'meridian.signs.v1.'
export const paintedEnough = 0.977
const id = (i) => label + i

export function ledgers(get = () => localStorage, size = 16) {
  const stamps = new Float64Array(size)
  const boards = Array.from({ length: size }, () => new Uint8Array(pad * pad))
  let disk = true
  for (let i = 0; i < size; i++) {
    try {
      const data = get().getItem(id(i))
      if (!data) continue
      if (data[0] === '#') {
        const t = Number(data.slice(1))
        if (Number.isInteger(t) && t > 0 && t < 8640000000000000) {
          boards[i].fill(255)
          stamps[i] = t
        }
      } else {
        const packed = atob(data)
        if (packed.length !== (pad * pad) / 8) continue
        for (let j = 0; j < packed.length; j++) {
          const bits = packed.charCodeAt(j)
          for (let k = 0; k < 8; k++) boards[i][j * 8 + k] = ((bits >> k) & 1) * 255
        }
      }
    } catch {
      disk = false
    }
  }
  function save(i, complete = false) {
    try {
      if (complete) {
        get().setItem(id(i), '#' + stamps[i])
      } else {
        const paper = boards[i]
        let packed = ''
        for (let j = 0; j < paper.length; j += 8) {
          let n = 0
          for (let k = 0; k < 8; k++) n |= (paper[j + k] >> 7) << k
          packed += String.fromCharCode(n)
        }
        get().setItem(id(i), btoa(packed))
      }
      disk = true
    } catch {
      disk = false
    }
  }
  function finish(i) {
    stamps[i] = stamps[i] || Date.now()
    boards[i].fill(255)
    save(i, true)
  }
  const count = () => stamps.filter(Boolean).length
  return { stamps, boards, finish, save, count, durable: () => disk }
}

export function coverage(pixels) {
  let value = 0
  for (let i = 0; i < pixels.length; i++) value += pixels[i] >> 7
  return value / pixels.length
}

// The brush is a capsule swept along a piecewise linear path. Its
// short axis is vertical. Interpolate in paper units so a lost frame
// or a fast stylus never leaves a row of separate dabs.
export function conservation(panel) {
  const totals = new Uint16Array(64)
  let progress = 0
  function hit(x, y) {
    totals[floor(x / 24) + floor(y / 24) * 8]++
    progress++
  }
  for (let i = 0; i < panel.length; i++) if (panel[i] >= 128) hit(i % pad, floor(i / pad))
  const amount = () => progress / panel.length
  function dab(x, y) {
    const y0 = max(0, ceil(y - radius - feather))
    const y1 = min(pad - 1, floor(y + radius + feather))
    const rx = edge - radius
    const x0 = max(0, ceil(x - edge - feather))
    const x1 = min(pad - 1, floor(x + edge + feather))
    let changed = false
    for (let j = y0; j <= y1; j++) {
      const dy = (j - y) * (j - y)
      const offset = j * pad
      for (let k = x0; k <= x1; k++) {
        const t = k + offset
        if (panel[t] === 255) continue
        const dx = max(0, abs(k - x) - rx)
        const value = min(255, ((radius + 0.5 - Math.sqrt(dy + dx * dx)) * 255) | 0)
        if (value > panel[t]) {
          if (value >= 128 && panel[t] < 128) hit(k, j)
          panel[t] = value
          changed = true
        }
      }
    }
    return changed
  }
  function paint(u, v, x = u, y = v) {
    const dx = pad * (x - u),
      dy = pad * (v - y)
    const steps = min(192, ceil(hypot(dx, dy) / 2.16))
    let changed = false
    for (let j = 0; j <= steps; j++) {
      let q = j / (steps || 1)
      if (dab(u * pad - 0.5 + dx * q, (1 - v) * pad - 0.5 + dy * q)) changed = true
    }
    return changed
  }
  return { paint, amount, totals }
}
