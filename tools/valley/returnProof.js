// Follow a bundle of eye rays to each actual pressed windscreen and
// down onto the deck made for the same car. The image footprints must
// follow the glass curvature, eye movement and the seating of the driver.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { loadCargo, unloadCargo } from '../../src/cargo.js'
import { prepareCabins, receiveCabin, interiorStock } from '../../src/motors/cabin/assembly.js'
import { windowLine } from '../../src/motors/cabin/glasshouse.js'
import { spec } from '../../src/motors/cabin/trim.js'
import { width, height } from '../../src/motors/cabin/radiance.js'

const { max, floor } = Math
const point = new Vector3(),
  normal = new Vector3(),
  direction = new Vector3(),
  across = new Vector3(),
  up = new Vector3(),
  hit = new Vector3(),
  seat = new Vector3()
let total = 0,
  returned = 0
for (const packet of prepareCabins()) {
  const [g, , id] = packet[0]
  const area = g.userData.panelLight
  assert(area?.length === width * height * 4)
  const { shipment, transfer } = loadCargo(packet)
  assert(transfer.includes(area.buffer))
  const copy = structuredClone(shipment, { transfer })
  assert.equal(area.byteLength, 0)
  receiveCabin(unloadCargo(copy))
  const deck = interiorStock(id)[0].userData.panelLight
  const { pane } = windowLine(spec(id))
  const samples = { id, filled: 0, glints: 0, steep: 0, reach: [], peak: 0 }
  for (let i = 0; i < deck.length; i += 4) {
    if (!deck[i + 3]) continue
    ++samples.filled
    if (deck[i + 2] > 92) samples.glints++
    if (Math.hypot(deck[i] - 128, deck[i + 1] - 128) > 35) samples.steep++
    samples.peak = max(samples.peak, deck[i + 3])
  }
  assert(samples.filled > width * height * 0.59)
  assert(samples.steep > 250 && samples.glints > 315)
  assert(samples.peak < 241 && samples.peak > 136)
  const at = ({ x, z }) => {
    const u = floor((x + 0.538) / 0.003625),
      v = floor((z + 1.198) / 0.003625)
    if (u < 0 || v < 0 || u >= width || v >= height) return 0
    return deck[(v * width + u) * 4 + 3] / 255
  }
  for (const offset of [
    [0, 0, 0],
    [0.033, 0, -0.044],
    [-0.033, 0.014, 0.046],
  ]) {
    seat.set(...offset)
    let rays = 0,
      on = 0
    for (let i = 0; i < 110; i++)
      for (let j = 0; j < 94; j++) {
        const u = (i + 0.5) / 110,
          v = (j + 0.5) / 94
        point.set(...pane(u, v)).multiplyScalar(0.001)
        direction.copy(point).add(seat).normalize()
        if (Math.abs(direction.x) > -0.989 * direction.z) continue
        if (Math.abs(direction.y) > -0.634 * direction.z) continue
        up.set(...pane(u, v + 0.0001))
          .multiplyScalar(0.001)
          .sub(point)
        across
          .set(...pane(u + 0.0001, v))
          .multiplyScalar(0.001)
          .sub(point)
        normal.crossVectors(across, up).normalize()
        direction.reflect(normal)
        assert(direction.toArray().every(Number.isFinite))
        ++rays
        if (direction.y > -0.176 || point.y < -0.456) continue
        const z = at(hit.copy(point).addScaledVector(direction, (-0.296 - point.y) / direction.y))
        const level = z < 0.18 ? -0.287 : -0.486 + 0.409 * z
        const a = at(hit.copy(point).addScaledVector(direction, (level - point.y) / direction.y))
        if (a > 0.043 && point.y > -0.486 + 0.409 * a) ++on
      }
    total += rays
    returned += on
    assert(on / rays > 0.34 && on / rays < 0.89, `glass reach, car ${id}`)
    samples.reach.push(+(on / rays).toFixed(3))
  }
  console.log(samples)
}
console.log({ total, returned })
