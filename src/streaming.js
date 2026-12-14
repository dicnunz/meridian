// Small work queue shared by the tile generators. Nearby collision geometry
// always wins. Work on the outer rings can span several animation frames.
// Explicit stills, cuts and large jumps need a complete new view immediately.
let previousX = NaN,
  previousY = NaN,
  previousZ = NaN
let force = true,
  spent = 0,
  quota = 2.1
export function openStream(p, exact = false, reduced = false) {
  const d = Math.max(Math.abs(p.x - previousX), Math.abs(p.y - previousY), Math.abs(p.z - previousZ))
  previousX = p.x
  previousY = p.y
  previousZ = p.z
  force = exact || !(d < 72)
  spent = 0
  quota = reduced ? 1.45 : 2.1
}
export function roomToBuild() {
  return force || spent < quota
}
export function charge(start) {
  spent += performance.now() - start
}
export function fullView() {
  return force
}
export function pendingBudget() {
  return { force, spent, quota }
}
