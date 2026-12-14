// Render the two views which exposed the clipped lake mirror and dark
// lane lines. Geometry and paint are evaluated in the compiled game.
import assert from 'node:assert/strict'
import fs from 'node:fs'

export async function glasswater(page, folder) {
  const results = []
  for (const [name, hour, pitch, scale] of [
    ['lake', 14.25, 0.19, '1'],
    ['pavement', 14.25, -0.05, '1'],
    ['pendants', 21, -0.05, '1'],
    ['compact', 21, -0.05, '0.54'],
  ]) {
    const result = await page.evaluate(
      ({ hour, pitch, scale }) => {
        const { renderer, p, U, frame, visit, places, settings } = check
        visit(places[2])
        p.pitch = pitch
        Object.assign(settings, { hour, scale, weather: 0, fov: 65 })
        frame(performance.now(), undefined, 25.45)
        const gl = renderer.getContext()
        const { width: w, height: h } = renderer.domElement
        const raw = new Uint8Array(w * h * 4)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw)
        const rows = (x0, x1, y0, y1) => {
          let dark = 0,
            count = 0,
            peak = 0,
            power = 0,
            golden = 0
          for (let y = Math.round((h * y0) / 486); y < (h * y1) / 486; y++) {
            for (let x = Math.round((w * x0) / 864); x < (w * x1) / 864; x++) {
              const i = 4 * ((h - 1 - y) * w + x)
              const r = raw[i],
                g = raw[i + 1],
                b = raw[i + 2]
              const light = (r + g + b) / 3
              if (light < 99) dark++
              if (r > 119 && r - b > 75) golden++
              peak = Math.max(peak, r - b)
              power += light
              count++
            }
          }
          return { dark: dark / count, mean: power / count, peak, golden: golden / count }
        }
        let unfilled = null
        if (U.mirrorMap.value) {
          const target = U.mirrorMap.value.renderTarget
          const data = new Uint8Array(target.width * target.height * 4)
          renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, data)
          let empty = 0
          for (let i = 3; i < data.length; i += 4) if (!data[i]) empty++
          unfilled = (empty * 4) / data.length
        }
        return {
          image: renderer.domElement.toDataURL('image/jpeg', 0.95),
          left: rows(60, 252, 317, 339),
          right: rows(624, 804, 317, 339),
          stripes: rows(405, 459, 326, 357),
          junction: rows(405, 459, 419, 466),
          w,
          h,
          unfilled,
          alpha: renderer.getClearAlpha(),
          error: gl.getError(),
          mode: p.mode,
          lost: gl.isContextLost(),
          reflectance: U.reflectance.value,
        }
      },
      { hour, pitch, scale },
    )
    const { image, ...measures } = result
    results.push({ name, ...measures })
    fs.writeFileSync(folder + '/bridge-' + name + '.jpg', Buffer.from(image.split(',')[1], 'base64'))
    fs.writeFileSync(folder + '/bridge.json', JSON.stringify(results, null, 2))
    console.log('Causeway', name, JSON.stringify(measures))
  }
  const trips = []
  for (const [name, heading] of [
    ['north', 0],
    ['west', -Math.PI / 2],
    ['south', Math.PI],
    ['east', Math.PI / 2],
  ]) {
    const trip = await page.evaluate(
      ({ heading, name }) => {
        const { mode, cruise, landAt, places, p, move, settings, frame, renderer, camera } = check
        const { x, z } = places[2]
        const dx = Math.sin(heading),
          dz = -Math.cos(heading)
        Object.assign(settings, { hour: name === 'west' ? 20.95 : 14.25, weather: 0, scale: '1' })
        landAt(x - dx * 44, z - dz * 44, heading, -0.04)
        p.driveCam = 0
        mode('drive')
        cruise()
        const distance = () => dx * (p.x - x) + dz * (p.z - z)
        let ticks = 0,
          low = Infinity,
          high = -Infinity
        const advance = (goal) => {
          while (distance() < goal && ticks < 3600) {
            move(1 / 60)
            low = Math.min(low, p.y)
            high = Math.max(high, p.y)
            ticks++
          }
        }
        advance(-17)
        frame(performance.now(), undefined, p.now)
        const image = renderer.domElement.toDataURL('image/jpeg', 0.95)
        const gl = renderer.getContext()
        const from = distance()
        advance(24)
        return {
          image,
          name,
          ticks,
          from,
          to: distance(),
          mode: p.mode,
          low,
          high,
          cruise: !!p.cruise,
          finite: [p.x, p.y, p.z, p.heading, ...camera.matrixWorld.elements].every(Number.isFinite),
          error: gl.getError(),
          lost: gl.isContextLost(),
        }
      },
      { heading, name },
    )
    const { image, ...entry } = trip
    trips.push(entry)
    fs.writeFileSync(folder + '/approach-' + name + '.jpg', Buffer.from(image.split(',')[1], 'base64'))
    fs.writeFileSync(folder + '/approaches.json', JSON.stringify(trips, null, 2))
    console.log('Driving', JSON.stringify(entry))
  }
  for (const trip of trips) {
    assert(trip.from < -14 && trip.to >= 24 && trip.ticks < 3600)
    assert(!trip.error && !trip.lost && trip.finite && trip.cruise && trip.mode === 'drive')
  }
  for (const r of results) {
    assert(!r.lost && !r.error && r.mode === 'walk')
    assert.equal(r.alpha, 1)
    if (r.name === 'compact') {
      assert.equal(r.unfilled, null)
      assert.equal(r.reflectance, 0)
    } else {
      assert(r.reflectance > 0.9 && r.unfilled > 0 && r.unfilled < 1)
    }
    if (r.name === 'lake') {
      assert(r.left.dark < 0.06 && r.right.dark < 0.06)
    } else {
      assert(r.stripes.golden > 0.04 && r.junction.golden < 0.024)
    }
  }
}
