// Terrain services run before the survey while the height field loads.
// Keep a null test here to avoid an import cycle through the landscape.
let active
export function rightOfWay(survey) {
  active = survey
}
export function infrastructure() {
  return active
}
export function setback(x, z, pad = 0, height = 2, y) {
  if (!active) return false
  return active.reserve(x, z, pad, height, y)
}
