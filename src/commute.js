// The ten tables have four independently addressable places. Each one
// has an aisle of its own, on the window or the centre side of the booth.
export const cabins = []
const manifest = [
  13, 2, 0, 11, 0, 0, 18, 0, 0, 4, 8, 0, 3, 0, 0, 0, 21, 6, 0, 14, 0, 0, 7, 0, 1, 0, 0, 20, 0, 15, 0, 0, 5,
  0, 0, 0, 0, 0, 9, 17,
]
for (const flank of [-1, 1])
  for (let row = -12; row <= 12; row += 6)
    for (const end of [-1, 1])
      for (const edge of [-1, 1]) {
        const number = cabins.length
        const passenger = manifest[number]
        cabins.push({
          number,
          passenger,
          flank,
          row,
          end,
          edge,
          forward: row + end * 1.15,
          side: flank * (2.74 + 0.465 * edge),
          aisle: flank * (edge < 0 ? 1.215 : 4.356),
        })
      }
export function available(p) {
  if (p.mode !== 'rail') return null
  const r = p.rail
  if (r.seated) return r
  let best = null,
    range = 2.176
  for (const chair of cabins) {
    if (chair.passenger || Math.sign(r.side) !== chair.flank) continue
    const reach = Math.hypot(chair.forward - r.forward, chair.side - r.side)
    if (reach >= range) continue
    if ((chair.edge === 1 && Math.abs(r.side) < 2.49) || (chair.edge === -1 && Math.abs(r.side) > 3.06))
      continue
    best = chair
    range = reach
  }
  return best
}
export function passengers(p, t, people, head, base) {
  const { dir, line } = p.rail
  for (const chair of cabins) {
    const { flank, passenger, edge, end, number, forward, side } = chair
    if (!passenger) continue
    const theta = (-end * dir * Math.PI) / 2
    const x = head + dir * forward
    const z = p.z + dir * (side - p.rail.side)
    const role = number % 5 === 0 ? 'rest' : number % 3 === 1 ? 'chat' : 'listen'
    const angle = theta + end * flank * 0.095 * edge
    const look = role === 'listen' && edge > 0 ? -0.446 * flank * end : 0
    people.place(p, x, z, t + number * 1.527, passenger + line * 3, angle, 0, {
      base,
      role,
      aboard: true,
      look,
    })
  }
}
