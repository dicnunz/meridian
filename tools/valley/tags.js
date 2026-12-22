// Follow a registration from a bay to the chase lens, back to the
// kerb, then into the physical contact pool after a side impact.
import assert from 'node:assert/strict'
import { shoreline as base } from '../../src/works/bounds.js'
import { emboss, bayId } from '../../src/motors/issue.js'
export async function audit(page, o = {}) {
  const observations = []
  const key = bayId('intake-visitor'),
    reference = emboss(key, {})
  const observe = async (label) => {
    const snapshot = await page.evaluate(
      ({ key, label }) => {
        const { scene, p, renderer, U, frame, camera } = check
        frame(performance.now(), undefined, p.now)
        const found = scene.children.filter(
          (m) => m.visible && m.userData.kind === 'motor' && m.userData.serial === key,
        )
        const result = { label, found: found.length, mode: p.mode, borrow: p.borrow?.id, step: !!p.carStep }
        if (found.length) {
          const body = found[0]
          body.onBeforeRender(renderer, scene, camera, body.geometry, body.material)
          result.x = body.position.x
          result.z = body.position.z
          result.code = U.issueCode.value.toArray()
          result.dents = body.userData.dents?.length || 0
        }
        result.error = renderer.getContext().getError()
        return result
      },
      { key, label },
    )
    observations.push(snapshot)
    console.log('plate', snapshot)
    assert.equal(snapshot.error, 0)
    assert.equal(snapshot.found, 1)
    assert.deepEqual(snapshot.code, [reference.x, reference.y])
    return snapshot
  }
  await page.evaluate((S) => {
    const { landAt, settings, p, nearby, keys } = check
    Object.assign(settings, { scale: 0.562, cycle: 0, hour: 14.21, weather: 0 })
    keys.clear()
    landAt(S.x - 3.859 + 1.85, S.z + 30.14, -Math.PI / 2, -0.11)
    p.driveCam = 0
    nearby()
  }, base)
  const at = await observe('at kerb')
  assert.equal(at.mode, 'walk')
  const finish = async () =>
    page.evaluate(() => {
      for (let k = 0; k < 360 && check.p.carStep; k++) check.move(1 / 120)
      check.nearby()
    })
  await page.keyboard.press('e')
  await finish()
  await page.keyboard.press('c')
  const driving = await observe('behind')
  assert.equal(driving.borrow, 'intake-visitor')
  await page.keyboard.press('c')
  await page.keyboard.press('e')
  await finish()
  const parked = await observe('returned')
  assert.equal(parked.mode, 'walk')
  assert.equal(parked.borrow, undefined)
  const hits = await page.evaluate((S) => {
    const { p, landAt, mode, move, keys, physicalTraffic } = check
    landAt(S.x + 5.4, S.z + 30.03, -Math.PI / 2, 0)
    mode('drive')
    Object.assign(p, {
      x: S.x + 5.4,
      z: S.z + 30.03,
      heading: -Math.PI / 2,
      yaw: -Math.PI / 2,
      v: 13,
      vx: -13,
      vz: 0,
      model: 4,
      driveCam: 3,
      dynamics: null,
      cruise: null,
    })
    keys.clear()
    let peak = 0
    for (let i = 0; i < 315; i++) {
      if (i === 50) keys.add('Space')
      move(1 / 60)
      peak = Math.max(peak, physicalTraffic.incidents.size)
    }
    keys.clear()
    return { peak, shunts: physicalTraffic.roadStats.shunts, dents: p.dents?.length, x: p.x, z: p.z }
  }, base)
  console.log('impact', hits)
  const damaged = await observe('struck')
  assert(hits.peak > 0 && hits.dents > 0)
  assert(damaged.dents > 0 && damaged.x < at.x - 0.82)
  return { summary: { observations: observations.length, hits, key, reference }, observations }
}
