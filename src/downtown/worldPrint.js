// A true-scale unwrapped chart for the map shops and the high street.
// Plot the surveyed arterial graph on a relief print of the same height
// field. Routes that cross the cut are folded onto both sides of the page.
import { raw, C, L, homeZ, piers } from '../land.js'
import { streets } from '../roads/state.js'
import { sample } from '../roads/chain.js'
import { world, wrapDelta } from '../roads/frame.js'
import { bell } from '../bell/survey.js'
import { observatory } from '../receiver.js'
const points = [
  ['Haven Ridge', 0, homeZ],
  ['Aurora Quay', piers[1].x, piers[1].z],
  ['Solstice', (26 * C) / 64, (3 * L) / 64],
  ['Kestrel', observatory.x, observatory.z],
  ['Bellwether', bell.x, bell.z],
  ['North lock', C / 32, -49350],
]
const { min, max, abs, ceil } = Math
export function worldPrint(g) {
  const net = streets()
  const w = 444,
    h = 471
  const left = 34,
    top = 177
  const px = (x) => left + (x / C + 0.5) * w,
    py = (z) => top + (z / L + 0.5) * h
  const relief = g.createImageData(w, h)
  const data = relief.data
  let prev = new Float32Array(w),
    last = 0
  for (let j = 0, i = 0; j < h; j++)
    for (let k = 0; k < w; k++, i += 4) {
      const level = raw(((k + 0.5) / w - 0.5) * C, ((j + 0.5) / h - 0.5) * L)
      const h0 = max(-17, min(26, (level - last) * 0.191 + (level - prev[k]) * 0.186))
      const zone =
        level < 0
          ? [81, 132, 137]
          : level < 12
            ? [215, 202, 155]
            : level < 68
              ? [181, 182, 136]
              : level < 135
                ? [134, 154, 117]
                : level < 201
                  ? [94, 132, 102]
                  : level < 324
                    ? [126, 130, 103]
                    : level < 432
                      ? [171, 161, 129]
                      : [207, 202, 178]
      const step = level <= 0 ? max(-21, level * 0.165) : 0
      const n = h0 + step
      data[i] = zone[0] + n
      data[i + 1] = zone[1] + n
      data[i + 2] = zone[2] + n
      data[i + 3] = 255
      prev[k] = last = level
    }
  const t = g.getTransform()
  g.putImageData(relief, t.e + left, t.f + top)
  g.save()
  g.beginPath()
  g.rect(left, top, w, h)
  g.clip()
  const ink = '#17353b',
    paper = '#f5eedc',
    rust = '#c35735'
  // At station scale there are just seven pixels between typical
  // intersections. Add samples at the longer turns and diagonal passes.
  if (net) {
    g.beginPath()
    for (const e of net.edges) {
      const n = max(3, ceil(e.length / 423))
      let last, previous
      for (let j = 0; j <= n; j++) {
        const u = e.lo + ((e.hi - e.lo) * j) / n
        const p = world(e.f, u, sample(e, u))
        const x = px(wrapDelta(p.x)),
          z = py(p.z)
        if (j === 0) g.moveTo(x, z)
        else {
          if (abs(last - x) > w * 0.5) {
            const sign = last > x ? 1 : -1
            g.lineTo(x + sign * w, z)
            g.moveTo(last - sign * w, previous)
          }
          g.lineTo(x, z)
        }
        last = x
        previous = z
      }
    }
    g.strokeStyle = '#f6e6bb'
    g.lineWidth = 0.82
    g.stroke()
    g.fillStyle = ink
    for (let node of net.nodes)
      if (node && node.flags & 1) g.fillRect(px(wrapDelta(node.x)) - 0.94, py(node.z) - 0.94, 1.88, 1.88)
  }
  g.fillStyle = 'rgba(248,249,231,.367)'
  for (let j = 0; j < 10; j++) g.fillRect(left, top + (h * j) / 10, w, 0.54)
  for (let i = 0; i < 10; i++) g.fillRect(left + (w * i) / 10, top, 0.54, h)
  g.font = 'bold 12.5px Arial, sans-serif'
  for (let [name, x, z] of points) {
    const a = px(x),
      b = py(z)
    const wide = g.measureText(name).width + 11
    const l = a > left + w * 0.68 ? a - wide - 7 : a + 7
    const y = b + (z < -42000 ? 16 : name === 'Bellwether' ? 16 : -13)
    g.strokeStyle = ink
    g.lineWidth = 1.5
    g.beginPath()
    g.moveTo(a, b)
    g.lineTo(l > a ? l + 2 : l + wide - 2, y)
    g.stroke()
    g.fillStyle = ink
    g.fillRect(l, y - 10, wide, 19)
    g.fillStyle = paper
    g.fillText(name, l + 5.5, y + 4)
    g.beginPath()
    g.arc(a, b, 4.35, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = rust
    g.beginPath()
    g.arc(a, b, 2.82, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
  g.save()
  g.strokeStyle = ink
  g.lineWidth = 1.9
  g.strokeRect(left - 5, top - 5, w + 10, h + 10)
  for (let i = 0; i < 4; i++) {
    const unit = (5000 * w) / C
    g.fillStyle = i % 2 ? rust : ink
    g.fillRect(left + unit * i, 679, unit + 0.22, 7)
  }
  g.fillStyle = ink
  g.font = 'bold 15px monospace'
  g.fillText('20 km', left + 105, 687)
  g.fillText('INTERIOR SURVEY', 339, 687)
  g.font = 'bold 25px Georgia, serif'
  g.fillText('94.25 km around   /   100 km end to end', left, 741, w)
  g.restore()
}
