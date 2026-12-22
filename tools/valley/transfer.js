// Evaluate the real Use key path at measured fractions of the step.
// Only the simulation clock is stopped between frame captures.
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
import { shoreline as base } from '../../src/works/bounds.js'
export async function audit(page, o) {
  const dir = 'qa/works/tmp/' + (o.dir || 'transfer')
  mkdirSync(dir, { recursive: true })
  const views = []
  const variant = o.id ?? 5
  const s = o.side ?? -1
  const h = variant === 1 ? -0.0313 : Math.PI + 0.0225
  const x = base.x + (variant === 1 ? -9.811 : -3.859)
  const z = base.z + (variant === 1 ? 29.874 : 30.14)
  const open = await page.evaluate(
    ({ o, s, h, x, z }) => {
      const { settings, p, landAt, nearby } = check
      Object.assign(settings, {
        scale: o.scale || 0.635,
        fov: o.fov || 65,
        hour: o.hour || 15.885,
        cycle: 0,
        lamp: false,
        weather: o.weather || 0,
      })
      const distance = o.stand || 1.92
      landAt(
        x + s * distance * Math.cos(h) - 0.24 * Math.sin(h),
        z + s * distance * Math.sin(h) + 0.24 * Math.cos(h),
        h - s * 1.412,
        -0.266,
      )
      p.driveCam = o.chase ? 3 : 0
      nearby()
      return [
        p.x,
        p.y,
        p.z,
        p.mode,
        document.getElementById('verb').textContent,
        check.blocked(p.x, p.y, p.z),
      ]
    },
    { o, s, h, x, z },
  )
  console.log('approach', open)
  assert.equal(open[4], 'Get in')
  async function view(tag, t) {
    const result = await page.evaluate(
      ({ tag, t }) => {
        const { settings, p, renderer, frame, scene, U } = check
        const cv = renderer.domElement,
          gl = renderer.getContext()
        const a = performance.now()
        frame(a, undefined, t ?? p.now)
        const cpu = performance.now() - a
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const photo = cv.toDataURL('image/jpeg', 0.969).split(',')[1]
        const ob = scene.children.filter((m) => m.visible && m.userData.gate && m.userData.kind === 'motor')
        const dash = scene.children.find((m) => m.visible && m.userData.piece === 'dashboard')
        const d = p.carStep
        const f = (n) => +n.toFixed(3)
        return {
          tag,
          t,
          cpu: f(cpu),
          total: f(performance.now() - a),
          photo,
          mode: p.mode,
          model: p.model,
          glass: ob.length,
          leaf: d?.angle,
          side: d?.hand,
          lat: d?.foot,
          gate: ob[0]?.userData?.gate,
          dash: dash?.geometry?.index?.count,
          world: U.openCabin?.value,
          eye: U.eye.value.toArray().map(f),
          code: gl.getError(),
          w: cv.width,
          h: cv.height,
        }
      },
      { tag, t },
    )
    const { photo, ...r } = result
    assert(photo.length > 5100)
    assert.equal(r.code, 0)
    writeFileSync(dir + '/' + tag + '.jpg', Buffer.from(photo, 'base64'))
    console.log(tag, r.mode, r.eye.join(' '), r.total, r.glass, r.dash, r.world)
    views.push(r)
  }
  if (o.initial) await view('start')
  const transfer = async (reverse) => {
    await page.keyboard.press('e')
    const stage = await page.evaluate(() => {
      const { p } = check,
        d = p.carStep
      return {
        mode: p.mode,
        now: p.now,
        car: p.borrow?.id,
        hand: d?.hand,
        time: d?.start,
        length: d?.length,
        model: p.model,
      }
    })
    console.log('stage', stage)
    assert.equal(stage.mode, reverse ? 'walk' : 'drive')
    assert.equal(stage.model, variant)
    assert(stage.length > 1)
    const a = reverse
      ? o.exit || [0.38, 0.52, 0.72]
      : o.slices || [0.165, 0.332, 0.449, 0.56, 0.643, 0.726, 0.836, 0.861, 0.952, 1]
    for (const sample of a) {
      await view((reverse ? 'r' : 'g') + Math.round(1000 * sample), stage.time + stage.length * sample)
    }
    if (a.at(-1) < 1) await view(reverse ? 'walk' : 'seat', stage.time + stage.length * 1.001)
  }
  await transfer(false)
  if (!o.leave) await transfer(true)
  return {
    summary: { frames: views.length, variant, s, world: views.filter((a) => a.world).length },
    views,
  }
}
