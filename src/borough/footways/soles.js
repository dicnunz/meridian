// Vertical support of the actual shoe cuts in tenths of a millimetre.
// Two of the styles share a sole. From -.28 to +.72 in .04 rad steps,
// sampled in tools/valley/people/grounding.js (--profile).
const trainer = [
  917, 900, 882, 863, 845, 834, 830, 870, 915, 962, 1012, 1060, 1113, 1164, 1218, 1276, 1333, 1388, 1442,
  1497, 1550, 1600, 1648, 1696, 1742, 1785,
]
const boot = [
  897, 883, 868, 859, 850, 840, 830, 870, 913, 959, 1010, 1064, 1123, 1186, 1248, 1308, 1366, 1427, 1484,
  1540, 1593, 1644, 1692, 1738, 1781, 1820,
]
const oxford = [
  957, 939, 920, 901, 882, 863, 853, 870, 914, 962, 1009, 1060, 1116, 1181, 1245, 1308, 1369, 1428, 1484,
  1538, 1590, 1639, 1686, 1730, 1771, 1810,
]
const narrowTrainer = [
  739, 724, 711, 705, 715, 765, 815, 870, 925, 979, 1038, 1095, 1154, 1217, 1279, 1338, 1396, 1455, 1512,
  1567, 1620, 1670, 1717, 1764, 1808, 1849,
]
const narrowBoot = [
  733, 727, 723, 717, 722, 767, 816, 870, 926, 987, 1052, 1118, 1182, 1245, 1308, 1371, 1432, 1491, 1548,
  1602, 1653, 1702, 1749, 1793, 1833, 1871,
]
const narrowOxford = [
  774, 759, 745, 733, 730, 765, 817, 870, 926, 984, 1047, 1115, 1182, 1249, 1313, 1376, 1436, 1494, 1550,
  1603, 1654, 1702, 1747, 1790, 1830, 1868,
]
const rack = [oxford, boot, trainer, boot, narrowOxford, narrowBoot, narrowTrainer, narrowBoot].map(
  (curve) => {
    const integral = [0]
    for (let i = 1; i < curve.length; i++) integral[i] = integral[i - 1] + 0.5 * (curve[i - 1] + curve[i])
    return { curve, integral }
  },
)
export const footwear = [2, 3, 1, 0, 0, 3, 0, 1, 0, 3, 2, 2, 1, 0, 1, 0, 0, 3, 0, 1, 1, 3, 2, 1]
// When there is no slip, the horizontal speed of the ankle during
// rotation is the instantaneous contact height times angular speed.
// Integrate the same height function we use for vertical support.
export function placeSole(foot, build, costume, angle) {
  const { curve, integral } = rack[4 * build + (footwear[costume % 24] ?? 2)]
  const p = 7 + 25 * angle
  const i = Math.floor(p)
  const u = p - i
  const h = curve[i] + (curve[i + 1] - curve[i]) * u
  foot.sweep = 0.000004 * (integral[i] - integral[7] + 0.5 * u * (curve[i] + h))
  foot.clearance = 0.0001 * h
}
