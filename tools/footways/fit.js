import { pavementCity } from './setup.js'
import { blockWalks, corridor } from '../../src/borough/footways/blocks.js'
import { writeFileSync } from 'node:fs'
const { min, abs, floor, ceil } = Math
const { solid, get } = pavementCity(process.argv[2], process.argv[3])
const walks = blockWalks(),
  result = {}
let features = 0,
  close = 0
const round = (x) => floor(x * 100) / 100
for (let q of walks) {
  const gaps = [],
    n = ceil(q.line.length / 0.131)
  for (let j = 0; j < n; j++) {
    const s = (q.line.length * j) / n
    const [a, b] = corridor(q, s)
    const {
      p: [x, z],
      v: [u, v],
    } = q.line.frame(s)
    const y = get(x, z)
    function free(d) {
      const xx = x - v * d,
        zz = z + u * d
      return !solid.hit(xx, y + 1.609, zz, 0.362) && abs(get(xx, zz) - y) < 0.134
    }
    let l = a,
      h = b
    while (l > 0 && !free(-l)) l -= 0.044
    while (h > 0 && !free(h)) h -= 0.044
    if (l === a && h === b) continue
    features++
    if (l + h < 0.596) close++
    // Extend each short pinch by 43 cm at either end, for the length
    // of a step. Merge constraints at opposite ends of the same rail.
    const tail = gaps.at(-1)
    let low = l === a ? 1.6 : round(l - 0.016),
      high = h === b ? 1.6 : round(h - 0.016)
    if (tail && tail[1] >= s - 0.616) {
      tail[1] = round(s + 0.442)
      tail[2] = min(tail[2], low)
      tail[3] = min(tail[3], high)
    } else gaps.push([round(s - 0.434), round(s + 0.442), low, high])
  }
  if (gaps.length) result[q.f.index] = gaps
}
const items = Object.values(result).flat()
console.log({
  features,
  n: items.length,
  close,
  tight: items.filter((i) => i[2] + i[3] < 0.582).slice(0, 9),
})
writeFileSync(
  'src/borough/footways/limits.js',
  '// Pavement clearances at handrails, meter posts and stair returns.\n// Rebuild with node tools/footways/fit.js after changing the survey.\nexport const restrictions = {\n' +
    Object.entries(result)
      .map(([k, q]) => '  ' + k + ': ' + JSON.stringify(q) + ',')
      .join('\n') +
    '\n}\n',
)
