import { test } from './slipTrial.js'
import { audit } from './slipRoute.js'
// Preflight the controls and DOM using the actual inputs. No drawing
// needed for these cases. studio.js also runs the graphical version.
await test(async (page) => {
  for (const rate of [24, 30, 48, 60, 90, 120, 144]) {
    const check = await audit(page, { samples: [], rate })
    console.log(rate, JSON.stringify(check.summary))
  }
})
