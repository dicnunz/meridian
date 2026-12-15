// A number, a face and a good place to see it from the pavement.
// Addresses are in survey metres. No duplicate world-space artwork.
export const commissions = [
  [413760, 1, 89.567, 79.72, 'Station Square', 'Meadowgold'],
  [262208, 1, -221.2765, -191.8321, 'Swan Street', 'The Flyer'],
  [32768, 3, -997.7143, 94.4165, 'Station Square', 'Rowing Basin'],
  [536768, 3, 457.607, 9.28, 'Civic Walk', 'Polar Star'],
  [151682, 0, -328.35, -414.383, 'Lime Avenue', 'Morning Bell'],
  [541056, 3, 436.2367, 160.0541, 'Claybank', 'Saffron'],
  [344064, 4, -42.3674, -375.763, 'Mint Street', 'Violet Hour'],
  [565442, 0, 483.937, -266.35, 'North Esplanade', 'Glass Gardens'],
  [438336, 3, 158.712, -221.799, 'Calder Street', 'Brighton Frames'],
  [57344, 1, -904.8486, -120.5949, 'Linden Street', 'North Pier'],
  [90249, 0, -508.8673, -619.7029, 'Rim View', 'Home League'],
  [381120, 0, 73.2424, 619.1129, 'Fairfield', 'Southbound'],
  [65664, 3, -749.3962, 8.0987, 'Civic Walk', 'Morning Loaf'],
  [327682, 0, -161.0524, 318.871, 'Palmer Street', 'Match Point'],
  [184448, 1, -529.0013, 462.7741, 'Lower Crescent', 'Bluebird'],
  [471232, 3, 254.6439, 460.568, 'Orchard Hill', 'Horizon'],
]
const index = new Map(commissions.map(([id, facet], i) => [id, [facet, i]]))
export function commission(b, q) {
  const item = index.get(b.id)
  return item && item[0] === q.i ? item[1] : -1
}
// Remain below the eaves even on a slanted street. This is shared by
// the shader, the viewer on the pavement and the restoration controls.
export function paintedWall(b, q) {
  const h = b.top - b.base - b.lobby
  const y = b.base + b.lobby + 0.5 * h - 0.318
  const edge = Math.min(q.w - 1.024, h - 1.24, 18.2)
  const [dx, dz] = q.out
  const x = q.mid[0] + dx * 0.028
  const z = q.mid[1] + dz * 0.028
  const i = commission(b, q)
  const [id, facet, u, v, address, name] = commissions[i]
  const yaw = Math.atan2(x - u, v - z)
  return { id, facet, i, x, y, z, dx, dz, w: edge, address, name, u, v, yaw, bottom: b.base + b.lobby }
}
