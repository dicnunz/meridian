// A kerbside tree is trained on one leader before it is allowed to
// fork. Leave the roots alone and carry every branch (including its
// binding twigs) on the same curve. A bend in the profile polygon
// keeps the transition from mesh to distant crown in register.
const toe = 0.0226,
  bend = 0.092,
  slope = 0.646
export const splitAt = bend
// The lower bound includes the outer corners of unfurled sprays.
const bottom = [0.099, 0.148, 0.06, 0, 0.125, 0.136, 0.061, 0, 0.092, 0.156, 0.059, 0]
export function leader(model, w, gap, street) {
  if ((model & 3) === 3 || w < 4.21) return 0
  const clear = gap < 5.12 + w * 0.479
  if (!street && !clear) return 0
  // Spruces are not pollarded. Their lower branches are kept out
  // of the carriageway by the ordinary verge setback.
  if ((model & 3) === 2) return 0
  const t = bottom[model],
    h = clear ? 3.522 : 2.697
  return Math.max(0, (h - w * t) / (1 - slope * t))
}
export function leaderHeight(t, w, lift) {
  const u = Math.max(0, Math.min(1, (t - toe) / (bend - toe)))
  return t * w + lift * u * (1 - slope * t)
}
export const limbHeight = `
  float leaderRise(float t,float lift){
    return lift*clamp((t-${toe})/${bend - toe},0.,1.)*(1.-${slope}*t);
  }
`
