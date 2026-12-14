import assert from 'node:assert/strict'
import {
  fieldAngle,
  focalLength,
  plateSize,
  focusScale,
  focusFrom,
  stops,
  inverseFocus,
  defocus,
  scaleLens,
  sliderLens,
} from '../src/photography.js'
let count = 0,
  maxError = 0,
  maxArea = 0
for (let aspect of [0.54, 9 / 16, 4 / 5, 1, 3 / 2, 16 / 9, 2, 2.485]) {
  for (let mm = 8; mm <= 280; mm++) {
    const v = fieldAngle(mm, aspect)
    assert(v > 1 && v < 147)
    assert(Math.abs(mm - focalLength(v, aspect)) < 0.00001)
    assert(Math.abs(mm - sliderLens(scaleLens(mm))) <= 1)
    for (let side of [1280, 1920, 2560, 3840]) {
      const [w, h] = plateSize(aspect, side)
      assert(Math.max(w, h) <= side)
      assert(Math.abs(w / h - aspect) < 0.0026)
      maxArea = Math.max(maxArea, w * h)
      let last = 1e15
      for (let f of stops) {
        const blur = defocus(h, aspect, mm, f, 4)
        assert(Number.isFinite(blur) && blur < last)
        last = blur
        count++
      }
    }
  }
}
assert.deepEqual(plateSize(16 / 9, 3840), [3840, 2160])
assert.deepEqual(plateSize(9 / 16, 3840), [2160, 3840])
for (let i = 0; i <= 1000; i++) {
  const m = focusFrom(i),
    check = focusScale(m)
  maxError = Math.max(maxError, Math.abs(check - i))
  assert(m >= 0.16 && m <= 2000 && Math.abs(check - i) < 0.05)
}
assert.equal(inverseFocus(2000), 0)
assert(defocus(2160, 16 / 9, 100, 1.4, 2) * 0.5 > 100)
console.log({ count, maxArea, maxError, diameterAtInfinity2m50mmF2: defocus(2160, 1.5, 50, 2, 2) })
