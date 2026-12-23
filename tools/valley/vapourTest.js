// Swap the fourth cell channel in a running shader review. Verify the
// three original lanes in the viewer as well as in the offline field test.
import { cells } from '../../src/valley/cells.js'
export async function audit(page, o = {}) {
  await page.addScriptTag({ content: 'window.pocketStudy=' + cells.toString() })
  return page.evaluate(
    ({ off }) => {
      const texture = check.U.cloudNoise.value
      const a = texture.image.data
      const before = a.slice()
      const t = performance.now()
      if (off) for (let i = 3; i < a.length; i += 4) a[i] = 255
      else pocketStudy(a)
      const ms = performance.now() - t
      let same = 0,
        mean = 0,
        old = 0,
        changed = 0
      for (let i = 0; i < a.length; i += 4) {
        if (before[i] !== a[i] || before[i + 1] !== a[i + 1] || before[i + 2] !== a[i + 2])
          throw Error('lost weather field')
        same++
        if (before[i + 3] !== a[i + 3]) changed++
        mean += a[i + 3]
        old += before[i + 3]
      }
      texture.needsUpdate = true
      delete window.pocketStudy
      return { summary: { ms, old: old / (same * 255), mean: mean / (same * 255), same, changed } }
    },
    { off: o.off },
  )
}
