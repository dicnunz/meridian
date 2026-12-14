// Lens and sensor arithmetic is independent of the screen and canvas
// resolution. Use millimetres for the lens and metres for the subject.
const { max, min, round, atan, tan, PI, log2 } = Math
export const stops = [1.2, 1.4, 1.8, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 0]
export const formatHeight = (aspect) => (aspect < 1 ? Math.min(36, 24 / aspect) : Math.min(24, 36 / aspect))
export const fieldAngle = (mm, ratio) => (atan((0.5 * formatHeight(ratio)) / mm) * 360) / PI
export const focalLength = (angle, ratio) => (formatHeight(ratio) / tan((angle * PI) / 360)) * 0.5
export function plateSize(ratio, maximum, area = 9830400) {
  const h = min(maximum, maximum / ratio, Math.sqrt(area / ratio))
  return [max(1, round(h * ratio)), max(1, round(h))]
}
export function focusLabel(m) {
  if (m >= 2000) return '∞'
  if (m < 1) return Math.round(100 * m) + ' cm'
  return (m < 10 ? m.toFixed(2) : m < 100 ? m.toFixed(1) : round(m)) + ' m'
}
export const inverseFocus = (m) => (m >= 2000 ? 0 : 1 / max(0.16, m))
export function defocus(height, aspect, lens, f, subject) {
  if (!f) return 0
  return (
    (height * lens * lens) /
    (2000 * f * formatHeight(aspect) * max(0.082, 1 - (lens * inverseFocus(subject)) / 1000))
  )
}
export function focusScale(m) {
  return max(0, min(1000, round((1000 * log2(m / 0.16)) / log2(2000 / 0.16))))
}
export const focusFrom = (k) => (k >= 1000 ? 2000 : 0.16 * (2000 / 0.16) ** (k * 0.001))
export const sliderLens = (n) => max(8, min(280, round(8 * 35 ** (n * 0.001))))
export const scaleLens = (mm) => round((1000 * log2(mm / 8)) / log2(35))
