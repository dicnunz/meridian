// The civic core follows the ridge. On the west, broad warehouse plots
// and a sawtooth of smaller workshops descend in steps to the lake.
const { abs } = Math
const publicLand = new Set([
  2, 15, 23, 24, 31, 43, 50, 59, 68, 73, 86, 87, 88, 89, 90, 96, 106, 121, 129, 145, 149,
])
const entries = new Map([
  [2, 'Rowing Basin'],
  [15, 'Foundry Yard'],
  [23, 'Basin Gardens'],
  [24, 'Mill Park'],
  [31, 'Smithy Square'],
  [43, 'Ampère Place'],
  [50, 'Glass Market'],
  [59, 'Tailors’ Green'],
  [68, 'Fairfield Lawn'],
  [73, 'Parade Ground'],
  [86, 'Pear Walk'],
  [87, 'North Gate'],
  [88, 'The Glass Exchange'],
  [89, 'Exchange Square'],
  [90, 'Palm Walk'],
  [96, 'Warwick Square'],
  [106, 'Victory Lawn'],
  [121, 'Selene Steps'],
  [129, 'Observatory Park'],
  [145, 'East Meadow'],
  [149, 'North Common'],
])
export function quarter(f) {
  const { cx: x, cz: z } = f
  if (f.rotary) return x < 0 ? 'Lily Circus' : 'Victory Gardens'
  if (x < -730) return z > 72 ? 'Foundry' : 'The Quays'
  if (abs(z) > 492) return 'The Crescents'
  if (z > 285 || z < -286) return z > 0 ? 'South Gardens' : 'Lily Hill'
  if (x > 304) return 'Museum Hill'
  if (x < -386) return 'Mill Park'
  if (x < -132) return z > 0 ? 'Lanterns' : 'Glass Market'
  if (x > 147) return 'The Triangle'
  return 'The Exchange'
}
export const publicSpace = (f) => f.rotary || publicLand.has(f.index)
export const squareName = (f) => entries.get(f.index) || (f.rotary ? quarter(f) : null)
// 18 brick courts, 19 grass and turf, 20 station granite, 21 industry,
// 22 warm play gravel. The station approach has room for a tramway.
export function floorType(f) {
  const n = f.index
  if (f.rotary) return 19
  if (n >= 86 && n <= 90) return [20, 19, 20, 20, 19][n - 86]
  if ([2, 15, 31, 43, 50, 73, 96, 121].includes(n)) return 20
  if (publicSpace(f)) return 19
  const q = quarter(f)
  if (q === 'The Crescents' || q === 'Museum Hill' || q === 'Lily Hill' || q === 'South Gardens') return 19
  if (q === 'Foundry' || q === 'The Quays') return 21
  return 18
}
