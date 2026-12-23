// Measure the rear steps on the same plan as the street. The model
// uses a right-handed frame facing back into the yard. Include both
// sides of the circumference seam in this survey.
import { surveyImage } from '../../encode.js'
import { setHeightMap, shift, ground, roadGap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { suburbs, roadEdges } from '../../../src/counties/form.js'
import { lots, point, apart } from '../../../src/counties/lots.js'
import { hamlet, millEdge } from '../../../src/mill/plan.js'
import { millPlots } from '../../../src/mill/plots.js'
import { parade } from '../../../src/downtown/parade.js'
import { subdivision } from '../../../src/ribbon/town.js'
import { grade, clearanceOf, backLot } from '../../../src/counties/scullery.js'
import { ribbonPaving } from '../../../src/ribbon/survey.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { abs, min, max, hypot } = Math
setHeightMap(surveyImage().rgba)
streets()
const quick = process.argv.includes('--quick')
const waypoints = []
const bad = {},
  faults = [],
  types = {},
  shapes = {}
let buildings = 0,
  doors = 0,
  full = 0,
  stairs = 0,
  high = 0,
  low = 1e6,
  exposure = 1e6,
  foundation = 1e6,
  cross = 0,
  nearest = 1e6,
  seam = 0
const seen = new Map()
for (let i = -32; i <= 32; i++)
  for (let j = -31; j <= 31; j++) {
    if (
      quick &&
      ![
        [-32, -28],
        [-7, -8],
        [9, -21],
        [26, -7],
        [32, -28],
      ].some((p) => p[0] === i && p[1] === j)
    )
      continue
    const p = suburbs(i, j) || hamlet(i, j),
      r = parade(i, j),
      d = subdivision(i, j)
    const village = p || (!d && r ? r : null)
    const block = []
    for (const [kind, l] of Object.entries({
      mill: p?.mill && millPlots(p),
      county: p && !p.mill && lots(p),
      ribbon: d,
      arcade: r,
    }))
      if (l?.plots)
        for (const b of l.plots) {
          if (b.kind === 'granary') continue
          function issue(k, v) {
            const num = (bad[k] = (bad[k] || 0) + 1)
            if (num < 4) faults.push([i, j, kind, b.id, k, v])
          }
          const depth = clearanceOf(village, d, b)
          const t = backLot(b, depth),
            s = t.door
          if (abs(hypot(b.a, b.b) - 1) > 1e-5) issue('skew', b.a)
          if (i === -32) seen.set(j + ':' + b.seed + ':' + b.id, [depth, s])
          if (i === 32) {
            const test = seen.get(j + ':' + b.seed + ':' + b.id)
            if (
              !test ||
              test[0] !== depth ||
              !!test[1] !== !!s ||
              (s &&
                (test[1].count !== s.count ||
                  test[1].place !== s.place ||
                  abs(test[1].lift - s.lift) > 0.0001))
            )
              issue('seam', depth)
            seam++
            continue
          }
          buildings++
          const text = kind + ' ' + b.kind
          types[text] ??= [0, 0, 0]
          types[text][0]++
          if (depth > 2.2) types[text][2]++
          if (!s) continue
          doors++
          types[text][1]++
          shapes[s.count] = (shapes[s.count] || 0) + 1
          if (depth > 3.7) full++
          stairs += s.count
          const ox = p?.mill && b.edge == null
          const x = s.x,
            f = s.end
          const steps = s.tread * s.count + s.landing
          if (f > depth - 0.049 || abs(f - steps) > 0.0001 || abs(x) + s.width * 0.5 > b.w * 0.5 - 0.152)
            issue('fit', s.width)
          if (s.lift > 0.188 || s.lift < 0.0719 || (s.count && s.tread < 0.258)) issue('stair', s.lift)
          if (s.width < t.window + 0.127) issue('cover', s.width - t.window)
          const feet = point(b, -x, -b.d * 0.5 - f)
          const gl = ground(feet.x, feet.z) - b.y
          if (abs(gl - grade(b, x, f)) > 0.00011) issue('axis', gl)
          const centre = point(b, -x, -b.d * 0.5 - f * 0.5)
          const span = { ...centre, a: b.a, b: b.b, w: s.stone + 0.022, d: f + 0.063, site: b }
          if (roadGap(feet.x, feet.z) < 4.698) issue('highway', roadGap(feet.x, feet.z))
          if (ribbonPaving(feet.x, feet.z, 0.367)) issue('frontage', f)
          if (ox && millEdge(p, feet.x, feet.z) < 4.531) issue('village step', f)
          if (
            p &&
            !p.mill &&
            kind === 'county' &&
            roadEdges(p, feet.x - p.x - shift(feet.z), feet.z - p.z) < 3.036
          )
            issue('crossing', f)
          for (const o of block) {
            if (abs(o.x - centre.x) > 5 || abs(o.z - centre.z) > 5) continue
            const m = apart(o, span)
            nearest = min(nearest, m)
            if (m < 0.15) issue('neighbour', m)
          }
          block.push(span)
          for (let k = 0; k <= s.count; k++)
            for (let sign of [-1, -0.5, 0, 0.5, 1]) {
              const u = x + sign * (s.stone * 0.5 + 0.011)
              const v = s.landing + k * s.tread + 0.027
              const land = grade(b, u, v)
              const drop = s.top - k * s.lift - land
              const clearance = land - min(-0.4, b.min - b.y, gl - 0.391)
              foundation = min(clearance, foundation)
              if (clearance < 0.006) issue('hanging', clearance)
              exposure = min(exposure, drop)
              if (drop < 0.005) issue('under', drop)
              if (k === s.count) {
                high = max(high, drop)
                low = min(low, drop)
                if (drop > 0.29) issue('high', drop)
              }
            }
          const diff = abs(grade(b, x + s.stone * 0.5, f) - grade(b, x - s.stone * 0.5, f))
          cross = max(cross, diff)
          if (
            (i === -7 && j === -8 && kind === 'mill') ||
            (i === 9 && j === -21 && (kind === 'county' || kind === 'arcade')) ||
            (i === -32 && j === -28 && kind === 'ribbon')
          ) {
            const target = point(b, -x, -b.d * 0.5)
            const at = point(b, -x, -b.d * 0.5 - f - 2.619)
            waypoints.push({
              i,
              j,
              id: b.id,
              kind,
              business: b.kind,
              at,
              target,
              y: b.y + s.top,
              yaw: Math.atan2(b.b, -b.a),
              stone: s.stone,
              depth,
              ...s,
            })
          }
        }
  }
console.log(
  {
    quick,
    buildings,
    doors,
    full,
    steps: stairs,
    shapes,
    high,
    low,
    exposure,
    foundation,
    cross,
    nearest,
    seam,
    bad,
  },
  faults.slice(0, 12),
)
writeFileSync('qa/lab/stepIns.json', JSON.stringify({ quick, types, waypoints, issues: faults }))
assert.equal(Object.keys(bad).length, 0)
